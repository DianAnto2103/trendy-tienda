"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { registerAction, type AuthActionState } from "@/features/auth/actions";

const INITIAL_STATE: AuthActionState = {};

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {state.error}
        </div>
      ) : null}

      {state.success ? (
        <div
          role="status"
          className="rounded-md border border-wine/20 bg-blush px-3.5 py-2.5 text-sm text-wine"
        >
          {state.success}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="register-name"
          className="block text-sm font-medium text-ink"
        >
          Nombre completo
        </label>
        <input
          id="register-name"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          placeholder="Tu nombre y apellido"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-email"
          className="block text-sm font-medium text-ink"
        >
          Correo electrónico
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@correo.com"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-password"
          className="block text-sm font-medium text-ink"
        >
          Contraseña
        </label>
        <input
          id="register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="Mínimo 8 caracteres"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-confirm"
          className="block text-sm font-medium text-ink"
        >
          Confirmar contraseña
        </label>
        <input
          id="register-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="Repite tu contraseña"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <Button type="submit" size="lg" disabled={isPending} className="w-full h-10">
        {isPending ? "Creando cuenta..." : "Crear cuenta"}
      </Button>
    </form>
  );
}
