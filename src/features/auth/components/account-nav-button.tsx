import Link from "next/link";
import { ShieldCheck, User } from "lucide-react";
import { getCurrentAuthContext } from "@/features/auth/guards";

export function AccountNavFallback() {
  return (
    <Link
      href="/login"
      aria-label="Iniciar sesión"
      className="inline-flex size-11 items-center justify-center rounded-full text-wine transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <User className="size-[23px]" strokeWidth={1.1} />
    </Link>
  );
}

export async function AccountNavButton() {
  const auth = await getCurrentAuthContext();

  if (!auth) {
    return <AccountNavFallback />;
  }

  const isAdmin = auth.role === "admin";
  const href = isAdmin ? "/admin" : "/cuenta";
  const label = isAdmin ? "Ir al panel de administrador" : "Ir a mi cuenta";

  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="relative inline-flex size-11 items-center justify-center rounded-full text-wine transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {isAdmin ? (
        <ShieldCheck className="size-[23px]" strokeWidth={1.1} />
      ) : (
        <User className="size-[23px]" strokeWidth={1.1} />
      )}
      <span
        aria-hidden="true"
        className="absolute right-1.5 top-1.5 size-2 rounded-full bg-wine"
      />
    </Link>
  );
}
