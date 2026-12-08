UPDATE "SubscriptionPlanConfig"
SET "monthlyPriceOre" = 28000,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'PLUS';