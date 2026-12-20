"use client";

import { useState } from "react";
import Link from "next/link";
import { SubscriptionPlanKey } from "@/lib/config";

export function SubscriptionPlanChooseButton({
  planKey,
  planName,
  isLoggedIn,
  highlight = false,
}: {
  planKey: SubscriptionPlanKey;
  planName: string;
  isLoggedIn: boolean;
  highlight?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const buttonClass = `mt-4 w-full rounded-xl py-2.5 text-center text-sm font-medium transition-colors disabled:opacity-50 ${
    highlight
      ? "bg-brand text-white hover:bg-brand-dark"
      : "border border-brand bg-white text-brand-dark hover:bg-brand-light/50"
  }`;

  if (!isLoggedIn) {
    return (
      <Link href="/login" className={buttonClass}>
        Log ind for at tegne
      </Link>
    );
  }

  const handleSubscribe = async () => {
    setLoading(true);
    setError("");

    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: planKey }),
    });

    const result = await res.json();

    if (!res.ok) {
      setError(result.error ?? "Noget gik galt");
      setLoading(false);
      return;
    }

    if (result.checkoutUrl) {
      window.location.href = result.checkoutUrl;
    } else if (result.portalUrl) {
      window.location.href = result.portalUrl;
    } else {
      setLoading(false);
    }
  };

  return (
    <div className="mt-auto pt-2">
      <button
        type="button"
        onClick={handleSubscribe}
        disabled={loading}
        className={buttonClass}
      >
        {loading ? "Vent..." : `Vælg ${planName}`}
      </button>
      {error && (
        <p className="mt-2 rounded-lg bg-red-50 px-2 py-1.5 text-xs text-red-700">{error}</p>
      )}
    </div>
  );
}