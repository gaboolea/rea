import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(url ?? ""))
  throw new Error(
    "Estas pruebas crean y borran datos: solo se ejecutan contra Supabase local.",
  );
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const newClient = () =>
  createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, opts);
export const service = createClient(url, process.env.SUPABASE_SECRET_KEY, opts);
export const anon = newClient();
export const sql = (q) =>
  execFileSync(
    "psql",
    [process.env.LOCAL_DB_URL, "-v", "ON_ERROR_STOP=1", "-qtAc", q],
    { encoding: "utf8" },
  ).trim();

let n = 0;
export async function person(name) {
  const email = `test-${Date.now()}-${n++}@example.com`;
  const { data, error } = await service.auth.admin.createUser({
    email,
    password: "clave-segura-1",
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  assert.ifError(error);
  const c = newClient();
  assert.ifError(
    (await c.auth.signInWithPassword({ email, password: "clave-segura-1" }))
      .error,
  );
  return { id: data.user.id, email, c };
}
export async function ok(p) {
  const { data, error } = await p;
  assert.equal(error, null, error?.message);
  return data;
}
export async function fails(p, re) {
  const { error } = await p;
  assert.ok(error, "se esperaba un error");
  if (re) assert.match(error.message, re);
  return error;
}

export const cityId = Number(
  sql("select id from public.cities where slug='villarrica'"),
);
export const catId = Number(
  sql("select id from public.categories where slug='mascotas'"),
);
const day = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
export const taskArgs = (o = {}) => ({
  p_id: null,
  p_title: `Pasear a mi perro ${Math.random().toString(36).slice(2, 8)}`,
  p_description: "Un paseo tranquilo de una hora por la costanera.",
  p_category_id: catId,
  p_city_id: cityId,
  p_sector: "Centro",
  p_address: "Calle Secreta 123",
  p_lat: -39.285,
  p_lng: -72.225,
  p_needed_on: day(3),
  p_budget: 10000,
  p_pricing: "open",
  p_modality: "onsite",
  p_home_access: false,
  p_people_transport: false,
  p_money: false,
  p_photos: [],
  ...o,
});
export const proposal = (task, o = {}) => ({
  p_task_id: task,
  p_price: 9000,
  p_message: "Tengo experiencia con perros grandes.",
  p_availability: "Tardes",
  ...o,
});
