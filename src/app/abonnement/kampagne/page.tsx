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
import { readPromoAccessKeyFromSearchParams } from "@/lib/promo-access-key";
import { getPlanPricingInfo } from "@/lib/subscription-plan-config";
import { isAdminSession } from "@/lib/admin-access";
import { ensurePricingDefaults } from "@/lib/pricing-settings";

export const metadata: Metadata = {
  title: "Invitation",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function AdminPromoSetupHelp({
  reason,
}: {
  reason: "env" | "migration" | "wrong_key";
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-xl font-bold text-stone-900">Kampagne-link (admin)</h1>
      {reason === "env" && (
        <p className="mt-3 text-stone-600">
          <code className="text-sm">SUBSCRIPTION_PROMO_ACCESS_KEY</code> er ikke sat på serveren
          (eller Vercel er ikke redeployet efter du tilføjede den).
        </p>
      )}
      {reason === "wrong_key" && (
        <p className="mt-3 text-stone-600">
          Linket er næsten rigtigt, men <strong>nøglen i URL&apos;en</strong> matcher ikke{" "}
          <code className="text-sm">SUBSCRIPTION_PROMO_ACCESS_KEY</code> på Vercel (bogstav for
          bogstav, samme længde).
        </p>
      )}
      {reason === "migration" && (
        <p className="mt-3 text-stone-600">
          Adgangskoden er ok, men <strong>KAMPAGNE</strong>-planen mangler i databasen. Kør{" "}
          <code className="text-sm">npx prisma migrate deploy</code> mod Neon.
        </p>
      )}
      <ul className="mt-4 list-disc pl-5 text-sm text-stone-600 space-y-1">
        <li>
          URL-format:{" "}
          <code className="text-xs break-all">
            https://book.begejstring.dk/abonnement/kampagne?nogle=DIN_NØGLE
          </code>
        </li>
        <li>Brug præcis samme nøgle som i Vercel — ikke WooCommerce-secret.</li>
        <li>
          Tjek status: log ind som admin og åbn{" "}
          <Link href="/admin" className="text-brand underline">
            /admin
          </Link>{" "}
          eller kald <code className="text-xs">GET /api/admin/promo-status</code>.
        </li>
      </ul>
    </div>
  );
}

export default async function PromoSubscriptionPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const accessKey = readPromoAccessKeyFromSearchParams(params);
  const session = await auth();
  const isAdmin = isAdminSession(session);

  if (!isPromoSubscriptionConfigured()) {
    if (isAdmin) {
      return <AdminPromoSetupHelp reason="env" />;
    }
    notFound();
  }

  if (!isValidPromoAccessKey(accessKey)) {
    if (isAdmin && accessKey.length > 0) {
      return <AdminPromoSetupHelp reason="wrong_key" />;
    }
    if (isAdmin && accessKey.length === 0) {
      return (
        <div className="mx-auto max-w-lg px-4 py-16 text-stone-600">
          <h1 className="text-xl font-bold text-stone-900">Kampagne-link</h1>
          <p className="mt-3">
            Tilføj din adgangsnøgle i URL&apos;en:{" "}
            <code className="text-xs break-all">?nogle=&lt;SUBSCRIPTION_PROMO_ACCESS_KEY&gt;</code>
          </p>
        </div>
      );
    }
    notFound();
  }

  let plan = await getPlanPricingInfo(PROMO_PLAN);
  if (!plan) {
    await ensurePricingDefaults();
    plan = await getPlanPricingInfo(PROMO_PLAN);
  }
  if (!plan) {
    if (isAdmin) {
      return <AdminPromoSetupHelp reason="migration" />;
    }
    notFound();
  }

  const hoursPerMonth =
    plan.hoursPerMonth === "unlimited" ? ("unlimited" as const) : Math.max(1, plan.hoursPerMonth);

  if (!session?.user) {
    const returnPath = `/abonnement/kampagne?nogle=${encodeURIComponent(accessKey)}`;
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-stone-900">Log ind for at fortsætte</h1>
        <p className="mt-2 text-stone-600">Du skal have en konto for at købe dette abonnement.</p>
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(returnPath)}`}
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
        hoursPerMonth={hoursPerMonth}
      />
    </div>
  );
}