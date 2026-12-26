import test from "node:test";
import assert from "node:assert/strict";
import {
  person,
  ok,
  fails,
  anon,
  service,
  sql,
  taskArgs,
  proposal,
  catId,
  cityId,
} from "./helpers.mjs";

const [ana, beto, caro, eva] = await Promise.all(
  ["Ana", "Beto", "Caro", "Eva"].map((n) => person(`${n} Prueba`)),
);
const publish = (p = ana, o) => ok(p.c.rpc("save_task", taskArgs(o)));

test("ciclo completo: publicar, postular, contratar, terminar y calificar", async () => {
  const id = await publish();
  // La dirección no es visible para nadie más antes de contratar.
  assert.ok((await anon.from("task_private").select()).error);
  assert.deepEqual(
    await ok(beto.c.from("task_private").select().eq("task_id", id)),
    [],
  );
  const pub = (await ok(anon.from("tasks").select().eq("id", id)))[0];
  assert.ok(!JSON.stringify(pub).includes("Secreta"));
  const km = Math.hypot(
    (pub.approx_lat + 39.285) * 111,
    (pub.approx_lng + 72.225) * 86,
  );
  assert.ok(km > 0.15 && km < 0.5, `desplazamiento ${km}`);

  const pb = await ok(beto.c.rpc("submit_proposal", proposal(id)));
  const pc = await ok(
    caro.c.rpc("submit_proposal", proposal(id, { p_price: 8000 })),
  );
  await fails(beto.c.rpc("submit_proposal", proposal(id)), /Ya postulaste/);
  await fails(ana.c.rpc("submit_proposal", proposal(id)), /propia tarea/);
  assert.equal(
    (await ok(beto.c.from("proposals").select().eq("task_id", id))).length,
    1,
    "no ve propuestas ajenas",
  );
  await fails(caro.c.rpc("accept_proposal", { p_id: pc }), /No encontramos/);

  // Dos aceptaciones simultáneas: solo una gana.
  const race = await Promise.all([
    ana.c.rpc("accept_proposal", { p_id: pb }),
    ana.c.rpc("accept_proposal", { p_id: pc }),
  ]);
  assert.equal(race.filter((r) => !r.error).length, 1);
  const t = (await ok(ana.c.from("tasks").select().eq("id", id)))[0];
  assert.equal(t.status, "assigned");
  const [w, l] = t.assigned_worker_id === beto.id ? [beto, caro] : [caro, beto];
  assert.equal(
    (await ok(w.c.from("task_private").select().eq("task_id", id)))[0].address,
    "Calle Secreta 123",
  );
  assert.deepEqual(
    await ok(l.c.from("task_private").select().eq("task_id", id)),
    [],
  );
  assert.ok(
    (await ok(w.c.from("notifications").select())).some(
      (n) => n.kind === "proposal_accepted",
    ),
  );
  assert.ok(
    (await ok(l.c.from("notifications").select())).some(
      (n) => n.kind === "proposal_rejected",
    ),
  );

  const conv = race.find((r) => !r.error).data;
  await ok(
    ana.c.rpc("send_message", { p_conversation_id: conv, p_body: "Hola" }),
  );
  await fails(
    l.c.rpc("send_message", { p_conversation_id: conv, p_body: "Hola" }),
    /No encontramos/,
  );
  assert.deepEqual(
    await ok(l.c.from("messages").select().eq("conversation_id", conv)),
    [],
  );
  assert.equal((await ok(w.c.rpc("my_status"))).unread_messages, 1);
  await ok(w.c.rpc("mark_conversation_read", { p_id: conv }));
  assert.equal((await ok(w.c.rpc("my_status"))).unread_messages, 0);

  await fails(
    ana.c.rpc("submit_review", { p_task_id: id, p_rating: 5, p_comment: "" }),
    /completados/,
  );
  await fails(
    ana.c.rpc("mark_delivered", { p_task_id: id }),
    /persona contratada/,
  );
  await ok(w.c.rpc("mark_delivered", { p_task_id: id }));
  await fails(w.c.rpc("confirm_completion", { p_task_id: id }), /7 días/);
  await ok(
    ana.c.rpc("reject_delivery", { p_task_id: id, p_reason: "Falta un paseo" }),
  );
  await ok(w.c.rpc("mark_delivered", { p_task_id: id }));
  await ok(ana.c.rpc("confirm_completion", { p_task_id: id }));
  await fails(ana.c.rpc("confirm_completion", { p_task_id: id }));
  await ok(
    ana.c.rpc("submit_review", {
      p_task_id: id,
      p_rating: 4,
      p_comment: "Muy bien",
    }),
  );
  await ok(
    w.c.rpc("submit_review", { p_task_id: id, p_rating: 5, p_comment: "" }),
  );
  await fails(
    ana.c.rpc("submit_review", { p_task_id: id, p_rating: 1, p_comment: "" }),
    /Ya calificaste/,
  );
  await fails(
    l.c.rpc("submit_review", { p_task_id: id, p_rating: 1, p_comment: "" }),
    /No encontramos/,
  );
  const prof = (await ok(anon.from("profiles").select().eq("id", w.id)))[0];
  assert.equal(prof.completed_jobs, 1);
  assert.equal(Number(prof.rating_avg), 4);
  const tx = (await ok(w.c.from("transactions").select().eq("task_id", id)))[0];
  assert.equal(tx.status, "recorded");
  assert.equal(tx.platform_amount, Math.round(tx.amount * 0.1));
  assert.equal(tx.paid_at, null);
  assert.deepEqual(
    await ok(w.c.from("task_private").select().eq("task_id", id)),
    [],
    "la dirección se oculta al completar",
  );
});

