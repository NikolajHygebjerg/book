import { wallClockToWorkshopDate } from "../booking-slots";
import type { ParsedIcsEvent } from "./parse-ics";

const TITLE_HEADERS = new Set(["titel", "title", "navn", "kursus", "kursusnavn"]);
const DATE_HEADERS = new Set(["dato", "date"]);
const START_HEADERS = new Set(["start", "starttid", "fra", "starttime"]);
const END_HEADERS = new Set(["slut", "sluttid", "til", "end", "endtime"]);

export function parseCourseCsv(content: string): ParsedIcsEvent[] {
  const text = content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!text) {
    throw new Error("CSV-filen er tom");
  }

  const rows = parseCsvRows(text);
  if (rows.length < 2) {
    throw new Error("CSV-filen skal have en overskriftsrække og mindst ét kursus");
  }

  const headers = rows[0].map(normalizeHeader);
  const titleIndex = findHeaderIndex(headers, TITLE_HEADERS);
  const dateIndex = findHeaderIndex(headers, DATE_HEADERS);
  const startIndex = findHeaderIndex(headers, START_HEADERS);
  const endIndex = findHeaderIndex(headers, END_HEADERS);

  if (titleIndex < 0 || startIndex < 0 || endIndex < 0) {
    throw new Error("CSV-filen skal have kolonnerne Titel, Start og Slut. Dato er valgfri, hvis start og slut indeholder både dato og tid.");
  }

  const events: ParsedIcsEvent[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const line = i + 1;
    if (row.every((cell) => !cell.trim())) continue;

    const title = (row[titleIndex] ?? "").trim();
    if (!title) {
      throw new Error(`Linje ${line}: Titel mangler`);
    }
    if (title.length > 200) {
      throw new Error(`Linje ${line}: Titlen må højst være 200 tegn`);
    }
    if (/^eksempel\b/i.test(title)) continue;

    const dateValue = dateIndex >= 0 ? (row[dateIndex] ?? "").trim() : "";
    const startValue = (row[startIndex] ?? "").trim();
    const endValue = (row[endIndex] ?? "").trim();

    if (!startValue || !endValue) {
      throw new Error(`Linje ${line}: Start og slut skal udfyldes`);
    }

    const startTime = parseCourseDateTime(startValue, dateValue, line, "Start");
    const endTime = parseCourseDateTime(endValue, dateValue, line, "Slut");

    if (endTime <= startTime) {
      throw new Error(`Linje ${line}: Slut skal være efter start`);
    }

    events.push({ title, startTime, endTime });
  }

  if (events.length === 0) {
    throw new Error("Ingen kurser fundet. Ret eller slet eksempelrækkerne, og prøv igen.");
  }

  return events;
}

function parseCsvRows(content: string): string[][] {
  const delimiter = detectDelimiter(content);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      continue;
    }

    if (char === delimiter) {
      row.push(cell);
      cell = "";
      continue;
    }

    if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  if (inQuotes) {
    throw new Error("CSV-filen har et felt med manglende slutcitationstegn");
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function detectDelimiter(content: string): string {
  const firstLine = content.split("\n")[0] ?? "";
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  return semicolons >= commas ? ";" : ",";
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

function findHeaderIndex(headers: string[], names: Set<string>): number {
  return headers.findIndex((header) => names.has(header));
}

function parseCourseDateTime(
  value: string,
  dateValue: string,
  line: number,
  field: string
): Date {
  const dateTime = parseDateTimeValue(value);
  if (dateTime) return dateTime;

  const time = parseTimeValue(value);
  if (!time) {
    throw new Error(`Linje ${line}: ${field} skal være et klokkeslæt som 16:00`);
  }

  const date = parseDateValue(dateValue);
  if (!date) {
    throw new Error(`Linje ${line}: Dato mangler eller er ugyldig. Brug fx 12-01-2027`);
  }

  return wallClockToWorkshopDate(date.year, date.month, date.day, time.hour, time.minute);
}

function parseDateTimeValue(value: string): Date | null {
  const normalized = value.trim().replace(",", " ");
  const match =
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})[ T](\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?$/.exec(normalized) ??
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?$/.exec(normalized);

  if (!match) return null;

  if (match[1].length === 4) {
    return wallClockToWorkshopDate(
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
      Number(match[4]),
      Number(match[5])
    );
  }

  return wallClockToWorkshopDate(
    Number(match[3]),
    Number(match[2]),
    Number(match[1]),
    Number(match[4]),
    Number(match[5])
  );
}

function parseDateValue(value: string): { year: number; month: number; day: number } | null {
  const trimmed = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (iso) {
    return validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const danish = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(trimmed);
  if (!danish) return null;
  return validDate(Number(danish[3]), Number(danish[2]), Number(danish[1]));
}

function parseTimeValue(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] ? Number(match[3]) : 0;
  if (hour > 23 || minute > 59 || second > 59) return null;
  return { hour, minute };
}

function validDate(
  year: number,
  month: number,
  day: number
): { year: number; month: number; day: number } | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}
