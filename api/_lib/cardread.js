// api/_lib/cardread.js  —  قراءة كارت من فايرستور من ناحية السيرفر.
// صفحات اللوحة العامة (زي صفحة وكيل تليجرام) مابتسجّلش دخول، وقواعد فايرستور بتطلب تسجيل دخول
// لقراءة agentCards/{slug}/cards، فبنقرا الكارت بالسيرفر بحساب الخدمة وبعدين نعرضه في الصفحة.
// بترجع null لو الكارت لسه مش موجود.
const admin = require('firebase-admin');

function app() {
  if (admin.apps.length) return admin.app();
  const raw = String(process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT || '').trim();
  if (raw) {
    const sa = raw.startsWith('{')
      ? JSON.parse(raw)
      : JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    return admin.initializeApp({ credential: admin.credential.cert(sa) });
  }
  if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    return admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai',
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  }
  return admin.initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai' });
}

// تحويل قيم فايرستور (Timestamp/map/array) لحاجة تتقرا في JSON عادي.
function plain(v) {
  if (v == null) return v;
  if (typeof v.toDate === 'function') {
    try { return v.toDate().toISOString(); } catch (e) { return ''; }
  }
  if (Array.isArray(v)) return v.map(plain);
  if (typeof v === 'object') {
    const o = {};
    Object.keys(v).forEach((k) => { o[k] = plain(v[k]); });
    return o;
  }
  return v;
}

// board = { collection: 'agentCards/telegram/cards', doc: 'status' }
module.exports = async function readCard(board) {
  if (!board || !board.collection) return null;
  const path = String(board.collection).replace(/^\/+|\/+$/g, '') + '/' + String(board.doc || '');
  const snap = await app().firestore().doc(path).get();
  if (!snap.exists) return null;
  return plain(snap.data());
};
