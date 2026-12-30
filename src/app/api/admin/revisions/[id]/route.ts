import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { updateRevisionDecision } from "@/lib/admin-repository";
import { REVISION_DECISIONS, type RevisionDecision } from "@/lib/admin-types";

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
    decision?: RevisionDecision;
    admin_notes?: string | null;
    response_details?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.decision || !REVISION_DECISIONS.some((d) => d.value === body.decision)) {
    return NextResponse.json(
      { ok: false, error: "Invalid revision decision." },
      { status: 400 }
    );
  }

  const updated = await updateRevisionDecision(id, {
    decision: body.decision,
    admin_notes: body.admin_notes,
    response_details: body.response_details,
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Revision request not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, revision: updated });
}
