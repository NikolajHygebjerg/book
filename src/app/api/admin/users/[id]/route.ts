import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin";
import { getAdminUserDetail } from "@/lib/admin-users";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAdminUserDetail(id);
  if (!user) {
    return NextResponse.json({ error: "Bruger ikke fundet" }, { status: 404 });
  }

  return NextResponse.json({ user });
}
