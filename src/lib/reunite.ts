// Builds the "Reunite Family" message. Pure functions so they can be tested.

export interface MeetingPoint {
  name: string;
  latitude: number;
  longitude: number;
  category?: string;
}

// A name that starts with the word Alpha / Beta (or the spelling Betha),
// e.g. "Alpha", "alpha point", "Alpha (Sharma)", "Point Beta"
const ALPHA = /^\W*(point\s+)?alpha\b/i;
const BETA = /^\W*(point\s+)?beth?a\b/i;

export function findMeetingPoints<T extends MeetingPoint>(points: T[]) {
  const alpha = points.find((p) => ALPHA.test(p.name.trim())) ?? null;
  const beta = points.find((p) => BETA.test(p.name.trim())) ?? null;
  return { alpha, beta };
}

// Points the user can pick: Alpha first, then Beta, then any other meeting point
export function selectablePoints<T extends MeetingPoint>(points: T[]): T[] {
  const { alpha, beta } = findMeetingPoints(points);
  const rest = points.filter((p) => p !== alpha && p !== beta && p.category === "meeting");
  return [alpha, beta, ...rest].filter((p): p is T => p !== null);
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

export function buildReuniteMessage(displayName: string, point: MeetingPoint) {
  const who = shortName(displayName);
  const name = point.name.trim();
  const body = [
    `${who} will meet you at the ${name} meeting point.`,
    "",
    `${name}: ${mapsLink(point)}`,
    "",
    "Sent with Bond Knot",
  ].join("\n");
  return { subject: `Reunite: ${who} will meet you at ${name}`, body };
}

export function mailtoLink(recipients: string[], subject: string, body: string) {
  // Keep "@" readable: some mail apps don't decode %40 in the To field
  const to = recipients.map((r) => encodeURIComponent(r.trim()).replace(/%40/g, "@")).join(",");
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
