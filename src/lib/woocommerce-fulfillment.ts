import { db } from "@/lib/db";
import { recordSubscriptionHoursUsed } from "@/lib/subscription";
import { finalizePendingBookingAfterUpgrade } from "@/lib/finalize-pending-booking-after-upgrade";
import { getPricingSettings } from "@/lib/pricing-settings";
import { planKey } from "@/lib/woocommerce";
import { SubscriptionPlan, SubscriptionStatus } from "@/generated/prisma/client";

export async function confirmBookingAfterPayment(bookingId: string, wooOrderId: string) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
  });

  if (!booking) {
    throw new Error("Booking ikke fundet");
  }

  if (booking.status === "CONFIRMED") {
    return { alreadyConfirmed: true };
  }

  await db.booking.update({
    where: { id: bookingId },
    data: { status: "CONFIRMED", wooOrderId },
  });

  if (booking.subscriptionHoursUsed > 0) {
    await recordSubscriptionHoursUsed(booking.userId, booking.subscriptionHoursUsed);
  }

  await db.payment.create({
    data: {
      userId: booking.userId,
      bookingId,
      type: "BOOKING",
      status: "SUCCEEDED",
      amountOre: booking.totalPriceOre,
      wooOrderId,
    },
  });

  return { alreadyConfirmed: false };
}

export async function activateSubscriptionFromWoo(params: {
  userId: string;
  plan: SubscriptionPlan;
  wooOrderId: string;
  wooSubscriptionId?: string | null;
  previousWooSubscriptionId?: string | null;
  bookingId?: string | null;
  upgradeFromBooking?: boolean;
}) {
  const {
    userId,
    plan,
    wooOrderId,
    wooSubscriptionId,
    previousWooSubscriptionId,
    bookingId,
    upgradeFromBooking,
  } = params;

  await db.subscription.updateMany({
    where: { userId, status: SubscriptionStatus.ACTIVE },
    data: { status: SubscriptionStatus.CANCELLED, cancelAtPeriodEnd: false },
  });

  if (previousWooSubscriptionId && wooSubscriptionId && previousWooSubscriptionId !== wooSubscriptionId) {
    await db.subscription.updateMany({
      where: { wooSubscriptionId: previousWooSubscriptionId },
      data: { status: SubscriptionStatus.CANCELLED, cancelAtPeriodEnd: false },
    });
  }

  const pricing = await getPricingSettings();
  const monthlyPriceOre = pricing.subscriptions[planKey(plan)].monthlyPriceOre;

  const periodEnd = new Date();
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  await db.subscription.create({
    data: {
      userId,
      plan,
      status: SubscriptionStatus.ACTIVE,
      wooOrderId,
      wooSubscriptionId: wooSubscriptionId ?? undefined,
      currentPeriodStart: new Date(),
      currentPeriodEnd: periodEnd,
    },
  });

  await db.payment.create({
    data: {
      userId,
      type: "SUBSCRIPTION",
      status: "SUCCEEDED",
      amountOre: monthlyPriceOre,
      wooOrderId,
    },
  });

  if (upgradeFromBooking && bookingId) {
    await finalizePendingBookingAfterUpgrade(userId, bookingId);
  }

  return { ok: true };
}

export async function completeWooCheckoutSession(
  token: string,
  wooOrderId: string,
  wooSubscriptionId?: string | null
) {
  const checkout = await db.wooCheckoutSession.findUnique({
    where: { token },
    include: {
      booking: true,
      user: { select: { id: true, email: true } },
    },
  });

  if (!checkout) {
    throw new Error("Checkout-session ikke fundet");
  }

  if (checkout.completedAt) {
    return { ok: true, duplicate: true };
  }

  if (checkout.expiresAt < new Date()) {
    throw new Error("Checkout-session udløbet");
  }

  if (checkout.kind === "BOOKING" && checkout.bookingId) {
    await confirmBookingAfterPayment(checkout.bookingId, wooOrderId);
  }

  if (
    (checkout.kind === "SUBSCRIPTION" || checkout.kind === "SUBSCRIPTION_UPGRADE") &&
    checkout.plan
  ) {
    await activateSubscriptionFromWoo({
      userId: checkout.userId,
      plan: checkout.plan,
      wooOrderId,
      wooSubscriptionId: wooSubscriptionId ?? null,
      previousWooSubscriptionId: checkout.previousWooSubscriptionId,
      bookingId: checkout.bookingId,
      upgradeFromBooking: checkout.upgradeFromBooking,
    });
  }

  await db.wooCheckoutSession.update({
    where: { id: checkout.id },
    data: { completedAt: new Date(), wooOrderId },
  });

  return { ok: true, duplicate: false };
}