// XClinicMed Shablon v1 — Firebase 7 kunlik test rejimi va litsenziya nazorati
// Faqat xodim panellarida ishlaydi (bemorlar sahifasi index.html ga chiqmaydi).
// Boshqaruv: Firebase Console -> Firestore -> mtd_settings -> license
import { doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { CLINIC_INFO, firebaseConfig } from "./firebase-config.js";

let _timerId = null;
let _unsub = null;

function formatRemaining(ms) {
  if (ms <= 0) return "0 daqiqa";
  const totalMin = Math.floor(ms / 60000);
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `${days} kun ${hours} soat`;
  if (hours > 0) return `${hours} soat ${mins} daqiqa`;
  return `${Math.max(1, mins)} daqiqa`;
}

function toMillis(val) {
  if (!val) return 0;
  if (typeof val.toMillis === "function") return val.toMillis();
  if (typeof val === "number") return val;
  const parsed = Date.parse(val);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function getSupportInfo(lic) {
  const phone = (lic && lic.supportPhone) || (CLINIC_INFO && CLINIC_INFO.supportPhone) || "+998 90 000 00 00";
  const tg = (lic && lic.supportTelegram) || (CLINIC_INFO && CLINIC_INFO.supportTelegram) || "";
  return { phone, tg };
}

function removeBanner() {
  document.getElementById("mtdTrialBar")?.remove();
  if (_timerId) {
    clearInterval(_timerId);
    _timerId = null;
  }
}

function removeLock() {
  document.getElementById("mtdTrialLock")?.remove();
}

function renderBanner(text, variant, support) {
  let bar = document.getElementById("mtdTrialBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "mtdTrialBar";
    document.body.prepend(bar);
  }
  bar.className = `mtd-trial-bar mtd-trial-${variant}`;
  const tgLink = support.tg
    ? `<a href="${support.tg}" target="_blank" rel="noopener" class="mtd-trial-cta">Faollashtirish</a>`
    : `<a href="tel:${support.phone.replace(/[^+\d]/g, "")}" class="mtd-trial-cta">Bog‘lanish</a>`;
  bar.innerHTML = `<span class="mtd-trial-text">${text}</span>${tgLink}`;
}

function renderLock(title, subtitle, lic) {
  removeBanner();
  let lock = document.getElementById("mtdTrialLock");
  if (!lock) {
    lock = document.createElement("div");
    lock.id = "mtdTrialLock";
    lock.className = "mtd-trial-lock";
    document.body.appendChild(lock);
  }
  const support = getSupportInfo(lic);
  const clinicTitle = (lic && lic.clinicName) || (CLINIC_INFO && CLINIC_INFO.name) || "Klinika";
  const pid = (firebaseConfig && firebaseConfig.projectId) || "—";
  const tgBtn = support.tg
    ? `<a href="${support.tg}" target="_blank" rel="noopener" class="btn btn-primary btn-block">Telegram orqali faollashtirish</a>`
    : "";

  lock.innerHTML = `
    <div class="card mtd-trial-lock-card">
      <div class="mtd-trial-lock-icon">⏳</div>
      <h2 style="margin:0;color:var(--navy);">${title}</h2>
      <p style="margin:0;font-size:14px;color:var(--muted);line-height:1.5;">${subtitle}</p>
      <div class="mtd-trial-meta">
        <div><strong>Klinika:</strong> ${clinicTitle}</div>
        <div><strong>Loyiha ID:</strong> <code>${pid}</code></div>
        <div><strong>Aloqa:</strong> ${support.phone}</div>
      </div>
      ${tgBtn}
      <button type="button" class="btn btn-outline btn-block" id="mtdTrialRecheck">Qayta tekshirish</button>
    </div>
  `;
  lock.querySelector("#mtdTrialRecheck").onclick = () => location.reload();
}

export function initTrialGuard(db, role = "staff") {
  if (_unsub) _unsub();

  const ref = doc(db, "mtd_settings", "license");
  _unsub = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        removeLock();
        removeBanner();
        // Agar litsenziya hujjati hali yaratilmagan bo'lsa, faqat admin uchun eslatma ko'rsatamiz
        if (role === "admin") {
          renderBanner(
            "Test rejimi hali sozlanmagan (Firestore → mtd_settings/license hujjatini yarating).",
            "info",
            getSupportInfo(null)
          );
        }
        return;
      }

      const lic = snap.data() || {};
      const status = String(lic.status || "trial").toLowerCase();
      const support = getSupportInfo(lic);

      if (status === "active") {
        removeLock();
        removeBanner();
        return;
      }

      if (status === "suspended") {
        renderLock(
          "Tizim vaqtincha to‘xtatilgan",
          "Ushbu klinika uchun kirish administrator tomonidan to‘xtatilgan. Ma’lumotlaringiz xavfsiz saqlanmoqda — davom ettirish uchun bog‘laning.",
          lic
        );
        return;
      }

      // status === "trial"
      const endsAt = toMillis(lic.trialEndsAt);
      const tick = () => {
        const left = endsAt - Date.now();
        if (!endsAt || left <= 0) {
          renderLock(
            "7 kunlik sinov muddati tugadi",
            "Barcha bemorlar va navbat ma’lumotlaringiz xavfsiz saqlanmoqda. Tizimdan to‘liq foydalanish uchun litsenziyani faollashtiring.",
            lic
          );
          if (_timerId) {
            clearInterval(_timerId);
            _timerId = null;
          }
          return;
        }
        removeLock();
        const variant = left <= 3 * 24 * 60 * 60 * 1000 ? "warn" : "ok";
        renderBanner(
          `🧪 Test rejimi: ${formatRemaining(left)} qoldi`,
          variant,
          support
        );
      };

      removeBanner();
      tick();
      _timerId = setInterval(tick, 60000);
    },
    (err) => {
      console.warn("Litsenziya tekshiruvi:", err?.message || err);
    }
  );
}

