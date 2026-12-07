import { isWooCommerceEnabled } from "@/lib/woocommerce";

/** Stripe bruges kun hvis WooCommerce ikke er konfigureret. */
export function usesStripeCheckout(): boolean {
  return !isWooCommerceEnabled() && Boolean(process.env.STRIPE_SECRET_KEY);
}