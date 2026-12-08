import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin";
import { isPromoSubscriptionConfigured } from "@/lib/promo-subscription";
import { PROMO_PLAN } from "@/lib/promo-subscription";

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  let kampagnePlanInDb = false;
  try {
    const row = await db.subscriptionPlanConfig.findUnique({
      where: { plan: PROMO_PLAN },
    });
    kampagnePlanInDb = Boolean(row);
  } catch {
    kampagnePlanInDb = false;
  }

  return NextResponse.json({
    promoEnvSet: isPromoSubscriptionConfigured(),
    wooKampagneProductIdSet: Boolean(process.env.WOOCOMMERCE_PRODUCT_ID_KAMPAGNE?.trim()),
    kampagnePlanInDb,
    exampleLink: isPromoSubscriptionConfigured()
      ? `https://book.begejstring.dk/abonnement/kampagne?nogle=<din SUBSCRIPTION_PROMO_ACCESS_KEY>`
      : null,
  });
}