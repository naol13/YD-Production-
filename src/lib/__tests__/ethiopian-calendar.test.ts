import { describe, expect, it } from "vitest";
import {
  ethiopianToGregorianIso,
  formatEthiopianDate,
  getEthiopianMonthDays,
  gregorianIsoToEthiopian,
  isEthiopianLeapYear,
} from "../ethiopian-calendar";

describe("Ethiopian <-> Gregorian Calendar Conversion", () => {
  it("converts Ethiopian New Year dates accurately across leap and non-leap years", () => {
    expect(gregorianIsoToEthiopian("2026-09-11")).toEqual({
      year: 2019,
      month: 1,
      day: 1,
    });
    expect(gregorianIsoToEthiopian("2026-12-22")).toEqual({
      year: 2019,
      month: 4,
      day: 13,
    });
    expect(gregorianIsoToEthiopian("2023-09-11")).toEqual({
      year: 2015,
      month: 13,
      day: 6,
    });
    expect(gregorianIsoToEthiopian("2023-09-12")).toEqual({
      year: 2016,
      month: 1,
      day: 1,
    });
  });

  it("round-trips Ethiopian dates back to Gregorian ISO strings", () => {
    expect(ethiopianToGregorianIso(2019, 1, 1)).toBe("2026-09-11");
    expect(ethiopianToGregorianIso(2019, 4, 13)).toBe("2026-12-22");
    expect(ethiopianToGregorianIso(2015, 13, 6)).toBe("2023-09-11");
    expect(ethiopianToGregorianIso(2016, 13, 6)).toBeNull();
  });

  it("computes Pagume days and formats both English and Amharic labels", () => {
    expect(isEthiopianLeapYear(2015)).toBe(true);
    expect(isEthiopianLeapYear(2019)).toBe(true);
    expect(isEthiopianLeapYear(2018)).toBe(false);
    expect(getEthiopianMonthDays(2019, 13)).toBe(6);
    expect(getEthiopianMonthDays(2018, 13)).toBe(5);

    const eth = { year: 2019, month: 4, day: 13 };
    expect(formatEthiopianDate(eth, "en")).toBe("Tahsas 13, 2019 E.C.");
    expect(formatEthiopianDate(eth, "am")).toBe("ታኅሣሥ 13, 2019 ዓ.ም.");
  });
});
