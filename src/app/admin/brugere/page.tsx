import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { AdminUsersManager } from "@/components/admin/admin-users-manager";

export default async function AdminUsersPage() {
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

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="text-sm text-brand hover:underline">
          Tilbage til admin
        </Link>
        <div className="mt-4">
          <AdminUsersManager />
        </div>
      </div>
    </div>
  );
}
