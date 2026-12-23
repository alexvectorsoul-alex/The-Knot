import { describe, expect, it } from "vitest";
import { timeAgo } from "./timeAgo";

const now = Date.parse("2026-12-23T12:00:00Z");
describe("timeAgo", () => {
  it("handles missing values", () => expect(timeAgo(null, now)).toBeNull());
  it("just now", () => expect(timeAgo("2026-12-23T11:59:30Z", now)).toBe("just now"));
  it("minutes", () => expect(timeAgo("2026-12-23T11:55:00Z", now)).toBe("5 min ago"));
  it("hours", () => expect(timeAgo("2026-12-23T09:00:00Z", now)).toBe("3 h ago"));
  it("yesterday", () => expect(timeAgo("2026-12-22T11:00:00Z", now)).toBe("yesterday"));
  it("days", () => expect(timeAgo("2026-12-19T12:00:00Z", now)).toBe("4 days ago"));
});
