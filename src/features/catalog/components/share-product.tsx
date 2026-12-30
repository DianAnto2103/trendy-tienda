"use client";

import { useRef, useState } from "react";
import { Copy, Upload, X } from "lucide-react";

export function ShareProduct() {
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const field = useRef<HTMLInputElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Enlace copiado");
    } catch {
      field.current?.select();
      setMessage("Copia el enlace seleccionado.");
    }
  }

  return (
    <div className="mt-5 text-sm text-wine">
      <button type="button" aria-expanded={Boolean(url)}
        onClick={() => { setMessage(""); setUrl(url ? "" : window.location.href); }}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 underline-offset-4 hover:underline">
        <Upload className="size-4" strokeWidth={1.4} /> Compartir
      </button>
      {url && (
        <div>
          <div className="flex border border-ink/50">
            <input aria-label="Enlace del producto" ref={field} readOnly value={url}
              onFocus={(event) => event.target.select()} className="min-w-0 flex-1 px-3 text-ink" />
            <button type="button" className="grid size-11 cursor-pointer place-items-center" aria-label="Copiar enlace" onClick={copy}><Copy className="size-4" /></button>
            <button type="button" className="grid size-11 cursor-pointer place-items-center" aria-label="Cerrar" onClick={() => setUrl("")}><X className="size-4" /></button>
          </div>
          <p role="status" className="mt-2 text-xs">{message}</p>
        </div>
      )}
    </div>
  );
}
