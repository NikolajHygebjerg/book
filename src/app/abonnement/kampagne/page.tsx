import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { PromoSubscriptionClient } from "@/components/subscription/promo-subscription-client";
import {
  PROMO_PLAN,
  isPromoSubscriptionConfigured,
  isValidPromoAccessKey,
} from "@/lib/promo-subscription";
import { getPlanPricingInfo } from "@/lib/subscription-plan-config";

export const metadata: Metadata = {
  title: "Invitation",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<{ nogle?: string; key?: string }>;
};

export default async function PromoSubscriptionPage({ searchParams }: PageProps) {
  if (!isPromoSubscriptionConfigured()) {
    notFound();
  }

  const params = await searchParams;
  const accessKey = (params.nogle ?? params.key ?? "").trim();
  if (!isValidPromoAccessKey(accessKey)) {
    notFound();
  }

  const session = await auth();
  const plan = await getPlanPricingInfo(PROMO_PLAN);
  if (!plan) {
    notFound();
  }

  const hours =
    plan.hoursPerMonth === "unlimited" ? 50 : Math.max(1, plan.hoursPerMonth);

  if (!session?.user) {
    const returnPath = `/abonnement/kampagne?nogle=${encodeURIComponent(accessKey)}`;
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-stone-900">Log ind for at fortsætte</h1>
        <p className="mt-2 text-stone-600">Du skal have en konto for at købe dette abonnement.</p>
        <Link
          href={`/?callbackUrl=${encodeURIComponent(returnPath)}`}
          className="mt-6 inline-block rounded-xl bg-brand px-6 py-3 font-medium text-white hover:bg-brand-dark"
        >
          Log ind eller opret konto
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-12">
      <PromoSubscriptionClient
        accessKey={accessKey}
        planName={plan.name}
        monthlyPriceOre={plan.monthlyPriceOre}
        hoursPerMonth={hours}
      />
    </div>
  );
}