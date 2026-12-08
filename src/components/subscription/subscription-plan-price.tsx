import { formatDKK } from "@/lib/config";

export function SubscriptionPlanPrice({
  monthlyPriceOre,
}: {
  monthlyPriceOre: number;
  monthlyListPriceOre?: number | null;
}) {
  return (
    <p className="text-3xl font-bold text-stone-900 mt-2">
      {formatDKK(monthlyPriceOre)}
      <span className="text-sm font-normal text-stone-500">/md</span>
    </p>
  );
}