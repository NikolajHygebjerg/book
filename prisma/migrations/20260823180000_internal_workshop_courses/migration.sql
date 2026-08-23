-- Drop Google Calendar integration
DROP TABLE IF EXISTS "GoogleCalendarIntegration";

-- Remove Google event reference from bookings
DROP INDEX IF EXISTS "Booking_googleEventId_key";
ALTER TABLE "Booking" DROP COLUMN IF EXISTS "googleEventId";

-- Internal workshop courses (block capacity during course hours)
CREATE TABLE "WorkshopCourse" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "blocksCapacity" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkshopCourse_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WorkshopCourse_startTime_endTime_idx" ON "WorkshopCourse"("startTime", "endTime");
