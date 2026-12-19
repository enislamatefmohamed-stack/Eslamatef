// api/_lib/cardread.js  —  قراءة كارت من فايرستور من ناحية السيرفر.
// صفحات اللوحة العامة (زي صفحة وكيل تليجرام) مابتسجّلش دخول، وقواعد فايرستور بتطلب تسجيل دخول
// لقراءة agentCards/{slug}/cards. فبنجرّب الأول حساب الخدمة (لو متسجّل في إعدادات المشروع)، وبعده
// قراءة عامة بـ API key (لو القواعد سمحت). لو الاتنين مش متاحين بترجع null — الصفحة بتعرض كارت
// الحالة الفاضي بدل ما تطلع خطأ.
const admin = require('firebase-admin');

const PROJECT = 'eslam-atef-code-ai';
const KEY = 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';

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
        projectId: process.env.FIREBASE_PROJECT_ID || PROJECT,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  }
  return null; // مفيش حساب خدمة — بنروح للقراءة العامة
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

// نفس التحويل لكن لشكل REST بتاع فايرستور.
function val(v) {
  if (!v || typeof v !== 'object') return '';
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) {
    const o = {};
    const f = v.mapValue.fields || {};
    Object.keys(f).forEach((k) => { o[k] = val(f[k]); });
    return o;
  }
  return '';
}

async function readPublic(board, path) {
  const url = `https://firestore.googleapis.com/v1/projects/${board.project || PROJECT}`
    + `/databases/(default)/documents/${path}?key=${board.key || KEY}`;
  const r = await fetch(url, { cache: 'no-store' });
  if (r.status === 404 || r.status === 403 || r.status === 401) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  const out = {};
  const f = (j && j.fields) || {};
  Object.keys(f).forEach((k) => { out[k] = val(f[k]); });
  return out;
}

// board = { collection: 'agentCards/telegram/cards', doc: 'status' }
module.exports = async function readCard(board) {
  if (!board || !board.collection) return null;
  const path = String(board.collection).replace(/^\/+|\/+$/g, '') + '/' + String(board.doc || '');
  const a = app();
  if (a) {
    try {
      const snap = await a.firestore().doc(path).get();
      if (!snap.exists) return null;
      return plain(snap.data());
    } catch (e) {
      // حساب الخدمة موجود بس مش قادر يقرا — بنجرّب القراءة العامة قبل ما نستسلم.
    }
  }
  return readPublic(board, path);
};