test("escrituras directas y funciones reservadas están cerradas", async () => {
  const id = await publish();
  await fails(beto.c.from("tasks").update({ status: "deleted" }).eq("id", id));
  await fails(
    ana.c.from("tasks").update({ featured_until: "2099-01-01" }).eq("id", id),
  );
  await fails(
    beto.c.from("profiles").update({ is_verified: true }).eq("id", beto.id),
  );
  await fails(
    beto.c.from("reviews").insert({
      task_id: id,
      author_id: beto.id,
      subject_id: ana.id,
      rating: 1,
    }),
  );
  await fails(
    beto.c.rpc("save_task", { ...taskArgs(), p_id: id }),
    /No encontramos/,
  );
  await fails(
    beto.c.rpc("apply_payment", {
      p_transaction_id: id,
      p_provider: "x",
      p_payment_id: "1",
      p_status: "paid",
      p_amount: 1,
    }),
  );
  await fails(
    beto.c.rpc("create_payment_intent", {
      p_user_id: beto.id,
      p_kind: "premium",
      p_task_id: null,
      p_plan_id: 1,
    }),
  );
  for (const [f, a] of [
    ["admin_stats", {}],
    ["admin_list_users", {}],
    ["admin_list_terms", {}],
    [
      "admin_update_settings",
      { p_commission_bps: 0, p_featured_price: 2990, p_featured_days: 7 },
    ],
    ["admin_grant_premium", { p_user_id: beto.id, p_days: 30 }],
    ["admin_set_suspension", { p_user_id: ana.id, p_reason: "porque sí" }],
  ]) {
    await fails(beto.c.rpc(f, a), /No autorizado/);
    await fails(anon.rpc(f, a));
  }
  assert.deepEqual(await ok(beto.c.from("admin_log").select()), []);
  await fails(anon.rpc("save_task", taskArgs()));
});

