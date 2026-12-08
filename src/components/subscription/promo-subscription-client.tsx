"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDKK } from "@/lib/config";

export function PromoSubscriptionClient({
  accessKey,
  planName,
  monthlyPriceOre,
  hoursPerMonth,
}: {
  accessKey: string;
  planName: string;
  monthlyPriceOre: number;
  hoursPerMonth: number | "unlimited";
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubscribe = async () => {
    setLoading(true);
    setError("");

    const res = await fetch("/api/subscriptions/kampagne", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessKey }),
    });

    const result = await res.json();
    if (!res.ok) {
      setError(result.error ?? "Noget gik galt");
      setLoading(false);
      return;
    }

    if (result.checkoutUrl) {
      window.location.href = result.checkoutUrl;
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
      <h1 className="text-xl font-bold text-stone-900">{planName}</h1>
      <p className="mt-2 text-3xl font-bold text-stone-900">
        {formatDKK(monthlyPriceOre)}
        <span className="text-sm font-normal text-stone-500">/md</span>
      </p>
      <p className="mt-3 text-stone-600">
        {hoursPerMonth === "unlimited"
          ? "Ubegrænset timer om måneden i værkstedet."
          : `${hoursPerMonth} ${hoursPerMonth === 1 ? "time" : "timer"} om måneden i værkstedet.`}
      </p>
      <p className="mt-2 text-sm text-stone-500">
        Denne side er kun til invitation — del ikke linket offentligt.
      </p>

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}

      <button
        type="button"
        onClick={handleSubscribe}
        disabled={loading}
        className="mt-6 w-full rounded-xl bg-brand py-3 font-medium text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
      >
        {loading ? "Starter betaling..." : "Køb abonnement"}
      </button>

      <p className="mt-4 text-center text-sm text-stone-500">
        <Link href="/min-side#abonnement" className="text-brand hover:underline">
          Tilbage til abonnement
        </Link>
      </p>
    </div>
  );
}