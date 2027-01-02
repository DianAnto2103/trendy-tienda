"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { loginAction, type AuthActionState } from "@/features/auth/actions";

interface LoginFormProps {
  nextPath?: string;
  initialError?: string;
}

const INITIAL_STATE: AuthActionState = {};

export function LoginForm({ nextPath, initialError }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_STATE
  );

  const errorMessage = state.error ?? initialError;

  return (
    <form action={formAction} className="space-y-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="login-email" className="block text-sm font-medium text-ink">
          Correo electrónico
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@correo.com"
          className="h-11 w-full rounded-md border border-input bg-white px-3 text-base min-[750px]:text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-1">
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-ink"
          >
            Contraseña
          </label>
          <Link
            href="/recuperar-contrasena"
            className="text-xs font-medium text-wine hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="h-11 w-full rounded-md border border-input bg-white px-3 text-base min-[750px]:text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <Button type="submit" size="lg" disabled={isPending} className="h-[47px] w-full rounded-none bg-wine tracking-wide text-white hover:bg-wine-hover">
        {isPending ? "Iniciando sesión..." : "Iniciar sesión"}
      </Button>
    </form>
  );
}
