import { NextResponse } from "next/server";
import { z } from "zod";
import { completeWooCheckoutSession } from "@/lib/woocommerce-fulfillment";
import { verifyWooApiAuth } from "@/lib/woocommerce";

const webhookSchema = z.object({
  event: z.enum(["order.completed", "order.processing"]),
  checkoutToken: z.string().min(1),
  wooOrderId: z.string().min(1),
  wooSubscriptionId: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  if (!verifyWooApiAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = webhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldig payload" },
        { status: 400 }
      );
    }

    const { checkoutToken, wooOrderId, wooSubscriptionId } = parsed.data;

    const result = await completeWooCheckoutSession(
      checkoutToken,
      wooOrderId,
      wooSubscriptionId
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("woocommerce webhook", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Kunne ikke fuldføre checkout",
      },
      { status: 500 }
    );
  }
}