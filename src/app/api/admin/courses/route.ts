import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { db } from "@/lib/db";
import { WORKSHOP_CONFIG } from "@/lib/config";
import { parseIcsContent } from "@/lib/workshop-courses";

const courseSchema = z.object({
  title: z.string().min(1).max(200),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  blocksCapacity: z.number().int().min(1).max(WORKSHOP_CONFIG.maxCapacity).default(WORKSHOP_CONFIG.maxCapacity),
});

const importSchema = z.object({
  ics: z.string().min(1),
});

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.email || !isAdminEmail(session.user.email)) {
    return null;
  }
  return session;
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

    if ("ics" in body) {
      const parsed = importSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Ugyldig ICS-fil" },
          { status: 400 }
        );
      }

      const events = parseIcsContent(parsed.data.ics);
      if (events.length === 0) {
        return NextResponse.json({ error: "Ingen begivenheder fundet i ICS-filen" }, { status: 400 });
      }

      const created = await db.$transaction(
        events.map((event) =>
          db.workshopCourse.create({
            data: {
              title: event.title,
              startTime: event.startTime,
              endTime: event.endTime,
              blocksCapacity: WORKSHOP_CONFIG.maxCapacity,
            },
          })
        )
      );

      return NextResponse.json({
        imported: created.length,
        courses: created.map((course) => ({
          id: course.id,
          title: course.title,
          startTime: course.startTime.toISOString(),
          endTime: course.endTime.toISOString(),
          blocksCapacity: course.blocksCapacity,
        })),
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
