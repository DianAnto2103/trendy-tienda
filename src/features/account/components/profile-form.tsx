"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  updateProfileAction,
  type AuthActionState,
} from "@/features/auth/actions";

interface ProfileFormProps {
  email: string;
  initialFullName: string;
  initialPhone: string;
}

const INITIAL_STATE: AuthActionState = {};

export function ProfileForm({
  email,
  initialFullName,
  initialPhone,
}: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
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
        <label htmlFor="profile-email" className="block text-sm font-medium text-ink">
          Correo electrónico
        </label>
        <input
          id="profile-email"
          type="email"
          value={email}
          disabled
          className="h-10 w-full rounded-md border border-border bg-nude px-3 text-sm text-ink-muted cursor-not-allowed"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="profile-name" className="block text-sm font-medium text-ink">
          Nombre completo
        </label>
        <input
          id="profile-name"
          name="fullName"
          type="text"
          defaultValue={initialFullName}
          required
          minLength={2}
          placeholder="Tu nombre completo"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="profile-phone" className="block text-sm font-medium text-ink">
          Teléfono (opcional)
        </label>
        <input
          id="profile-phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          maxLength={30}
          placeholder="+51 999 999 999"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <Button type="submit" size="lg" disabled={isPending} className="h-10 px-5">
        {isPending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
