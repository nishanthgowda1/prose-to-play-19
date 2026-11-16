/** Render-finished alerts: device notification, short chime and tab title. Browser-only. */
const KEY = "monolith-alerts";

export function alertsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KEY) !== "off";
}

export async function setAlertsEnabled(on: boolean): Promise<boolean> {
  localStorage.setItem(KEY, on ? "on" : "off");
  if (on && "Notification" in window && Notification.permission === "default") {
    await Notification.requestPermission();
  }
  return on;
}

/** Ask for notification permission once (call from a click). */
export function primeAlerts() {
  if (!alertsEnabled() || !("Notification" in window)) return;
  if (Notification.permission === "default") void Notification.requestPermission();
}

function chime() {
  try {
    const Ctx = window.AudioContext;
    const ctx = new Ctx();
    [660, 990].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
  } catch {
    /* audio is optional */
  }
}

export function notifyDone(title: string, body: string) {
  if (!alertsEnabled()) return;
  chime();
  const original = document.title;
  if (document.hidden) {
    document.title = `● Ready — ${original}`;
    const restore = () => {
      if (!document.hidden) {
        document.title = original;
        document.removeEventListener("visibilitychange", restore);
      }
    };
    document.addEventListener("visibilitychange", restore);
  }
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: "/icon-192.png" });
    } catch {
      /* some mobile browsers only allow notifications from a service worker */
    }
  }
}
