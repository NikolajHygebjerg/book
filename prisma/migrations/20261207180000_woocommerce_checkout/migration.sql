-- CreateEnum
CREATE TYPE "WooCheckoutKind" AS ENUM ('BOOKING', 'SUBSCRIPTION', 'SUBSCRIPTION_UPGRADE');

-- CreateTable
CREATE TABLE "WooCheckoutSession" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "kind" "WooCheckoutKind" NOT NULL,
    "userId" TEXT NOT NULL,
    "bookingId" TEXT,
    "plan" "SubscriptionPlan",
    "upgradeFromBooking" BOOLEAN NOT NULL DEFAULT false,
    "previousWooSubscriptionId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "wooOrderId" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WooCheckoutSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WooCheckoutSession_token_key" ON "WooCheckoutSession"("token");

-- CreateIndex
CREATE UNIQUE INDEX "WooCheckoutSession_bookingId_key" ON "WooCheckoutSession"("bookingId");

-- CreateIndex
CREATE INDEX "WooCheckoutSession_userId_idx" ON "WooCheckoutSession"("userId");

-- CreateIndex
CREATE INDEX "WooCheckoutSession_expiresAt_idx" ON "WooCheckoutSession"("expiresAt");

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN "wooOrderId" TEXT,
ADD COLUMN "wooSubscriptionId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_wooSubscriptionId_key" ON "Subscription"("wooSubscriptionId");

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "wooOrderId" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN "wooOrderId" TEXT;

-- AddForeignKey
ALTER TABLE "WooCheckoutSession" ADD CONSTRAINT "WooCheckoutSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WooCheckoutSession" ADD CONSTRAINT "WooCheckoutSession_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;