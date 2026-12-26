-- Toda escritura del negocio ocurre aquí. Los errores P0001 llevan un mensaje
-- pensado para mostrarse tal cual a la persona usuaria.

create function private.fail(msg text) returns void language plpgsql set search_path = '' as
$$ begin raise exception '%', msg using errcode = 'P0001'; end $$;

create function private.today() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'America/Santiago')::date $$;

create function private.normalize(t text) returns text language sql stable set search_path = '' as
$$ select regexp_replace(lower(extensions.unaccent(coalesce(t,''))), '\s+', ' ', 'g') $$;

create function private.distance_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns float8
language sql immutable set search_path = '' as $$
  select 6371 * 2 * asin(least(1, sqrt(
    power(sin(radians(lat2-lat1)/2),2) + cos(radians(lat1))*cos(radians(lat2))*power(sin(radians(lng2-lng1)/2),2))))
$$;

create function private.require_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then perform private.fail('Debes iniciar sesión para continuar.'); end if;
  if not exists (select 1 from public.profiles where id = uid and deleted_at is null) then
    perform private.fail('Tu cuenta ya no existe.'); end if;
  if private.is_suspended(uid) then
    perform private.fail('Tu cuenta está suspendida. Puedes leer tu información, pero no publicar, postular ni escribir mensajes.'); end if;
  return uid;
end $$;

create function private.require_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'No autorizado' using errcode = '42501'; end if;
  return auth.uid();
end $$;

create function private.notify(uid uuid, k text, t text, b text, l text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, link)
  select uid, k, t, left(b, 300), l where exists (select 1 from public.profiles where id = uid and deleted_at is null)
$$;

create function private.log(act text, tgt text, det text default '') returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin_id, action, target, detail) values (auth.uid(), act, tgt, coalesce(det,''))
$$;

