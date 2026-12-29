import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Crear cuenta",
  description: "Regístrate como cliente en Trendy para gestionar tus datos y pedidos.",
};

export default function RegisterPage() {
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
