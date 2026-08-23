/**
 * Import workshop courses from a Google Calendar .ics export.
 *
 * Usage:
 *   npx tsx scripts/import-courses.ts /path/to/calendar.ics
 *   npx tsx scripts/import-courses.ts /path/to/calendar.ics --future-only
 *   npx tsx scripts/import-courses.ts /path/to/calendar.ics --dry-run
 */
import "dotenv/config";
import { readFileSync } from "fs";
import { resolve } from "path";
import { isBefore } from "date-fns";
import { parseIcsContent } from "../src/lib/workshop-courses/parse-ics";
import { WORKSHOP_CONFIG } from "../src/lib/config";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

neonConfig.webSocketConstructor = require("ws");

const args = process.argv.slice(2);
const filePath = args.find((a) => !a.startsWith("--"));
const futureOnly = args.includes("--future-only");
const dryRun = args.includes("--dry-run");

if (!filePath) {
  console.error("Usage: npx tsx scripts/import-courses.ts <path-to.ics> [--future-only] [--dry-run]");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

async function main() {
  const absolutePath = resolve(filePath!);
  const content = readFileSync(absolutePath, "utf-8");
  let events = parseIcsContent(content);

  const now = new Date();
  if (futureOnly) {
    events = events.filter((e) => !isBefore(e.endTime, now));
  }

  console.log(`Parsed ${events.length} kursusbegivenheder fra ${absolutePath}`);
  if (events.length === 0) {
    console.log("Ingen kurser at importere.");
    return;
  }

  const sampleTitles = [...new Set(events.map((e) => e.title))].slice(0, 10);
  console.log("Eksempler:", sampleTitles.join(", "));

  if (dryRun) {
    console.log(`Dry-run: ville importere ${events.length} kurser.`);
    return;
  }

  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
  const db = new PrismaClient({ adapter });

  const batchSize = 10;
  let imported = 0;

  for (let i = 0; i < events.length; i += batchSize) {
    const batch = events.slice(i, i + batchSize);
    await db.workshopCourse.createMany({
      data: batch.map((event) => ({
        title: event.title,
        startTime: event.startTime,
        endTime: event.endTime,
        blocksCapacity: WORKSHOP_CONFIG.maxCapacity,
      })),
    });
    imported += batch.length;
    process.stdout.write(`\rImporteret ${imported}/${events.length}...`);
  }

  console.log(`\nFærdig: ${imported} kurser importeret.`);
  await db.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
