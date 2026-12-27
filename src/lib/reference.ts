import { randomBytes } from "node:crypto";

const SAFE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a unique, non-guessable public booking reference number
 * fitting VARCHAR(32), e.g. "YD-2026-8K4M2P".
 */
export function generateBookingReference(now: Date = new Date()): string {
  const year = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
  }).format(now);

  const bytes = randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += SAFE_ALPHABET[bytes[i] % SAFE_ALPHABET.length];
  }

  return `YD-${year}-${suffix}`;
}
