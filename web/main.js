// The app's address. Change it here once app.the-knot.xyz points to the app.
const APP_URL = "https://app.the-knot.xyz";

// Public launch: until then the app buttons say "Available 2 February" and do not open the app.
// From the launch moment they turn into "Open the app" by themselves, with no new deploy.
const LAUNCH = new Date("2027-02-02T00:00:00+01:00").getTime();
if (Date.now() >= LAUNCH) {
  document.querySelectorAll("[data-app]").forEach(a => {
    a.href = APP_URL;
    a.textContent = "Open the app →";
    a.classList.remove("soon");
    a.removeAttribute("aria-disabled");
  });
  document.querySelectorAll("[data-launch-note]").forEach(p => { p.textContent = "Every plan starts with 7 days free."; });
}
document.querySelectorAll("[data-app-path]").forEach(a => { a.href = APP_URL + a.dataset.appPath; });

// Close the mobile menu after choosing a section
document.querySelectorAll(".topbar .menu a").forEach(a =>
  a.addEventListener("click", () => a.closest("details")?.removeAttribute("open"))
);

// Quick guide videos: show a still from each video, play it in a dialog
const dialog = document.getElementById("player");
const playerVideo = document.getElementById("playerVideo");
const fmt = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

document.querySelectorAll(".card[data-video]").forEach(card => {
  const src = card.dataset.video;
  const media = card.querySelector(".media");
  const preview = document.createElement("video");
  preview.muted = true;
  preview.playsInline = true;
  preview.preload = "metadata";
  preview.src = src + "#t=9";
  preview.setAttribute("aria-hidden", "true");
  preview.addEventListener("loadedmetadata", () => {
    const dur = card.querySelector(".dur");
    if (dur && isFinite(preview.duration)) dur.textContent = fmt(preview.duration);
  });
  preview.addEventListener("error", () => {
    // Video not published yet
    media.classList.add("soon");
    media.disabled = true;
    preview.remove();
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Video coming soon";
    media.appendChild(badge);
  });
  media.prepend(preview);
  media.addEventListener("click", () => {
    if (media.classList.contains("soon")) return;
    playerVideo.src = src;
    dialog.showModal();
    playerVideo.play().catch(() => {});
  });
});

const closePlayer = () => { playerVideo.pause(); dialog.close(); };
document.getElementById("close").addEventListener("click", closePlayer);
dialog.addEventListener("click", e => { if (e.target === dialog) closePlayer(); });
dialog.addEventListener("close", () => playerVideo.pause());

// Until the live assistant is ready, a question opens an email to support
document.getElementById("ask").addEventListener("submit", e => {
  e.preventDefault();
  const q = document.getElementById("q").value.trim();
  if (!q) return;
  window.location.href = `mailto:support@the-knot.xyz?subject=${encodeURIComponent("Question about The Knot")}&body=${encodeURIComponent(q)}`;
});
