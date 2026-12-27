import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  deleteDeliverable,
  updateDeliverablePermissions,
} from "@/lib/admin-repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: { allow_preview?: boolean; allow_download?: boolean };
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
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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
