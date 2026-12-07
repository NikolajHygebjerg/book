import { formatDKK } from "@/lib/config";

export function SubscriptionPlanPrice({
  monthlyPriceOre,
  monthlyListPriceOre,
}: {
  monthlyPriceOre: number;
  monthlyListPriceOre?: number | null;
}) {
  const showListPrice =
    monthlyListPriceOre != null && monthlyListPriceOre > monthlyPriceOre;

  return (
    <p className="text-3xl font-bold text-stone-900 mt-2">
      {showListPrice && (
        <span className="text-lg font-semibold line-through text-stone-400 mr-2">
          {formatDKK(monthlyListPriceOre)}
        </span>
      )}
      {formatDKK(monthlyPriceOre)}
      <span className="text-sm font-normal text-stone-500">/md</span>
    </p>
  );
}