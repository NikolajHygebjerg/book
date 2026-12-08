UPDATE "SubscriptionPlanConfig"
SET
  "name" = 'Ansat',
  "description" = 'Ubegrænset timer — kun til ansatte via invitation',
  "hoursPerMonth" = 0,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'KAMPAGNE';