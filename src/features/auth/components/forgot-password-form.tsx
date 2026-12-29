"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  requestPasswordResetAction,
  type AuthActionState,
} from "@/features/auth/actions";

const INITIAL_STATE: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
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
          htmlFor="reset-email"
          className="block text-sm font-medium text-ink"
        >
          Correo electrónico
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@correo.com"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <Button type="submit" size="lg" disabled={isPending} className="w-full h-10">
        {isPending ? "Enviando enlace..." : "Enviar enlace de recuperación"}
      </Button>
    </form>
  );
}
