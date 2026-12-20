import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import { WORKSHOP_CONFIG } from "@/lib/config";
import { parseCourseCsv, parseIcsContent } from "@/lib/workshop-courses";

const courseSchema = z.object({
  title: z.string().min(1).max(200),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  blocksCapacity: z.number().int().min(1).max(WORKSHOP_CONFIG.maxCapacity).default(WORKSHOP_CONFIG.maxCapacity),
});

const importSchema = z.object({
  ics: z.string().min(1).optional(),
  csv: z.string().min(1).optional(),
});

async function requireAdmin() {
  return requireAdminSession();
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const courses = await db.workshopCourse.findMany({
    orderBy: { startTime: "desc" },
    take: 100,
  });

  return NextResponse.json(
    courses.map((course) => ({
      id: course.id,
      title: course.title,
      startTime: course.startTime.toISOString(),
      endTime: course.endTime.toISOString(),
      blocksCapacity: course.blocksCapacity,
    }))
  );
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  try {
    const body = await request.json();

    if ("csv" in body || "ics" in body) {
      const parsed = importSchema.safeParse(body);
      if (!parsed.success || (!parsed.data.csv && !parsed.data.ics)) {
        return NextResponse.json(
          { error: parsed.success ? "CSV-fil mangler" : (parsed.error.issues[0]?.message ?? "Ugyldig fil") },
          { status: 400 }
        );
      }

      let events;
      try {
        events = parsed.data.csv
          ? parseCourseCsv(parsed.data.csv)
          : parseIcsContent(parsed.data.ics ?? "");
      } catch (error) {
        return NextResponse.json(
          { error: error instanceof Error ? error.message : "Kunne ikke læse filen" },
          { status: 400 }
        );
      }

      if (events.length === 0) {
        return NextResponse.json(
          { error: parsed.data.csv ? "Ingen kurser fundet i CSV-filen" : "Ingen begivenheder fundet i ICS-filen" },
          { status: 400 }
        );
      }

      const created = await db.workshopCourse.createMany({
        data: events.map((event) => ({
          title: event.title,
          startTime: event.startTime,
          endTime: event.endTime,
          blocksCapacity: WORKSHOP_CONFIG.maxCapacity,
        })),
      });

      return NextResponse.json({
        imported: created.count,
      });
    }

    const parsed = courseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const startTime = new Date(parsed.data.startTime);
    const endTime = new Date(parsed.data.endTime);

    if (endTime <= startTime) {
      return NextResponse.json({ error: "Sluttid skal være efter starttid" }, { status: 400 });
    }

    const course = await db.workshopCourse.create({
      data: {
        title: parsed.data.title,
        startTime,
        endTime,
        blocksCapacity: parsed.data.blocksCapacity,
      },
    });

    return NextResponse.json({
      id: course.id,
      title: course.title,
      startTime: course.startTime.toISOString(),
      endTime: course.endTime.toISOString(),
      blocksCapacity: course.blocksCapacity,
    });
  } catch {
    return NextResponse.json({ error: "Kunne ikke gemme kursus" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const updateSchema = courseSchema.extend({ id: z.string().min(1) });
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const startTime = new Date(parsed.data.startTime);
    const endTime = new Date(parsed.data.endTime);

    if (endTime <= startTime) {
      return NextResponse.json({ error: "Sluttid skal være efter starttid" }, { status: 400 });
    }

    const course = await db.workshopCourse.update({
      where: { id: parsed.data.id },
      data: {
        title: parsed.data.title,
        startTime,
        endTime,
        blocksCapacity: parsed.data.blocksCapacity,
      },
    });

    return NextResponse.json({
      id: course.id,
      title: course.title,
      startTime: course.startTime.toISOString(),
      endTime: course.endTime.toISOString(),
      blocksCapacity: course.blocksCapacity,
    });
  } catch {
    return NextResponse.json({ error: "Kunne ikke opdatere kursus" }, { status: 404 });
  }
}

export async function DELETE(request: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "id påkrævet" }, { status: 400 });
  }

  try {
    await db.workshopCourse.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Kursus ikke fundet" }, { status: 404 });
  }
}
