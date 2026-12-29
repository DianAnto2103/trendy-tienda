import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

const CLIENT_PRIVATE_PREFIXES = ["/cuenta"];
const ADMIN_PRIVATE_PREFIXES = ["/admin"];
const AUTH_GUEST_ONLY_PATHS = ["/login", "/registro"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isClientRoute = matchesPrefix(pathname, CLIENT_PRIVATE_PREFIXES);
  const isAdminRoute = matchesPrefix(pathname, ADMIN_PRIVATE_PREFIXES);
  const isGuestAuthRoute = AUTH_GUEST_ONLY_PATHS.includes(pathname);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  // Fail-closed: si Supabase aún no está configurado, bloquear igualmente rutas privadas
  if (!supabaseUrl || !supabaseAnonKey) {
    if (isClientRoute || isAdminRoute) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refrescar sesión verificando el JWT contra Supabase Auth (no confiar en getSession)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (isClientRoute || isAdminRoute) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  // Solo consultamos rol en proxy cuando la ruta requiere decisión por rol
  if (isAdminRoute || isGuestAuthRoute) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const role = profile?.role ?? "cliente";

    if (isAdminRoute && role !== "admin") {
      const deniedUrl = new URL("/cuenta", request.url);
      deniedUrl.searchParams.set("error", "acceso-denegado");
      return NextResponse.redirect(deniedUrl);
    }

    if (isGuestAuthRoute) {
      const destination = role === "admin" ? "/admin" : "/cuenta";
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