test("pausar, editar, eliminar y precio fijo", async () => {
  const args = taskArgs({ p_pricing: "fixed" });
  const id = await ok(ana.c.rpc("save_task", args));
  await fails(ana.c.rpc("save_task", args), /Ya publicaste/);
  const before = (await ok(ana.c.from("tasks").select().eq("id", id)))[0];
  await ok(ana.c.rpc("save_task", { ...args, p_id: id, p_budget: 12000 }));
  const after = (await ok(ana.c.from("tasks").select().eq("id", id)))[0];
  assert.equal(after.budget, 12000);
  assert.equal(
    after.approx_lat,
    before.approx_lat,
    "no se vuelve a sortear el punto público",
  );
  const p = await ok(
    beto.c.rpc("submit_proposal", proposal(id, { p_price: 99000 })),
  );
  assert.equal(
    (await ok(ana.c.from("proposals").select().eq("id", p)))[0].price,
    12000,
  );
  await ok(ana.c.rpc("set_task_state", { p_id: id, p_action: "pause" }));
  assert.deepEqual(await ok(anon.from("tasks").select().eq("id", id)), []);
  await fails(caro.c.rpc("submit_proposal", proposal(id)), /ya no recibe/);
  await ok(ana.c.rpc("set_task_state", { p_id: id, p_action: "resume" }));
  await ok(ana.c.rpc("set_task_state", { p_id: id, p_action: "delete" }));
  await fails(ana.c.rpc("accept_proposal", { p_id: p }), /cerrada/);
});

test("cancelar una contratación devuelve la tarea y las propuestas", async () => {
  const id = await publish();
  const pb = await ok(beto.c.rpc("submit_proposal", proposal(id)));
  const pc = await ok(caro.c.rpc("submit_proposal", proposal(id)));
  await ok(ana.c.rpc("accept_proposal", { p_id: pb }));
  await ok(
    beto.c.rpc("release_assignment", { p_task_id: id, p_reason: "Me enfermé" }),
  );
  assert.deepEqual(
    await ok(beto.c.from("task_private").select().eq("task_id", id)),
    [],
  );
  await ok(ana.c.rpc("accept_proposal", { p_id: pc }));
  assert.equal(
    (await ok(ana.c.from("tasks").select().eq("id", id)))[0].assigned_worker_id,
    caro.id,
  );
  // Con un trabajo en curso no se puede bloquear a la otra parte.
  await fails(
    ana.c.rpc("set_block", { p_user_id: caro.id, p_blocked: true }),
    /en curso/,
  );
  await ok(
    ana.c.rpc("release_assignment", {
      p_task_id: id,
      p_reason: "Ya no lo necesito",
    }),
  );
});

test("búsqueda y filtros", async () => {
  const k = `Zanahoria${Date.now()}`;
  const id = await publish(ana, {
    p_title: `Comprar ${k} fresca`,
    p_budget: 5000,
  });
  const find = async (o) =>
    (await ok(anon.rpc("search_tasks", { p_q: k, ...o }))).some(
      (t) => t.id === id,
    );
  assert.ok(await find({}));
  assert.ok(await find({ p_q: k.slice(0, 15).toUpperCase() }));
  assert.ok(
    await find({
      p_category_id: catId,
      p_city_id: cityId,
      p_min: 4000,
      p_max: 6000,
      p_modality: "onsite",
    }),
  );
  assert.ok(!(await find({ p_min: 6000 })));
  assert.ok(!(await find({ p_modality: "remote" })));
  assert.ok(!(await find({ p_category_id: catId + 1 })));
  assert.ok(await find({ p_lat: -39.28, p_lng: -72.22, p_radius_km: 3 }));
  assert.ok(!(await find({ p_lat: -38.73, p_lng: -72.59, p_radius_km: 20 })));
  assert.ok(!(await find({ p_from: "2099-01-01" })));
  assert.deepEqual(await ok(anon.rpc("search_tasks", { p_q: "100%_\\" })), []);
});

