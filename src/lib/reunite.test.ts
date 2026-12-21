import { describe, it, expect } from "vitest";
import { findMeetingPoints, shortName, buildReuniteMessage, mailtoLink, isValidEmail } from "./reunite";

const alpha = { name: "Alpha", latitude: 41.3874, longitude: 2.1686 };
const beta = { name: "betha point", latitude: 41.4036, longitude: 2.1744 };

describe("reunite", () => {
  it("finds Alpha and Beta by name, ignoring case and the 'Betha' spelling", () => {
    const other = { name: "Pharmacy", latitude: 1, longitude: 1 };
    expect(findMeetingPoints([other, beta, alpha])).toEqual({ alpha, beta });
    expect(findMeetingPoints([other])).toEqual({ alpha: null, beta: null });
  });

  it("shortens the sender's name", () => {
    expect(shortName("Alex Maldonado")).toBe("Alex M.");
    expect(shortName("María Alejandra Maldonado")).toBe("María M.");
    expect(shortName("Alex")).toBe("Alex");
  });

  it("writes the message in English with map links for both points", () => {
    const { subject, body } = buildReuniteMessage("Alex Maldonado", alpha, beta);
    expect(subject).toBe("Reunite: Alex M. will meet you at Alpha and Beta");
    expect(body).toContain("Alex M. will meet you at the Alpha and Beta meeting points.");
    expect(body).toContain("Alpha point: https://www.google.com/maps/search/?api=1&query=41.387400%2C2.168600");
    expect(body).toContain("Beta point: https://www.google.com/maps/search/?api=1&query=41.403600%2C2.174400");
  });

  it("works with only one point set", () => {
    const { body } = buildReuniteMessage("Alex Maldonado", null, beta);
    expect(body).toContain("meet you at the Beta meeting point.");
    expect(body).not.toContain("Alpha");
  });

  it("builds a mailto link for all family emails", () => {
    const link = mailtoLink(["mama@example.com", "hijo@example.com"], "Hi there", "Line 1\nLine 2");
    expect(link).toBe("mailto:mama@example.com,hijo@example.com?subject=Hi%20there&body=Line%201%0ALine%202");
  });

  it("validates emails", () => {
    expect(isValidEmail("mama@example.com")).toBe(true);
    expect(isValidEmail("mama@example")).toBe(false);
    expect(isValidEmail("not an email")).toBe(false);
  });
});
