// Builds the "Reunite Family" message. Pure functions so they can be tested.

export interface MeetingPoint {
  name: string;
  latitude: number;
  longitude: number;
}

const ALPHA_NAMES = ["alpha"];
const BETA_NAMES = ["beta", "betha"];

function normalize(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+point$/, "")
    .replace(/^point\s+/, "");
}

// Finds the map points the user named "Alpha" and "Beta" (case-insensitive,
// also accepts "Alpha point", "Point Beta" and the spelling "Betha").
export function findMeetingPoints<T extends MeetingPoint>(points: T[]) {
  const alpha = points.find((p) => ALPHA_NAMES.includes(normalize(p.name))) ?? null;
  const beta = points.find((p) => BETA_NAMES.includes(normalize(p.name))) ?? null;
  return { alpha, beta };
}

// "Alex Maldonado" -> "Alex M."; a single name stays as it is
export function shortName(displayName: string) {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] ?? "Your family member";
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

// Opens in Google Maps on any phone (app or browser)
export function mapsLink(p: MeetingPoint) {
  return `https://www.google.com/maps/search/?api=1&query=${p.latitude.toFixed(6)}%2C${p.longitude.toFixed(6)}`;
}

export function buildReuniteMessage(
  displayName: string,
  alpha: MeetingPoint | null,
  beta: MeetingPoint | null,
) {
  const who = shortName(displayName);
  const lines: string[] = [];

  if (alpha && beta) {
    lines.push(`${who} will meet you at the Alpha and Beta meeting points.`, "");
    lines.push(`Alpha point: ${mapsLink(alpha)}`);
    lines.push(`Beta point: ${mapsLink(beta)}`);
  } else {
    const only = (alpha ?? beta)!;
    const label = alpha ? "Alpha" : "Beta";
    lines.push(`${who} will meet you at the ${label} meeting point.`, "");
    lines.push(`${label} point: ${mapsLink(only)}`);
  }
  lines.push("", "Sent with The Knot");

  const subject = `Reunite: ${who} will meet you at ${alpha && beta ? "Alpha and Beta" : alpha ? "Alpha" : "Beta"}`;
  return { subject, body: lines.join("\n") };
}

export function mailtoLink(recipients: string[], subject: string, body: string) {
  // Keep "@" readable: some mail apps don't decode %40 in the To field
  const to = recipients.map((r) => encodeURIComponent(r.trim()).replace(/%40/g, "@")).join(",");
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
