"use client";

import { useState } from "react";
import { contactEmail } from "@/data/home";

const fields = [
  ["nombre", "Nombre completo", "Tu nombre", "text", "name"],
  ["correo", "Correo electrónico", "correo@ejemplo.com", "email", "email"],
  ["telefono", "WhatsApp / Celular", "+51 999 999 999", "tel", "tel"],
  ["marca", "Marca del producto", "Ej. Rare Beauty", "text", "off"],
  ["producto", "Nombre del producto", "Ej. Soft Pinch Liquid Blush", "text", "off"],
  ["tono", "Tono, tamaño o presentación", "Ej. Hope, Pink, Mini, Grande...", "text", "off"],
  ["referencia", "Enlace o referencia del producto", "Pega aquí el enlace del producto (opcional)", "text", "off"],
] as const;

const fieldClass = "mt-[9px] block w-full rounded-[6px] border border-[#ddd] bg-white p-[14px] text-base leading-[1.5] placeholder:text-[#777] focus:border-wine focus:outline-wine min-[750px]:text-sm";
const titleClass = "mb-2.5 text-2xl font-medium leading-[1.3] text-ink";

export function ProductRequest() {
  const [draft, setDraft] = useState(false);
  return (
    <section id="a-pedido" aria-labelledby="request-heading" className="mx-auto max-w-[850px] scroll-mt-20 py-10 text-[#242424] min-[601px]:py-[70px]">
      <div className="mb-[45px] text-center leading-[1.7]">
        <h2 id="request-heading" className="my-[17px] text-[clamp(28px,4vw,42px)] font-medium leading-[1.3]">A pedido</h2>
        <p className="mb-2">¿Quieres hacer un pedido de un producto que no tenemos en nuestro catálogo?</p>
        <p>¡Déjanos tu pedido para poder cotizarlo!</p>
      </div>
      <form method="post" className="rounded-xl border border-[#eee] p-4 min-[601px]:p-[38px]"
        onInput={() => setDraft(false)}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const lines = fields.map(([key, label]) => {
            const value = String(data.get(key) ?? "").trim();
            return value && label + ": " + value;
          });
          const details = String(data.get("detalles") ?? "").trim();
          if (details) lines.push("Detalles adicionales: " + details);
          const body = encodeURIComponent(lines.filter(Boolean).join("\r\n"));
          setDraft(true);
          window.location.href = `mailto:${contactEmail}?subject=Solicitud%20de%20producto&body=${body}`;
        }}>
        <h3 className={titleClass}>Solicita tu producto favorito ♡</h3>
        <p className="mb-7 text-sm leading-[1.7] text-[#666]">Completa los siguientes datos para que podamos cotizar tu pedido.</p>
        <div className="grid gap-5 text-[13px] leading-[1.8] min-[601px]:grid-cols-2">
          {fields.map(([key, label, placeholder, type, autoComplete], i) => (
            <label key={key} className={key === "referencia" ? "col-span-full" : "min-w-0"}>
              {label}{i < 5 && " *"}
              <input name={key} type={type} required={i < 5} maxLength={key === "referencia" ? 300 : 100}
                pattern={type === "tel" ? "[+0-9 ]{7,20}" : type === "text" && i < 5 ? ".*\\S.*" : undefined}
                autoComplete={autoComplete} placeholder={placeholder} className={fieldClass} />
            </label>
          ))}
          <label className="col-span-full">Detalles adicionales
            <textarea name="detalles" maxLength={500} rows={4} placeholder="Cuéntanos más sobre el producto que deseas..." className={fieldClass} />
          </label>
        </div>
        <p className="mt-[22px] text-[11px] leading-[1.6] text-[#666]">
          Al enviar tu solicitud, aceptas que nos comuniquemos contigo para brindarte información y cotizar el producto solicitado.
        </p>
        <button type="submit" className="mt-[22px] w-full cursor-pointer rounded-[6px] bg-[#292929] p-4 text-sm text-white transition-colors hover:bg-wine">Preparar mi solicitud ♡</button>
        <p role="status" className="mt-3 text-center text-xs leading-relaxed text-[#666] [overflow-wrap:anywhere]">
          {draft ? "Envía el borrador desde tu correo. Si no se abrió, escríbenos a " : "Se abrirá un borrador. Envíalo desde tu correo a "}
          <a href={`mailto:${contactEmail}`} className="text-wine underline underline-offset-2">{contactEmail}</a>.
        </p>
      </form>
      <div className="mt-[65px] text-center">
        <h3 className={titleClass}>Productos que queremos traer</h3>
        <p className="mx-auto max-w-[550px] text-sm leading-[1.7] text-[#666]">Descubre los productos que nuestra comunidad desea tener y ayúdanos a elegir nuestras próximas novedades.</p>
        <div className="mt-7 rounded-[10px] border border-dashed border-[#ddd] px-[25px] py-[45px]">
          <span aria-hidden className="mb-2.5 block text-[40px] text-[#c18e9b]">♡</span>
          <h4 className="text-[17px] font-medium text-[#333]">¡Tus favoritos podrían estar aquí!</h4>
          <p className="mx-auto mt-2.5 max-w-[450px] text-[13px] leading-[1.7] text-[#666]">Próximamente podrás descubrir y votar por los productos que nuestra comunidad quiere que traigamos.</p>
        </div>
      </div>
    </section>
  );
}
