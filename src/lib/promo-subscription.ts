import { timingSafeEqual } from "crypto";
import { SubscriptionPlan } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getPricingSettings } from "@/lib/pricing-settings";
import { getSubscriptionMonthlyLimit } from "@/lib/pricing";
import { SubscriptionPlanKey } from "@/lib/config";

export const PROMO_PLAN: SubscriptionPlan = "KAMPAGNE";

function promoAccessSecret(): string | null {
  const secret = process.env.SUBSCRIPTION_PROMO_ACCESS_KEY?.trim();
  return secret || null;
}

export function isPromoSubscriptionConfigured(): boolean {
  return Boolean(promoAccessSecret());
}

export function isValidPromoAccessKey(candidate: string | null | undefined): boolean {
  const secret = promoAccessSecret();
  if (!secret || !candidate) return false;

  try {
    const a = Buffer.from(secret, "utf8");
    const b = Buffer.from(candidate.trim(), "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function getPromoPlanMonthlyLimitHours(): Promise<number> {
  const settings = await getPricingSettings();
  const key = PROMO_PLAN as SubscriptionPlanKey;
  if (settings.subscriptions[key]) {
    return getSubscriptionMonthlyLimit(key, settings);
  }

  const row = await db.subscriptionPlanConfig.findUnique({
    where: { plan: PROMO_PLAN },
  });
  if (!row) return Infinity;
  return row.hoursPerMonth === 0 ? Infinity : row.hoursPerMonth;
}