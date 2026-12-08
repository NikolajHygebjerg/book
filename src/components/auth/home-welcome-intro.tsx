"use client";

import { useEffect, useId, useState } from "react";
import { detectAddToHomeGuide, type AddToHomeGuide } from "@/lib/add-to-home-screen";

export function HomeWelcomeIntro() {
  const [guide, setGuide] = useState<AddToHomeGuide | null>(null);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    setGuide(detectAddToHomeGuide());
  }, []);

  return (
    <div className="mb-8 w-full max-w-md text-center">
      <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
        Åbent værkstedsbooking
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-stone-600">
        Velkommen til bookingappen for åbent værksted. Du skal oprette en bruger for at kunne booke
        værkstedet. Herefter kan du gemme siden som en webapp på din telefon (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="font-medium text-brand underline underline-offset-2 hover:text-brand-dark"
          aria-expanded={open}
          aria-controls={panelId}
        >
          Tilføj til hjemmeskærm
        </button>
        ) og du vil fremover kunne booke uden at logge ind.
      </p>

      {open && guide && (
        <div
          id={panelId}
          className="mt-4 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-4 text-left text-sm text-stone-700"
        >
          <p className="font-semibold text-stone-900">Guide til din enhed</p>
          <p className="mt-1 text-xs text-stone-500">Registreret: {guide.deviceLabel}</p>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {guide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-stone-500">
            Virker det ikke? Prøv Safari på iPhone eller Chrome på Android.
          </p>
        </div>
      )}
    </div>
  );
}