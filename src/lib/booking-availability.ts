import { addHours } from "date-fns";
import { canAccommodate, calculateOccupancy } from "./capacity";
import { getExistingCapacityBlocks } from "./capacity-blocks";
import { getSelectableBookingHours, parseBookingDateTime } from "./booking-slots";

export type StartTimeAvailability = {
  time: string;
  occupied: number;
  available: number;
  isFull: boolean;
  canBook: boolean;
};

export async function getStartTimeAvailabilityForDate(
  date: string,
  bookingHours: number,
  persons: number
): Promise<StartTimeAvailability[]> {
  const selectableHours = getSelectableBookingHours(date);
  if (selectableHours.length === 0) return [];

  const rangeStart = parseBookingDateTime(date, selectableHours[0]!);
  const lastStart = parseBookingDateTime(
    date,
    selectableHours[selectableHours.length - 1]!
  );
  const rangeEnd = addHours(lastStart, bookingHours);

  const existingBookings = await getExistingCapacityBlocks(rangeStart, rangeEnd);

  return selectableHours.map((time) => {
    const start = parseBookingDateTime(date, time);
    const firstHour = calculateOccupancy(start, 1, existingBookings)[0]!;
    const check = canAccommodate(start, bookingHours, persons, existingBookings);

    return {
      time,
      occupied: firstHour.occupied,
      available: firstHour.available,
      isFull: firstHour.isFull,
      canBook: check.ok,
    };
  });
}