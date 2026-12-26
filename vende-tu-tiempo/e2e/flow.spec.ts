import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test, type Browser, type Page } from "@playwright/test";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
if (!env.LOCAL_DB_URL?.includes("127.0.0.1"))
  throw new Error("Solo contra Supabase local.");
const sql = (q: string) =>
  execFileSync("psql", [env.LOCAL_DB_URL, "-qtAc", q], {
    encoding: "utf8",
  }).trim();
const run = Date.now();
const PASS = "clave-segura-1";
const photo = "e2e/foto.jpg";

async function mailLink(to: string) {
  for (let i = 0; i < 40; i++) {
    const list = (await (
      await fetch(
        `http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`,
      )
    ).json()) as { messages: { ID: string }[] };
    if (list.messages[0]) {
      const m = (await (
        await fetch(
          `http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`,
        )
      ).json()) as { HTML: string };
      await fetch("http://127.0.0.1:54324/api/v1/messages", {
        method: "DELETE",
        body: JSON.stringify({ IDs: [list.messages[0].ID] }),
      });
      return m.HTML.match(/href="([^"]+auth\/callback[^"]+)"/)![1].replaceAll(
        "&amp;",
        "&",
      );
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`sin correo para ${to}`);
}
async function join(browser: Browser, name: string, mobile = false) {
  const ctx = await browser.newContext({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1280, height: 900 },
  });
  const page = await ctx.newPage();
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      !/tile|ERR_|Failed to load resource/.test(m.text())
    )
      problems.push(m.text());
  });
  const email = `${name.split(" ")[0].toLowerCase()}-${run}@example.com`;
  await page.goto("/registro");
  await page.getByLabel("Nombre y apellido").fill(name);
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASS);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Te enviamos un correo")).toBeVisible();
  await page.goto(await mailLink(email));
  await expect(
    page.getByRole("heading", { name: `Hola, ${name.split(" ")[0]}` }),
  ).toBeVisible();
  return { page, email, problems };
}
const date = () => new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
async function publish(page: Page, title: string) {
  await page.goto("/");
  await page.getByLabel("¿Qué necesitas que hagan por ti?").fill(title);
  await page.getByRole("button", { name: "Publicar una tarea" }).click();
  await expect(page.getByLabel("Título")).toHaveValue(title);
  await page
    .getByLabel("Descripción")
    .fill(
      "Necesito ayuda por una hora. Tengo todos los materiales listos en la casa.",
    );
  await page.getByLabel("Categoría").selectOption({ label: "Mascotas" });
  await page.locator('input[type="file"]').setInputFiles(photo);
  await expect(page.getByAltText("Fotografía subida")).toBeVisible();
  await page.getByLabel("Fecha en que lo necesitas").fill(date());
  await page.getByLabel("Sector o barrio").fill("Centro");
  await page.getByLabel("Dirección exacta").fill("Pasaje Privado 742");
  await page.getByLabel("Elige el lugar en el mapa").click();
  await expect(page.getByText("Punto marcado")).toBeVisible();
  await page.getByLabel("Presupuesto estimado").fill("15000");
  await expect(page.getByLabel("Presupuesto estimado")).toHaveValue("15.000");
  await page.getByLabel("La persona entrará a mi casa").check();
  await page.getByLabel(/Confirmo que la tarea es legal/).check();
  await page
    .getByRole("button", { name: "Publicar tarea", exact: true })
    .click();
  await expect(page.getByText("Tu tarea ya está publicada")).toBeVisible();
  return new URL(page.url()).pathname;
}

