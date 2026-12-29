"use client";

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-20 text-center" role="alert">
      <h1 className="font-serif text-3xl text-wine">No pudimos cargar esta página</h1>
      <p className="mt-3 text-sm text-ink-muted">
        Inténtalo de nuevo en unos momentos. Si acabas de guardar cambios,
        comprueba el resultado antes de enviarlos otra vez.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded-md bg-wine px-5 py-3 text-sm font-medium text-primary-foreground hover:bg-wine-hover"
      >
        Volver a cargar
      </button>
    </main>
  );
}
