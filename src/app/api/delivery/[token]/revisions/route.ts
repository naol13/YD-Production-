import { NextRequest, NextResponse } from "next/server";
import { createRevisionRequest } from "@/lib/admin-repository";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  let body: {
    deliverableId?: string | null;
    customerDescription?: string;
    explanation?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const description = (body.customerDescription || "").trim();
  if (description.length < 3 || description.length > 1000) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please describe the requested change (3 to 1,000 characters).",
      },
      { status: 400 }
    );
  }

  const revision = await createRevisionRequest({
    token,
    deliverableId: body.deliverableId || null,
    customerDescription: description,
    explanation: body.explanation || null,
  });

  if (!revision) {
    return NextResponse.json(
      { ok: false, error: "This delivery link is invalid, expired, or revoked." },
      { status: 403 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      revision: {
        id: revision.id,
        file_name_snapshot: revision.file_name_snapshot,
        customer_description: revision.customer_description,
        decision: revision.decision,
        response_details: revision.response_details,
        created_at: revision.created_at,
      },
      message:
        "Your revision request has been received. Submitting a request does not guarantee automatic approval; YD Production will review it according to your service agreement.",
    },
    { status: 201 }
  );
}
