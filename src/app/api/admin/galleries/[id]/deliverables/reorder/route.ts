import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { reorderDeliverables } from "@/lib/admin-repository";

export async function POST(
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

  const { id: galleryId } = await context.params;
  let body: { orderedIds?: string[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!Array.isArray(body.orderedIds) || body.orderedIds.length === 0) {
    return NextResponse.json(
      { ok: false, error: "orderedIds array is required." },
      { status: 400 }
    );
  }

  const safeIds = body.orderedIds.filter(
    (id): id is string => typeof id === "string" && id.trim().length > 0
  );
  const deliverables = await reorderDeliverables(galleryId, safeIds);
  return NextResponse.json({ ok: true, deliverables });
}
