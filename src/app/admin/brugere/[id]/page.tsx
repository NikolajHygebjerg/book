import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { getAdminUserDetail } from "@/lib/admin-users";
import { AdminUserDetail } from "@/components/admin/admin-user-detail";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.email) redirect("/");

  if (!isAdminSession(session)) {
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Ingen adgang</h1>
        <Link href="/" className="mt-6 inline-block rounded-xl bg-brand px-6 py-2 text-white">
          Til forsiden
        </Link>
      </div>
    );
  }

  const { id } = await params;
  const user = await getAdminUserDetail(id);
  if (!user) notFound();

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-5xl">
        <AdminUserDetail user={user} />
      </div>
    </div>
  );
}
