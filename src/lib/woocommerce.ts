import { createHash, randomBytes } from "crypto";
import { addMinutes } from "date-fns";
import {
  SubscriptionPlan,
  WooCheckoutKind,
} from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { SubscriptionPlanKey } from "@/lib/config";

export function isWooCommerceEnabled(): boolean {
  return Boolean(
    process.env.WOOCOMMERCE_STORE_URL?.trim() &&
      process.env.WOOCOMMERCE_API_SECRET?.trim()
  );
}

export function getWooStoreUrl(): string {
  const base = process.env.WOOCOMMERCE_STORE_URL?.trim();
  if (!base) throw new Error("WOOCOMMERCE_STORE_URL mangler");
  return base.replace(/\/$/, "");
}

export function buildWooCheckoutRedirectUrl(token: string): string {
  return `${getWooStoreUrl()}/?begejstring_checkout=${encodeURIComponent(token)}`;
}

export function verifyWooApiAuth(request: Request): boolean {
  const secret = process.env.WOOCOMMERCE_API_SECRET;
  if (!secret) return false;

  const authHeader = request.headers.get("authorization");
  if (authHeader === `Bearer ${secret}`) return true;

  const headerSecret = request.headers.get("x-begejstring-secret");
  return headerSecret === secret;
}

function createCheckoutToken(): string {
  return randomBytes(24).toString("hex");
}

export function getWooProductIdForPlan(plan: SubscriptionPlan): number | null {
  const map: Record<SubscriptionPlan, string | undefined> = {
    BASIS: process.env.WOOCOMMERCE_PRODUCT_ID_BASIS,
    PLUS: process.env.WOOCOMMERCE_PRODUCT_ID_PLUS,
    UNLIMITED: process.env.WOOCOMMERCE_PRODUCT_ID_UNLIMITED,
    KAMPAGNE: process.env.WOOCOMMERCE_PRODUCT_ID_KAMPAGNE,
  };
  const raw = map[plan];
  if (!raw) return null;
  const id = parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
}

export function getWooBookingProductId(): number | null {
  const raw = process.env.WOOCOMMERCE_PRODUCT_ID_BOOKING;
  if (!raw) return null;
  const id = parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
}

type CreateWooCheckoutParams = {
  kind: WooCheckoutKind;
  userId: string;
  bookingId?: string;
  plan?: SubscriptionPlan;
  upgradeFromBooking?: boolean;
  previousWooSubscriptionId?: string | null;
};

export async function createWooCheckoutSession(params: CreateWooCheckoutParams) {
  if (!isWooCommerceEnabled()) {
    throw new Error("WooCommerce er ikke konfigureret");
  }

  const userExists = await db.user.findUnique({
    where: { id: params.userId },
    select: { id: true },
  });
  if (!userExists) {
    throw new Error(
      "Bruger findes ikke i databasen — log ud og log ind igen på book.begejstring.dk"
    );
  }

  const token = createCheckoutToken();
  const expiresAt = addMinutes(new Date(), 45);

  const session = await db.wooCheckoutSession.create({
    data: {
      token,
      kind: params.kind,
      userId: params.userId,
      bookingId: params.bookingId,
      plan: params.plan,
      upgradeFromBooking: params.upgradeFromBooking ?? false,
      previousWooSubscriptionId: params.previousWooSubscriptionId ?? undefined,
      expiresAt,
    },
  });

  return {
    session,
    checkoutUrl: buildWooCheckoutRedirectUrl(token),
  };
}

export function planKey(plan: SubscriptionPlan): SubscriptionPlanKey {
  return plan as SubscriptionPlanKey;
}

export function stableUserMeta(userId: string): string {
  return createHash("sha256").update(userId).digest("hex").slice(0, 16);
}