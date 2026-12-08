UPDATE "SubscriptionPlanConfig"
SET
  "description" = '5 timer om måneden i værkstedet (Normalpris 150 kr)',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'BASIS';

UPDATE "SubscriptionPlanConfig"
SET
  "description" = '15 timer om måneden i værkstedet (Normalpris 450 kr)',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'PLUS';

UPDATE "SubscriptionPlanConfig"
SET
  "name" = 'Max',
  "description" = '60 timer om måneden i værkstedet (Normalpris 1800 kr)',
  "hoursPerMonth" = 60,
  "monthlyListPriceOre" = 180000,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'UNLIMITED';