-- ───────────── Alta de usuarios ─────────────
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n text := left(btrim(coalesce(new.raw_user_meta_data->>'full_name','')), 80);
begin
  insert into public.profiles (id, full_name, city_id)
  values (new.id, case when char_length(n) >= 2 then n else 'Nuevo usuario' end,
          (select id from public.cities where is_active and id::text = new.raw_user_meta_data->>'city_id'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function public.my_status() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'is_admin', private.is_admin(),
    'suspended_reason', (select reason from private.suspensions where user_id = auth.uid()),
    'unread_notifications', (select count(*) from public.notifications where user_id = auth.uid() and read_at is null),
    'unread_messages', (select count(*) from public.messages m join public.conversations c on c.id = m.conversation_id
       where auth.uid() in (c.client_id, c.worker_id) and m.sender_id <> auth.uid()
         and m.created_at > case when c.client_id = auth.uid() then c.client_read_at else c.worker_read_at end))
$$;

create function public.update_profile(p_full_name text, p_city_id int, p_bio text, p_services int[], p_avatar_path text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); old_name text;
begin
  if char_length(btrim(coalesce(p_full_name,''))) not between 2 and 80 then perform private.fail('Escribe un nombre de entre 2 y 80 caracteres.'); end if;
  if p_avatar_path is not null and split_part(p_avatar_path,'/',1) <> uid::text then perform private.fail('La fotografía no es válida.'); end if;
  if p_city_id is not null and not exists (select 1 from public.cities where id = p_city_id and is_active) then perform private.fail('Elige una comuna disponible.'); end if;
  select full_name into old_name from public.profiles where id = uid;
  update public.profiles set full_name = btrim(p_full_name), city_id = p_city_id, bio = btrim(coalesce(p_bio,'')), avatar_path = p_avatar_path,
    -- La verificación respalda un nombre concreto: si cambia, deja de ser válida.
    is_verified = is_verified and old_name = btrim(p_full_name)
  where id = uid;
  delete from public.profile_services where profile_id = uid;
  insert into public.profile_services select uid, c.id from public.categories c where c.id = any(coalesce(p_services,'{}')) and c.is_active;
end $$;

-- ───────────── Publicación de tareas ─────────────
create function private.moderate(p_text text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare r record; t text := private.normalize(p_text); note text;
begin
  for r in select * from private.moderation_terms loop
    if t ~ ('\m' || r.term || '\M') then
      if r.action = 'block' then perform private.fail('No podemos publicar esta tarea: ' || r.reason); end if;
      note := coalesce(note, r.reason);
    end if;
  end loop;
  return note;
end $$;

create function private.alert_premium_workers(p_task public.tasks) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, link)
  select p.id, 'task_alert', 'Nueva tarea para ti', p_task.title, '/tareas/' || p_task.id
  from public.profiles p join public.profile_services s on s.profile_id = p.id and s.category_id = p_task.category_id
  where p.premium_until > now() and p.deleted_at is null and p.id <> p_task.client_id
    and (p_task.modality = 'remote' or p.city_id = p_task.city_id)
    and not exists (select 1 from public.blocks b where (b.blocker_id, b.blocked_id) in ((p.id, p_task.client_id), (p_task.client_id, p.id)))
$$;

create function public.save_task(
  p_id uuid, p_title text, p_description text, p_category_id int, p_city_id int, p_sector text, p_address text,
  p_lat float8, p_lng float8, p_needed_on date, p_budget int, p_pricing public.task_pricing, p_modality public.task_modality,
  p_home_access boolean, p_people_transport boolean, p_money boolean, p_photos text[]
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user(); old public.tasks; res public.tasks; note text; city public.cities;
  oldp public.task_private; alat float8; alng float8; ang float8; dist float8; new_status public.task_status; txt text;
begin
  if p_id is not null then
    select * into old from public.tasks where id = p_id and client_id = uid for update;
    if not found then perform private.fail('No encontramos esa publicación.'); end if;
    if old.status not in ('open','paused','in_review') then perform private.fail('Esta tarea ya no se puede editar.'); end if;
  else
    if (select count(*) from public.tasks where client_id = uid and created_at > now() - interval '24 hours') >= 10 then
      perform private.fail('Llegaste al límite de 10 publicaciones por día. Intenta mañana.'); end if;
    if exists (select 1 from public.tasks where client_id = uid and status in ('open','paused','in_review')
        and private.normalize(title) = private.normalize(btrim(p_title)) and created_at > now() - interval '24 hours') then
      perform private.fail('Ya publicaste una tarea con ese título. Edita la que tienes en tu panel.'); end if;
  end if;
  select * into city from public.cities where id = p_city_id and is_active;
  if not found then perform private.fail('Todavía no operamos en esa comuna.'); end if;
  if not exists (select 1 from public.categories where id = p_category_id and is_active) then perform private.fail('Elige una categoría.'); end if;
  if char_length(btrim(coalesce(p_title,''))) not between 8 and 90 then perform private.fail('El título debe tener entre 8 y 90 caracteres.'); end if;
  if char_length(btrim(coalesce(p_description,''))) not between 20 and 3000 then perform private.fail('Describe la tarea con al menos 20 caracteres.'); end if;
  if p_budget is null or p_budget not between 1000 and 20000000 then perform private.fail('El presupuesto debe estar entre $1.000 y $20.000.000.'); end if;
  if p_needed_on is null or p_needed_on > private.today() + 365 or (p_needed_on < private.today() and p_needed_on is distinct from old.needed_on) then
    perform private.fail('Elige una fecha desde hoy y hasta un año más.'); end if;
  if p_modality = 'onsite' and char_length(btrim(coalesce(p_address,''))) < 5 then perform private.fail('Indica la dirección. Solo la verá la persona que contrates.'); end if;
  if (p_lat is null) <> (p_lng is null) then perform private.fail('La ubicación en el mapa está incompleta.'); end if;
  if p_lat is not null and private.distance_km(p_lat, p_lng, city.lat, city.lng) > 100 then
    perform private.fail('El punto del mapa está demasiado lejos de ' || city.name || '.'); end if;
  if cardinality(coalesce(p_photos,'{}')) > 5 then perform private.fail('Puedes subir hasta 5 fotografías.'); end if;
  if exists (select 1 from unnest(coalesce(p_photos,'{}')) x where split_part(x,'/',1) <> uid::text) then perform private.fail('Una fotografía no es válida.'); end if;

  txt := btrim(p_title) || ' ' || btrim(p_description) || ' ' || coalesce(p_sector,'');
  note := private.moderate(txt);
  new_status := coalesce(old.status, 'open');
  if note is not null and (p_id is null or old.search_text is distinct from private.normalize(txt)) then new_status := 'in_review'; end if;

  -- Punto público: desplazado al azar entre 200 y 450 m. Solo se vuelve a sortear si
  -- cambia el punto real, para que no se pueda deducir promediando ediciones.
  if p_modality = 'onsite' then
    alat := city.lat; alng := city.lng;
    if p_lat is not null then
      select * into oldp from public.task_private where task_id = p_id;
      if oldp.lat = p_lat and oldp.lng = p_lng and old.approx_lat is not null then alat := old.approx_lat; alng := old.approx_lng;
      else
        ang := random() * 2 * pi(); dist := 0.2 + random() * 0.25;
        alat := p_lat + (dist * cos(ang)) / 111.0;
        alng := p_lng + (dist * sin(ang)) / (111.0 * cos(radians(p_lat)));
      end if;
    end if;
  end if;

  if p_id is null then
    insert into public.tasks (client_id, title, description, category_id, city_id, sector, approx_lat, approx_lng, needed_on, budget,
      pricing, modality, involves_home_access, involves_people_transport, involves_money, status, moderation_note, search_text)
    values (uid, btrim(p_title), btrim(p_description), p_category_id, p_city_id, btrim(coalesce(p_sector,'')), alat, alng, p_needed_on, p_budget,
      p_pricing, p_modality, coalesce(p_home_access,false), coalesce(p_people_transport,false), coalesce(p_money,false), new_status, note, private.normalize(txt))
    returning * into res;
  else
    update public.tasks set title = btrim(p_title), description = btrim(p_description), category_id = p_category_id, city_id = p_city_id,
      sector = btrim(coalesce(p_sector,'')), approx_lat = alat, approx_lng = alng, needed_on = p_needed_on, budget = p_budget, pricing = p_pricing,
      modality = p_modality, involves_home_access = coalesce(p_home_access,false), involves_people_transport = coalesce(p_people_transport,false),
      involves_money = coalesce(p_money,false), status = new_status, moderation_note = note, search_text = private.normalize(txt), updated_at = now()
    where id = p_id returning * into res;
  end if;

  insert into public.task_private (task_id, address, lat, lng)
  values (res.id, case when p_modality = 'onsite' then btrim(p_address) else '' end,
    case when p_modality = 'onsite' then p_lat end, case when p_modality = 'onsite' then p_lng end)
  on conflict (task_id) do update set address = excluded.address, lat = excluded.lat, lng = excluded.lng;

  delete from public.task_photos where task_id = res.id;
  insert into public.task_photos (task_id, path, position)
    select res.id, x, ord from unnest(coalesce(p_photos,'{}')) with ordinality as u(x, ord);

  if p_id is null and res.status = 'open' then perform private.alert_premium_workers(res); end if;
  return res.id;
end $$;

create function private.reject_pending(tid uuid, t text, b text) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in update public.proposals set status = 'rejected', updated_at = now() where task_id = tid and status = 'pending' returning worker_id loop
    perform private.notify(r.worker_id, 'proposal_rejected', t, b, '/panel?tab=postulaciones');
  end loop;
end $$;

create function public.set_task_state(p_id uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); t public.tasks;
begin
  select * into t from public.tasks where id = p_id and client_id = uid for update;
  if not found then perform private.fail('No encontramos esa publicación.'); end if;
  if p_action = 'pause' and t.status = 'open' then update public.tasks set status = 'paused', updated_at = now() where id = p_id;
  elsif p_action = 'resume' and t.status = 'paused' then
    if t.needed_on < private.today() then perform private.fail('La fecha de esta tarea ya pasó. Edítala antes de reactivarla.'); end if;
    update public.tasks set status = 'open', updated_at = now() where id = p_id;
  elsif p_action = 'delete' and t.status in ('open','paused','in_review') then
    update public.tasks set status = 'deleted', updated_at = now() where id = p_id;
    perform private.reject_pending(p_id, 'La tarea ya no está disponible', t.title);
  else perform private.fail('Esa acción no está disponible en el estado actual de la tarea.'); end if;
end $$;

-- ───────────── Postulaciones y contratación ─────────────
create function public.submit_proposal(p_task_id uuid, p_price int, p_message text, p_availability text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); t public.tasks; prev public.proposals; res uuid; amount int;
begin
  select * into t from public.tasks where id = p_task_id for update;
  if not found or t.status <> 'open' or private.is_suspended(t.client_id) then perform private.fail('Esta tarea ya no recibe postulaciones.'); end if;
  if t.client_id = uid then perform private.fail('No puedes postular a tu propia tarea.'); end if;
  if t.needed_on < private.today() then perform private.fail('La fecha de esta tarea ya pasó.'); end if;
  if private.is_blocked_with(t.client_id) then perform private.fail('No puedes postular a esta tarea.'); end if;
  if char_length(btrim(coalesce(p_message,''))) not between 10 and 1500 then perform private.fail('Cuéntale al cliente cómo harás la tarea (mínimo 10 caracteres).'); end if;
  if char_length(btrim(coalesce(p_availability,''))) not between 3 and 200 then perform private.fail('Indica cuándo estás disponible.'); end if;
  amount := case when t.pricing = 'fixed' then t.budget else p_price end;
  if amount is null or amount not between 1000 and 20000000 then perform private.fail('Tu precio debe estar entre $1.000 y $20.000.000.'); end if;
  if (select count(*) from public.proposals where worker_id = uid and updated_at > now() - interval '24 hours') >= 30 then
    perform private.fail('Llegaste al límite de 30 postulaciones por día.'); end if;
  select * into prev from public.proposals where task_id = p_task_id and worker_id = uid;
  if found and prev.status <> 'withdrawn' then perform private.fail('Ya postulaste a esta tarea.'); end if;
  insert into public.proposals (task_id, worker_id, price, message, availability)
  values (p_task_id, uid, amount, btrim(p_message), btrim(p_availability))
  on conflict (task_id, worker_id) do update set price = excluded.price, message = excluded.message,
    availability = excluded.availability, status = 'pending', updated_at = now()
  returning id into res;
  update public.tasks set proposal_count = proposal_count + 1 where id = p_task_id;
  perform private.notify(t.client_id, 'proposal_new', 'Recibiste una propuesta', t.title, '/tareas/' || t.id || '#propuestas');
  return res;
end $$;

create function public.withdraw_proposal(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); tid uuid;
begin
  select task_id into tid from public.proposals where id = p_id and worker_id = uid;
  perform 1 from public.tasks where id = tid for update;
  update public.proposals set status = 'withdrawn', updated_at = now() where id = p_id and worker_id = uid and status = 'pending';
  if not found then perform private.fail('Esta postulación ya no se puede retirar.'); end if;
  update public.tasks set proposal_count = greatest(proposal_count - 1, 0) where id = tid;
end $$;

create function public.reject_proposal(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); p public.proposals; t public.tasks;
begin
  select * into p from public.proposals where id = p_id;
  select * into t from public.tasks where id = p.task_id and client_id = uid for update;
  if not found then perform private.fail('No encontramos esa propuesta.'); end if;
  update public.proposals set status = 'rejected', updated_at = now() where id = p_id and status = 'pending';
  if not found then perform private.fail('Esta propuesta ya fue respondida.'); end if;
  perform private.notify(p.worker_id, 'proposal_rejected', 'Tu propuesta no fue seleccionada', t.title, '/panel?tab=postulaciones');
end $$;

create function private.ensure_conversation(t public.tasks, w uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  insert into public.conversations (task_id, client_id, worker_id) values (t.id, t.client_id, w)
  on conflict (task_id, worker_id) do nothing;
  select id into cid from public.conversations where task_id = t.id and worker_id = w;
  return cid;
end $$;

create function public.accept_proposal(p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); p public.proposals; t public.tasks; cid uuid;
begin
  select * into p from public.proposals where id = p_id;
  -- El bloqueo de la fila de la tarea serializa aceptaciones simultáneas.
  select * into t from public.tasks where id = p.task_id and client_id = uid for update;
  if not found then perform private.fail('No encontramos esa propuesta.'); end if;
  if t.status not in ('open','paused') then perform private.fail('Esta tarea ya fue asignada o cerrada.'); end if;
  select * into p from public.proposals where id = p_id;
  if p.status <> 'pending' then perform private.fail('Esta propuesta ya no está disponible.'); end if;
  if private.is_suspended(p.worker_id) or private.is_blocked_with(p.worker_id) then perform private.fail('No puedes contratar a esta persona.'); end if;
  update public.proposals set status = 'accepted', updated_at = now() where id = p_id;
  update public.tasks set status = 'assigned', assigned_worker_id = p.worker_id, accepted_proposal_id = p_id, agreed_price = p.price,
    commission_bps = (select s.commission_bps from public.platform_settings s), assigned_at = now(), updated_at = now() where id = t.id;
  cid := private.ensure_conversation(t, p.worker_id);
  perform private.notify(p.worker_id, 'proposal_accepted', '¡Te contrataron!', t.title, '/tareas/' || t.id);
  perform private.reject_pending(t.id, 'El cliente eligió a otra persona', t.title);
  return cid;
end $$;

create function public.open_conversation(p_proposal_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); p public.proposals; t public.tasks;
begin
  select * into p from public.proposals where id = p_proposal_id;
  select * into t from public.tasks where id = p.task_id and client_id = uid;
  if not found then perform private.fail('No encontramos esa propuesta.'); end if;
  if p.status = 'withdrawn' or private.is_blocked_with(p.worker_id) then perform private.fail('No puedes escribirle a esta persona.'); end if;
  return private.ensure_conversation(t, p.worker_id);
end $$;

create function private.lock_job(p_task_id uuid) returns public.tasks
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); t public.tasks;
begin
  select * into t from public.tasks where id = p_task_id and uid in (client_id, assigned_worker_id) for update;
  if not found then perform private.fail('No encontramos ese trabajo.'); end if;
  return t;
end $$;

create function public.release_assignment(p_task_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tasks := private.lock_job(p_task_id); other uuid;
begin
  if t.status <> 'assigned' then perform private.fail('Este trabajo ya no se puede cancelar.'); end if;
  if char_length(btrim(coalesce(p_reason,''))) < 5 then perform private.fail('Cuéntale a la otra persona por qué cancelas.'); end if;
  other := case when auth.uid() = t.client_id then t.assigned_worker_id else t.client_id end;
  update public.tasks set status = 'paused', assigned_worker_id = null, accepted_proposal_id = null, agreed_price = null,
    commission_bps = null, assigned_at = null, proposal_count = greatest(proposal_count - 1, 0), updated_at = now() where id = t.id;
  update public.proposals set status = 'withdrawn', updated_at = now() where id = t.accepted_proposal_id;
  -- Quienes quedaron fuera al contratar (misma transacción) vuelven a estar disponibles.
  update public.proposals set status = 'pending' where task_id = t.id and status = 'rejected' and updated_at = t.assigned_at;
  perform private.notify(other, 'job_cancelled', 'Se canceló un trabajo', t.title || ': ' || btrim(p_reason), '/tareas/' || t.id);
end $$;

create function public.mark_delivered(p_task_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tasks := private.lock_job(p_task_id);
begin
  if t.status <> 'assigned' or auth.uid() <> t.assigned_worker_id then perform private.fail('Solo la persona contratada puede marcar el trabajo como terminado.'); end if;
  update public.tasks set status = 'delivered', delivered_at = now(), updated_at = now() where id = t.id;
  perform private.notify(t.client_id, 'job_delivered', 'Trabajo terminado: confírmalo', t.title, '/tareas/' || t.id);
end $$;

create function public.reject_delivery(p_task_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tasks := private.lock_job(p_task_id);
begin
  if t.status <> 'delivered' or auth.uid() <> t.client_id then perform private.fail('Esa acción no está disponible.'); end if;
  if char_length(btrim(coalesce(p_reason,''))) < 5 then perform private.fail('Explica qué falta por hacer.'); end if;
  update public.tasks set status = 'assigned', delivered_at = null, updated_at = now() where id = t.id;
  perform private.notify(t.assigned_worker_id, 'job_reopened', 'El cliente indica que falta algo', t.title || ': ' || btrim(p_reason), '/tareas/' || t.id);
end $$;

create function public.confirm_completion(p_task_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tasks := private.lock_job(p_task_id); by_worker boolean := auth.uid() = t.assigned_worker_id;
begin
  if t.status <> 'delivered' then perform private.fail('El trabajo aún no está marcado como terminado.'); end if;
  -- Si el cliente no responde en 7 días, la persona contratada puede cerrar el trabajo.
  if by_worker and t.delivered_at > now() - interval '7 days' then perform private.fail('El cliente tiene 7 días para confirmar. Después podrás cerrar el trabajo.'); end if;
  update public.tasks set status = 'completed', completed_at = now(), updated_at = now() where id = t.id;
  update public.profiles set completed_jobs = completed_jobs + 1 where id = t.assigned_worker_id;
  insert into public.transactions (kind, status, user_id, task_id, amount, commission_bps, platform_amount)
  values ('job', 'recorded', t.assigned_worker_id, t.id, t.agreed_price, t.commission_bps, round(t.agreed_price * t.commission_bps / 10000.0)::int);
  perform private.notify(case when by_worker then t.client_id else t.assigned_worker_id end, 'job_completed', 'Trabajo completado: deja tu opinión', t.title, '/tareas/' || t.id);
end $$;

-- ───────────── Mensajes y notificaciones ─────────────
create function public.send_message(p_conversation_id uuid, p_body text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user(); c public.conversations; other uuid; mid bigint; l text; ts timestamptz := clock_timestamp();
begin
  select * into c from public.conversations where id = p_conversation_id and uid in (client_id, worker_id) for update;
  if not found then perform private.fail('No encontramos esa conversación.'); end if;
  if char_length(btrim(coalesce(p_body,''))) not between 1 and 2000 then perform private.fail('Escribe un mensaje de hasta 2.000 caracteres.'); end if;
  other := case when uid = c.client_id then c.worker_id else c.client_id end;
  if private.is_blocked_with(other) then perform private.fail('No puedes enviar mensajes en esta conversación.'); end if;
  if exists (select 1 from public.profiles where id = other and deleted_at is not null) then perform private.fail('Esta persona eliminó su cuenta.'); end if;
  if (select count(*) from public.messages where sender_id = uid and created_at > now() - interval '1 minute') >= 30 then
    perform private.fail('Vas muy rápido. Espera un momento antes de seguir escribiendo.'); end if;
  insert into public.messages (conversation_id, sender_id, body, created_at) values (c.id, uid, btrim(p_body), ts) returning id into mid;
  update public.conversations set last_message = left(btrim(p_body), 140), last_message_at = ts,
    client_read_at = case when uid = client_id then ts else client_read_at end,
    worker_read_at = case when uid = worker_id then ts else worker_read_at end where id = c.id;
  l := '/mensajes/' || c.id;
  if not exists (select 1 from public.notifications where user_id = other and link = l and read_at is null) then
    perform private.notify(other, 'message', 'Mensaje de ' || (select full_name from public.profiles where id = uid), btrim(p_body), l);
  end if;
  return mid;
end $$;

create function public.mark_conversation_read(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.conversations set
    client_read_at = case when client_id = auth.uid() then clock_timestamp() else client_read_at end,
    worker_read_at = case when worker_id = auth.uid() then clock_timestamp() else worker_read_at end
  where id = p_id and auth.uid() in (client_id, worker_id);
  update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null and link = '/mensajes/' || p_id;
$$;

create function public.mark_notifications_read() returns void language sql security definer set search_path = '' as
$$ update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null $$;

create function public.my_conversations() returns table (
  id uuid, task_id uuid, task_title text, task_status public.task_status, other_id uuid, other_name text, other_avatar text,
  last_message text, last_message_at timestamptz, unread bigint)
language sql stable security definer set search_path = '' as $$
  select c.id, t.id, t.title, t.status, o.id, o.full_name, o.avatar_path, c.last_message, c.last_message_at,
    (select count(*) from public.messages m where m.conversation_id = c.id and m.sender_id <> auth.uid()
       and m.created_at > case when c.client_id = auth.uid() then c.client_read_at else c.worker_read_at end)
  from public.conversations c join public.tasks t on t.id = c.task_id
  join public.profiles o on o.id = case when c.client_id = auth.uid() then c.worker_id else c.client_id end
  where auth.uid() in (c.client_id, c.worker_id) order by c.last_message_at desc limit 200
$$;

-- ───────────── Reputación y confianza ─────────────
create function public.submit_review(p_task_id uuid, p_rating int, p_comment text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tasks := private.lock_job(p_task_id); subj uuid;
begin
  if t.status <> 'completed' then perform private.fail('Solo puedes calificar trabajos completados.'); end if;
  if p_rating is null or p_rating not between 1 and 5 then perform private.fail('Elige entre 1 y 5 estrellas.'); end if;
  if char_length(coalesce(p_comment,'')) > 1000 then perform private.fail('La opinión puede tener hasta 1.000 caracteres.'); end if;
  subj := case when auth.uid() = t.client_id then t.assigned_worker_id else t.client_id end;
  insert into public.reviews (task_id, author_id, subject_id, rating, comment)
  values (t.id, auth.uid(), subj, p_rating, btrim(coalesce(p_comment,''))) on conflict (task_id, author_id) do nothing;
  if not found then perform private.fail('Ya calificaste este trabajo.'); end if;
  update public.profiles p set (rating_avg, rating_count) = (select avg(rating), count(*) from public.reviews where subject_id = subj) where p.id = subj;
  perform private.notify(subj, 'review', 'Recibiste una calificación', t.title, '/u/' || subj);
end $$;

create function public.submit_report(p_task_id uuid, p_user_id uuid, p_reason text, p_details text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if num_nonnulls(p_task_id, p_user_id) <> 1 then perform private.fail('Denuncia no válida.'); end if;
  if p_user_id = uid or exists (select 1 from public.tasks where id = p_task_id and client_id = uid) then perform private.fail('No puedes denunciarte a ti mismo.'); end if;
  if p_reason is null or p_reason not in ('illegal','dangerous','scam','harassment','spam','false_identity','other') then perform private.fail('Elige un motivo.'); end if;
  if (select count(*) from public.reports where reporter_id = uid and created_at > now() - interval '24 hours') >= 20 then perform private.fail('Llegaste al límite de denuncias por día.'); end if;
  if exists (select 1 from public.reports where reporter_id = uid and status = 'open' and (task_id = p_task_id or user_id = p_user_id)) then
    perform private.fail('Ya recibimos tu denuncia y la estamos revisando.'); end if;
  insert into public.reports (reporter_id, task_id, user_id, reason, details) values (uid, p_task_id, p_user_id, p_reason, left(btrim(coalesce(p_details,'')), 1500));
end $$;

create function public.set_block(p_user_id uuid, p_blocked boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or p_user_id = uid then perform private.fail('Acción no válida.'); end if;
  if p_blocked then
    if exists (select 1 from public.tasks where status in ('assigned','delivered') and ((client_id = uid and assigned_worker_id = p_user_id) or (client_id = p_user_id and assigned_worker_id = uid))) then
      perform private.fail('Tienen un trabajo en curso. Complétenlo o cancélenlo antes de bloquear.'); end if;
    insert into public.blocks values (uid, p_user_id) on conflict do nothing;
  else delete from public.blocks where blocker_id = uid and blocked_id = p_user_id; end if;
end $$;

create function public.submit_verification(p_front text, p_selfie text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if (select is_verified from public.profiles where id = uid) then perform private.fail('Tu identidad ya está verificada.'); end if;
  if exists (select 1 from public.verification_requests where user_id = uid and status = 'pending') then perform private.fail('Ya tienes una solicitud en revisión.'); end if;
  if (select count(*) from storage.objects where bucket_id = 'verification' and name in (p_front, p_selfie) and split_part(name,'/',1) = uid::text) <> 2 then
    perform private.fail('Sube ambas fotografías antes de enviar.'); end if;
  insert into public.verification_requests (user_id, id_front_path, selfie_path) values (uid, p_front, p_selfie);
end $$;

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r record;
begin
  if uid is null then perform private.fail('Debes iniciar sesión.'); end if;
  if private.is_admin() then perform private.fail('Una cuenta administradora no se puede eliminar desde aquí.'); end if;
  if exists (select 1 from public.tasks where status in ('assigned','delivered') and uid in (client_id, assigned_worker_id)) then
    perform private.fail('Tienes trabajos en curso. Complétalos o cancélalos antes de eliminar tu cuenta.'); end if;
  for r in update public.tasks set status = 'deleted', updated_at = now() where client_id = uid and status in ('open','paused','in_review') returning id, title loop
    perform private.reject_pending(r.id, 'La tarea ya no está disponible', r.title);
  end loop;
  delete from public.task_private where task_id in (select id from public.tasks where client_id = uid);
  update public.tasks t set proposal_count = greatest(proposal_count - 1, 0) from public.proposals p where p.task_id = t.id and p.worker_id = uid and p.status = 'pending';
  update public.proposals set status = 'withdrawn' where worker_id = uid and status = 'pending';
  delete from public.notifications where user_id = uid;
  delete from public.verification_requests where user_id = uid;
  delete from public.profile_services where profile_id = uid;
  delete from public.blocks where uid in (blocker_id, blocked_id);
  update public.profiles set full_name = 'Cuenta eliminada', avatar_path = null, bio = '', city_id = null, is_verified = false, premium_until = null, deleted_at = now() where id = uid;
  delete from auth.users where id = uid;
end $$;

-- ───────────── Búsqueda (respeta RLS: security invoker) ─────────────
create type public.task_card as (
  id uuid, title text, budget int, pricing public.task_pricing, modality public.task_modality, status public.task_status, needed_on date,
  sector text, approx_lat float8, approx_lng float8, created_at timestamptz, featured boolean, proposal_count int,
  category_id int, category_name text, category_icon text, category_slug text, city_id int, city_name text, photo text, distance_km float8, total bigint);

create function public.search_tasks(
  p_q text default null, p_city_id int default null, p_lat float8 default null, p_lng float8 default null, p_radius_km float8 default null,
  p_category_id int default null, p_min int default null, p_max int default null, p_from date default null, p_to date default null,
  p_modality public.task_modality default null, p_sort text default 'recent', p_limit int default 24, p_offset int default 0
) returns setof public.task_card language sql stable security invoker set search_path = '' as $$
  with base as (
    select t.*, case when p_lat is not null and p_lng is not null and t.approx_lat is not null
      then private.distance_km(p_lat, p_lng, t.approx_lat, t.approx_lng) end as dist
    from public.tasks t
    where t.status = 'open' and t.needed_on >= private.today()
      and (p_city_id is null or t.city_id = p_city_id)
      and (p_category_id is null or t.category_id = p_category_id)
      and (p_min is null or t.budget >= p_min) and (p_max is null or t.budget <= p_max)
      and (p_from is null or t.needed_on >= p_from) and (p_to is null or t.needed_on <= p_to)
      and (p_modality is null or t.modality = p_modality)
      and (coalesce(btrim(p_q),'') = '' 
        or to_tsvector('spanish', t.search_text) @@ websearch_to_tsquery('spanish', private.normalize(p_q))
        or t.search_text like '%' || replace(replace(replace(private.normalize(btrim(p_q)), '\', '\\'), '%', '\%'), '_', '\_') || '%')
  )
  select b.id, b.title, b.budget, b.pricing, b.modality, b.status, b.needed_on, b.sector, b.approx_lat, b.approx_lng, b.created_at,
    coalesce(b.featured_until > now(), false), b.proposal_count, c.id, c.name, c.icon, c.slug, ci.id, ci.name,
    (select path from public.task_photos f where f.task_id = b.id order by position limit 1), b.dist, count(*) over ()
  from base b join public.categories c on c.id = b.category_id join public.cities ci on ci.id = b.city_id
  where p_radius_km is null or p_lat is null or b.dist <= p_radius_km
  order by coalesce(b.featured_until > now(), false) desc,
    case when p_sort = 'price_desc' then b.budget end desc, case when p_sort = 'price_asc' then b.budget end,
    case when p_sort = 'date' then b.needed_on end, case when p_sort = 'near' then b.dist end nulls last, b.created_at desc, b.id
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
$$;

create function public.list_workers(p_category_id int default null, p_city_id int default null, p_q text default null, p_limit int default 24, p_offset int default 0)
returns table (id uuid, full_name text, avatar_path text, bio text, city_name text, completed_jobs int, rating_avg numeric, rating_count int,
  is_verified boolean, is_premium boolean, services text[], total bigint)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.avatar_path, p.bio, ci.name, p.completed_jobs, p.rating_avg, p.rating_count, p.is_verified,
    coalesce(p.premium_until > now(), false),
    array(select c.name from public.profile_services s join public.categories c on c.id = s.category_id where s.profile_id = p.id order by c.sort), count(*) over ()
  from public.profiles p left join public.cities ci on ci.id = p.city_id
  where p.deleted_at is null and not private.is_suspended(p.id) and not private.is_blocked_with(p.id)
    and exists (select 1 from public.profile_services s where s.profile_id = p.id and (p_category_id is null or s.category_id = p_category_id))
    and (p_city_id is null or p.city_id = p_city_id)
    and (coalesce(btrim(p_q),'') = '' or strpos(private.normalize(p.full_name || ' ' || p.bio), private.normalize(btrim(p_q))) > 0)
  order by coalesce(p.premium_until > now(), false) desc, p.rating_avg desc nulls last, p.completed_jobs desc, p.created_at
  limit least(greatest(p_limit, 1), 60) offset greatest(p_offset, 0)
$$;

-- ───────────── Panel y estadísticas ─────────────
create function public.my_dashboard() returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'published', (select count(*) from public.tasks where client_id = auth.uid() and status in ('open','paused','in_review')),
    'proposals_received', (select count(*) from public.proposals p join public.tasks t on t.id = p.task_id where t.client_id = auth.uid() and p.status = 'pending' and t.status in ('open','paused')),
    'hired_active', (select count(*) from public.tasks where client_id = auth.uid() and status in ('assigned','delivered')),
    'jobs_active', (select count(*) from public.tasks where assigned_worker_id = auth.uid() and status in ('assigned','delivered')),
    'jobs_done', (select count(*) from public.tasks where assigned_worker_id = auth.uid() and status = 'completed'),
    'earned_total', (select coalesce(sum(amount),0) from public.transactions where user_id = auth.uid() and kind = 'job'),
    'earned_month', (select coalesce(sum(amount),0) from public.transactions where user_id = auth.uid() and kind = 'job'
        and date_trunc('month', created_at at time zone 'America/Santiago') = date_trunc('month', now() at time zone 'America/Santiago')))
$$;

create function public.my_worker_stats() returns json language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.require_user(); r json;
begin
  if not exists (select 1 from public.profiles where id = uid and premium_until > now()) then perform private.fail('Las estadísticas son parte del plan Premium.'); end if;
  select json_build_object(
    'proposals', count(*), 'accepted', count(*) filter (where status = 'accepted'),
    'avg_price', round(avg(price)), 'avg_accepted', round(avg(price) filter (where status = 'accepted')),
    'months', (select coalesce(json_agg(m order by m.month), '[]') from (
        select to_char(g, 'YYYY-MM') as month,
          (select coalesce(sum(amount),0) from public.transactions t where t.user_id = uid and t.kind = 'job' and date_trunc('month', t.created_at at time zone 'America/Santiago') = g) as amount
        from generate_series(date_trunc('month', now() at time zone 'America/Santiago') - interval '5 months', date_trunc('month', now() at time zone 'America/Santiago'), interval '1 month') g) m),
    'categories', (select coalesce(json_agg(x), '[]') from (select c.name, count(*) as jobs, sum(t.agreed_price) as amount from public.tasks t join public.categories c on c.id = t.category_id
        where t.assigned_worker_id = uid and t.status = 'completed' group by c.name order by 3 desc) x)
  ) into r from public.proposals where worker_id = uid;
  return r;
end $$;

-- ───────────── Pagos (solo servidor, con clave secreta) ─────────────
create function public.create_payment_intent(p_user_id uuid, p_kind public.transaction_kind, p_task_id uuid, p_plan_id int)
returns table (transaction_id uuid, amount int, description text) language plpgsql security definer set search_path = '' as $$
declare s public.platform_settings; pl public.premium_plans; amt int; days int; d text; tid uuid;
begin
  if private.is_suspended(p_user_id) then perform private.fail('Tu cuenta está suspendida.'); end if;
  if (select count(*) from public.transactions t where t.user_id = p_user_id and t.status = 'pending' and t.created_at > now() - interval '1 day') >= 20 then perform private.fail('Demasiados intentos de pago. Intenta mañana.'); end if;
  if p_kind = 'featured' then
    select * into s from public.platform_settings;
    if not exists (select 1 from public.tasks where id = p_task_id and client_id = p_user_id and status = 'open') then perform private.fail('Solo puedes destacar tus tareas activas.'); end if;
    amt := s.featured_price; days := s.featured_days; d := 'Publicación destacada por ' || days || ' días';
  elsif p_kind = 'premium' then
    select * into pl from public.premium_plans where id = p_plan_id and is_active;
    if not found then perform private.fail('Ese plan no está disponible.'); end if;
    amt := pl.price; days := pl.duration_days; d := pl.name;
  else perform private.fail('Tipo de pago no disponible.'); end if;
  insert into public.transactions as t (kind, status, user_id, task_id, plan_id, duration_days, amount, platform_amount)
  values (p_kind, 'pending', p_user_id, case when p_kind = 'featured' then p_task_id end, case when p_kind = 'premium' then p_plan_id end, days, amt, amt) returning t.id into tid;
  return query select tid, amt, d;
end $$;

create function public.apply_payment(p_transaction_id uuid, p_provider text, p_payment_id text, p_status public.transaction_status, p_amount int)
returns text language plpgsql security definer set search_path = '' as $$
declare t public.transactions; delta interval;
begin
  select * into t from public.transactions where id = p_transaction_id for update;
  if not found or t.kind = 'job' then return 'unknown'; end if;
  delta := make_interval(days => t.duration_days);
  if p_status = 'paid' then
    if t.status in ('paid','refunded') then return 'already_applied'; end if;
    if p_amount <> t.amount then return 'amount_mismatch'; end if;
    update public.transactions set status = 'paid', provider = p_provider, provider_payment_id = p_payment_id, paid_at = now() where id = t.id;
    if t.kind = 'featured' then update public.tasks set featured_until = greatest(coalesce(featured_until, now()), now()) + delta where id = t.task_id;
    else update public.profiles set premium_until = greatest(coalesce(premium_until, now()), now()) + delta where id = t.user_id and deleted_at is null; end if;
    perform private.notify(t.user_id, 'payment', 'Pago confirmado', case when t.kind = 'featured' then 'Tu publicación ya está destacada.' else 'Tu plan Premium está activo.' end, case when t.kind = 'featured' then '/tareas/' || t.task_id else '/premium' end);
  elsif p_status = 'refunded' then
    if t.status <> 'paid' or t.provider_payment_id <> p_payment_id then return 'ignored'; end if;
    update public.transactions set status = 'refunded' where id = t.id;
    if t.kind = 'featured' then update public.tasks set featured_until = featured_until - delta where id = t.task_id;
    else update public.profiles set premium_until = premium_until - delta where id = t.user_id; end if;
  elsif p_status = 'failed' then
    -- Un rechazo no es definitivo: la persona puede reintentar con otra tarjeta.
    if t.status = 'pending' then update public.transactions set status = 'failed' where id = t.id; end if;
  else return 'ignored'; end if;
  return 'applied';
end $$;

-- ───────────── Administración ─────────────
create function public.admin_stats() returns json language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return json_build_object(
    'users', (select count(*) from public.profiles where deleted_at is null),
    'users_30d', (select count(*) from public.profiles where deleted_at is null and created_at > now() - interval '30 days'),
    'suspended', (select count(*) from private.suspensions),
    'premium', (select count(*) from public.profiles where premium_until > now()),
    'tasks_open', (select count(*) from public.tasks where status = 'open'),
    'tasks_active', (select count(*) from public.tasks where status in ('assigned','delivered')),
    'tasks_completed', (select count(*) from public.tasks where status = 'completed'),
    'in_review', (select count(*) from public.tasks where status = 'in_review'),
    'reports_open', (select count(*) from public.reports where status = 'open'),
    'verifications_pending', (select count(*) from public.verification_requests where status = 'pending'),
    'job_volume', (select coalesce(sum(amount),0) from public.transactions where kind = 'job'),
    'commission_recorded', (select coalesce(sum(platform_amount),0) from public.transactions where kind = 'job' and status = 'recorded'),
    'revenue_paid', (select coalesce(sum(platform_amount),0) from public.transactions where status = 'paid'),
    'weeks', (select json_agg(w order by w.week) from (select to_char(g, 'YYYY-MM-DD') as week,
        (select count(*) from public.tasks where date_trunc('week', created_at at time zone 'America/Santiago') = g) as tasks,
        (select count(*) from public.profiles where date_trunc('week', created_at at time zone 'America/Santiago') = g) as users
        from generate_series(date_trunc('week', now() at time zone 'America/Santiago') - interval '7 weeks', date_trunc('week', now() at time zone 'America/Santiago'), interval '1 week') g) w));
end $$;

create function public.admin_list_users(p_q text default null, p_limit int default 30, p_offset int default 0)
returns table (id uuid, full_name text, email text, email_confirmed boolean, city_name text, completed_jobs int, rating_avg numeric, is_verified boolean,
  premium_until timestamptz, is_admin boolean, suspended_reason text, reports bigint, created_at timestamptz, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query select p.id, p.full_name, u.email::text, u.email_confirmed_at is not null, c.name, p.completed_jobs, p.rating_avg, p.is_verified, p.premium_until,
    a.user_id is not null, s.reason, (select count(*) from public.reports r where r.user_id = p.id or r.task_id in (select t.id from public.tasks t where t.client_id = p.id)), p.created_at, count(*) over ()
  from public.profiles p join auth.users u on u.id = p.id left join public.cities c on c.id = p.city_id
  left join private.admins a on a.user_id = p.id left join private.suspensions s on s.user_id = p.id
  where coalesce(btrim(p_q),'') = '' or strpos(private.normalize(p.full_name || ' ' || coalesce(u.email,'')), private.normalize(btrim(p_q))) > 0
  order by p.created_at desc limit least(greatest(p_limit,1),100) offset greatest(p_offset,0);
end $$;

create function public.admin_set_suspension(p_user_id uuid, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_reason is null then
    delete from private.suspensions where user_id = p_user_id;
    perform private.log('Levantar suspensión', p_user_id::text);
  else
    if exists (select 1 from private.admins where user_id = p_user_id) then perform private.fail('No puedes suspender a una cuenta administradora.'); end if;
    if char_length(btrim(p_reason)) < 5 then perform private.fail('Indica el motivo de la suspensión.'); end if;
    insert into private.suspensions (user_id, reason, created_by) values (p_user_id, btrim(p_reason), auth.uid()) on conflict (user_id) do update set reason = excluded.reason;
    perform private.log('Suspender cuenta', p_user_id::text, p_reason);
  end if;
end $$;

create function public.admin_moderate_task(p_task_id uuid, p_action text, p_note text) returns void language plpgsql security definer set search_path = '' as $$
declare t public.tasks;
begin
  perform private.require_admin();
  select * into t from public.tasks where id = p_task_id for update;
  if p_action = 'approve' and t.status = 'in_review' then
    update public.tasks set status = 'open', moderation_note = null where id = t.id returning * into t;
    perform private.notify(t.client_id, 'moderation', 'Tu tarea fue aprobada', t.title, '/tareas/' || t.id);
    perform private.alert_premium_workers(t);
  elsif p_action = 'remove' and t.status in ('open','paused','in_review','assigned','delivered') then
    if char_length(btrim(coalesce(p_note,''))) < 5 then perform private.fail('Indica el motivo del retiro.'); end if;
    update public.tasks set status = 'removed', moderation_note = btrim(p_note) where id = t.id;
    perform private.reject_pending(t.id, 'La tarea ya no está disponible', t.title);
    perform private.notify(t.client_id, 'moderation', 'Retiramos tu publicación', t.title || ': ' || btrim(p_note), '/tareas/' || t.id);
    if t.assigned_worker_id is not null then perform private.notify(t.assigned_worker_id, 'moderation', 'Se retiró una tarea que tenías asignada', t.title, '/tareas/' || t.id); end if;
  elsif p_action = 'restore' and t.status = 'removed' then
    update public.proposals set status = 'withdrawn' where id = t.accepted_proposal_id;
    update public.tasks set status = 'paused', moderation_note = null, assigned_worker_id = null, accepted_proposal_id = null, agreed_price = null, commission_bps = null, assigned_at = null, delivered_at = null where id = t.id;
    perform private.notify(t.client_id, 'moderation', 'Restauramos tu publicación (en pausa)', t.title, '/tareas/' || t.id);
  else perform private.fail('Acción no disponible para el estado actual de la tarea.'); end if;
  perform private.log('Moderar tarea: ' || p_action, t.id::text, p_note);
end $$;

create function public.admin_resolve_report(p_id uuid, p_status public.report_status, p_note text) returns void language plpgsql security definer set search_path = '' as $$
declare r public.reports;
begin
  perform private.require_admin();
  if p_status = 'open' or char_length(btrim(coalesce(p_note,''))) < 3 then perform private.fail('Escribe cómo se resolvió.'); end if;
  update public.reports set status = p_status, resolution = btrim(p_note), resolved_by = auth.uid(), resolved_at = now() where id = p_id and status = 'open' returning * into r;
  if not found then perform private.fail('Esta denuncia ya fue resuelta.'); end if;
  perform private.notify(r.reporter_id, 'report', 'Revisamos tu denuncia', 'Gracias por ayudar a mantener segura la comunidad.', '/notificaciones');
  perform private.log('Resolver denuncia: ' || p_status, p_id::text, p_note);
end $$;

create function public.admin_review_verification(p_id uuid, p_approve boolean, p_note text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.verification_requests;
begin
  perform private.require_admin();
  if not p_approve and char_length(btrim(coalesce(p_note,''))) < 5 then perform private.fail('Explica por qué se rechaza.'); end if;
  update public.verification_requests set status = case when p_approve then 'approved' else 'rejected' end::public.verification_status, review_note = nullif(btrim(coalesce(p_note,'')),''),
    reviewed_by = auth.uid(), reviewed_at = now(), id_front_path = null, selfie_path = null where id = p_id and status = 'pending' returning * into v;
  if not found then perform private.fail('Esta solicitud ya fue revisada.'); end if;
  if v.user_id = auth.uid() then perform private.fail('No puedes aprobar tu propia verificación.'); end if;
  if p_approve then update public.profiles set is_verified = true where id = v.user_id; end if;
  perform private.notify(v.user_id, 'verification', case when p_approve then 'Tu identidad fue verificada' else 'No pudimos verificar tu identidad' end, coalesce(p_note,''), '/verificacion');
  perform private.log(case when p_approve then 'Aprobar verificación' else 'Rechazar verificación' end, v.user_id::text, p_note);
end $$;

create function public.admin_save_category(p_id int, p_name text, p_slug text, p_description text, p_icon text, p_sort int, p_active boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_slug !~ '^[a-z0-9-]+$' or char_length(btrim(p_name)) not between 3 and 60 then perform private.fail('Revisa el nombre y la dirección web (solo minúsculas, números y guiones).'); end if;
  if exists (select 1 from public.categories where (slug = p_slug or name = btrim(p_name)) and id is distinct from p_id) then perform private.fail('Ya existe una categoría con ese nombre o dirección web.'); end if;
  if p_id is null then insert into public.categories (name, slug, description, icon, sort, is_active) values (btrim(p_name), p_slug, coalesce(p_description,''), p_icon, p_sort, p_active);
  else update public.categories set name = btrim(p_name), slug = p_slug, description = coalesce(p_description,''), icon = p_icon, sort = p_sort, is_active = p_active where id = p_id; end if;
  perform private.log('Guardar categoría', p_name);
end $$;

create function public.admin_save_city(p_id int, p_region_id int, p_name text, p_slug text, p_lat float8, p_lng float8, p_active boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_id is null then
    if exists (select 1 from public.cities where slug = p_slug) then perform private.fail('Esa comuna ya existe.'); end if;
    if p_lat not between -56.6 and -17.4 or p_lng not between -110 and -66 then perform private.fail('Las coordenadas no corresponden a Chile.'); end if;
    insert into public.cities (region_id, name, slug, lat, lng, is_active) values (p_region_id, btrim(p_name), p_slug, p_lat, p_lng, p_active);
  else update public.cities set is_active = p_active where id = p_id; end if;
  perform private.log(case when p_active then 'Activar comuna' else 'Desactivar comuna' end, p_name);
end $$;

create function public.admin_update_settings(p_commission_bps int, p_featured_price int, p_featured_days int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_commission_bps not between 0 and 5000 then perform private.fail('La comisión debe estar entre 0% y 50%.'); end if;
  if p_featured_price not between 500 and 1000000 or p_featured_days not between 1 and 90 then perform private.fail('Revisa el precio y la duración del destacado.'); end if;
  update public.platform_settings set commission_bps = p_commission_bps, featured_price = p_featured_price, featured_days = p_featured_days, updated_at = now() where id;
  perform private.log('Cambiar ajustes', 'plataforma', format('comisión %s%%, destacado $%s por %s días', p_commission_bps / 100.0, p_featured_price, p_featured_days));
end $$;

create function public.admin_save_plan(p_id int, p_name text, p_price int, p_days int, p_active boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if char_length(btrim(p_name)) not between 3 and 60 or p_price not between 500 and 1000000 or p_days not between 1 and 400 then perform private.fail('Revisa nombre, precio y duración del plan.'); end if;
  if p_id is null then insert into public.premium_plans (name, price, duration_days, is_active) values (btrim(p_name), p_price, p_days, p_active);
  else update public.premium_plans set name = btrim(p_name), price = p_price, duration_days = p_days, is_active = p_active where id = p_id; end if;
  perform private.log('Guardar plan', p_name, format('$%s / %s días', p_price, p_days));
end $$;

create function public.admin_grant_premium(p_user_id uuid, p_days int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_days not between 0 and 400 then perform private.fail('Indica entre 0 y 400 días.'); end if;
  update public.profiles set premium_until = case when p_days = 0 then null else now() + make_interval(days => p_days) end where id = p_user_id and deleted_at is null;
  if p_days > 0 then perform private.notify(p_user_id, 'premium', 'Tienes Premium', 'Activamos tu plan por ' || p_days || ' días.', '/premium'); end if;
  perform private.log(case when p_days = 0 then 'Quitar Premium' else 'Otorgar Premium' end, p_user_id::text, p_days || ' días, sin cobro');
end $$;

create function public.admin_feature_task(p_task_id uuid, p_days int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_days not between 0 and 90 then perform private.fail('Indica entre 0 y 90 días.'); end if;
  update public.tasks set featured_until = case when p_days = 0 then null else now() + make_interval(days => p_days) end where id = p_task_id;
  perform private.log(case when p_days = 0 then 'Quitar destacado' else 'Destacar tarea' end, p_task_id::text, p_days || ' días, sin cobro');
end $$;

create function public.admin_list_terms() returns table (id int, term text, action text, reason text) language plpgsql stable security definer set search_path = '' as $$
begin perform private.require_admin(); return query select m.id, m.term, m.action, m.reason from private.moderation_terms m order by m.action, m.term; end $$;

create function public.admin_save_term(p_term text, p_action text, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
declare n text := btrim(private.normalize(p_term));
begin
  perform private.require_admin();
  if n !~ '^[a-z0-9 ]{3,60}$' then perform private.fail('Usa solo letras, números y espacios (mínimo 3).'); end if;
  if p_action not in ('block','review') or char_length(btrim(coalesce(p_reason,''))) < 5 then perform private.fail('Elige la acción y explica el motivo.'); end if;
  insert into private.moderation_terms (term, action, reason) values (n, p_action, btrim(p_reason)) on conflict (term) do update set action = excluded.action, reason = excluded.reason;
  perform private.log('Guardar término de moderación', n, p_action);
end $$;
create function public.admin_delete_term(p_id int) returns void language plpgsql security definer set search_path = '' as $$
declare n text;
begin perform private.require_admin(); delete from private.moderation_terms where id = p_id returning term into n; perform private.log('Eliminar término de moderación', coalesce(n,'')); end $$;

-- ───────────── Permisos de ejecución (lista blanca) ─────────────
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin(), private.is_suspended(uuid), private.is_blocked_with(uuid), private.has_proposal(uuid),
  private.owns_task(uuid), private.can_see_address(uuid), private.in_conversation(uuid), private.today(), private.normalize(text),
  private.distance_km(float8,float8,float8,float8) to anon, authenticated;
grant execute on function public.search_tasks, public.list_workers, public.my_status to anon, authenticated;
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' loop
    if f.proname in ('create_payment_intent','apply_payment') then execute format('grant execute on function %s to service_role', f.sig);
    else execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
