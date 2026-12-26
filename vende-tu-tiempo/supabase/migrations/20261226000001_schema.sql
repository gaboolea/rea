-- Vende Tu Tiempo · esquema base
-- Principio: el cliente (navegador) puede LEER según RLS, pero todo cambio de
-- estado del negocio pasa por funciones SECURITY DEFINER (ver migración 2).

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, anon, service_role;

-- Nada queda expuesto por omisión: cada permiso se otorga de forma explícita.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges revoke execute on functions from public;

create type public.task_status as enum
  ('in_review','open','paused','assigned','delivered','completed','deleted','removed');
create type public.task_pricing as enum ('fixed','open');
create type public.task_modality as enum ('onsite','remote');
create type public.proposal_status as enum ('pending','accepted','rejected','withdrawn');
create type public.report_status as enum ('open','resolved','dismissed');
create type public.verification_status as enum ('pending','approved','rejected');
create type public.transaction_kind as enum ('job','featured','premium');
-- 'recorded' = trabajo acordado fuera de la plataforma: no hubo cobro real.
create type public.transaction_status as enum ('recorded','pending','paid','failed','refunded');

-- ───────────── Territorio y categorías ─────────────
create table public.regions (
  id smallint primary key,
  name text not null unique
);
create table public.cities (
  id serial primary key,
  region_id smallint not null references public.regions,
  name text not null,
  slug text not null unique,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  is_active boolean not null default false
);
create table public.categories (
  id serial primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null unique check (char_length(name) between 3 and 60),
  description text not null default '' check (char_length(description) <= 200),
  icon text not null default 'shapes',
  sort smallint not null default 100,
  is_active boolean not null default true
);

-- ───────────── Personas ─────────────
-- Sin FK a auth.users a propósito: al eliminar una cuenta se borra el usuario de
-- Auth y el perfil queda anonimizado, sin romper el historial de la contraparte.
create table public.profiles (
  id uuid primary key,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  avatar_path text,
  city_id int references public.cities,
  bio text not null default '' check (char_length(bio) <= 800),
  completed_jobs int not null default 0,
  rating_avg numeric(3,2),
  rating_count int not null default 0,
  is_verified boolean not null default false,
  premium_until timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.profile_services (
  profile_id uuid not null references public.profiles on delete cascade,
  category_id int not null references public.categories on delete cascade,
  primary key (profile_id, category_id)
);
create index on public.profile_services (category_id);

-- Datos internos: jamás accesibles desde la API.
create table private.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create table private.suspensions (
  user_id uuid primary key references public.profiles on delete cascade,
  reason text not null,
  created_by uuid,
  created_at timestamptz not null default now()
);
create table private.moderation_terms (
  id serial primary key,
  term text not null unique check (term ~ '^[a-z0-9 ]{3,60}$'),
  action text not null check (action in ('block','review')),
  reason text not null
);

create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  status public.verification_status not null default 'pending',
  id_front_path text,
  selfie_path text,
  review_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_pending_verification on public.verification_requests (user_id) where status = 'pending';

create table public.blocks (
  blocker_id uuid not null references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index on public.blocks (blocked_id);

-- ───────────── Tareas ─────────────
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles,
  title text not null check (char_length(btrim(title)) between 8 and 90),
  description text not null check (char_length(btrim(description)) between 20 and 3000),
  category_id int not null references public.categories,
  city_id int not null references public.cities,
  sector text not null default '' check (char_length(sector) <= 80),
  approx_lat double precision,
  approx_lng double precision,
  needed_on date not null,
  budget int not null check (budget between 1000 and 20000000),
  pricing public.task_pricing not null,
  modality public.task_modality not null,
  involves_home_access boolean not null default false,
  involves_people_transport boolean not null default false,
  involves_money boolean not null default false,
  status public.task_status not null default 'open',
  moderation_note text,
  assigned_worker_id uuid references public.profiles,
  accepted_proposal_id uuid,
  agreed_price int,
  commission_bps int,
  proposal_count int not null default 0,
  featured_until timestamptz,
  search_text text not null default '',
  assigned_at timestamptz,
  delivered_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Garantía estructural: una tarea contratada tiene exactamente un trabajador.
  constraint assigned_consistency check (
    (status in ('assigned','delivered','completed')) =
    (assigned_worker_id is not null and accepted_proposal_id is not null and agreed_price is not null)
    or status = 'removed'
  )
);
create index tasks_browse on public.tasks (created_at desc) where status = 'open';
create index tasks_city_cat on public.tasks (city_id, category_id) where status = 'open';
create index on public.tasks (client_id);
create index on public.tasks (assigned_worker_id);
create index tasks_search_trgm on public.tasks using gin (search_text extensions.gin_trgm_ops);

-- Dirección exacta separada en otra tabla para que un error de columnas en una
-- consulta pública nunca pueda filtrarla.
create table public.task_private (
  task_id uuid primary key references public.tasks on delete cascade,
  address text not null default '' check (char_length(address) <= 200),
  lat double precision check (lat between -56.6 and -17.4),
  lng double precision check (lng between -110 and -66)
);
create table public.task_photos (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  path text not null unique,
  position smallint not null default 0
);
create index on public.task_photos (task_id);

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  worker_id uuid not null references public.profiles,
  price int not null check (price between 1000 and 20000000),
  message text not null check (char_length(btrim(message)) between 10 and 1500),
  availability text not null check (char_length(btrim(availability)) between 3 and 200),
  status public.proposal_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (task_id, worker_id)
);
create index on public.proposals (worker_id);
create unique index one_accepted_proposal on public.proposals (task_id) where status = 'accepted';
alter table public.tasks add constraint tasks_accepted_proposal_fk
  foreign key (accepted_proposal_id) references public.proposals;

