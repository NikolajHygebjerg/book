import { db } from "./db";
import { BookingSlot } from "./capacity";
import { WORKSHOP_CONFIG } from "./config";
import { fetchWorkshopCourseCapacityBlocks } from "./workshop-courses";

export async function getExistingCapacityBlocks(
  rangeStart: Date,
  rangeEnd: Date
): Promise<BookingSlot[]> {
  const [bookings, courseBlocks] = await Promise.all([
    db.booking.findMany({
      where: {
        status: "CONFIRMED",
        startTime: { lt: rangeEnd },
        endTime: { gt: rangeStart },
      },
      select: {
        startTime: true,
        endTime: true,
        persons: true,
      },
    }),
    fetchWorkshopCourseCapacityBlocks(rangeStart, rangeEnd),
  ]);

  return [...bookings, ...courseBlocks];
}

export function courseBlockReason(
  occupancy: number,
  persons: number
): string | undefined {
  if (occupancy >= WORKSHOP_CONFIG.maxCapacity) {
    return `Værkstedet er optaget af kursus eller fuld booking (${WORKSHOP_CONFIG.maxCapacity}/${WORKSHOP_CONFIG.maxCapacity} pladser)`;
  }
  if (occupancy + persons > WORKSHOP_CONFIG.maxCapacity) {
    return `Ikke nok plads (${occupancy}/${WORKSHOP_CONFIG.maxCapacity} optaget)`;
  }
  return undefined;
}
