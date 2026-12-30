import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { updateProject } from "@/lib/admin-repository";
import { PROJECT_STATUSES, type ProjectInternalStatus } from "@/lib/admin-types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: {
    internal_status?: ProjectInternalStatus;
    delivery_notes?: string | null;
    title?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (
    body.internal_status &&
    !PROJECT_STATUSES.some((s) => s.value === body.internal_status)
  ) {
    return NextResponse.json(
      { ok: false, error: "Invalid project status." },
      { status: 400 }
    );
  }

  const updated = await updateProject(id, body);
  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Project not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, project: updated });
}
