import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Accede a tu cuenta Trendy o al panel de administración.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

const ERROR_MESSAGES: Record<string, string> = {
  "enlace-invalido":
    "El enlace de confirmación o recuperación expiró o no es válido.",
  config:
    "Falta configurar las variables de Supabase en .env.local para iniciar sesión.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath =
    typeof params.next === "string" &&
    params.next.startsWith("/") &&
    !params.next.startsWith("//")
      ? params.next
      : undefined;

  const initialError =
    typeof params.error === "string" ? ERROR_MESSAGES[params.error] : undefined;

  return <LoginForm nextPath={nextPath} initialError={initialError} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  if (!isSupabaseConfigured()) {
    return (
      <AuthShell
        title="Iniciar sesión"
        subtitle="El inicio de sesión está desactivado en esta vista previa. Puedes explorar el catálogo y simular una compra sin cuenta."
      >
        <Link
          href="/catalogo"
          className="flex h-11 items-center justify-center rounded-md bg-wine text-sm font-medium text-primary-foreground transition-colors hover:bg-wine-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Explorar catálogo
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Ingresa con tu correo y contraseña para acceder a tu espacio en Trendy."
      footer={
        <>
          ¿Aún no tienes cuenta?{" "}
          <Link href="/registro" className="font-medium text-wine hover:underline">
            Crear cuenta
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-52 animate-pulse rounded-md bg-nude" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
