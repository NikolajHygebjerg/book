import { getPlanPricingInfo } from "@/lib/subscription-plan-config";
import {
  getActiveSubscription,
  getAvailableSubscriptionHours,
  getMonthlyHoursUsed,
} from "@/lib/subscription";
import { getPricingSettings } from "@/lib/pricing-settings";
import { getSubscriptionMonthlyLimit } from "@/lib/pricing";
import { SubscriptionPlanKey } from "@/lib/config";
import { PROMO_PLAN, getPromoPlanMonthlyLimitHours } from "@/lib/promo-subscription";

export async function getSubscriptionOverviewForUser(userId: string) {
  const [subscription, hoursUsed, hoursAvailable, pricing] = await Promise.all([
    getActiveSubscription(userId),
    getMonthlyHoursUsed(userId),
    getAvailableSubscriptionHours(userId),
    getPricingSettings(),
  ]);

  let planName: string | null = null;
  let monthlyLimit: number | "unlimited" | null = null;

  if (subscription) {
    const planInfo = await getPlanPricingInfo(subscription.plan);
    planName = planInfo?.name ?? subscription.plan;

    if (subscription.plan === PROMO_PLAN) {
      const promoHours = await getPromoPlanMonthlyLimitHours();
      monthlyLimit = promoHours === Infinity ? "unlimited" : promoHours;
    } else {
      const limit = getSubscriptionMonthlyLimit(
        subscription.plan as SubscriptionPlanKey,
        pricing
      );
      monthlyLimit = limit === Infinity ? "unlimited" : limit;
    }
  }

  return {
    activePlan: subscription?.plan ?? null,
    planName,
    hoursUsed,
    hoursAvailable: hoursAvailable === Infinity ? ("unlimited" as const) : hoursAvailable,
    monthlyLimit,
    cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
    currentPeriodEnd: subscription?.currentPeriodEnd?.toISOString() ?? null,
  };
}