import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { getPricingSettings } from "@/lib/pricing-settings";
import { getAdminAnalytics } from "@/lib/admin-analytics";
import { AdminPricingEditor } from "@/components/admin/admin-pricing-editor";
import { AdminAnalyticsPanel } from "@/components/admin/admin-analytics-panel";
import { AdminUsersPanel } from "@/components/admin/admin-users-panel";
import { AdminCoursesPanel } from "@/components/admin/admin-courses-panel";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.email) {
    redirect("/");
  }

  if (!isAdminSession(session)) {
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Ingen adgang</h1>
        <p className="mt-2 text-stone-500">
          Du har ikke administrator-adgang til denne side.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-brand px-6 py-2 text-white hover:bg-brand-dark"
        >
          Til forsiden
        </Link>
      </div>
    );
  }

  const [pricing, analytics] = await Promise.all([
    getPricingSettings(),
    getAdminAnalytics(),
  ]);

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 mb-2">Administration</h1>
          <p className="text-stone-500">Styr priser, kurser, brugere og abonnementer.</p>
        </div>
        <AdminAnalyticsPanel analytics={analytics} pricing={pricing} />
        <AdminUsersPanel />
        <AdminCoursesPanel />
        <AdminPricingEditor initialPricing={pricing} />
      </div>
    </div>
  );
}
