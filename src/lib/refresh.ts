/**
 * Phones pause the live connection when the app goes to the background, and any
 * change made meanwhile is never replayed. So whenever the app comes back to the
 * front or regains signal (and once a minute while it's open) we ask every list
 * to re-read from the server.
 */
export const REFRESH_EVENT = "knot-refresh";
const EVERY_MS = 60 * 1000;
const MIN_GAP_MS = 10 * 1000;

let started = false;
let last = 0;

function fire(force = false) {
  if (document.visibilityState !== "visible" || !navigator.onLine) return;
  if (!force && Date.now() - last < MIN_GAP_MS) return;
  last = Date.now();
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

export function startRefreshOnResume() {
  if (started || typeof window === "undefined") return;
  started = true;
  document.addEventListener("visibilitychange", () => fire());
  window.addEventListener("online", () => fire(true));
  window.addEventListener("pageshow", () => fire());
  window.setInterval(() => fire(), EVERY_MS);
}
