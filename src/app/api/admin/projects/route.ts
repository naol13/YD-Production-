import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { createProjectFromBooking, listProjects } from "@/lib/admin-repository";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const projects = await listProjects();
  return NextResponse.json({ ok: true, projects });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: { bookingId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.bookingId) {
    return NextResponse.json(
      { ok: false, error: "bookingId is required." },
      { status: 400 }
    );
  }

  const result = await createProjectFromBooking(body.bookingId);
  if (result.error) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.statusCode || 400 }
    );
  }

  return NextResponse.json(
    { ok: true, project: result.project },
    { status: result.statusCode || 201 }
  );
}
