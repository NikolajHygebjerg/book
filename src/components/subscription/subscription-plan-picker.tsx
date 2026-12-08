"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { SubscriptionPlanKey } from "@/lib/config";
import { PricingSettings } from "@/lib/pricing-settings";
import { SubscriptionPlanPrice } from "@/components/subscription/subscription-plan-price";
import {
  SubscriptionIntroOfferBadge,
  SubscriptionIntroOfferNotice,
} from "@/components/subscription/subscription-intro-offer";

const PLAN_ORDER: SubscriptionPlanKey[] = ["BASIS", "PLUS", "UNLIMITED"];

export function SubscriptionPlanPicker({
  pricing,
  activePlan,
  title,
  showIntroNotice = true,
  className,
}: {
  pricing: PricingSettings;
  activePlan: string | null;
  title?: string;
  showIntroNotice?: boolean;
  className?: string;
}) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleSubscribe = async (plan: string) => {
    setLoading(plan);
    setError("");

    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });

    const result = await res.json();

    if (!res.ok) {
      setError(result.error ?? "Noget gik galt");
      setLoading(null);
      return;
    }

    if (result.checkoutUrl) {
      window.location.href = result.checkoutUrl;
    } else if (result.portalUrl) {
      window.location.href = result.portalUrl;
    }
  };

  const heading =
    title ?? (activePlan ? "Skift abonnement" : "Vælg abonnement");

  return (
    <div className={className}>
      <h3 className="text-base font-semibold text-stone-900 mb-2">{heading}</h3>
      {showIntroNotice && <SubscriptionIntroOfferNotice className="mb-4" />}
      <div className="grid gap-4 sm:grid-cols-3">
        {PLAN_ORDER.map((key) => {
          const plan = pricing.subscriptions[key];
          const isActive = activePlan === key;
          const isLoading = loading === key;
          const isDisabled = !!loading || isActive;

          const cardClassName = `rounded-2xl border-2 p-5 flex flex-col text-left transition-colors ${
            isActive
              ? "border-brand bg-brand-light/80"
              : "border-stone-200 bg-white hover:border-brand hover:shadow-sm cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          }`;

          const cardContent = (
            <>
              <SubscriptionIntroOfferBadge />
              <h4 className="font-semibold text-stone-900">{plan.name}</h4>
              <SubscriptionPlanPrice
                monthlyPriceOre={plan.monthlyPriceOre}
                monthlyListPriceOre={plan.monthlyListPriceOre}
              />
              <p className="text-sm text-stone-500 mt-2 flex-1">{plan.description}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-stone-600">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-brand" />
                  {plan.hoursPerMonth === "unlimited"
                    ? "Ubegrænset timer/md"
                    : `${plan.hoursPerMonth} timer/md`}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-brand" />
                  Book døgnet rundt (når der ikke er kurser i værkstedet)
                </li>
              </ul>
              <p
                className={`mt-4 w-full rounded-xl py-2 text-center text-sm font-medium ${
                  isActive ? "bg-brand/10 text-brand-dark" : "bg-brand text-white"
                }`}
              >
                {isLoading ? "Vent..." : isActive ? "Nuværende plan" : "Vælg plan"}
              </p>
            </>
          );

          if (isActive) {
            return (
              <div key={key} className={cardClassName}>
                {cardContent}
              </div>
            );
          }

          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSubscribe(key)}
              disabled={isDisabled}
              aria-label={`Vælg ${plan.name}`}
              className={cardClassName}
            >
              {cardContent}
            </button>
          );
        })}
      </div>
      {error && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}