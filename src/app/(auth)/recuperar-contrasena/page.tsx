import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  description: "Solicita un enlace seguro para restablecer tu contraseña.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recuperar contraseña"
      subtitle="Ingresa tu correo y te enviaremos un enlace seguro para crear una nueva contraseña."
      footer={
        <>
          ¿Recordaste tu contraseña?{" "}
          <Link href="/login" className="font-medium text-wine hover:underline">
            Volver a iniciar sesión
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
