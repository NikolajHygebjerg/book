-- AlterTable
ALTER TABLE "SubscriptionPlanConfig" ADD COLUMN "monthlyListPriceOre" INTEGER;

UPDATE "SubscriptionPlanConfig"
SET "monthlyPriceOre" = 12000, "monthlyListPriceOre" = 15000, "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'BASIS';

UPDATE "SubscriptionPlanConfig"
SET "monthlyPriceOre" = 35000, "monthlyListPriceOre" = 45000, "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'PLUS';

UPDATE "SubscriptionPlanConfig"
SET "monthlyListPriceOre" = NULL, "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'UNLIMITED';