import { NextRequest, NextResponse } from "next/server";
import { createBookingSchema } from "@/lib/booking-schema";
import {
  createBookingRequest,
  StorageConfigurationError,
  StoragePersistenceError,
} from "@/lib/booking-repository";
import { checkBookingRateLimit } from "@/lib/rate-limit";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "local";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkBookingRateLimit(ip);

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many booking requests sent in a short time. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid request payload. Please check your form entries and try again.",
      },
      { status: 400 }
    );
  }

  const schema = createBookingSchema();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return NextResponse.json(
      {
        ok: false,
        error: "Please correct the highlighted fields and try again.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const receipt = await createBookingRequest(parsed.data);

    return NextResponse.json(
      {
        ok: true,
        referenceNumber: receipt.reference_number,
        status: receipt.status,
        createdAt: receipt.created_at,
        message: `Thank you. Your request has been received successfully. Your reference number is ${receipt.reference_number}. This is a request only, not a confirmed booking. Our team will review the details and contact you to discuss availability and next steps.`,
      },
      { status: receipt.duplicate ? 200 : 201 }
    );
  } catch (err) {
    if (err instanceof StorageConfigurationError || err instanceof StoragePersistenceError) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "We could not save your booking request right now. Please try again in a moment or contact YD Production directly by phone at 0916445202 or 0910893008.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error:
          "An unexpected error occurred while processing your request. Please try again or call 0916445202 / 0910893008.",
      },
      { status: 500 }
    );
  }
}

// Explicitly reject public GET requests so customer inquiry data is never exposed (BR-09, AC-12, Appendix B.2)
export async function GET() {
  return NextResponse.json(
    {
      ok: false,
      error: "Method not allowed.",
    },
    { status: 405 }
  );
}
