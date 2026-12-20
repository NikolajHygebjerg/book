import { SUBSCRIPTION_INTRO_OFFER_LABEL } from "@/lib/config";

export function SubscriptionIntroOfferBadge() {
  return (
    <span className="mb-2 inline-block w-fit rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
      {SUBSCRIPTION_INTRO_OFFER_LABEL}
    </span>
  );
}

export function SubscriptionIntroOfferNotice({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return <p className={`text-sm text-stone-600 ${className}`.trim()}>{text}</p>;
}