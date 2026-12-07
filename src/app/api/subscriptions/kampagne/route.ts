import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { usesStripeCheckout } from "@/lib/checkout-provider";
import { createWooCheckoutSession } from "@/lib/woocommerce";
import {
  PROMO_PLAN,
  isPromoSubscriptionConfigured,
  isValidPromoAccessKey,
} from "@/lib/promo-subscription";

const bodySchema = z.object({
  accessKey: z.string().min(8),
});

export async function POST(request: Request) {
  if (!isPromoSubscriptionConfigured()) {
    return NextResponse.json({ error: "Kampagneabonnement er ikke aktiveret" }, { status: 404 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Ugyldig anmodning" }, { status: 400 });
    }

    if (!isValidPromoAccessKey(parsed.data.accessKey)) {
      return NextResponse.json({ error: "Forkert adgangskode" }, { status: 403 });
    }

    if (usesStripeCheckout()) {
      return NextResponse.json(
        { error: "Kampagneabonnement kræver WooCommerce-checkout" },
        { status: 503 }
      );
    }

    if (!process.env.WOOCOMMERCE_PRODUCT_ID_KAMPAGNE?.trim()) {
      return NextResponse.json(
        { error: "WOOCOMMERCE_PRODUCT_ID_KAMPAGNE mangler på serveren" },
        { status: 503 }
      );
    }

    const { checkoutUrl } = await createWooCheckoutSession({
      kind: "SUBSCRIPTION",
      userId: session.user.id,
      plan: PROMO_PLAN,
    });

    return NextResponse.json({ checkoutUrl });
  } catch (error) {
    console.error("POST /api/subscriptions/kampagne", error);
    const message =
      error instanceof Error ? error.message : "Kunne ikke starte kampagneabonnement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}