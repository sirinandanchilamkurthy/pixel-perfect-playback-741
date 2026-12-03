import { describe, expect, it } from "vitest";

import {
  DEFAULT_END,
  DEFAULT_START,
  formatIst,
  isValidIstSchedule,
  isWithinWorkingHours,
  nextWorkingWindow,
} from "@/lib/operations";

describe("IST interview working window", () => {
  it("formats call-board dates when date and time styles are requested", () => {
    const formatted = formatIst("2026-10-20T16:30:00+05:30", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    expect(formatted).toContain("2026");
  });

  it("accepts the 09:30 IST start and rejects 09:29", () => {
    expect(isWithinWorkingHours(new Date("2026-10-20T09:30:00+05:30"))).toBe(true);
    expect(isWithinWorkingHours(new Date("2026-10-20T09:29:00+05:30"))).toBe(false);
  });

  it("includes the end boundary only as a valid schedule limit, not a dial time", () => {
    expect(isWithinWorkingHours(new Date("2026-10-20T18:29:00+05:30"))).toBe(true);
    expect(isWithinWorkingHours(new Date("2026-10-20T18:30:00+05:30"))).toBe(false);
    expect(isValidIstSchedule("2026-10-20T18:30", DEFAULT_START, "18:31")).toBe(true);
    expect(isValidIstSchedule("2026-10-20T18:30")).toBe(false);
  });

  it("queues an outside-window weekday call at the next 09:30 IST window", () => {
    expect(nextWorkingWindow(new Date("2026-10-20T19:00:00+05:30")).toISOString()).toBe(
      "2026-10-21T04:00:00.000Z",
    );
  });

  it("skips inactive days while queueing the next window", () => {
    expect(
      nextWorkingWindow(
        new Date("2026-10-23T19:00:00+05:30"),
        DEFAULT_START,
        ["Mon", "Tue", "Wed", "Thu", "Fri"],
      ).toISOString(),
    ).toBe("2026-10-26T04:00:00.000Z");
  });
});