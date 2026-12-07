UPDATE "SubscriptionPlanConfig"
SET
  "name" = 'Max',
  "description" = '50 timer om måneden i værkstedet',
  "hoursPerMonth" = 50,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'UNLIMITED';