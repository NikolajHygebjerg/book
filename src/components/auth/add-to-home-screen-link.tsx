"use client";

import { createContext, useContext, useEffect, useId, useState } from "react";
import { detectAddToHomeGuide, type AddToHomeGuide } from "@/lib/add-to-home-screen";
import { isNativeApp } from "@/lib/native-app";

type Ctx = {
  open: boolean;
  toggle: () => void;
  panelId: string;
  guide: AddToHomeGuide | null;
};

const AddToHomeCtx = createContext<Ctx | null>(null);

export function AddToHomeScreenProvider({ children }: { children: React.ReactNode }) {
  const [guide, setGuide] = useState<AddToHomeGuide | null>(null);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (isNativeApp()) {
      setGuide(null);
      return;
    }
    setGuide(detectAddToHomeGuide());
  }, []);

  return (
    <AddToHomeCtx.Provider
      value={{
        open,
        toggle: () => setOpen((v) => !v),
        panelId,
        guide,
      }}
    >
      {children}
    </AddToHomeCtx.Provider>
  );
}

function useAddToHome() {
  const ctx = useContext(AddToHomeCtx);
  if (!ctx) throw new Error("AddToHomeScreenProvider mangler");
  return ctx;
}

export function AddToHomeScreenInlineLink() {
  const { open, toggle, panelId } = useAddToHome();
  const [nativeApp, setNativeApp] = useState(false);

  useEffect(() => {
    setNativeApp(isNativeApp());
  }, []);

  if (nativeApp) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      className="font-medium text-brand underline underline-offset-2 hover:text-brand-dark"
      aria-expanded={open}
      aria-controls={panelId}
    >
      Tilføj til hjemmeskærm
    </button>
  );
}

export function AddToHomeScreenGuidePanel() {
  const { open, panelId, guide } = useAddToHome();
  if (!open || !guide) return null;

  return (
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
  );
}