-- ───────────── Mensajería ─────────────
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  client_id uuid not null references public.profiles,
  worker_id uuid not null references public.profiles,
  client_read_at timestamptz not null default now(),
  worker_read_at timestamptz not null default now(),
  last_message text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (task_id, worker_id)
);
create index on public.conversations (client_id, last_message_at desc);
create index on public.conversations (worker_id, last_message_at desc);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid not null references public.profiles,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id, id desc);
create index on public.messages (sender_id, created_at desc);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  link text not null default '/panel',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, id desc);

-- ───────────── Reputación y confianza ─────────────
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks,
  author_id uuid not null references public.profiles,
  subject_id uuid not null references public.profiles,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (task_id, author_id),
  check (author_id <> subject_id)
);
create index on public.reviews (subject_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles,
  task_id uuid references public.tasks,
  user_id uuid references public.profiles,
  reason text not null check (reason in ('illegal','dangerous','scam','harassment','spam','false_identity','other')),
  details text not null default '' check (char_length(details) <= 1500),
  status public.report_status not null default 'open',
  resolution text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(task_id, user_id) = 1)
);
create unique index one_open_report_task on public.reports (reporter_id, task_id) where status = 'open' and task_id is not null;
create unique index one_open_report_user on public.reports (reporter_id, user_id) where status = 'open' and user_id is not null;

-- ───────────── Monetización ─────────────
create table public.platform_settings (
  id boolean primary key default true check (id),
  commission_bps int not null default 1000 check (commission_bps between 0 and 5000),
  featured_price int not null default 2990 check (featured_price between 500 and 1000000),
  featured_days int not null default 7 check (featured_days between 1 and 90),
  updated_at timestamptz not null default now()
);
insert into public.platform_settings default values;

create table public.premium_plans (
  id serial primary key,
  name text not null check (char_length(name) between 3 and 60),
  price int not null check (price between 500 and 1000000),
  duration_days int not null check (duration_days between 1 and 400),
  is_active boolean not null default true
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  kind public.transaction_kind not null,
  status public.transaction_status not null,
  user_id uuid not null references public.profiles,
  task_id uuid references public.tasks,
  plan_id int references public.premium_plans,
  duration_days int,
  amount int not null check (amount > 0),
  commission_bps int not null default 0,
  platform_amount int not null check (platform_amount between 0 and amount),
  provider text,
  provider_payment_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  -- Un pago real exige proveedor e identificador externo.
  check (status not in ('paid','refunded') or (provider is not null and provider_payment_id is not null and paid_at is not null))
);
create index on public.transactions (user_id, created_at desc);
create unique index one_job_transaction on public.transactions (task_id) where kind = 'job';

create table public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid not null,
  action text not null,
  target text not null default '',
  detail text not null default '',
  created_at timestamptz not null default now()
);

-- ───────────── Funciones auxiliares ─────────────
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.admins where user_id = (select auth.uid())) $$;

create function private.is_suspended(uid uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.suspensions where user_id = uid) $$;

create function private.is_blocked_with(other uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.blocks
   where (blocker_id = (select auth.uid()) and blocked_id = other)
      or (blocked_id = (select auth.uid()) and blocker_id = other)) $$;

