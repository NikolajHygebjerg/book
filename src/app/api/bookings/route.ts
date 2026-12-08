import { NextResponse } from "next/server";
import { addHours } from "date-fns";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { canAccommodate } from "@/lib/capacity";
import { getExistingCapacityBlocks } from "@/lib/capacity-blocks";
import { calculateBookingPrice } from "@/lib/pricing";
import { getAvailableSubscriptionHours } from "@/lib/subscription";
import { getPricingSettings } from "@/lib/pricing-settings";
import { usesStripeCheckout } from "@/lib/checkout-provider";
import { getStripe } from "@/lib/stripe";
import { createWooCheckoutSession } from "@/lib/woocommerce";
import { findNextAvailableSlot } from "@/lib/find-next-slot";
import {
  toDateInputValue,
  toTimeInputValue,
  isBookingStartInPast,
  isWholeHourDate,
} from "@/lib/booking-slots";
import { getStartTimeAvailabilityForDate } from "@/lib/booking-availability";
import { WORKSHOP_CONFIG, isValidBookingHours } from "@/lib/config";

import { findPotteryWheelConflicts } from "@/lib/pottery-wheels-db";
import { validatePotteryWheelReservations } from "@/lib/pottery-wheels";

const potteryWheelReservationSchema = z.object({
  wheelNumber: z.number().int().min(1).max(WORKSHOP_CONFIG.totalPotteryWheels),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
});

