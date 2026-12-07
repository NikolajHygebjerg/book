ALTER TYPE "SubscriptionPlan" ADD VALUE 'KAMPAGNE';

INSERT INTO "SubscriptionPlanConfig" (
  "plan",
  "name",
  "description",
  "hoursPerMonth",
  "monthlyPriceOre",
  "monthlyListPriceOre",
  "updatedAt"
)
VALUES (
  'KAMPAGNE',
  'Kampagne',
  '1 time om måneden — kun via invitation',
  1,
  100,
  NULL,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("plan") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "hoursPerMonth" = EXCLUDED."hoursPerMonth",
  "monthlyPriceOre" = EXCLUDED."monthlyPriceOre",
  "updatedAt" = CURRENT_TIMESTAMP;