create function private.has_proposal(tid uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.proposals where task_id = tid and worker_id = (select auth.uid())) $$;

create function private.owns_task(tid uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.tasks where id = tid and client_id = (select auth.uid())) $$;

create function private.can_see_address(tid uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.tasks where id = tid and
     (client_id = (select auth.uid())
      or (assigned_worker_id = (select auth.uid()) and status in ('assigned','delivered')))) $$;

create function private.in_conversation(cid uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.conversations
   where id = cid and (select auth.uid()) in (client_id, worker_id)) $$;

revoke execute on all functions in schema private from public;
grant execute on function private.is_admin(), private.is_suspended(uuid), private.is_blocked_with(uuid),
  private.has_proposal(uuid), private.owns_task(uuid), private.can_see_address(uuid), private.in_conversation(uuid)
  to anon, authenticated;

-- ───────────── Row Level Security ─────────────
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname in ('public') loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
alter table private.admins enable row level security;
alter table private.suspensions enable row level security;
alter table private.moderation_terms enable row level security;

grant select on public.regions, public.cities, public.categories, public.profiles, public.profile_services,
  public.tasks, public.task_photos, public.reviews, public.platform_settings, public.premium_plans
  to anon, authenticated;
grant select on public.task_private, public.proposals, public.conversations, public.messages, public.notifications,
  public.reports, public.blocks, public.verification_requests, public.transactions, public.admin_log to authenticated;

create policy "lectura pública" on public.regions for select using (true);
create policy "lectura pública" on public.cities for select using (true);
create policy "lectura pública" on public.categories for select using (true);
create policy "lectura pública" on public.profiles for select using (true);
create policy "lectura pública" on public.profile_services for select using (true);
create policy "lectura pública" on public.reviews for select using (true);
create policy "lectura pública" on public.platform_settings for select using (true);
create policy "lectura pública" on public.premium_plans for select using (true);

create policy "tareas visibles" on public.tasks for select using (
  (status = 'open' and not private.is_suspended(client_id) and not private.is_blocked_with(client_id))
  or client_id = (select auth.uid())
  or assigned_worker_id = (select auth.uid())
  or private.has_proposal(id)
  or (select private.is_admin())
);
create policy "fotos de tareas visibles" on public.task_photos for select using (
  exists (select 1 from public.tasks t where t.id = task_id)
);
create policy "dirección solo tras contratar" on public.task_private for select to authenticated using (
  private.can_see_address(task_id)
);
create policy "postulaciones propias o recibidas" on public.proposals for select to authenticated using (
  worker_id = (select auth.uid()) or private.owns_task(task_id) or (select private.is_admin())
);
create policy "mis conversaciones" on public.conversations for select to authenticated using (
  (select auth.uid()) in (client_id, worker_id)
);
create policy "mis mensajes" on public.messages for select to authenticated using (
  private.in_conversation(conversation_id)
);
create policy "mis notificaciones" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "mis denuncias o admin" on public.reports for select to authenticated using (
  reporter_id = (select auth.uid()) or (select private.is_admin()));
create policy "mis bloqueos" on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy "mi verificación o admin" on public.verification_requests for select to authenticated using (
  user_id = (select auth.uid()) or (select private.is_admin()));
create policy "mis transacciones o admin" on public.transactions for select to authenticated using (
  user_id = (select auth.uid()) or (select private.is_admin()));
create policy "solo admin" on public.admin_log for select to authenticated using ((select private.is_admin()));

-- ───────────── Almacenamiento ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars','avatars', true, 2097152, array['image/jpeg','image/png','image/webp']),
  ('task-photos','task-photos', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('verification','verification', false, 8388608, array['image/jpeg','image/png','image/webp']);

-- Cada persona escribe solo dentro de una carpeta con su propio id.
create policy "subir a carpeta propia" on storage.objects for insert to authenticated with check (
  bucket_id in ('avatars','task-photos','verification')
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not private.is_suspended((select auth.uid()))
);
create policy "ver archivos propios" on storage.objects for select to authenticated using (
  (storage.foldername(name))[1] = (select auth.uid())::text
  or (bucket_id = 'verification' and (select private.is_admin()))
);
create policy "borrar archivos propios" on storage.objects for delete to authenticated using (
  (storage.foldername(name))[1] = (select auth.uid())::text
  or (bucket_id in ('verification','task-photos') and (select private.is_admin()))
);

-- ───────────── Tiempo real ─────────────
alter publication supabase_realtime add table public.messages, public.notifications;
