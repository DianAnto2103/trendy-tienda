import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Crear cuenta",
  description: "Regístrate como cliente en Trendy para gestionar tus datos y pedidos.",
};

export default function RegisterPage() {
  if (!isSupabaseConfigured()) {
    return (
      <AuthShell
        title="Crear cuenta"
        subtitle="El registro está desactivado en esta vista previa. Puedes explorar el catálogo y simular una compra sin cuenta."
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
      title="Crear cuenta"
      subtitle="Regístrate para guardar tus datos y consultar el historial de tus pedidos."
      footer={
        <>
          ¿Ya tienes una cuenta?{" "}
          <Link href="/login" className="font-medium text-wine hover:underline">
            Iniciar sesión
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
