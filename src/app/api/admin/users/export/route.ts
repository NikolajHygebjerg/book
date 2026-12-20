import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin";
import { listAdminUsers, parseActivityFilter, usersToCsv } from "@/lib/admin-users";

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const filter = parseActivityFilter(searchParams.get("status"));
  const users = await listAdminUsers({ filter });
  const csv = `\uFEFF${usersToCsv(users)}`;
  const filename =
    filter === "active"
      ? "brugere-aktive.csv"
      : filter === "passive"
        ? "brugere-passive.csv"
        : "brugere-alle.csv";

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