test("de publicar a calificar, con dos personas y chat en vivo", async ({
  browser,
}) => {
  const [c, w] = await Promise.all([
    join(browser, "Clara Cliente"),
    join(browser, "Tomas Trabajador", true),
  ]);
  const title = `Pasear a mi perro ${run}`;
  const path = await publish(c.page, title);

  // Perfil con servicios y búsqueda real.
  await w.page.goto("/perfil");
  await w.page.getByLabel("Sobre ti").fill("Paseo perros todas las tardes.");
  await w.page.getByText("Mascotas").click();
  await w.page.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(w.page.getByText("Guardamos tu perfil")).toBeVisible();
  await w.page.goto("/explorar");
  await w.page.getByLabel("Buscar tareas").fill(String(run));
  await w.page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(w.page.getByText("1 tarea disponible")).toBeVisible();
  await w.page.getByRole("link", { name: "Mapa" }).click();
  await w.page.locator(".price-pin").click();
  await w.page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(w.page.getByRole("heading", { name: title })).toBeVisible();
  expect(await w.page.content()).not.toContain("Pasaje Privado");

  // Un error no debe borrar lo escrito.
  await w.page.getByLabel("Tu precio").fill("500");
  await w.page
    .getByLabel("Mensaje para el cliente")
    .fill("Tengo experiencia con perros grandes.");
  await w.page.getByLabel("Tu disponibilidad").fill("Sábado desde las 10");
  await w.page.getByRole("button", { name: "Enviar propuesta" }).click();
  await expect(w.page.getByText("Tu precio debe estar entre")).toBeVisible();
  await expect(w.page.getByLabel("Mensaje para el cliente")).toHaveValue(
    /experiencia/,
  );
  await w.page.getByLabel("Tu precio").fill("14000");
  await w.page.getByRole("button", { name: "Enviar propuesta" }).click();
  await expect(w.page.getByText("Esperando respuesta")).toBeVisible();

  // Al cliente le llega el aviso sin recargar.
  await expect(c.page.getByText("Recibiste una propuesta")).toBeVisible();
  await c.page.goto(path);
  await c.page.getByRole("button", { name: "Contratar", exact: true }).click();
  await c.page.getByRole("button", { name: "Sí, contratar" }).click();
  await expect(c.page.getByText("Persona contratada")).toBeVisible();

  await w.page.goto(path);
  await expect(w.page.getByText("Pasaje Privado 742")).toBeVisible();
  await Promise.all(
    [c, w].map(({ page }) =>
      page.getByRole("link", { name: "Abrir chat" }).click(),
    ),
  );
  await Promise.all(
    [c, w].map(({ page }) =>
      expect(page.getByLabel("Escribe un mensaje")).toBeVisible(),
    ),
  );
  await c.page.waitForTimeout(1500);
  await c.page
    .getByLabel("Escribe un mensaje")
    .fill("Hola, ¿llegas a las diez?");
  await c.page.keyboard.press("Enter");
  await expect(
    w.page.getByRole("log").getByText("¿llegas a las diez?"),
  ).toBeVisible();
  await w.page.getByLabel("Escribe un mensaje").fill("Sí, ahí estaré");
  await w.page.getByRole("button", { name: "Enviar" }).click();
  await expect(c.page.getByRole("log").getByText("Sí, ahí estaré")).toHaveCount(
    1,
  );

  await w.page.goto(path);
  await w.page.getByRole("button", { name: "Marcar como terminado" }).click();
  await w.page.getByRole("button", { name: "Sí, terminé" }).click();
  await expect(
    w.page.getByText("Esperando que el cliente confirme"),
  ).toBeVisible();
  await c.page.goto(path);
  await c.page
    .getByRole("button", { name: "Confirmar trabajo terminado" })
    .click();
  await c.page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await c.page.getByText("5 estrellas").locator("..").click();
  await c.page.getByLabel("Tu opinión").fill("Puntual y muy amable.");
  await c.page.getByRole("button", { name: "Publicar opinión" }).click();
  await expect(c.page.getByText("Ya dejaste tu opinión")).toBeVisible();
  await w.page.goto("/panel?tab=ingresos");
  await expect(w.page.getByText("$14.000").first()).toBeVisible();
  await expect(
    w.page.getByText("Registrada, sin cobro", { exact: true }),
  ).toBeVisible();
  await c.page.getByRole("link", { name: "Tomas Trabajador" }).click();
  await expect(c.page.getByText("Puntual y muy amable.")).toBeVisible();
  expect([...c.problems, ...w.problems]).toEqual([]);
});

