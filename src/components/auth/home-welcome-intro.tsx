"use client";

import {
  AddToHomeScreenGuidePanel,
  AddToHomeScreenInlineLink,
  AddToHomeScreenProvider,
} from "@/components/auth/add-to-home-screen-link";

export function HomeWelcomeIntro() {
  return (
    <AddToHomeScreenProvider>
      <div className="mb-8 w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
          Åbent værkstedsbooking
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          Velkommen til bookingappen for åbent værksted. Du skal oprette en bruger for at kunne
          booke værkstedet. Herefter kan du gemme siden som en webapp på din telefon (
          <AddToHomeScreenInlineLink />
          ) og du vil fremover kunne booke uden at logge ind.
        </p>
        <AddToHomeScreenGuidePanel />
      </div>
    </AddToHomeScreenProvider>
  );
}