import type { ReactNode } from "react";
import {
  BENEFIT_OPTIONS,
  CERTIFICATION_OPTIONS,
  COVERAGE_OPTIONS,
  FINISH_OPTIONS,
  SKIN_TYPE_OPTIONS,
  type ProductAttributes,
} from "@/features/catalog/attributes";

interface ProductAttributesFieldsProps {
  defaults?: ProductAttributes | null;
}

function ChipGroup({
  name,
  options,
  selected,
}: {
  name: string;
  options: readonly string[];
  selected: string[];
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option}
          className="inline-flex cursor-pointer items-center rounded-full border border-[#d4d4d4] bg-white px-3 py-1.5 text-xs font-medium text-[#303030] transition-colors hover:bg-[#f5f5f5] has-[:checked]:border-[#1a1a1a] has-[:checked]:bg-[#1a1a1a] has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#2563eb]/40"
        >
          <input
            type="checkbox"
            name={name}
            value={option}
            defaultChecked={selected.includes(option)}
            className="sr-only"
          />
          {option}
        </label>
      ))}
    </div>
  );
}

function SelectField({
  id,
  name,
  label,
  options,
  value,
}: {
  id: string;
  name: string;
  label: string;
  options: readonly string[];
  value?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-[#616161]">
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={value ?? ""}
        className="mt-1 h-10 w-full rounded-xl border border-[#d4d4d4] bg-white px-3 text-sm text-[#1a1a1a] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
      >
        <option value="">Sin especificar</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#1a1a1a]">{title}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-[#737373]">{hint}</p> : null}
      {children}
    </div>
  );
}

export function ProductAttributesFields({ defaults }: ProductAttributesFieldsProps) {
  const attrs = defaults ?? {};

  return (
    <div className="space-y-5 rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div>
        <h2 className="text-sm font-semibold text-[#1a1a1a]">
          Características de maquillaje
        </h2>
        <p className="mt-0.5 text-[11px] text-[#737373]">
          Se muestran en la ficha del producto para ayudar a tus clientas a elegir mejor.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SelectField
          id="attr-finish"
          name="attrFinish"
          label="Acabado"
          options={FINISH_OPTIONS}
          value={attrs.finish}
        />
        <SelectField
          id="attr-coverage"
          name="attrCoverage"
          label="Cobertura"
          options={COVERAGE_OPTIONS}
          value={attrs.coverage}
        />
        <div>
          <label htmlFor="attr-size" className="block text-xs font-medium text-[#616161]">
            Contenido
          </label>
          <input
            id="attr-size"
            name="attrSize"
            type="text"
            maxLength={40}
            defaultValue={attrs.size ?? ""}
            placeholder="Ej. 30 ml, 5 g"
            className="mt-1 h-10 w-full rounded-xl border border-[#d4d4d4] bg-white px-3 text-sm text-[#1a1a1a] placeholder:text-[#8a8a8a] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
          />
        </div>
      </div>

      <Group title="Ideal para" hint="Tipos de piel recomendados">
        <ChipGroup name="attrSkinTypes" options={SKIN_TYPE_OPTIONS} selected={attrs.skinTypes ?? []} />
      </Group>

      <Group title="Beneficios" hint="Lo mejor de este producto">
        <ChipGroup name="attrBenefits" options={BENEFIT_OPTIONS} selected={attrs.benefits ?? []} />
      </Group>

      <Group title="Sellos y certificaciones">
        <ChipGroup
          name="attrCertifications"
          options={CERTIFICATION_OPTIONS}
          selected={attrs.certifications ?? []}
        />
      </Group>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="attr-how" className="block text-xs font-medium text-[#616161]">
            Modo de uso
          </label>
          <textarea
            id="attr-how"
            name="attrHowToUse"
            rows={4}
            maxLength={1000}
            defaultValue={attrs.howToUse ?? ""}
            placeholder="Ej. Aplica una pequeña cantidad sobre las mejillas y difumina con los dedos."
            className="mt-1 w-full resize-y rounded-xl border border-[#d4d4d4] bg-white px-3 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8a8a8a] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
          />
        </div>
        <div>
          <label htmlFor="attr-ingredients" className="block text-xs font-medium text-[#616161]">
            Ingredientes
          </label>
          <textarea
            id="attr-ingredients"
            name="attrIngredients"
            rows={4}
            maxLength={2000}
            defaultValue={attrs.ingredients ?? ""}
            placeholder="Lista de ingredientes del producto"
            className="mt-1 w-full resize-y rounded-xl border border-[#d4d4d4] bg-white px-3 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8a8a8a] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
          />
        </div>
      </div>
    </div>
  );
}
