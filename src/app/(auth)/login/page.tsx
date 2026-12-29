import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";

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
