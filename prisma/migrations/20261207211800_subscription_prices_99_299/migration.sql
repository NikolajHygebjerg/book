UPDATE "SubscriptionPlanConfig"
SET "monthlyPriceOre" = 9900, "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'BASIS';

UPDATE "SubscriptionPlanConfig"
SET "monthlyPriceOre" = 29900, "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'PLUS';

UPDATE "SubscriptionPlanConfig"
SET "monthlyPriceOre" = 99900, "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'UNLIMITED';