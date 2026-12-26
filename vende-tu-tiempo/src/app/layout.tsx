import { TriangleAlert } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";
import { signOut } from "@/actions/auth";
import { Badge, BellLink, LiveProvider } from "@/components/live";
import { BottomNav, Menu, NavLink } from "@/components/nav";
import { Avatar, Logo } from "@/components/ui";
import { getViewer } from "@/lib/supabase/server";
import { site } from "@/lib/site";

const description =
  "Publica lo que necesitas o gana dinero ayudando a personas de Villarrica con tareas cotidianas.";
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}: convierte tu tiempo libre en dinero`,
    template: `%s · ${site.name}`,
  },
  description,
  openGraph: {
    siteName: site.name,
    locale: "es_CL",
    type: "website",
    description,
  },
};
export const viewport: Viewport = {
  themeColor: "#071a2e",
  viewportFit: "cover",
};

export default async function Layout({ children }: { children: ReactNode }) {
  const v = await getViewer();
  const item = "block rounded-lg px-3 py-2.5 font-medium hover:bg-ground";
  return (
    <html lang="es-CL">
      <body className="flex min-h-dvh flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        <a
          href="#contenido"
          className="btn btn-primary sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Saltar al contenido
        </a>
        <LiveProvider
          userId={v?.id ?? null}
          initial={{
            messages: v?.status.unread_messages ?? 0,
            notifications: v?.status.unread_notifications ?? 0,
          }}
        >
          <header className="sticky top-0 z-30 border-b border-line bg-white">
            <div className="wrap flex h-16 items-center gap-2">
              <Link
                href="/"
                aria-label="Vende Tu Tiempo, inicio"
                className="mr-auto flex rounded-lg md:mr-4"
              >
                <Logo />
              </Link>
              <nav
                aria-label="Principal"
                className="mr-auto hidden items-center md:flex"
              >
                <span className="hidden lg:block">
                  <NavLink href="/">Inicio</NavLink>
                </span>
                <NavLink href="/explorar">Explorar tareas</NavLink>
                <NavLink href="/mensajes">
                  Mensajes <Badge kind="messages" />
                </NavLink>
                <span className="hidden lg:block">
                  <NavLink href="/perfil">Mi perfil</NavLink>
                </span>
              </nav>
              <Link
                href="/publicar"
                className="btn btn-primary btn-sm hidden md:inline-flex"
              >
                Publicar tarea
              </Link>
              {v ? (
                <>
                  <BellLink />
                  <Menu
                    label="Menú de tu cuenta"
                    trigger={
                      <Avatar
                        name={v.profile.full_name}
                        path={v.profile.avatar_path}
                        size={36}
                      />
                    }
                  >
                    <p className="truncate px-3 pt-2 pb-1 font-semibold">
                      {v.profile.full_name}
                    </p>
                    <Link href="/panel" className={item}>
                      Mi panel
                    </Link>
                    <Link href="/perfil" className={item}>
                      Editar perfil
                    </Link>
                    <Link href="/trabajadores" className={item}>
                      Encontrar personas
                    </Link>
                    <Link href="/premium" className={item}>
                      Premium
                    </Link>
                    {v.status.is_admin && (
                      <Link href="/admin" className={item}>
                        Administración
                      </Link>
                    )}
                    <form
                      action={signOut}
                      className="mt-1 border-t border-line pt-1"
                    >
                      <button
                        className={`${item} w-full text-left text-danger`}
                      >
                        Cerrar sesión
                      </button>
                    </form>
                  </Menu>
                </>
              ) : (
                <Link href="/ingresar" className="btn btn-ghost btn-sm">
                  Ingresar
                </Link>
              )}
            </div>
          </header>
          {v?.status.suspended_reason && (
            <div role="alert" className="bg-danger-soft text-danger">
              <p className="wrap flex gap-2 py-3">
                <TriangleAlert
                  size={20}
                  className="mt-0.5 shrink-0"
                  aria-hidden
                />{" "}
                <span>
                  <b>Tu cuenta está suspendida.</b> Motivo:{" "}
                  {v.status.suspended_reason}
                  {site.contactEmail &&
                    ` Si crees que es un error, escribe a ${site.contactEmail}.`}
                </span>
              </p>
            </div>
          )}
          <main id="contenido" className="flex-1">
            {children}
          </main>
          <footer className="on-dark mt-20 bg-deep text-haze">
            <div className="wrap flex flex-col gap-8 py-12 md:flex-row md:justify-between">
              <div className="max-w-sm">
                <span className="text-white">
                  <Logo dark />
                </span>
                <p className="mt-4">
                  Una persona publica lo que necesita. Otra ofrece su tiempo
                  para hacerlo.
                </p>
              </div>
              <nav
                aria-label="Pie de página"
                className="grid grid-cols-2 gap-x-12 gap-y-1 [&_a]:py-1.5 [&_a:hover]:text-white"
              >
                <Link href="/explorar">Encontrar tareas</Link>
                <Link href="/seguridad">Seguridad y reglas</Link>
                <Link href="/publicar">Publicar una tarea</Link>
                <Link href="/terminos">Términos y condiciones</Link>
                <Link href="/trabajadores">Encontrar personas</Link>
                <Link href="/privacidad">Política de privacidad</Link>
                <Link href="/premium">Premium</Link>
                {site.contactEmail && (
                  <a href={`mailto:${site.contactEmail}`}>Contacto</a>
                )}
              </nav>
            </div>
          </footer>
          <BottomNav />
        </LiveProvider>
      </body>
    </html>
  );
}
