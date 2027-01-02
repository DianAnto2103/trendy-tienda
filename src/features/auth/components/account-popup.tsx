"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { ArrowRight, ShieldCheck, User, X } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { logoutAction } from "@/features/auth/actions";
import type { UserRole } from "@/types/database";
import { LoginForm } from "./login-form";

export function AccountPopup({ role }: { role?: UserRole }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  const Icon = role === "admin" ? ShieldCheck : User;
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        className="relative inline-flex size-11 cursor-pointer items-center justify-center text-wine motion-safe:transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-wine"
        aria-label={role ? "Mi cuenta" : "Iniciar sesión"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          const card = dialog.current;
          if (!card) return;
          const bar = event.currentTarget.closest("[data-trendy-bar]") ?? event.currentTarget;
          card.style.setProperty("--account-top", Math.round(bar.getBoundingClientRect().bottom) + 10 + "px");
          setOpen(true);
          card.showModal();
        }}
      >
        <Icon className="size-[23px]" strokeWidth={1.1} />
        {role && <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-2 rounded-full bg-wine" />}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={title}
        onClose={() => setOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        className="trendy-account fixed inset-0 m-auto max-h-[90dvh] w-[min(390px,calc(100vw-30px))] max-w-none overflow-y-auto overscroll-contain rounded-lg border border-wine/10 bg-white p-0 text-ink shadow-xl backdrop:bg-black/25 animate-slide-down-soft"
      >
        <div className="p-5 min-[400px]:p-7">
          <div className="mb-6 flex items-center justify-between">
            <h2 id={title} className="text-2xl font-semibold">{role ? "Mi cuenta" : "Iniciar sesión"}</h2>
            <button type="button" aria-label="Cerrar cuenta" onClick={close}
              className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-full text-wine hover:bg-blush">
              <X className="size-5" strokeWidth={1.4} />
            </button>
          </div>
          {role ? (
            <div className="grid gap-3 text-sm">
              <Link href="/cuenta" onClick={close} className="flex min-h-11 items-center justify-between border-b border-ink/15 hover:underline">
                Mi perfil <ArrowRight className="size-4" />
              </Link>
              {role === "admin" && (
                <Link href="/admin" onClick={close} className="flex min-h-11 items-center justify-between border-b border-ink/15 hover:underline">
                  Panel de administración <ArrowRight className="size-4" />
                </Link>
              )}
              <form action={logoutAction}>
                <button type="submit" className="mt-2 min-h-11 w-full cursor-pointer border border-wine text-wine hover:bg-blush">
                  Cerrar sesión
                </button>
              </form>
            </div>
          ) : isSupabaseConfigured() ? (
            <>
              {open && <LoginForm />}
              <p className="mt-5 text-center text-sm text-ink-muted">
                ¿Aún no tienes cuenta?{" "}
                <Link href="/registro" onClick={close} className="font-medium text-wine underline underline-offset-4">Crear cuenta</Link>
              </p>
            </>
          ) : (
            <p className="text-sm">El inicio de sesión está desactivado en la vista previa.</p>
          )}
        </div>
      </dialog>
    </>
  );
}
