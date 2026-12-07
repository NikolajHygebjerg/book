import { NextResponse } from "next/server";
import { format } from "date-fns";
import { da } from "date-fns/locale";
import { db } from "@/lib/db";
import { getPlanPricingInfo } from "@/lib/subscription-plan-config";
import {
  getWooBookingProductId,
  getWooProductIdForPlan,
  stableUserMeta,
  verifyWooApiAuth,
} from "@/lib/woocommerce";

type RouteParams = { params: Promise<{ token: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  if (!verifyWooApiAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { token } = await params;

  const checkout = await db.wooCheckoutSession.findUnique({
    where: { token },
    include: {
      user: { select: { id: true, email: true, name: true } },
      booking: {
        include: { potteryWheelReservations: true },
      },
    },
  });

  if (!checkout || checkout.expiresAt < new Date()) {
    return NextResponse.json({ error: "Checkout udløbet eller ugyldig" }, { status: 404 });
  }

  if (checkout.completedAt) {
    return NextResponse.json({ error: "Checkout allerede gennemført" }, { status: 410 });
  }

  const appUrl = process.env.NEXTAUTH_URL?.replace(/\/$/, "") ?? "";

  if (checkout.kind === "BOOKING" && checkout.booking) {
    const booking = checkout.booking;
    const productId = getWooBookingProductId();
    if (!productId) {
      return NextResponse.json(
        { error: "WOOCOMMERCE_PRODUCT_ID_BOOKING mangler" },
        { status: 500 }
      );
    }

    const wheelCount = booking.potteryWheelReservations.length;
    const description = `${booking.persons} person(er)${
      wheelCount > 0 ? ` · ${wheelCount} drejeskive(r)` : ""
    } — ${format(booking.startTime, "d. MMM yyyy HH:mm", { locale: da })}`;

    return NextResponse.json({
      kind: "BOOKING",
      checkoutToken: token,
      bookingId: booking.id,
      userId: checkout.user.id,
      userEmail: checkout.user.email,
      userMeta: stableUserMeta(checkout.user.id),
      wooProductId: productId,
      amountOre: booking.totalPriceOre,
      amountDkk: booking.totalPriceOre / 100,
      title: `Værkstedbooking — ${booking.hours} timer`,
      description,
      returnUrl: `${appUrl}/booking/bekraeftelse?booking=${booking.id}`,
      cancelUrl: `${appUrl}/book?cancelled=true`,
    });
  }

  if (
    (checkout.kind === "SUBSCRIPTION" || checkout.kind === "SUBSCRIPTION_UPGRADE") &&
    checkout.plan
  ) {
    const productId = getWooProductIdForPlan(checkout.plan);
    if (!productId) {
      return NextResponse.json(
        { error: `WooCommerce produkt-ID mangler for plan ${checkout.plan}` },
        { status: 500 }
      );
    }

    const planPricing = await getPlanPricingInfo(checkout.plan);
    if (!planPricing) {
      return NextResponse.json({ error: "Ukendt abonnementsplan" }, { status: 500 });
    }

    const returnUrl =
      checkout.bookingId && checkout.upgradeFromBooking
        ? `${appUrl}/booking/bekraeftelse?booking=${checkout.bookingId}&upgraded=true`
        : `${appUrl}/min-side/abonnement?success=true`;

    return NextResponse.json({
      kind: checkout.kind,
      checkoutToken: token,
      plan: checkout.plan,
      bookingId: checkout.bookingId,
      upgradeFromBooking: checkout.upgradeFromBooking,
      userId: checkout.user.id,
      userEmail: checkout.user.email,
      userMeta: stableUserMeta(checkout.user.id),
      wooProductId: productId,
      amountOre: planPricing.monthlyPriceOre,
      amountDkk: planPricing.monthlyPriceOre / 100,
      title: `Abonnement — ${planPricing.name}`,
      description: planPricing.description,
      returnUrl,
      cancelUrl: checkout.bookingId
        ? `${appUrl}/book?cancelled=true`
        : `${appUrl}/min-side/abonnement?cancelled=true`,
    });
  }

  return NextResponse.json({ error: "Ugyldig checkout-session" }, { status: 400 });
}