// La primera prueba deja completado su trabajo, así que aquí no hay contratos vigentes.
test("moderación, bloqueos y suspensión", async () => {
  await fails(
    ana.c.rpc(
      "save_task",
      taskArgs({ p_title: "Conseguir cocaína para fiesta" }),
    ),
    /drogas/,
  );
  const id = await publish(ana, {
    p_title: `Reparar el calefont ${Date.now()}`,
  });
  assert.equal(
    (await ok(ana.c.from("tasks").select().eq("id", id)))[0].status,
    "in_review",
  );
  assert.deepEqual(await ok(beto.c.from("tasks").select().eq("id", id)), []);
  await fails(ana.c.rpc("set_task_state", { p_id: id, p_action: "resume" }));

  sql(`insert into private.admins(user_id) values ('${eva.id}')`);
  await ok(
    eva.c.rpc("admin_moderate_task", {
      p_task_id: id,
      p_action: "approve",
      p_note: null,
    }),
  );
  assert.equal(
    (await ok(beto.c.from("tasks").select().eq("id", id))).length,
    1,
  );
  await ok(
    beto.c.rpc("submit_report", {
      p_task_id: id,
      p_user_id: null,
      p_reason: "dangerous",
      p_details: "",
    }),
  );
  const rep = (await ok(eva.c.from("reports").select().eq("task_id", id)))[0];
  assert.deepEqual(
    await ok(ana.c.from("reports").select().eq("id", rep.id)),
    [],
    "la persona denunciada no ve la denuncia",
  );
  await ok(
    eva.c.rpc("admin_resolve_report", {
      p_id: rep.id,
      p_status: "resolved",
      p_note: "Revisada",
    }),
  );

  await ok(ana.c.rpc("set_block", { p_user_id: caro.id, p_blocked: true }));
  assert.deepEqual(await ok(caro.c.from("tasks").select().eq("id", id)), []);
  await fails(caro.c.rpc("submit_proposal", proposal(id)));
  await ok(ana.c.rpc("set_block", { p_user_id: caro.id, p_blocked: false }));

  await ok(
    eva.c.rpc("admin_set_suspension", {
      p_user_id: ana.id,
      p_reason: "Prueba de suspensión",
    }),
  );
  assert.deepEqual(await ok(anon.from("tasks").select().eq("id", id)), []);
  await fails(ana.c.rpc("save_task", taskArgs()), /suspendida/);
  await ok(
    eva.c.rpc("admin_set_suspension", { p_user_id: ana.id, p_reason: null }),
  );
  await fails(
    eva.c.rpc("admin_set_suspension", {
      p_user_id: eva.id,
      p_reason: "autosuspensión",
    }),
    /administradora/,
  );
  assert.equal(
    (await ok(eva.c.rpc("admin_list_users", { p_q: ana.email })))[0].email,
    ana.email,
  );
  await ok(eva.c.rpc("admin_stats"));
});

test("pagos: solo aplica montos exactos, una vez, y revierte reembolsos", async () => {
  const u = await person("Paga Prueba");
  const intent = async () =>
    (
      await ok(
        service.rpc("create_payment_intent", {
          p_user_id: u.id,
          p_kind: "premium",
          p_task_id: null,
          p_plan_id: 1,
        }),
      )
    )[0];
  const apply = (i, id, s, a) =>
    ok(
      service.rpc("apply_payment", {
        p_transaction_id: i.transaction_id,
        p_provider: "mercadopago",
        p_payment_id: id,
        p_status: s,
        p_amount: a,
      }),
    );
  const premium = async () =>
    (await ok(anon.from("profiles").select("premium_until").eq("id", u.id)))[0]
      .premium_until;
  const i = await intent();
  const pid = `mp-${Date.now()}`;
  await fails(u.c.rpc("my_worker_stats"), /Premium/);
  assert.equal(await apply(i, pid, "paid", 1), "amount_mismatch");
  assert.equal(await premium(), null);
  assert.equal(await apply(i, pid, "failed", i.amount), "applied");
  assert.equal(await apply(i, pid, "paid", i.amount), "applied");
  const first = await premium();
  assert.ok(first);
  assert.equal(await apply(i, pid, "paid", i.amount), "already_applied");
  assert.equal(await premium(), first);
  await ok(u.c.rpc("my_worker_stats"));
  await apply(i, pid, "refunded", i.amount);
  assert.ok(new Date(await premium()) <= new Date(Date.now() + 5000));
});

