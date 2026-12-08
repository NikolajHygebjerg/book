import { timingSafeEqual } from "crypto";
import { SubscriptionPlan } from "@/generated/prisma/client";

export const PROMO_PLAN: SubscriptionPlan = "KAMPAGNE";

/** Ansat/kampagne-abonnement er altid ubegrænset i booking-appen. */
export function isEmployeeUnlimitedPlan(plan: SubscriptionPlan): boolean {
  return plan === PROMO_PLAN;
}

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
  return Infinity;
}