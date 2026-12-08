import { addWeeks, isBefore, isEqual } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { parseLocalIsoInWorkshopZone, WORKSHOP_TIMEZONE } from "../booking-slots";

export type ParsedIcsEvent = {
  title: string;
  startTime: Date;
  endTime: Date;
};

type RawIcsEvent = {
  title: string;
  startTime: Date | null;
  endTime: Date | null;
  rrule: string | null;
  exdates: Date[];
  status: string | null;
  transparent: boolean;
};

const BOOKING_SUMMARY_PATTERN = /\sGodkendt:\s*\d+/i;

export function isBookingIcsEvent(title: string): boolean {
  return BOOKING_SUMMARY_PATTERN.test(title);
}

function unfoldIcsLines(content: string): string[] {
  const raw = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const lines: string[] = [];

  for (const line of raw) {
    if (line.startsWith(" ") || line.startsWith("\t")) {
      lines[lines.length - 1] += line.slice(1);
    } else {
      lines.push(line);
    }
  }

  return lines;
}

function parseIcsProperty(line: string): { name: string; params: Record<string, string>; value: string } | null {
  const colonIndex = line.indexOf(":");
  if (colonIndex === -1) return null;

  const namePart = line.slice(0, colonIndex);
  const value = line.slice(colonIndex + 1);
  const [name, ...paramParts] = namePart.split(";");
  const params: Record<string, string> = {};

  for (const part of paramParts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1);
  }

  if (!name) return null;
  return { name: name.toUpperCase(), params, value };
}

