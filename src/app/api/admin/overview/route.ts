import { NextResponse } from "next/server";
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

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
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

  return NextResponse.json({
    ok: true,
    adminEmail: session.email,
    summary,
    bookings,
    projects,
    galleries,
    deliverables,
    revisions,
    cms,
  });
}
