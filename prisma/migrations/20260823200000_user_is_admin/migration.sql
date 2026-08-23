-- Add admin flag to users
ALTER TABLE "User" ADD COLUMN "isAdmin" BOOLEAN NOT NULL DEFAULT false;

-- Bootstrap existing admin account
UPDATE "User" SET "isAdmin" = true WHERE LOWER("email") = LOWER('nikolaj@idevaerket.dk');
