import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { usesStripeCheckout } from "@/lib/checkout-provider";
import { getStripe } from "@/lib/stripe";
import {
  createWooCheckoutSession,
  getWooStoreUrl,
  isWooCommerceEnabled,
} from "@/lib/woocommerce";
import { SubscriptionPlan } from "@/generated/prisma/client";
import { getPricingSettings } from "@/lib/pricing-settings";
import { SubscriptionPlanKey } from "@/lib/config";

const subscribeSchema = z.object({
  plan: z.enum(["BASIS", "PLUS", "UNLIMITED"]),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  try {
    const existing = await db.subscription.findFirst({
      where: {
        userId: session.user.id,
        status: "ACTIVE",
      },
    });

    if (existing) {
      if (isWooCommerceEnabled()) {
        const accountPath =
          process.env.WOOCOMMERCE_MY_ACCOUNT_SUBSCRIPTIONS_PATH?.trim() ||
          "/min-konto/abonnementer/";
        return NextResponse.json({
          portalUrl: `${getWooStoreUrl()}${accountPath.startsWith("/") ? accountPath : `/${accountPath}`}`,
        });
      }

      if (existing.stripeSubscriptionId && existing.stripeCustomerId) {
        const stripeSession = await getStripe().billingPortal.sessions.create({
          customer: existing.stripeCustomerId,
          return_url: `${process.env.NEXTAUTH_URL}/min-side`,
        });
        return NextResponse.json({ portalUrl: stripeSession.url });
      }

      return NextResponse.json(
        { error: "Abonnementet kan ikke administreres her. Kontakt værkstedet." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = subscribeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Ugyldig plan" }, { status: 400 });
    }

    const plan = parsed.data.plan as SubscriptionPlan;
    const pricingSettings = await getPricingSettings();
    const planKey = plan as SubscriptionPlanKey;
    const planPricing = pricingSettings.subscriptions[planKey];

    if (!planPricing) {
      return NextResponse.json({ error: "Ukendt abonnement" }, { status: 400 });
    }

    if (!usesStripeCheckout()) {
      const productIdEnv: Record<SubscriptionPlan, string | undefined> = {
        BASIS: process.env.WOOCOMMERCE_PRODUCT_ID_BASIS,
        PLUS: process.env.WOOCOMMERCE_PRODUCT_ID_PLUS,
        UNLIMITED: process.env.WOOCOMMERCE_PRODUCT_ID_UNLIMITED,
        KAMPAGNE: process.env.WOOCOMMERCE_PRODUCT_ID_KAMPAGNE,
      };
      const productEnvKey = `WOOCOMMERCE_PRODUCT_ID_${plan}`;
      if (!productIdEnv[plan]?.trim()) {
        return NextResponse.json(
          {
            error: `${productEnvKey} mangler i Vercel — tilføj WooCommerce produkt-ID og redeploy.`,
          },
          { status: 503 }
        );
      }

      const { checkoutUrl } = await createWooCheckoutSession({
        kind: "SUBSCRIPTION",
        userId: session.user.id,
        plan,
      });

      return NextResponse.json({ checkoutUrl });
    }

    const stripeSession = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer_email: session.user.email ?? undefined,
      line_items: [
        {
          price_data: {
            currency: "dkk",
            product_data: {
              name: `Abonnement — ${planPricing.name}`,
              description: planPricing.description,
            },
            unit_amount: planPricing.monthlyPriceOre,
            recurring: { interval: "month" },
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId: session.user.id,
        plan,
      },
      success_url: `${process.env.NEXTAUTH_URL}/min-side?success=true`,
      cancel_url: `${process.env.NEXTAUTH_URL}/min-side?cancelled=true`,
    });

    return NextResponse.json({ checkoutUrl: stripeSession.url });
  } catch (error) {
    console.error("POST /api/subscriptions", error);
    const message =
      error instanceof Error ? error.message : "Kunne ikke starte abonnement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  const subscription = await db.subscription.findFirst({
    where: { userId: session.user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  const { getMonthlyHoursUsed, getAvailableSubscriptionHours } = await import(
    "@/lib/subscription"
  );

  const hoursUsed = await getMonthlyHoursUsed(session.user.id);
  const hoursAvailable = await getAvailableSubscriptionHours(session.user.id);

  return NextResponse.json({
    subscription,
    hoursUsed,
    hoursAvailable: hoursAvailable === Infinity ? "unlimited" : hoursAvailable,
  });
}
