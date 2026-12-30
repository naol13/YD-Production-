import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { updateAdminBooking } from "@/lib/admin-repository";
import { BOOKING_STATUSES, type BookingStatus } from "@/lib/admin-types";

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
  let body: { status?: BookingStatus; internal_notes?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (body.status && !BOOKING_STATUSES.includes(body.status)) {
    return NextResponse.json(
      { ok: false, error: "Invalid booking status." },
      { status: 400 }
    );
  }

  const updated = await updateAdminBooking(id, {
    status: body.status,
    internal_notes: body.internal_notes,
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Booking request not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, booking: updated });
}
