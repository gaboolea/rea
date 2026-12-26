import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const needsSession =
  /^\/(panel|publicar|mensajes|perfil|notificaciones|verificacion|admin|tareas\/[^/]+\/editar)(\/|$)/;

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items, headers) => {
          for (const { name, value } of items) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of items)
            response.cookies.set(name, value, options);
          for (const [k, v] of Object.entries(headers ?? {}))
            response.headers.set(k, v);
        },
      },
    },
  );
  const { data } = await supabase.auth.getClaims();
  const { pathname, search } = request.nextUrl;
  if (!data?.claims && needsSession.test(pathname)) {
    const url = new URL("/ingresar", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/|api/payments/webhook|.*\\.(?:svg|png|ico|jpg|webp|webmanifest)$).*)",
  ],
};
