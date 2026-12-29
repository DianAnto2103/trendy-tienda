import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Nueva contraseña",
  description: "Define una nueva contraseña para tu cuenta en Trendy.",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Nueva contraseña"
      subtitle="Elige una contraseña segura de al menos 8 caracteres."
      footer={
        <Link href="/login" className="font-medium text-wine hover:underline">
          Volver a iniciar sesión
        </Link>
      }
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
