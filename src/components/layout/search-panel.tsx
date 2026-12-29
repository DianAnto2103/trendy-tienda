"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

interface SearchPanelProps {
  isOpen: boolean;
  onClose: () => void;
  suggestions: string[];
}

export function SearchPanel({
  isOpen,
  onClose,
  suggestions,
}: SearchPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    inputRef.current?.focus();
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setFeedback("Escribe un término para buscar en el catálogo.");
      return;
    }
    setFeedback(
      `La búsqueda real para “${trimmed}” se habilitará al conectar el catálogo.`
    );
  };

  return (
    <div className="border-b border-border bg-white animate-slide-down-soft">
      <div className="mx-auto max-w-[820px] px-4 py-5 sm:px-6">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-b border-ink/25 pb-2.5 focus-within:border-wine transition-colors"
          role="search"
          aria-label="Buscar en Trendy"
        >
          <Search className="size-4 shrink-0 text-ink-muted" strokeWidth={1.7} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="¿Qué estás buscando hoy?"
            aria-label="Buscar productos o categorías"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-ink-muted focus:outline-none sm:text-[0.95rem]"
          />
          <button
            type="submit"
            className="shrink-0 text-xs font-medium uppercase tracking-[0.08em] text-wine hover:opacity-75 transition-opacity cursor-pointer"
          >
            Buscar
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar búsqueda"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-blush hover:text-wine transition-colors cursor-pointer"
          >
            <X className="size-4" strokeWidth={1.7} />
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-muted mr-1">Sugerencias:</span>
          {suggestions.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                setFeedback(
                  `La búsqueda real para “${term}” se habilitará al conectar el catálogo.`
                );
              }}
              className="rounded-full bg-blush px-3 py-1 text-xs font-medium text-wine transition-colors hover:bg-blush-deep cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>

        {feedback ? (
          <p className="mt-3 text-xs text-ink-muted" role="status">
            {feedback}
          </p>
        ) : null}
      </div>
    </div>
  );
}