test("pausar, editar, denunciar, bloquear y administrar", async ({
  browser,
}) => {
  const [a, b] = await Promise.all([
    join(browser, "Alicia Autora"),
    join(browser, "Beto Admin"),
  ]);
  const path = await publish(a.page, `Cuidar mi gato ${run}`);
  await a.page.getByRole("button", { name: "Pausar publicación" }).click();
  await expect(a.page.getByText("En pausa", { exact: true })).toBeVisible();
  expect((await b.page.goto(path))!.status()).toBe(404);
  await a.page.getByRole("button", { name: "Reactivar publicación" }).click();
  await expect(a.page.getByText("Disponible", { exact: true })).toBeVisible();
  await a.page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(a.page.getByAltText("Fotografía subida")).toBeVisible();
  await a.page
    .getByLabel("Descripción")
    .fill("Cuidar a mi gato durante el fin de semana, con comida incluida.");
  await a.page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(a.page.getByText("durante el fin de semana")).toBeVisible();

  // Sin rol de administrador, ninguna ruta existe.
  for (const r of ["", "/usuarios", "/ajustes", "/verificaciones"])
    expect((await b.page.goto(`/admin${r}`))!.status()).toBe(404);
  await b.page.goto(path);
  await b.page.getByRole("button", { name: "Denunciar" }).click();
  await b.page
    .getByRole("dialog")
    .getByLabel("Motivo")
    .selectOption({ label: "Parece una estafa" });
  await b.page.getByRole("button", { name: "Enviar denuncia" }).click();
  await expect(b.page.getByRole("dialog")).toBeHidden();

  sql(
    `insert into private.admins select id from auth.users where email='${b.email}'`,
  );
  await b.page.goto("/admin/denuncias");
  await b.page
    .getByRole("listitem")
    .filter({ hasText: `Cuidar mi gato ${run}` })
    .getByRole("button", { name: "Resolver" })
    .click();
  await b.page
    .getByRole("dialog")
    .getByLabel("Nota interna")
    .fill("Sin problemas");
  await b.page
    .getByRole("dialog")
    .getByRole("button", { name: "Resolver" })
    .click();
  await expect(b.page.getByText(`Cuidar mi gato ${run}`)).toBeHidden();
  for (const r of [
    "",
    "/usuarios",
    "/tareas",
    "/verificaciones",
    "/moderacion",
    "/categorias",
    "/comunas",
    "/transacciones",
    "/ajustes",
    "/registro",
  ]) {
    expect((await b.page.goto(`/admin${r}`))!.status()).toBe(200);
    await expect(b.page.locator("h1").first()).toBeVisible();
  }

  await b.page.goto("/admin/ajustes");
  await b.page.getByLabel("Comisión por trabajo").fill("12,5");
  await b.page.getByRole("button", { name: "Guardar ajustes" }).click();
  await expect(b.page.getByText("Ajustes guardados")).toBeVisible();
  expect(sql("select commission_bps from public.platform_settings")).toBe(
    "1250",
  );
  sql("update public.platform_settings set commission_bps = 1000");

  await b.page.goto(`/admin/usuarios?q=${a.email}`);
  await b.page.getByRole("button", { name: "Suspender" }).click();
  await b.page
    .getByRole("dialog")
    .getByLabel("Motivo")
    .fill("Prueba automatizada");
  await b.page
    .getByRole("dialog")
    .getByRole("button", { name: "Suspender" })
    .click();
  await expect(
    b.page.getByText("Suspendida: Prueba automatizada"),
  ).toBeVisible();
  await a.page.goto("/panel");
  await expect(a.page.getByText("Tu cuenta está suspendida")).toBeVisible();
  await b.page.getByRole("button", { name: "Reactivar" }).click();
  await b.page
    .getByRole("dialog")
    .getByRole("button", { name: "Reactivar" })
    .click();
  await expect(b.page.getByRole("button", { name: "Suspender" })).toBeVisible();

  await a.page.goto(path);
  await a.page.getByRole("button", { name: "Eliminar" }).click();
  await a.page
    .getByRole("dialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(a.page).toHaveURL(/tab=publicadas/);
  expect([...a.problems, ...b.problems]).toEqual([]);
});

test("recuperar contraseña, verificar identidad y eliminar cuenta", async ({
  browser,
}) => {
  const u = await join(browser, "Rita Recupera", true);
  await u.page.goto("/verificacion");
  for (const i of [0, 1]) {
    await u.page.locator('input[type="file"]').last().setInputFiles(photo);
    await expect(u.page.getByAltText("Fotografía subida")).toHaveCount(i + 1);
  }
  await u.page.getByRole("checkbox").check();
  await u.page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(u.page.getByText("Tu solicitud está en revisión")).toBeVisible();

  await u.page.goto("/perfil");
  await u.page
    .locator("#contenido")
    .getByRole("button", { name: "Cerrar sesión" })
    .click();
  await expect(
    u.page.getByRole("link", { name: "Ingresar" }).first(),
  ).toBeVisible();
  await u.page.goto("/panel");
  await expect(u.page).toHaveURL(/\/ingresar\?next=/);
  await u.page.getByRole("link", { name: "Olvidé mi contraseña" }).click();
  await expect(
    u.page.getByRole("heading", { name: "Recupera tu contraseña" }),
  ).toBeVisible();
  await u.page.getByLabel("Correo electrónico").fill(u.email);
  await u.page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(u.page.getByText("te enviamos un enlace")).toBeVisible();
  await u.page.goto(await mailLink(u.email));
  await u.page.getByLabel("Contraseña nueva").fill("otra-clave-2");
  await u.page.getByLabel("Repite la contraseña").fill("otra-clave-2");
  await u.page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(
    u.page.getByRole("heading", { name: "Hola, Rita" }),
  ).toBeVisible();

  const uid = sql(`select id from auth.users where email='${u.email}'`);
  const files = () =>
    sql(`select count(*) from storage.objects where name like '${uid}/%'`);
  expect(files()).toBe("2");
  await u.page.goto("/perfil");
  await u.page.getByRole("button", { name: "Eliminar cuenta" }).click();
  await u.page.getByLabel("Escribe ELIMINAR").fill("eliminar");
  await u.page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  await expect(u.page.getByText("Tu cuenta fue eliminada")).toBeVisible();
  expect(sql(`select count(*) from auth.users where email='${u.email}'`)).toBe(
    "0",
  );
  expect(files()).toBe("0");
  await u.page.goto("/ingresar");
  await u.page.getByLabel("Correo electrónico").fill(u.email);
  await u.page.getByLabel("Contraseña", { exact: true }).fill("otra-clave-2");
  await u.page.getByRole("button", { name: "Ingresar" }).click();
  await expect(u.page.getByText("no coinciden")).toBeVisible();
  expect(u.problems).toEqual([]);
});

test("páginas públicas, redirecciones y pagos sin configurar", async ({
  page,
  request,
}) => {
  for (const p of [
    "/",
    "/explorar",
    "/explorar?vista=mapa&km=10&min=abc&pagina=-3&ciudad=x",
    "/trabajadores",
    "/premium",
    "/seguridad",
    "/terminos",
    "/privacidad",
    "/categoria/mascotas",
    "/registro",
    "/ingresar",
    "/sitemap.xml",
  ])
    expect((await page.goto(p))!.status(), p).toBe(200);
  for (const p of ["/tareas/no-existe", "/u/123", "/categoria/nada"])
    expect((await page.goto(p))!.status(), p).toBe(404);
  await page.goto("/ingresar?next=//evil.example");
  await expect(page.locator('input[name="next"]')).toHaveValue("/panel");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/ingresar/);
  expect(
    (
      await request.post("/api/payments/checkout", {
        data: { kind: "premium", planId: 1 },
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await request.post("/api/payments/webhook?data.id=1&type=payment")
    ).status(),
  ).toBe(503);
});
