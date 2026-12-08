import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireSessionUserId } from "@/lib/session-user";
import { BookPageClient } from "@/components/booking/book-page-client";
import { getActiveSubscription, getAvailableSubscriptionHours } from "@/lib/subscription";
import { getPricingSettings } from "@/lib/pricing-settings";
import { SubscriptionPlanKey } from "@/lib/config";
import { isEmployeeUnlimitedPlan } from "@/lib/promo-subscription";

export default async function BookPage() {
  const session = await auth();
  if (!session) redirect("/");

  const userId = await requireSessionUserId(session);
  const welcomeUser = await db.user.findUnique({
    where: { id: userId },
    select: { welcomeSeenAt: true },
  });
  if (welcomeUser && !welcomeUser.welcomeSeenAt) redirect("/velkommen");

  const [subscriptionHours, pricingSettings, subscription] = await Promise.all([
    getAvailableSubscriptionHours(session.user.id),
    getPricingSettings(),
    getActiveSubscription(session.user.id),
  ]);
  const unlimited =
    subscriptionHours === Infinity ||
    (subscription && isEmployeeUnlimitedPlan(subscription.plan));
  const available = unlimited ? 999 : subscriptionHours;

  return (
    <BookPageClient
      userName={session.user.name ?? ""}
      subscriptionHoursAvailable={available}
      hasActiveSubscription={!!subscription}
      hasUnlimitedSubscription={Boolean(unlimited)}
      currentSubscriptionPlan={
        subscription ? (subscription.plan as SubscriptionPlanKey) : null
      }
      pricingSettings={pricingSettings}
    />
  );
}
