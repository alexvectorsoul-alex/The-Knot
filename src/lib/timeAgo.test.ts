import { describe, expect, it } from "vitest";
import { timeAgo } from "./timeAgo";

const now = Date.parse("2026-12-23T12:00:00Z");
describe("timeAgo", () => {
  it("handles missing values", () => expect(timeAgo(null, now)).toBeNull());
  it("just now", () => expect(timeAgo("2026-12-23T11:59:45Z", now)).toBe("just now"));
  it("minutes", () => expect(timeAgo("2026-12-23T11:55:00Z", now)).toBe("5m ago"));
  it("hours", () => expect(timeAgo("2026-12-23T09:00:00Z", now)).toBe("3h ago"));
  it("one day", () => expect(timeAgo("2026-12-22T11:00:00Z", now)).toBe("1d ago"));
  it("days", () => expect(timeAgo("2026-12-19T12:00:00Z", now)).toBe("4d ago"));
});

import { formatWhen, isActiveNow } from "./timeAgo";
describe("formatWhen", () => {
  const n = new Date(2026, 11, 23, 14, 30);
  it("today", () => expect(formatWhen(new Date(2026, 11, 23, 13, 5).toISOString(), n)).toBe("Today 13:05"));
  it("yesterday", () => expect(formatWhen(new Date(2026, 11, 22, 21, 40).toISOString(), n)).toBe("Yesterday 21:40"));
  it("older", () => expect(formatWhen(new Date(2026, 11, 21, 9, 10).toISOString(), n)).toMatch(/21 Dec 09:10$/));
  it("active now", () => {
    expect(isActiveNow(new Date(Date.now() - 60_000).toISOString())).toBe(true);
    expect(isActiveNow(new Date(Date.now() - 60 * 60_000).toISOString())).toBe(false);
  });
});