function parseIcsDateValue(value: string, params: Record<string, string> = {}): Date | null {
  const trimmed = value.trim();
  const tzid = params.TZID ?? (params.VALUE !== "DATE" ? WORKSHOP_TIMEZONE : undefined);

  if (/^\d{8}T\d{6}Z$/.test(trimmed)) {
    return new Date(
      `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}T${trimmed.slice(9, 11)}:${trimmed.slice(11, 13)}:${trimmed.slice(13, 15)}Z`
    );
  }

  if (/^\d{8}T\d{6}$/.test(trimmed)) {
    const iso = `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}T${trimmed.slice(9, 11)}:${trimmed.slice(11, 13)}:${trimmed.slice(13, 15)}`;
    if (tzid === WORKSHOP_TIMEZONE) {
      return parseLocalIsoInWorkshopZone(iso);
    }
    if (tzid) {
      return new Date(new TZDate(iso, tzid).getTime());
    }
    return new Date(iso);
  }

  if (/^\d{8}$/.test(trimmed)) {
    const iso = `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}T00:00:00`;
    if (tzid === WORKSHOP_TIMEZONE) {
      return parseLocalIsoInWorkshopZone(iso);
    }
    if (tzid) {
      return new Date(new TZDate(iso, tzid).getTime());
    }
    return new Date(iso);
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

function parseRrule(rrule: string): { freq: string; count?: number; until?: Date; interval?: number } {
  const parts = Object.fromEntries(
    rrule.split(";").map((part) => {
      const [key, val] = part.split("=");
      return [key.toUpperCase(), val];
    })
  );

  const result: { freq: string; count?: number; until?: Date; interval?: number } = {
    freq: parts.FREQ ?? "",
  };

  if (parts.COUNT) result.count = parseInt(parts.COUNT, 10);
  if (parts.INTERVAL) result.interval = parseInt(parts.INTERVAL, 10);
  if (parts.UNTIL) {
    const untilVal = parts.UNTIL;
    if (/^\d{8}T\d{6}Z?$/.test(untilVal)) {
      const z = untilVal.endsWith("Z") ? "Z" : "";
      const v = untilVal.replace(/Z$/, "");
      result.until = new Date(
        `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}T${v.slice(9, 11)}:${v.slice(11, 13)}:${v.slice(13, 15)}${z}`
      );
    } else if (/^\d{8}$/.test(untilVal)) {
      result.until = new Date(`${untilVal.slice(0, 4)}-${untilVal.slice(4, 6)}-${untilVal.slice(6, 8)}T23:59:59Z`);
    }
  }

  return result;
}

function datesEqual(a: Date, b: Date): boolean {
  return Math.abs(a.getTime() - b.getTime()) < 60_000;
}

function expandRecurringEvent(event: RawIcsEvent): ParsedIcsEvent[] {
  if (!event.startTime || !event.endTime || !event.rrule) return [];

  const { freq, count, until, interval = 1 } = parseRrule(event.rrule);
  if (freq !== "WEEKLY") {
    return [];
  }

  const durationMs = event.endTime.getTime() - event.startTime.getTime();
  const occurrences: ParsedIcsEvent[] = [];
  let currentStart = event.startTime;
  let i = 0;
  const maxOccurrences = count ?? 500;

  while (i < maxOccurrences) {
    if (until && isBefore(until, currentStart)) break;

    const isExcluded = event.exdates.some((ex) => datesEqual(ex, currentStart));
    if (!isExcluded) {
      occurrences.push({
        title: event.title.trim() || "Kursus",
        startTime: currentStart,
        endTime: new Date(currentStart.getTime() + durationMs),
      });
    }

    i++;
    if (count && i >= count) break;

    const nextStart = addWeeks(currentStart, interval);
    if (isEqual(nextStart, currentStart) || isBefore(nextStart, currentStart)) break;
    currentStart = nextStart;

    if (!count && until && isBefore(until, currentStart)) break;
    if (!count && !until && i >= maxOccurrences) break;
  }

  return occurrences;
}

function rawEventToParsed(event: RawIcsEvent): ParsedIcsEvent[] {
  if (event.status === "CANCELLED") return [];
  if (event.transparent) return [];

  const title = event.title.trim() || "Kursus";
  if (isBookingIcsEvent(title)) return [];

  if (event.rrule) {
    return expandRecurringEvent(event);
  }

  if (!event.startTime || !event.endTime || event.endTime <= event.startTime) {
    return [];
  }

  return [{ title, startTime: event.startTime, endTime: event.endTime }];
}

function parseRawIcsEvents(content: string): RawIcsEvent[] {
  const lines = unfoldIcsLines(content);
  const events: RawIcsEvent[] = [];

  let inEvent = false;
  let current: RawIcsEvent = {
    title: "",
    startTime: null,
    endTime: null,
    rrule: null,
    exdates: [],
    status: null,
    transparent: false,
  };

  const flushEvent = () => {
    events.push(current);
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed === "BEGIN:VEVENT") {
      inEvent = true;
      current = {
        title: "",
        startTime: null,
        endTime: null,
        rrule: null,
        exdates: [],
        status: null,
        transparent: false,
      };
      continue;
    }

    if (trimmed === "END:VEVENT") {
      if (inEvent) flushEvent();
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    const prop = parseIcsProperty(trimmed);
    if (!prop) continue;

    switch (prop.name) {
      case "SUMMARY":
        current.title = unescapeIcsText(prop.value);
        break;
      case "DTSTART":
        current.startTime = parseIcsDateValue(prop.value, prop.params);
        break;
      case "DTEND":
        current.endTime = parseIcsDateValue(prop.value, prop.params);
        break;
      case "RRULE":
        current.rrule = prop.value;
        break;
      case "EXDATE": {
        const ex = parseIcsDateValue(prop.value, prop.params);
        if (ex) current.exdates.push(ex);
        break;
      }
      case "STATUS":
        current.status = prop.value.toUpperCase();
        break;
      case "TRANSP":
        current.transparent = prop.value.toUpperCase() === "TRANSPARENT";
        break;
    }
  }

  return events;
}

export function parseIcsContent(content: string): ParsedIcsEvent[] {
  const rawEvents = parseRawIcsEvents(content);
  const parsed: ParsedIcsEvent[] = [];

  for (const raw of rawEvents) {
    parsed.push(...rawEventToParsed(raw));
  }

  return parsed.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
}
