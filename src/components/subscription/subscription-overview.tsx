"use client";

import { useState } from "react";
import { format } from "date-fns";
import { da } from "date-fns/locale";
import { isEmployeeUnlimitedPlan } from "@/lib/promo-subscription";
import { SubscriptionPlan } from "@/generated/prisma/client";
import { SubscriptionPlanPicker } from "@/components/subscription/subscription-plan-picker";
import { PricingSettings } from "@/lib/pricing-settings";

export type SubscriptionOverviewProps = {
  activePlan: string | null;
  planName: string | null;
  hoursUsed: number;
  hoursAvailable: number | "unlimited";
  monthlyLimit: number | "unlimited" | null;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  pricing: PricingSettings;
};

export function SubscriptionOverview({
  activePlan,
  planName,
  hoursUsed,
  hoursAvailable,
  monthlyLimit,
  cancelAtPeriodEnd,
  currentPeriodEnd,
  pricing,
}: SubscriptionOverviewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const hasSubscription = Boolean(planName);
  const isKampagneEmployee =
    activePlan !== null && isEmployeeUnlimitedPlan(activePlan as SubscriptionPlan);
  const showPlanPicker = !isKampagneEmployee;

  const remainingLabel =
    hoursAvailable === "unlimited"
      ? "Ubegrænset timer tilbage denne måned"
      : `${hoursAvailable} ${hoursAvailable === 1 ? "time" : "timer"} tilbage denne måned`;

  const usedLabel =
    hoursAvailable === "unlimited"
      ? `${hoursUsed} timer booket med abonnement denne måned`
      : `${hoursUsed} timer brugt af ${
          monthlyLimit === "unlimited" || monthlyLimit === null
            ? "abonnementet"
            : monthlyLimit
        } denne måned`;

  const progressPercent =
    hasSubscription &&
    hoursAvailable !== "unlimited" &&
    monthlyLimit !== null &&
    monthlyLimit !== "unlimited" &&
    monthlyLimit > 0
      ? Math.min(100, Math.round((hoursUsed / monthlyLimit) * 100))
      : null;

  const handleManage = async () => {
    if (!activePlan) return;
    setLoading(true);
    setError("");
    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: activePlan }),
    });
    const result = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(result.error ?? "Kunne ikke åbne abonnement");
      return;
    }
    if (result.checkoutUrl) window.location.href = result.checkoutUrl;
    else if (result.portalUrl) window.location.href = result.portalUrl;
  };

  return (
    <section
      id="abonnement"
      className="rounded-2xl border border-brand-light bg-brand-light/60 p-6 shadow-sm mb-8"
    >
      <h2 className="text-lg font-semibold text-brand-dark mb-1">Abonnement</h2>

      {hasSubscription ? (
        <>
          <p className="text-brand-dark font-medium">{planName}</p>
          {cancelAtPeriodEnd && (
            <p className="text-sm text-amber-800 mt-1">
              Opsagt — aktivt til{" "}
              {currentPeriodEnd
                ? format(new Date(currentPeriodEnd), "d. MMM yyyy", { locale: da })
                : "periodens udløb"}
            </p>
          )}
          <p className="text-2xl font-bold text-stone-900 mt-3">{remainingLabel}</p>
          <p className="text-sm text-stone-600 mt-1">{usedLabel}</p>
          {progressPercent !== null && (
            <div
              className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/80"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
          <div className="mt-5">
            <ManageSubscriptionButton
              loading={loading}
              onManage={handleManage}
              label="Administrer abonnement"
            />
          </div>
        </>
      ) : (
        <>
          <p className="text-stone-700 mt-2">Du har ikke et aktivt abonnement.</p>
          <p className="text-2xl font-bold text-stone-900 mt-3">0 timer fra abonnement</p>
          <p className="text-sm text-stone-600 mt-1">
            Bookinger betales per gang, medmindre du tegner abonnement.
          </p>
        </>
      )}

      {showPlanPicker && (
        <SubscriptionPlanPicker
          className="mt-6 pt-6 border-t border-brand/20"
          pricing={pricing}
          activePlan={hasSubscription ? activePlan : null}
        />
      )}

      {error && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
    </section>
  );
}

function ManageSubscriptionButton({
  loading,
  onManage,
  label,
}: {
  loading: boolean;
  onManage: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onManage}
      disabled={loading}
      className="rounded-xl border border-brand bg-white px-4 py-2 text-sm font-medium text-brand-dark hover:bg-brand-light/50 disabled:opacity-50 transition-colors"
    >
      {loading ? "Åbner..." : label}
    </button>
  );
}