"use client";

import { useEffect, useState } from "react";
import {
  AddToHomeScreenGuidePanel,
  AddToHomeScreenInlineLink,
  AddToHomeScreenProvider,
} from "@/components/auth/add-to-home-screen-link";
import { isNativeApp } from "@/lib/native-app";

export function LoginPageIntro() {
  const [nativeApp, setNativeApp] = useState(false);

  useEffect(() => {
    setNativeApp(isNativeApp());
  }, []);

  return (
    <AddToHomeScreenProvider>
      <div className="mb-8 w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
          Åbent værkstedsbooking
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          {nativeApp ? (
            "Log ind for at booke værkstedstid."
          ) : (
            <>
              Husk du kan gemme siden som en webapp på din telefon (
              <AddToHomeScreenInlineLink />) og du vil fremover kunne booke uden at logge ind.
            </>
          )}
        </p>
        <AddToHomeScreenGuidePanel />
      </div>
    </AddToHomeScreenProvider>
  );
}
