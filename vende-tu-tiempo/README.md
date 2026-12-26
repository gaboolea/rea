# Vende Tu Tiempo

Marketplace de tareas cotidianas. Una persona publica lo que necesita, otra ofrece su tiempo para hacerlo.
Parte en Villarrica y se expande activando comunas desde el panel administrador.

Next.js 16 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, Realtime) · Leaflet.

Este proyecto es independiente del resto del repositorio: no comparte código ni dependencias con REA.

## Ejecutar en tu computador

Necesitas Node.js 22 o superior y Docker.

```bash
npm install
npm run db:start            # Supabase local, con esquema y catálogo
cp .env.example .env.local  # completa las claves que muestra `npx supabase status`
npm run dev                 # http://localhost:3000
```

Los correos de registro no salen a internet: ábrelos en http://127.0.0.1:54324.

## Publicar en producción

1. **Supabase.** Crea un proyecto en supabase.com y aplica las migraciones:
   `npx supabase login`, `npx supabase link --project-ref TU_REF`, `npx supabase db push`.
2. **Auth.** En Authentication:
   - URL Configuration: Site URL `https://tudominio.cl` y Redirect URL `https://tudominio.cl/**`.
   - Email Templates: copia `supabase/templates/confirmation.html` y `recovery.html`.
   - Email: confirmación obligatoria, contraseña de 8 caracteres o más y protección contra contraseñas filtradas.
   - SMTP: configura uno propio (Resend, Brevo, etc.). El de Supabase es solo para pruebas y limita los envíos.
3. **Hosting.** En Vercel u otro, con directorio raíz `vende-tu-tiempo`, define las variables de `.env.example`.
   Las `NEXT_PUBLIC_*` se fijan al compilar: si las cambias, vuelve a desplegar.
4. **Primer administrador.** Regístrate en el sitio y luego ejecuta en el SQL Editor:
   ```sql
   insert into private.admins (user_id) select id from auth.users where email = 'tu@correo.cl';
   ```
   No existe forma de obtener este rol desde la aplicación.
5. **Mapa.** OpenStreetMap sirve para partir con poco tráfico. Al crecer, contrata un proveedor de teselas y usa `NEXT_PUBLIC_MAP_TILES_URL`.

## Mercado Pago

Mientras falten credenciales, la app no ofrece ningún cobro y la API responde 503. Para activar **destacados** y **Premium**:

1. Crea una aplicación con Checkout Pro en Mercado Pago Developers (Chile).
2. Define `MERCADOPAGO_ACCESS_TOKEN` y `SUPABASE_SECRET_KEY`.
3. Crea un webhook de tipo “Pagos” hacia `https://tudominio.cl/api/payments/webhook` y guarda su clave en `MERCADOPAGO_WEBHOOK_SECRET`.
4. Prueba con credenciales de prueba antes de usar las reales: un pago aprobado, uno rechazado y un reembolso.

El beneficio se activa solo desde el webhook, tras validar la firma, consultar el pago a la API y comprobar el monto exacto.

**La comisión por trabajo todavía no se cobra.** Se calcula y registra al completar cada trabajo (estado `recorded`),
con la tasa vigente al contratar. Cobrarla exige retener el pago del cliente y repartirlo (Split de pagos de
Mercado Pago, donde cada trabajador vincula su cuenta), además de definir boletas, reembolsos y disputas.

## Arquitectura

- `supabase/migrations`: esquema, RLS y reglas del negocio. El navegador nunca escribe en las tablas: cada cambio de estado
  pasa por una función que valida identidad, permisos, estado y límites. La interfaz es solo una comodidad.
- `src/proxy.ts` renueva la sesión y pide ingresar. `src/app/admin/layout.tsx` oculta el panel, y cada función `admin_*` vuelve a validar el rol.
- `src/actions`: acciones de servidor. `src/lib/payments`: contrato de pasarela y su implementación.
- La dirección exacta vive en `task_private`. Al público solo llega un punto desplazado al azar entre 200 y 450 m.
- Tras cambiar el esquema ejecuta `npm run db:types`.

| Estado de la tarea | Pasa a                                                                      |
| ------------------ | --------------------------------------------------------------------------- |
| `in_review`        | `open` si un administrador la aprueba                                       |
| `open` / `paused`  | `assigned` al aceptar una propuesta                                         |
| `assigned`         | `delivered` (trabajador), o `paused` si alguien cancela                     |
| `delivered`        | `completed` (cliente, o trabajador tras 7 días), o `assigned` si falta algo |

## Pruebas

Se ejecutan solo contra Supabase local, porque crean y borran datos.

```bash
npm run typecheck
npm run test:db                  # permisos, contratación simultánea, pagos, búsqueda, tiempo real
npm run build && npm run test:e2e   # recorridos completos en navegador (requiere `psql`)
```

## Antes de lanzar

- Haz revisar los Términos y la Política de privacidad por un abogado, y completa `NEXT_PUBLIC_LEGAL_NAME` y `NEXT_PUBLIC_CONTACT_EMAIL`.
- Define quién revisa a diario denuncias, publicaciones en espera y verificaciones de identidad.
