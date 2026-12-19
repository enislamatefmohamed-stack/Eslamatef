// api/content/get-lesson.js
// Vercel Serverless Function: درس واحد للصفحة العامة.
// مفيش admin credentials هنا: القراءة من فايرستور بالـREST وبمفتاح المشروع العام
// (قواعد فايرستور بتسمح بقراءة courses و lessons/courses لأي حد)، والتحقق من جلسة
// الطالب بيتم على Identity Toolkit، وقراءة users/{uid} بتتم بجلسة الطالب نفسه.

const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const IDT = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${KEY}`;

const SUPER_ADMIN_EMAIL = 'islamatef01016834012@gmail.com';

// فك قيم فايرستور (REST) لحاجة عادية.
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
function plainDoc(doc) {
  if (!doc || !doc.fields) return null;
  const out = {};
  Object.keys(doc.fields).forEach((k) => { out[k] = val(doc.fields[k]); });
  const id = String(doc.name || '').split('/').pop();
  out.id = out.id || id;
  return out;
}

// قراءة مستند. بترجع {data} أو {missing:true} أو {denied:true}.
async function getDoc(path, idToken) {
  const headers = {};
  if (idToken) headers.Authorization = 'Bearer ' + idToken;
  const r = await fetch(`${BASE}/${path}?key=${KEY}`, { headers, cache: 'no-store' });
  if (r.status === 404) return { missing: true };
  if (r.status === 403 || r.status === 401) return { denied: true };
  if (!r.ok) throw new Error('Firestore HTTP ' + r.status);
  return { data: plainDoc(await r.json()) };
}

function previewOf(lesson) {
  return {
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    image: lesson.image || lesson.imageUrl,
    duration: lesson.duration,
    isPaid: true,
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const courseId = req.query.courseId || (req.body && req.body.courseId);
  const lessonId = req.query.lessonId || (req.body && req.body.lessonId);
  if (!courseId || !lessonId) {
    return res.status(400).json({ error: 'MISSING_PARAMS', message: 'courseId and lessonId are required' });
  }

  try {
    // 1. الدرس من الـsubcollection، ولو مش موجود من مصفوفة lessons في مستند الكورس.
    let lessonData = null;
    const sub = await getDoc(`courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`);
    if (sub.data) {
      lessonData = sub.data;
    } else {
      const course = await getDoc(`courses/${encodeURIComponent(courseId)}`);
      if (course.data) {
        const arr = Array.isArray(course.data.lessons) ? course.data.lessons : [];
        lessonData = arr.find((l) => l && (l.id === lessonId || l.title === lessonId)) || null;
      }
    }

    if (!lessonData) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'الدرس غير موجود' });
    }

    const isPaid = lessonData.isPaid === true || lessonData.isFree === false;

    // 2. درس مجاني: المحتوى بيرجع على طول.
    if (!isPaid) {
      return res.status(200).json({ success: true, unlocked: true, lesson: lessonData });
    }

    // 3. درس مدفوع: لازم جلسة.
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(200).json({
        success: true,
        unlocked: false,
        lockedReason: 'AUTH_REQUIRED',
        message: 'هذا الدرس مخصص للمشتركين. يرجى تسجيل الدخول أولاً.',
        preview: previewOf(lessonData),
      });
    }

    const idToken = authHeader.split('Bearer ')[1].trim();

    // التحقق من الجلسة على Identity Toolkit (مش محتاج admin).
    let who = null;
    try {
      const r = await fetch(IDT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        cache: 'no-store',
      });
      const j = await r.json();
      who = (j && j.users && j.users[0]) || null;
    } catch (e) {
      who = null;
    }
    if (!who || !who.localId) {
      return res.status(401).json({ error: 'INVALID_TOKEN', message: 'جلسة تسجيل الدخول منتهية أو غير صالحة' });
    }

    const uid = who.localId;
    const email = String(who.email || '').toLowerCase();
    let claims = {};
    try { claims = who.customAttributes ? JSON.parse(who.customAttributes) : {}; } catch (e) { claims = {}; }

    const isAdmin = (
      claims.admin === true ||
      claims.role === 'admin' ||
      email === SUPER_ADMIN_EMAIL.toLowerCase()
    );
    if (isAdmin) {
      return res.status(200).json({ success: true, unlocked: true, lesson: lessonData });
    }

    // بيانات الطالب: بتتقرا بجلسته هو (قواعد فايرستور بتسمح لصاحب المستند).
    const user = await getDoc(`users/${encodeURIComponent(uid)}`, idToken);
    if (!user.data) {
      return res.status(403).json({
        success: true,
        unlocked: false,
        lockedReason: 'NOT_SUBSCRIBED',
        message: 'أنت غير مشترك في هذا الكورس بعد.',
        preview: previewOf(lessonData),
      });
    }

    const userData = user.data;
    if (userData.role === 'admin') {
      return res.status(200).json({ success: true, unlocked: true, lesson: lessonData });
    }

    const allowedCourses = Array.isArray(userData.allowedCourses) ? userData.allowedCourses : [];
    const allowedLessons = Array.isArray(userData.allowedLessons) ? userData.allowedLessons : [];
    const hasAccess = allowedCourses.includes(courseId) || allowedLessons.includes(lessonId);

    if (hasAccess) {
      return res.status(200).json({ success: true, unlocked: true, lesson: lessonData });
    }

    return res.status(200).json({
      success: true,
      unlocked: false,
      lockedReason: 'NOT_SUBSCRIBED',
      message: 'هذا المحتوى مخصص للمشتركين في هذا الكورس.',
      preview: previewOf(lessonData),
    });
  } catch (error) {
    console.error('get-lesson error:', error);
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: error.message });
  }
};
