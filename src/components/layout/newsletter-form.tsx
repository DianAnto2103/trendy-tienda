"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { NewsletterConfig } from "@/types/home";

interface NewsletterFormProps {
  config: NewsletterConfig;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function NewsletterForm({ config }: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();

    if (!EMAIL_PATTERN.test(trimmed)) {
      setSubscribed(false);
      setError("Ingresa un correo electrónico válido.");
      return;
    }

    setError(null);
    setSubscribed(true);
    setEmail("");
  };

  return (
    <div className="max-w-sm">
      <h3 className="font-serif text-[1.15rem] font-medium tracking-[-0.01em] text-wine">
        {config.heading}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
        {config.subtitle}
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-4 flex items-center border border-input bg-white transition-colors focus-within:border-wine"
      >
        <input
          type="email"
          name="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError(null);
            if (subscribed) setSubscribed(false);
          }}
          placeholder={config.placeholder}
          aria-label={config.placeholder}
          aria-invalid={error ? true : undefined}
          className="h-11 w-full bg-transparent px-4 text-sm text-foreground placeholder:text-ink-muted focus:outline-none"
        />
        <button
          type="submit"
          aria-label={config.submitLabel}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-wine transition-colors hover:bg-blush-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring cursor-pointer"
        >
          {subscribed ? (
            <Check className="size-4" strokeWidth={1.9} />
          ) : (
            <ArrowRight className="size-4" strokeWidth={1.7} />
          )}
        </button>
      </form>

      {error ? (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {subscribed ? (
        <p className="mt-2 text-xs text-wine" role="status">
          {config.successMessage}
        </p>
      ) : null}
    </div>
  );
}
