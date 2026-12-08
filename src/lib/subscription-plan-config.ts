import { SubscriptionPlan } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getPricingSettings } from "@/lib/pricing-settings";
import { getSubscriptionMonthlyLimit } from "@/lib/pricing";
import { SubscriptionPlanKey } from "@/lib/config";
import { PROMO_PLAN } from "@/lib/promo-subscription";

export type PlanPricingInfo = {
  name: string;
  description: string;
  monthlyPriceOre: number;
  hoursPerMonth: number | "unlimited";
};

export async function getPlanPricingInfo(
  plan: SubscriptionPlan
): Promise<PlanPricingInfo | null> {
  const settings = await getPricingSettings();
  const publicKey = plan as SubscriptionPlanKey;
  const fromSettings = settings.subscriptions[publicKey];
  if (fromSettings) {
    return {
      name: fromSettings.name,
      description: fromSettings.description,
      monthlyPriceOre: fromSettings.monthlyPriceOre,
      hoursPerMonth: fromSettings.hoursPerMonth,
    };
  }

  if (plan === PROMO_PLAN) {
    const row = await db.subscriptionPlanConfig.findUnique({ where: { plan } });
    return {
      name: row?.name ?? "Ansat",
      description: row?.description ?? "Ubegrænset timer — kun til ansatte via invitation",
      monthlyPriceOre: row?.monthlyPriceOre ?? 100,
      hoursPerMonth: "unlimited",
    };
  }

  const row = await db.subscriptionPlanConfig.findUnique({ where: { plan } });
  if (!row) return null;

  return {
    name: row.name,
    description: row.description,
    monthlyPriceOre: row.monthlyPriceOre,
    hoursPerMonth: row.hoursPerMonth === 0 ? "unlimited" : row.hoursPerMonth,
  };
}

export async function getPlanMonthlyPriceOre(plan: SubscriptionPlan): Promise<number> {
  const info = await getPlanPricingInfo(plan);
  if (info) return info.monthlyPriceOre;
  return plan === PROMO_PLAN ? 100 : 0;
}