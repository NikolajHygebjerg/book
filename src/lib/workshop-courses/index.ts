import { db } from "../db";
import { WORKSHOP_CONFIG } from "../config";
import { BookingSlot } from "../capacity";
import { WorkshopCalendarEvent } from "../calendar/types";

export function courseToCalendarEvent(course: {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  blocksCapacity: number;
}): WorkshopCalendarEvent {
  return {
    id: course.id,
    source: "course",
    title: course.title,
    startTime: course.startTime,
    endTime: course.endTime,
    persons: course.blocksCapacity,
    firstName: course.title,
  };
}

export async function fetchWorkshopCoursesInRange(
  rangeStart: Date,
  rangeEnd: Date
): Promise<WorkshopCalendarEvent[]> {
  const courses = await db.workshopCourse.findMany({
    where: {
      startTime: { lt: rangeEnd },
      endTime: { gt: rangeStart },
    },
    orderBy: { startTime: "asc" },
  });

  return courses.map(courseToCalendarEvent);
}

export async function fetchWorkshopCourseCapacityBlocks(
  rangeStart: Date,
  rangeEnd: Date
): Promise<BookingSlot[]> {
  const courses = await db.workshopCourse.findMany({
    where: {
      startTime: { lt: rangeEnd },
      endTime: { gt: rangeStart },
    },
    select: {
      startTime: true,
      endTime: true,
      blocksCapacity: true,
    },
  });

  return courses.map((course) => ({
    startTime: course.startTime,
    endTime: course.endTime,
    persons: course.blocksCapacity ?? WORKSHOP_CONFIG.maxCapacity,
  }));
}

export { parseIcsContent, isBookingIcsEvent } from "./parse-ics";
export { parseCourseCsv } from "./parse-csv";