test("verificación de identidad: archivos privados y aprobación por administrador", async () => {
  const u = await person("Vera Prueba");
  const img = new Blob([new Uint8Array([255, 216, 255, 224])], {
    type: "image/jpeg",
  });
  await fails(
    u.c.rpc("submit_verification", {
      p_front: `${u.id}/a.jpg`,
      p_selfie: `${u.id}/b.jpg`,
    }),
    /Sube ambas/,
  );
  await fails(u.c.storage.from("verification").upload(`${beto.id}/a.jpg`, img));
  for (const f of ["a", "b"])
    await ok(u.c.storage.from("verification").upload(`${u.id}/${f}.jpg`, img));
  assert.ok(
    (await beto.c.storage.from("verification").download(`${u.id}/a.jpg`)).error,
  );
  await ok(
    u.c.rpc("submit_verification", {
      p_front: `${u.id}/a.jpg`,
      p_selfie: `${u.id}/b.jpg`,
    }),
  );
  const v = (
    await ok(eva.c.from("verification_requests").select().eq("user_id", u.id))
  )[0];
  await ok(
    eva.c.storage.from("verification").createSignedUrl(v.id_front_path, 60),
  );
  await ok(
    eva.c.rpc("admin_review_verification", {
      p_id: v.id,
      p_approve: true,
      p_note: "",
    }),
  );
  assert.equal(
    (await ok(anon.from("profiles").select().eq("id", u.id)))[0].is_verified,
    true,
  );
  await ok(
    u.c.rpc("update_profile", {
      p_full_name: "Otro Nombre",
      p_city_id: cityId,
      p_bio: "",
      p_services: [catId],
      p_avatar_path: null,
    }),
  );
  assert.equal(
    (await ok(anon.from("profiles").select().eq("id", u.id)))[0].is_verified,
    false,
  );
  assert.ok(
    (
      await ok(
        anon.rpc("list_workers", { p_category_id: catId, p_q: "otro nombre" }),
      )
    ).some((w) => w.id === u.id),
  );
  await ok(u.c.rpc("delete_my_account"));
  assert.equal(
    (await ok(anon.from("profiles").select().eq("id", u.id)))[0].full_name,
    "Cuenta eliminada",
  );
  assert.ok((await service.auth.admin.getUserById(u.id)).error);
});

test("mensajes en tiempo real solo para participantes", async () => {
  const id = await publish();
  const p = await ok(beto.c.rpc("submit_proposal", proposal(id)));
  const conv = await ok(ana.c.rpc("open_conversation", { p_proposal_id: p }));
  const got = [],
    leaked = [];
  const listen = (who, arr) =>
    new Promise((res, rej) => {
      who.c
        .channel(`c-${who.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${conv}`,
          },
          (e) => arr.push(e.new),
        )
        .subscribe((s, e) =>
          s === "SUBSCRIBED" ? res() : s === "CHANNEL_ERROR" ? rej(e) : null,
        );
    });
  await Promise.all([listen(beto, got), listen(caro, leaked)]);
  for (let i = 0; i < 15 && !got.length; i++) {
    await ok(
      ana.c.rpc("send_message", {
        p_conversation_id: conv,
        p_body: `Hola ${i}`,
      }),
    );
    await new Promise((r) => setTimeout(r, 1000));
  }
  assert.ok(got.length > 0);
  assert.equal(leaked.length, 0);
  await Promise.all([ana, beto, caro].map((x) => x.c.removeAllChannels()));
});
