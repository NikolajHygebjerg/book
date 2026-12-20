import Link from "next/link";
import { Check } from "lucide-react";
import { SubscriptionPlanKey } from "@/lib/config";
import { PricingSettings } from "@/lib/pricing-settings";
import { SubscriptionPlanPrice } from "@/components/subscription/subscription-plan-price";
import { SubscriptionPlanChooseButton } from "@/components/subscription/subscription-plan-choose-button";
import {
  SubscriptionIntroOfferBadge,
  SubscriptionIntroOfferNotice,
} from "@/components/subscription/subscription-intro-offer";

const PLAN_META: Record<SubscriptionPlanKey, { highlight: boolean }> = {
  BASIS: { highlight: false },
  PLUS: { highlight: true },
  UNLIMITED: { highlight: false },
};

const PLAN_ORDER: SubscriptionPlanKey[] = ["BASIS", "PLUS", "UNLIMITED"];

const BENEFITS = [
  "Book tid døgnet rundt (når der ikke er kurser i værkstedet)",
  "Abonnementstimer trækkes automatisk ved booking",
  "Adgang til hele det åbne værksted",
  "Ingen binding — opsig når som helst",
];

export function SubscriptionLanding({
  isLoggedIn,
  pricing,
}: {
  isLoggedIn: boolean;
  pricing: PricingSettings;
}) {
  return (
    <div className="space-y-12">
      <section className="text-center max-w-2xl mx-auto">
        <p className="text-sm font-medium uppercase tracking-wide text-brand mb-3">
          Abonnement
        </p>
        <h1 className="text-3xl font-bold text-stone-900 sm:text-4xl">
          Køb abonnement og betal kun 16-20 kr/time
        </h1>
        <p className="mt-4 text-stone-600 text-lg">
          Med et abonnement får du et fast antal timer gratis hver måned i keramikværkstedet. Book
          når det passer dig (når der ikke er kurser i værkstedet), og betal kun for de timer du
          bruger udover abonnementet.
        </p>
        {pricing.showIntroOffer !== false && pricing.introOfferNotice ? (
          <SubscriptionIntroOfferNotice
            text={pricing.introOfferNotice}
            className="mt-4 max-w-xl mx-auto"
          />
        ) : null}
      </section>

      <section className="grid gap-4 sm:grid-cols-3 max-w-4xl mx-auto">
        {PLAN_ORDER.map((key) => {
          const plan = pricing.subscriptions[key];
          const showMostPopularBadge = pricing.showMostPopularBadge !== false;
          const highlight = showMostPopularBadge && PLAN_META[key].highlight;

          return (
            <div key={key} className="flex flex-col h-full">
              {showMostPopularBadge ? (
                <div className="mb-3 min-h-[1.625rem]">
                  {highlight ? (
                    <span className="inline-block w-fit rounded-full bg-brand px-3 py-0.5 text-xs font-medium text-white">
                      Mest populær
                    </span>
                  ) : null}
                </div>
              ) : null}
              <div
                className={`rounded-2xl border-2 p-6 flex flex-col flex-1 ${
                  highlight
                    ? "border-brand bg-brand-light shadow-sm"
                    : "border-stone-200 bg-white"
                }`}
              >
              {pricing.showIntroOffer !== false ? <SubscriptionIntroOfferBadge /> : null}
              <h2 className="font-semibold text-stone-900 text-lg">{plan.name}</h2>
              <SubscriptionPlanPrice
                monthlyPriceOre={plan.monthlyPriceOre}
                monthlyListPriceOre={plan.monthlyListPriceOre}
              />
              <p className="text-sm text-stone-500 mt-2 flex-1">{plan.description}</p>
              <ul className="mt-4 space-y-2 text-sm text-stone-600">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-brand" />
                  Book døgnet rundt (når der ikke er kurser i værkstedet)
                </li>
              </ul>
              <SubscriptionPlanChooseButton
                planKey={key}
                planName={plan.name}
                isLoggedIn={isLoggedIn}
                highlight={highlight}
              />
              </div>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-stone-200 bg-stone-50 p-8 max-w-2xl mx-auto">
        <h2 className="text-lg font-semibold text-stone-900 mb-4">Det får du</h2>
        <ul className="space-y-3">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-start gap-3 text-stone-700">
              <Check className="h-5 w-5 shrink-0 text-brand mt-0.5" />
              {benefit}
            </li>
          ))}
        </ul>
      </section>

      {!isLoggedIn && (
        <p className="text-center text-sm text-stone-500">
          Har du allerede en konto?{" "}
          <Link href="/login" className="text-brand hover:text-brand-dark">
            Log ind
          </Link>
        </p>
      )}
    </div>
  );
}
