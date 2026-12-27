/**
 * Exact Julian Day Number (JDN) conversion between Gregorian and Ethiopian (Amete Mihret) calendars.
 * Standard Ethiopian epoch JDN = 1723856 + 365 = 1724221? Let's use the standard Beyene-Kudlek / Dershowitz-Reingold epoch:
 * JD_EPOCH_OFFSET_AMETE_MIHRET = 1723856 (where Meskerem 1, year 1 E.C. = JDN 1724221).
 */

const ETH_EPOCH = 1723856;

export interface EthiopianDate {
  year: number;
  month: number; // 1..13 (13 = Pagume)
  day: number; // 1..30 (or 1..5 / 1..6 for Pagume)
}

export const ETHIOPIAN_MONTHS_EN = [
  "Meskerem",
  "Tikimt",
  "Hidar",
  "Tahsas",
  "Tir",
  "Yekatit",
  "Megabit",
  "Miazia",
  "Ginbot",
  "Sene",
  "Hamle",
  "Nehase",
  "Pagume",
] as const;

export const ETHIOPIAN_MONTHS_AM = [
  "መስከረም",
  "ጥቅምት",
  "ኅዳር",
  "ታኅሣሥ",
  "ጥር",
  "የካቲት",
  "መጋቢት",
  "ሚያዝያ",
  "ግንቦት",
  "ሰኔ",
  "ሐምሌ",
  "ነሐሴ",
  "ጳጉሜን",
] as const;

export function isEthiopianLeapYear(ethYear: number): boolean {
  return ((ethYear % 4) + 4) % 4 === 3;
}

export function getEthiopianMonthDays(ethYear: number, ethMonth: number): number {
  if (ethMonth < 1 || ethMonth > 13) return 30;
  if (ethMonth === 13) {
    return isEthiopianLeapYear(ethYear) ? 6 : 5;
  }
  return 30;
}

export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): { year: number; month: number; day: number } {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);

  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);

  return { year, month, day };
}

export function ethiopianToJdn(year: number, month: number, day: number): number {
  return (
    ETH_EPOCH +
    365 +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * (month - 1) +
    (day - 1)
  );
}

export function jdnToEthiopian(jdn: number): EthiopianDate {
  const r = (jdn - ETH_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);

  const year =
    4 * Math.floor((jdn - ETH_EPOCH) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;

  return { year, month, day };
}

export function gregorianIsoToEthiopian(isoDate: string): EthiopianDate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return null;

  // Verify valid Gregorian date
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }

  return jdnToEthiopian(gregorianToJdn(y, m, d));
}

export function ethiopianToGregorianIso(
  year: number,
  month: number,
  day: number
): string | null {
  if (month < 1 || month > 13) return null;
  const maxDays = getEthiopianMonthDays(year, month);
  if (day < 1 || day > maxDays) return null;

  const g = jdnToGregorian(ethiopianToJdn(year, month, day));
  const mm = String(g.month).padStart(2, "0");
  const dd = String(g.day).padStart(2, "0");
  return `${g.year}-${mm}-${dd}`;
}

export function formatEthiopianDate(
  eth: EthiopianDate,
  lang: "en" | "am" = "en"
): string {
  const monthName =
    lang === "am"
      ? ETHIOPIAN_MONTHS_AM[eth.month - 1]
      : ETHIOPIAN_MONTHS_EN[eth.month - 1];
  const suffix = lang === "am" ? "ዓ.ም." : "E.C.";
  return `${monthName} ${eth.day}, ${eth.year} ${suffix}`;
}
