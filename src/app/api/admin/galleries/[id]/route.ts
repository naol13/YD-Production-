import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { updateGalleryAccess } from "@/lib/admin-repository";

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

  if (body.expires_at !== undefined && body.expires_at !== null) {
    const parsed = new Date(body.expires_at);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json(
        { ok: false, error: "Please provide a valid expiry date." },
        { status: 400 }
      );
    }
    body.expires_at = parsed.toISOString();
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
