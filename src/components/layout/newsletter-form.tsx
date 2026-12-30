"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { contactEmail } from "@/data/home";
import type { NewsletterConfig } from "@/types/home";

export function NewsletterForm({ config }: { config: NewsletterConfig }) {
  const [draft, setDraft] = useState(false);
  return (
    <div className="w-full max-w-[360px]">
      <h2 className="mb-5 text-[17px] font-semibold leading-[1.3]">{config.heading}</h2>
      <form method="post" className="flex h-[47px] border border-wine/50 focus-within:ring-1 focus-within:ring-wine"
        onSubmit={(event) => {
          event.preventDefault();
          const email = String(new FormData(event.currentTarget).get("email")).trim();
          const body = encodeURIComponent("Hola, me gustaría recibir las novedades de Trendy en " + email + ".");
          setDraft(true);
          window.location.href = `mailto:${contactEmail}?subject=Novedades%20de%20Trendy&body=${body}`;
        }}>
        <input type="email" name="email" required autoComplete="email" maxLength={254}
          placeholder={config.placeholder} aria-label={config.placeholder} onChange={() => setDraft(false)}
          className="min-w-0 flex-1 bg-transparent px-5 text-base outline-none placeholder:text-wine/75" />
        <button type="submit" aria-label={config.submitLabel} title={config.submitLabel}
          className="grid w-11 cursor-pointer place-items-center hover:bg-wine/5">
          <ArrowRight className="size-4" strokeWidth={1.4} />
        </button>
      </form>
      {draft && <p role="status" className="mt-2 break-words text-xs">Envía el borrador para solicitar tu suscripción. Si no se abrió, escríbenos a {contactEmail}.</p>}
    </div>
  );
}
