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