const bookingSchema = z.object({
  hours: z
    .number()
    .int()
    .refine(isValidBookingHours, { message: "Ugyldigt antal timer" }),
  persons: z.number().int().min(1).max(10),
  startTime: z.string().datetime(),
  potteryWheelReservations: z.array(potteryWheelReservationSchema).default([]),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = bookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const { hours, persons, startTime, potteryWheelReservations } = parsed.data;
    const start = new Date(startTime);

    if (isBookingStartInPast(start)) {
      return NextResponse.json(
        { error: "Starttidspunktet ligger i fortiden — vælg et senere tidspunkt" },
        { status: 400 }
      );
    }

    if (!isWholeHourDate(start)) {
      return NextResponse.json(
        { error: "Bookingen skal starte på et helt timetal (fx kl. 10:00)" },
        { status: 400 }
      );
    }

    const end = addHours(start, hours);

    const wheelValidationError = validatePotteryWheelReservations(
      potteryWheelReservations,
      start,
      end,
      persons
    );
    if (wheelValidationError) {
      return NextResponse.json({ error: wheelValidationError }, { status: 400 });
    }

    const wheelConflictError = await findPotteryWheelConflicts(potteryWheelReservations);
    if (wheelConflictError) {
      return NextResponse.json({ error: wheelConflictError }, { status: 409 });
    }

    const existingBookings = await getExistingCapacityBlocks(start, end);

    const capacityCheck = canAccommodate(start, hours, persons, existingBookings);
    if (!capacityCheck.ok) {
      return NextResponse.json({ error: capacityCheck.reason }, { status: 409 });
    }

    const subscriptionHoursAvailable = await getAvailableSubscriptionHours(session.user.id);
    const availableHours =
      subscriptionHoursAvailable === Infinity ? hours : subscriptionHoursAvailable;

    const pricingSettings = await getPricingSettings();
    const pricing = calculateBookingPrice(
      {
        hours,
        persons,
        potteryWheelReservations,
        subscriptionHoursAvailable: availableHours,
      },
      pricingSettings
    );

    const totalPriceOre = pricing.totalPriceOre;

    const booking = await db.booking.create({
      data: {
        userId: session.user.id,
        startTime: start,
        endTime: end,
        hours,
        persons,
        subscriptionHoursUsed: pricing.subscriptionHoursUsed,
        extraHoursPaid: pricing.extraHours,
        totalPriceOre,
        status: totalPriceOre === 0 ? "CONFIRMED" : "PENDING",
        potteryWheelReservations: {
          create: potteryWheelReservations.map((reservation) => ({
            wheelNumber: reservation.wheelNumber,
            startTime: new Date(reservation.startTime),
            endTime: new Date(reservation.endTime),
          })),
        },
      },
    });

    if (totalPriceOre === 0) {
      const { recordSubscriptionHoursUsed } = await import("@/lib/subscription");
      if (pricing.subscriptionHoursUsed > 0) {
        await recordSubscriptionHoursUsed(session.user.id, pricing.subscriptionHoursUsed);
      }

      return NextResponse.json({
        bookingId: booking.id,
        requiresPayment: false,
        confirmed: true,
      });
    }

    if (!usesStripeCheckout()) {
      const { checkoutUrl } = await createWooCheckoutSession({
        kind: "BOOKING",
        userId: session.user.id,
        bookingId: booking.id,
      });

      return NextResponse.json({
        bookingId: booking.id,
        requiresPayment: true,
        checkoutUrl,
      });
    }

    const wheelDescription =
      potteryWheelReservations.length > 0
        ? ` · ${potteryWheelReservations.length} drejeskive(r) reserveret`
        : "";

    const stripeSession = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email ?? undefined,
      invoice_creation: { enabled: true },
      line_items: [
        {
          price_data: {
            currency: "dkk",
            product_data: {
              name: `Værkstedbooking — ${hours} timer`,
              description: `${persons} person(er)${wheelDescription}`,
            },
            unit_amount: totalPriceOre,
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: booking.id,
        userId: session.user.id,
        subscriptionHoursUsed: String(pricing.subscriptionHoursUsed),
      },
      success_url: `${process.env.NEXTAUTH_URL}/booking/bekraeftelse?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXTAUTH_URL}/book?cancelled=true`,
    });

    await db.booking.update({
      where: { id: booking.id },
      data: { stripeSessionId: stripeSession.id },
    });

    return NextResponse.json({
      bookingId: booking.id,
      requiresPayment: true,
      checkoutUrl: stripeSession.url,
    });
  } catch {
    return NextResponse.json({ error: "Kunne ikke oprette booking" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const hours = parseInt(searchParams.get("hours") ?? "1", 10);
  const persons = parseInt(searchParams.get("persons") ?? "1", 10);

  if (!isValidBookingHours(hours)) {
    return NextResponse.json({ error: "Ugyldigt antal timer" }, { status: 400 });
  }

  if (searchParams.get("nextAvailable") === "true") {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
    }

    const slot = await findNextAvailableSlot(hours, persons, getExistingCapacityBlocks);

    if (!slot) {
      return NextResponse.json({ error: "Ingen ledige tider de næste 14 dage" }, { status: 404 });
    }

    return NextResponse.json({
      startTime: slot.toISOString(),
      date: toDateInputValue(slot),
      time: toTimeInputValue(slot),
    });
  }

  const dateParam = searchParams.get("date");
  if (dateParam) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      return NextResponse.json({ error: "Ugyldig dato" }, { status: 400 });
    }

    const startTimes = await getStartTimeAvailabilityForDate(dateParam, hours, persons);

    return NextResponse.json({ startTimes });
  }

  const startTime = searchParams.get("startTime");

  if (!startTime) {
    return NextResponse.json({ error: "startTime eller date påkrævet" }, { status: 400 });
  }

  const start = new Date(startTime);

  if (!isWholeHourDate(start)) {
    return NextResponse.json(
      { error: "Starttid skal være et helt timetal (fx kl. 10:00)" },
      { status: 400 }
    );
  }

  const end = addHours(start, hours);

  const existingBookings = await getExistingCapacityBlocks(start, end);

  const capacityCheck = canAccommodate(start, hours, persons, existingBookings);

  return NextResponse.json({
    canBook: capacityCheck.ok,
    reason: capacityCheck.reason,
    occupancy: capacityCheck.occupancy.map((slot) => ({
      hour: slot.hour.toISOString(),
      occupied: slot.occupied,
      available: slot.available,
      isFull: slot.isFull,
    })),
  });
}
