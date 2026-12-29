"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
  success?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeNextPath(raw: FormDataEntryValue | null): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  return trimmed;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "La conexión con Supabase aún no está configurada. Revisa tu archivo .env.local.",
    };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const nextPath = sanitizeNextPath(formData.get("next"));

  if (!EMAIL_REGEX.test(email)) {
    return { error: "Ingresa un correo electrónico válido." };
  }

  if (!password) {
    return { error: "Ingresa tu contraseña." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    if (error?.message.toLowerCase().includes("email not confirmed")) {
      return {
        error:
          "Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada.",
      };
    }
    return { error: "Correo o contraseña incorrectos." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  const role = profile?.role ?? "cliente";

  if (role === "admin") {
    const adminTarget =
      nextPath && nextPath.startsWith("/admin") ? nextPath : "/admin";
    redirect(adminTarget);
  }

  const clientTarget =
    nextPath && !nextPath.startsWith("/admin") ? nextPath : "/cuenta";
  redirect(clientTarget);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "La conexión con Supabase aún no está configurada. Revisa tu archivo .env.local.",
    };
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (fullName.length < 2) {
    return { error: "Ingresa tu nombre completo (mínimo 2 caracteres)." };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { error: "Ingresa un correo electrónico válido." };
  }

  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }

  if (password !== confirmPassword) {
    return { error: "Las contraseñas no coinciden." };
  }

  const supabase = await createSupabaseServerClient();
  const siteUrl = getSiteUrl();

  // Nunca se acepta ni envía rol desde el registro: el trigger en PostgreSQL asigna siempre 'cliente'.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return {
        error: "Ya existe una cuenta registrada con ese correo electrónico.",
      };
    }
    return {
      error: "No pudimos completar tu registro. Verifica tus datos e inténtalo nuevamente.",
    };
  }

  if (data.session) {
    redirect("/cuenta");
  }

  return {
    success:
      "Cuenta creada. Revisa tu correo electrónico para confirmar tu cuenta antes de iniciar sesión.",
  };
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/maquillaje");
}

export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "La conexión con Supabase aún no está configurada. Revisa tu archivo .env.local.",
    };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!EMAIL_REGEX.test(email)) {
    return { error: "Ingresa un correo electrónico válido." };
  }

  const supabase = await createSupabaseServerClient();
  const siteUrl = getSiteUrl();

  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/auth/callback?next=/restablecer-contrasena`,
  });

  // Respuesta genérica para no revelar si el correo existe en la base de datos
  return {
    success:
      "Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer tu contraseña.",
  };
}

export async function updatePasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "La conexión con Supabase aún no está configurada. Revisa tu archivo .env.local.",
    };
  }

  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 8) {
    return { error: "La nueva contraseña debe tener al menos 8 caracteres." };
  }

  if (password !== confirmPassword) {
    return { error: "Las contraseñas no coinciden." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error:
        "Tu enlace de recuperación expiró o no es válido. Solicita uno nuevo.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return {
      error: "No pudimos actualizar tu contraseña. Inténtalo nuevamente.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const destination = profile?.role === "admin" ? "/admin" : "/cuenta";
  redirect(`${destination}?mensaje=contrasena-actualizada`);
}

export async function updateProfileAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "La conexión con Supabase aún no está configurada. Revisa tu archivo .env.local.",
    };
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (fullName.length < 2) {
    return { error: "El nombre debe tener al menos 2 caracteres." };
  }

  if (phone && phone.length > 30) {
    return { error: "El teléfono es demasiado largo." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/cuenta");
  }

  // Solo permite actualizar campos del propio usuario (role jamás se modifica aquí y RLS lo bloquea)
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: phone || null,
    })
    .eq("id", user.id);

  if (error) {
    return {
      error: "No pudimos guardar los cambios de tu perfil. Inténtalo nuevamente.",
    };
  }

  revalidatePath("/cuenta");
  return { success: "Tus datos fueron actualizados correctamente." };
}
