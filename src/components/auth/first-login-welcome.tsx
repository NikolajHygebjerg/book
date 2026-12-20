"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AddToHomeScreenGuidePanel,
  AddToHomeScreenInlineLink,
  AddToHomeScreenProvider,
} from "@/components/auth/add-to-home-screen-link";
import { isNativeApp } from "@/lib/native-app";

export function FirstLoginWelcome() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nativeApp, setNativeApp] = useState(false);

  useEffect(() => {
    setNativeApp(isNativeApp());
  }, []);

  const handleContinue = async () => {
    setLoading(true);
    setError("");
    const res = await fetch("/api/user/welcome-seen", { method: "POST" });
    if (!res.ok) {
      setError("Noget gik galt — prøv igen");
      setLoading(false);
      return;
    }
    router.push("/book");
    router.refresh();
  };

  return (
    <AddToHomeScreenProvider>
      <div className="mx-auto w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Velkommen</h1>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          {nativeApp ? (
            "Velkommen til bookingappen for åbent værksted. Du er logget ind og kan booke med det samme."
          ) : (
            <>
              Velkommen til bookingappen for åbent værksted. Nu kan du gemme siden som en webapp på
              din telefon (<AddToHomeScreenInlineLink />) og du vil fremover kunne booke uden at
              logge ind.
            </>
          )}
        </p>
        <AddToHomeScreenGuidePanel />

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          type="button"
          onClick={handleContinue}
          disabled={loading}
          className="mt-8 w-full rounded-xl bg-brand py-3 font-medium text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
        >
          {loading ? "Vent..." : "Fortsæt til booking"}
        </button>
      </div>
    </AddToHomeScreenProvider>
  );
}