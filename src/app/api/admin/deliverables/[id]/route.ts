import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import {
  deleteDeliverable,
  updateDeliverablePermissions,
} from "@/lib/admin-repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: { allow_preview?: boolean; allow_download?: boolean; file_name?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const updated = await updateDeliverablePermissions(id, body);
  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Deliverable not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, deliverable: updated });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deleteDeliverable(id);
  if (!deleted) {
    return NextResponse.json(
      { ok: false, error: "Deliverable not found." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
