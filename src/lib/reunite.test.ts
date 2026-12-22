import { describe, it, expect } from "vitest";
import { findMeetingPoints, selectablePoints, shortName, buildReuniteMessage, mailtoLink, isValidEmail } from "./reunite";

const alpha = { name: "Alpha (Sharma)", latitude: 41.3874, longitude: 2.1686, category: "meeting" };
const beta = { name: "Beta (Rellinars)", latitude: 41.6417, longitude: 1.9022, category: "meeting" };
const park = { name: "Park", latitude: 41.39, longitude: 2.17, category: "meeting" };
const danger = { name: "Flooded road", latitude: 41.4, longitude: 2.18, category: "danger" };

describe("reunite", () => {
  it("finds Alpha and Beta when the name starts with them", () => {
    expect(findMeetingPoints([park, beta, alpha])).toEqual({ alpha, beta });
    const variants = ["Alpha", "alpha point", "Point Alpha", "ALPHA - plaza"];
    for (const name of variants) expect(findMeetingPoints([{ ...alpha, name }]).alpha).not.toBeNull();
    expect(findMeetingPoints([{ ...beta, name: "Betha" }]).beta).not.toBeNull();
    expect(findMeetingPoints([{ ...alpha, name: "Alphabet street" }]).alpha).toBeNull();
    expect(findMeetingPoints([park])).toEqual({ alpha: null, beta: null });
  });

  it("lists Alpha, then Beta, then other meeting points (not danger points)", () => {
    expect(selectablePoints([danger, park, beta, alpha])).toEqual([alpha, beta, park]);
  });

  it("shortens the sender's name", () => {
    expect(shortName("Alex Maldonado")).toBe("Alex M.");
    expect(shortName("María Alejandra Maldonado")).toBe("María M.");
    expect(shortName("Alex")).toBe("Alex");
  });

  it("writes the message for the selected point", () => {
    const { subject, body } = buildReuniteMessage("Alex Maldonado", beta);
    expect(subject).toBe("Reunite: Alex M. will meet you at Beta (Rellinars)");
    expect(body).toContain("Alex M. will meet you at the Beta (Rellinars) meeting point.");
    expect(body).toContain("Beta (Rellinars): https://www.google.com/maps/search/?api=1&query=41.641700%2C1.902200");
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
