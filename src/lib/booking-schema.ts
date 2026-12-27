import { z } from "zod";
import { siteContent } from "@/content/siteContent";

export const VALID_SERVICE_IDS = siteContent.services.map((service) => service.id);
export const VALID_EVENT_TYPES = [...siteContent.eventTypes];

/**
 * Returns today's date string (YYYY-MM-DD) in Africa/Addis_Ababa timezone (SRS Section 2.4).
 */
export function getTodayInAddisAbaba(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Validates Ethiopian local/international and general E.164 phone numbers.
 * Accepts formats such as 0916445202, +251916445202, 091-089-3008, +251 71 234 5678.
 */
export function isValidPhoneNumber(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 40) return false;
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) return false;

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return false;

  // Reject trivial repeated-digit strings such as 0000000000 or 111111111
  if (/^(\d)\1+$/.test(digits)) return false;

  // If Ethiopian local format starting with 0, require 10 digits (09xxxxxxxx or 07xxxxxxxx)
  if (trimmed.startsWith("0") && !trimmed.startsWith("00")) {
    return /^0[79]\d{8}$/.test(digits);
  }

  // If Ethiopian country code (+251 or 251), require 12 digits (2519xxxxxxxx or 2517xxxxxxxx)
  if (digits.startsWith("251")) {
    return /^251[79]\d{8}$/.test(digits);
  }

  return true;
}

export function normalizePhoneNumber(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function isValidFutureOrTodayDate(dateStr: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;

  const [year, month, day] = dateStr.split("-").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return false;
  }

  const today = getTodayInAddisAbaba(now);
  return dateStr >= today;
}

export function createBookingSchema(now: Date = new Date()) {
  return z.object({
    customer_name: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => v.length >= 2, "Please enter your full name (at least 2 characters).")
      .refine((v) => v.length <= 120, "Name must be 120 characters or fewer."),
    phone_number: z
      .string()
      .transform(normalizePhoneNumber)
      .refine((v) => v.length > 0, "Please enter a reachable phone number.")
      .refine(
        isValidPhoneNumber,
        "Please enter a valid phone number (for example, 0916445202 or +251916445202)."
      ),
    event_type: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => (VALID_EVENT_TYPES as readonly string[]).includes(v), "Please select an event type."),
    requested_services: z
      .array(z.string().trim())
      .transform((items) => Array.from(new Set(items)))
      .refine((items) => items.length >= 1, "Please select at least one requested service.")
      .refine(
        (items) => items.every((item) => VALID_SERVICE_IDS.includes(item)),
        "One or more selected services are not valid."
      ),
    event_date: z
      .string()
      .trim()
      .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), "Please choose a valid event date.")
      .refine(
        (v) => isValidFutureOrTodayDate(v, now),
        "Event date cannot be in the past. Please choose today or a future date."
      ),
    event_location: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => v.length >= 2, "Please enter the event venue, town, or area.")
      .refine((v) => v.length <= 300, "Event location must be 300 characters or fewer."),
    message: z
      .string()
      .optional()
      .default("")
      .transform((v) => v.trim())
      .refine((v) => v.length <= 1000, "Additional message must be 1,000 characters or fewer."),
    privacy_acknowledged: z
      .boolean()
      .refine((v) => v === true, "Please acknowledge the privacy notice before submitting."),
    client_request_id: z
      .string()
      .trim()
      .max(64)
      .optional()
      .or(z.literal("")),
    // Honeypot field for spam protection (must stay blank)
    website: z.string().max(0, "Invalid submission.").optional().default(""),
  });
}

export const bookingRequestSchema = createBookingSchema();

export type BookingRequestInput = z.input<ReturnType<typeof createBookingSchema>>;
export type ValidatedBookingRequest = z.output<ReturnType<typeof createBookingSchema>>;
