ALTER TABLE "User" ADD COLUMN "welcomeSeenAt" TIMESTAMP(3);

-- Eksisterende brugere skal ikke se velkomst igen
UPDATE "User" SET "welcomeSeenAt" = "createdAt" WHERE "welcomeSeenAt" IS NULL;