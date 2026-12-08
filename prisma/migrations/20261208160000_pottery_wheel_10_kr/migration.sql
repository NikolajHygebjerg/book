UPDATE "PricingConfig"
SET "potteryWheelPerHourOre" = 1000,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'default';