import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  writeBatch,
  runTransaction,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, COLLECTIONS } from "./firebase-config.js";

const main = () => getApps().find((a) => a.name === "[DEFAULT]") || initializeApp(firebaseConfig);

// Xodim kirishi: rol bazadan tekshiriladi
export async function gate(role) {
  const auth = getAuth(main());
  const db = getFirestore(main());
  await auth.authStateReady();

  const check = async () => {
    if (!auth.currentUser) return null;
    const s = await getDoc(doc(db, "mtd_staff", auth.currentUser.uid));
    const d = s.data();
    return d && d.active !== false && (d.role === role || d.role === "admin") ? { ...d, id: s.id } : null;
  };

  const ok = await check();
  if (ok) return ok;

  return new Promise((resolve) => {
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:#F4F8FB;display:flex;align-items:center;justify-content:center;padding:20px;";

    const box = document.createElement("form");
    box.className = "card";
    box.style.cssText = "width:100%;max-width:420px;display:flex;flex-direction:column;gap:12px;";
    box.innerHTML = `
      <h2 style="color:var(--navy);margin:0;">Xodim kirishi</h2>
      <p style="font-size:13.5px;color:var(--muted);margin:0;">Admin bergan email va parolingiz bilan kiring.</p>
      <input name="e" type="email" placeholder="Email" autocomplete="username" required />
      <input name="p" type="password" placeholder="Parol" autocomplete="current-password" required />
      <button type="submit" class="btn btn-primary btn-block">Kirish</button>
      <p id="gateMsg" style="font-size:13px;color:var(--danger);margin:0;min-height:18px;"></p>
    `;

    const msgEl = box.querySelector("#gateMsg");

    box.onsubmit = async (ev) => {
      ev.preventDefault();
      msgEl.style.color = "var(--danger)";
      msgEl.textContent = "";
      try {
        await signInWithEmailAndPassword(auth, box.e.value.trim(), box.p.value);
        const u = await check();
        if (!u) {
          await signOut(auth);
          throw new Error("rol");
        }
        wrap.remove();
        resolve(u);
      } catch {
        msgEl.textContent = "Email/parol noto‘g‘ri yoki ruxsat yo‘q.";
      }
    };

    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "btn btn-outline btn-sm";
    reset.textContent = "Parolni unutdim";
    reset.onclick = async () => {
      const email = box.e.value.trim();
      if (!email) {
        box.e.focus();
        msgEl.style.color = "var(--warn)";
        msgEl.textContent = "Avval email manzilingizni kiriting.";
        return;
      }
      await sendPasswordResetEmail(auth, email).catch(() => {});
      msgEl.style.color = "var(--ok)";
      msgEl.textContent = "Email ro‘yxatda bo‘lsa, tiklash havolasi yuborildi.";
    };

    box.appendChild(reset);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
  });
}

export const logout = () => signOut(getAuth(main()));

// Admin yangi xodim ochadi (admin sessiyasi saqlanadi)
export async function createStaff(role, emailId, passId, col, data) {
  const second = getApps().find((a) => a.name === "creator") || initializeApp(firebaseConfig, "creator");
  const email = document.getElementById(emailId).value.trim();
  const cred = await createUserWithEmailAndPassword(getAuth(second), email, document.getElementById(passId).value);
  await signOut(getAuth(second));

  const db = getFirestore(main());
  const b = writeBatch(db);
  b.set(doc(db, col, cred.user.uid), data);
  b.set(doc(db, "mtd_staff", cred.user.uid), { ...data, role, email });
  await b.commit();
}

// Navbat: shaxsiy ma'lumot va ochiq navbat alohida saqlanadi (tranzaksiya bilan)
export async function newAppt(db, data) {
  const ref = doc(collection(db, COLLECTIONS.appointments));
  const counter = doc(db, "mtd_counters", data.doctorId);
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  return runTransaction(db, async (t) => {
    const c = (await t.get(counter)).data();
    const n = c && c.day === day ? c.n + 1 : 1;
    const { doctorId, status, createdAtMs } = data;
    t.set(counter, { day, n });
    t.set(ref, { ...data, queueNumber: n });
    t.set(doc(db, "mtd_queue", ref.id), { doctorId, queueNumber: n, status, createdAtMs });
    return n;
  });
}

export async function setAppt(db, id, data) {
  const b = writeBatch(db);
  b.update(doc(db, COLLECTIONS.appointments, id), data);
  if (data.status) {
    const q = { status: data.status };
    if (data.doneAtMs) q.doneAtMs = data.doneAtMs;
    b.set(doc(db, "mtd_queue", id), q, { merge: true });
  }
  await b.commit();
  if (data.status) pushQueue(id).catch(console.error);
}

// Android'da ham ishlaydigan bildirishnoma
export async function notify(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg) {
    reg.showNotification(title, { body, icon: "/icon-192.png", tag: "navbat", renotify: true });
  } else {
    new Notification(title, { body });
  }
}

export async function subscribePush(app) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || Notification.permission !== "granted") return false;
  const user = getAuth(app).currentUser;
  if (!user) return false;
  const { key } = await (await fetch("/api/notify")).json();
  if (!key) return false;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription()
    || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await setDoc(doc(getFirestore(app), "mtd_push", user.uid), { sub: JSON.stringify(sub) });
  return true;
}

export async function pushQueue(appointmentId) {
  const user = getAuth(main()).currentUser;
  if (!user) return;
  await fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + await user.getIdToken() },
    body: JSON.stringify({ appointmentId })
  });
}

 
