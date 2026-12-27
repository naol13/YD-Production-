import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { updateGalleryAccess } from "@/lib/admin-repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: {
    regenerate?: boolean;
    is_active?: boolean;
    mark_delivered?: boolean;
    expires_at?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const gallery = await updateGalleryAccess(id, body);
  if (!gallery) {
    return NextResponse.json(
      { ok: false, error: "Delivery gallery not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, gallery });
}
