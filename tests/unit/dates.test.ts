import { describe, expect, it } from "vitest";
import { formatInstant, localInputToUtc, utcToLocalInput } from "@/lib/dates";

const MELBOURNE = "Australia/Melbourne";
const BRISBANE = "Australia/Brisbane";

// Melbourne's daylight saving ends on 4 April 2027. Brisbane has none.
const CASES = [
  [MELBOURNE, "2027-04-03T09:00", "2027-04-02T22:00:00.000Z"],
  [MELBOURNE, "2027-04-05T09:00", "2027-04-04T23:00:00.000Z"],
  [BRISBANE, "2027-04-03T09:00", "2027-04-02T23:00:00.000Z"],
  [BRISBANE, "2027-04-05T09:00", "2027-04-04T23:00:00.000Z"],
];

describe("dates", () => {
  it.each(CASES)("converts %s %s both ways", (timeZone, local, utc) => {
    expect(localInputToUtc(local, timeZone)).toBe(utc);
    expect(utcToLocalInput(utc, timeZone)).toBe(local);
  });

  it("rejects times that do not exist", () => {
    expect(localInputToUtc("2027-10-03T02:30", MELBOURNE)).toBeNull();
    expect(localInputToUtc("2027-02-31T09:00", MELBOURNE)).toBeNull();
    expect(localInputToUtc("", MELBOURNE)).toBeNull();
  });

  it("labels the timezone, including daylight saving", () => {
    expect(formatInstant("2027-04-02T22:00:00Z", MELBOURNE)).toContain("AEDT");
    expect(formatInstant("2027-04-04T23:00:00Z", MELBOURNE)).toContain("AEST");
  });
});
