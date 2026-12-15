import { afterEach, describe, expect, it, vi } from "vitest";
import {
  describeInstant,
  formatInstant,
  localInputToUtc,
  utcToLocalInput,
} from "@/lib/dates";

const MELBOURNE = "Australia/Melbourne";
const BRISBANE = "Australia/Brisbane";

// Daylight saving in Melbourne ends on 4 April 2027. Brisbane does not have
// daylight saving.
const CASES = [
  [MELBOURNE, "2027-04-03T09:00", "2027-04-02T22:00:00.000Z"],
  [MELBOURNE, "2027-04-05T09:00", "2027-04-04T23:00:00.000Z"],
  [BRISBANE, "2027-04-03T09:00", "2027-04-02T23:00:00.000Z"],
  [BRISBANE, "2027-04-05T09:00", "2027-04-04T23:00:00.000Z"],
];

describe("dates", () => {
  afterEach(() => vi.useRealTimers());

  it.each(CASES)("converts %s %s both ways", (timeZone, local, utc) => {
    expect(localInputToUtc(local, timeZone)).toBe(utc);
    expect(utcToLocalInput(utc, timeZone)).toBe(local);
  });

  it("rejects times that do not exist", () => {
    expect(localInputToUtc("2027-10-03T02:30", MELBOURNE)).toBeNull();
    expect(localInputToUtc("2027-02-31T09:00", MELBOURNE)).toBeNull();
    expect(localInputToUtc("", MELBOURNE)).toBeNull();
  });

  it("describes days by the calendar, not by 24-hour blocks", () => {
    vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z") }); // 11pm
    const describeLocal = (local: string) =>
      describeInstant(localInputToUtc(local, MELBOURNE)!, MELBOURNE);
    expect(describeLocal("2027-01-10T23:30")).toBe("Today, 11:30 pm");
    expect(describeLocal("2027-01-11T01:00")).toBe("Tomorrow, 1:00 am");
    expect(describeLocal("2027-01-15T16:00")).toBe("In 5 days, 4:00 pm");
  });

  it("labels the timezone, including daylight saving", () => {
    expect(formatInstant("2027-04-02T22:00:00Z", MELBOURNE)).toContain("AEDT");
    expect(formatInstant("2027-04-04T23:00:00Z", MELBOURNE)).toContain("AEST");
  });
});
