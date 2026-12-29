// =========================================================================
// MARG'ILON TIBBIY DIAGNOSTIKA v7.0 — Yagona Firebase sozlamalari
// TOPSHIRISHDAN OLDIN: quyidagi qiymatlarni klinikaning yangi bo'sh
// Firebase loyihasidan olingan kalitlar bilan almashtiring.
// =========================================================================
export const firebaseConfig = {
  apiKey: "AIzaSyDd1RNtWdC4rL2Q6DC72t78H_HDisAuWKs",
  authDomain: "marg-ilon-tibbiy-diagnostika.firebaseapp.com",
  projectId: "marg-ilon-tibbiy-diagnostika",
  storageBucket: "marg-ilon-tibbiy-diagnostika.firebasestorage.app",
  messagingSenderId: "585628222494",
  appId: "1:585628222494:web:159d1039881e9c8bfbda0f"
};

export const CLINIC_INFO = {
  name: "Marg'ilon Tibbiy Diagnostika",
  shortName: "MTD",
  subtitle: "24/7 diagnostika va davolash markazi",
  address: "Mustaqillik ko'chasi, 406, Marg'ilon, Farg'ona viloyati",
  landmark: "Marg'ilon pedagogika kolleji yaqinida",
  phone1: "+998 95 401 13 03",
  phone2: "+998 95 404 13 03",
  hours: "24 soat (Dam olish kunisiz)",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Marg'ilon+Mustaqillik+406+Margilon+Tibbiy+Diagnostika",
  version: "7.0"
};

export const COLLECTIONS = {
  doctors: "mtd_doctors",
  nurses: "mtd_nurses",
  pharmacies: "mtd_pharmacies",
  appointments: "mtd_appointments",
  prescriptions: "mtd_prescriptions",
  nurseTasks: "mtd_nurse_tasks",
  patients: "mtd_patients"
};

export function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function cleanPhone(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length >= 9) return digits.slice(-9);
  return digits;
}

export function fmtTime(ts) {
  if (!ts) return "-";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" });
}

export function fmtDateTime(ts) {
  if (!ts) return "-";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString("uz-UZ", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
  });
}

export function genCode(prefix = "RX") {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${out}`;
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function playAlertSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

        osc.type = "sine";
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    osc.frequency.setValueAtTime(1046, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Brauzer ovoz cheklovi
  }
}

export function sendBrowserNotification(title, body) {
  try {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification(title, { body });
    }
  } catch {
    // E'tiborsiz qoldirish
  }
}

export function showToast(msg, type = "info") {
  let wrap = document.getElementById("toastWrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "toastWrap";
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 250);
  }, 4200);
}

export const LOGO_SVG = `
<svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="40" height="40" rx="11" fill="url(#mtdGrad)"/>
  <path d="M17 9H23V17H31V23H23V31H17V23H9V17H17V9Z" fill="white" fill-opacity="0.95"/>
  <path d="M7 20H14L16.5 14L20.5 26L23.5 18L25.5 20H33" stroke="#0B3B66" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
  <defs>
    <linearGradient id="mtdGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0B3B66"/>
      <stop offset="1" stop-color="#0EA5A4"/>
    </linearGradient>
  </defs>
</svg>`;
