"use client";

import { useState } from "react";
import { SubscriptionPlanKey } from "@/lib/config";
import { SubscriptionPlanPicker } from "@/components/subscription/subscription-plan-picker";
import { PricingSettings } from "@/lib/pricing-settings";

type SubscriptionData = {
  subscription: {
    plan: string;
    status: string;
    cancelAtPeriodEnd: boolean;
    currentPeriodEnd: string | null;
  } | null;
  hoursUsed: number;
  hoursAvailable: number | "unlimited";
};

export function SubscriptionManager({
  initialData,
  pricing,
}: {
  initialData: SubscriptionData;
  pricing: PricingSettings;
}) {
  const [data] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubscribe = async (plan: string) => {
    setLoading(true);
    setError("");

    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });

    const result = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(result.error ?? "Noget gik galt");
      return;
    }

    if (result.checkoutUrl) {
      window.location.href = result.checkoutUrl;
    } else if (result.portalUrl) {
      window.location.href = result.portalUrl;
    }
  };

  const activePlan = data.subscription?.plan ?? null;

  return (
    <div className="space-y-8">
      {data.subscription && (
        <section className="rounded-2xl border border-brand-light bg-brand-light p-6">
          <h2 className="text-lg font-semibold text-brand-dark mb-2">Dit abonnement</h2>
          <p className="text-brand-dark">
            {pricing.subscriptions[activePlan as SubscriptionPlanKey]?.name ?? activePlan}
            {data.subscription.cancelAtPeriodEnd && " (opsagt ved periodens udløb)"}
          </p>
          <p className="text-sm text-brand mt-1">
            {data.hoursAvailable === "unlimited"
              ? "Ubegrænset timer denne måned"
              : `${data.hoursAvailable} timer tilbage denne måned (${data.hoursUsed} brugt)`}
          </p>
          <button
            onClick={() => handleSubscribe(activePlan!)}
            disabled={loading}
            className="mt-4 rounded-xl border border-brand-light px-4 py-2 text-sm text-brand-dark hover:bg-brand-light transition-colors disabled:opacity-50"
          >
            {loading ? "Åbner..." : "Administrer abonnement"}
          </button>
        </section>
      )}

      <SubscriptionPlanPicker pricing={pricing} activePlan={activePlan} />

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}