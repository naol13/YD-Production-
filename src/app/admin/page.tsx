import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminDashboardSummary,
  getCmsData,
  listAdminBookings,
  listAllDeliverables,
  listGalleries,
  listProjects,
  listRevisions,
} from "@/lib/admin-repository";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Administrator Dashboard",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [summary, bookings, projects, galleries, deliverables, revisions, cms] =
    await Promise.all([
      getAdminDashboardSummary(),
      listAdminBookings(),
      listProjects(),
      listGalleries(),
      listAllDeliverables(),
      listRevisions(),
      getCmsData(),
    ]);

  return (
    <AdminDashboard
      adminEmail={session.email}
      initialSummary={summary}
      initialBookings={bookings}
      initialProjects={projects}
      initialGalleries={galleries}
      initialDeliverables={deliverables}
      initialRevisions={revisions}
      initialCms={cms}
    />
  );
}
