import webpush from "web-push";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

export default async function handler(req, res) {
  if (req.method === "GET") return res.json({ key: process.env.VAPID_PUBLIC || "" });
  if (req.method !== "POST") return res.status(405).end();

  if (!getApps().length) {
    initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  }
  const db = getFirestore();

  let uid;
  try {
    uid = (await getAuth().verifyIdToken((req.headers.authorization || "").slice(7))).uid;
  } catch {
    return res.status(401).end();
  }

  const staff = (await db.doc("mtd_staff/" + uid).get()).data();
  if (!staff || staff.active === false) return res.status(403).end();

  const cleanEmail = String(process.env.PUSH_EMAIL || "").trim().replace(/^mailto:/i, "");
  webpush.setVapidDetails("mailto:" + cleanEmail, process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);

  const id = String(req.body?.appointmentId || "");
  if (!id || id.includes("/")) return res.status(400).end();

  const changed = (await db.doc("mtd_appointments/" + id).get()).data();
  if (!changed) return res.status(404).end();

  const snap = await db.collection("mtd_appointments").where("doctorId", "==", changed.doctorId).get();
  const active = snap.docs.map((d) => d.data())
    .filter((a) => (a.status === "waiting" || a.status === "calling") && Date.now() - a.createdAtMs < 86400000)
    .sort((a, b) => a.createdAtMs - b.createdAtMs);

  await Promise.all(active.map(async (a, ahead) => {
    if (!a.ownerUid) return;
    const ref = db.doc("mtd_push/" + a.ownerUid);
    const saved = (await ref.get()).data();
    if (!saved) return;

    const body = a.status === "calling"
      ? "Navbatingiz keldi! Xonaga kiring."
      : ahead === 0
        ? "Siz birinchisiz, tayyor turing."
        : "Oldingizda " + ahead + " kishi qoldi.";

    try {
      await webpush.sendNotification(
        JSON.parse(saved.sub),
        JSON.stringify({
          title: "Navbat № " + a.queueNumber + " — " + a.patientName,
          body,
          tag: "n" + a.createdAtMs
        }),
        { urgency: "high", TTL: 3600 }
      );
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await ref.delete();
      else console.error(e.statusCode);
    }
  }));

  res.json({ ok: true });
}

