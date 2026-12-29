import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileRow, UserRole } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  role: UserRole;
  profile: ProfileRow;
}

/**
 * Lee el usuario autenticado y su perfil real desde Supabase (verificando JWT con getUser).
 * Devuelve null si no hay sesión o si Supabase no está configurado.
 */
export async function getCurrentAuthContext(): Promise<AuthenticatedContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    // Fallback seguro: nunca elevar privilegios si el perfil aún no existe
    return {
      userId: user.id,
      email: user.email ?? "",
      role: "cliente",
      profile: {
        id: user.id,
        email: user.email ?? "",
        full_name:
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : null,
        phone:
          typeof user.user_metadata?.phone === "string"
            ? user.user_metadata.phone
            : null,
        role: "cliente",
        created_at: user.created_at,
        updated_at: user.created_at,
      },
    };
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    role: profile.role,
    profile,
  };
}

/**
 * Exige sesión activa en Server Components. Redirige a /login si no hay usuario.
 */
export async function requireAuth(nextPath?: string): Promise<AuthenticatedContext> {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${query}`);
  }
  return ctx;
}

/**
 * Exige rol "admin" verificado en servidor.
 * - Visitante sin sesión -> /login
 * - Cliente autenticado -> /cuenta?error=acceso-denegado
 */
export async function requireAdmin(): Promise<AuthenticatedContext> {
  const ctx = await requireAuth("/admin");
  if (ctx.role !== "admin") {
    redirect("/cuenta?error=acceso-denegado");
  }
  return ctx;
}

/**
 * Validación obligatoria de rol "admin" dentro de Server Actions o Route Handlers.
 * Devuelve error estructurado en lugar de redirigir, evitando bypass directo a acciones.
 */
export async function verifyAdminAction(): Promise<
  | { ok: true; context: AuthenticatedContext }
  | { ok: false; error: string }
> {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return { ok: false, error: "Debes iniciar sesión para realizar esta acción." };
  }
  if (ctx.role !== "admin") {
    return {
      ok: false,
      error: "Acceso denegado: se requieren permisos de administrador.",
    };
  }
  return { ok: true, context: ctx };
}
