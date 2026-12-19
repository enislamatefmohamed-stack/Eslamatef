// api/admin-users.js — قايمة كل حسابات Firebase Auth في المشروع، للأدمن بس.
// الصفحة القديمة كانت بتقرا مجموعة users في فايربيز (اللي سجّلوا من الموقع بس = ٧ حسابات)،
// فحسابات الوكلاء اللي اتعملت مباشرة في Auth مكانتش بتظهر خالص. هنا بنقرا Auth نفسه.
// مفيش أي كلمة سر أو توكن في الرد: uid وإيميل وتواريخ ودور وبس.
const admin = require('firebase-admin');

const SUPER_ADMIN_EMAILS = ['islamatef01016834012@gmail.com', 'en.islam.atef.mohamed@gmail.com'];
const AGENT_DOMAINS = ['@agents.codeandai.app', '@codeai.local'];

function initApp() {
  if (admin.apps.length) return admin.app();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT || process.env.GA_SA_JSON;
  if (raw) {
    try {
      const s = raw.trim().startsWith('{') ? raw.trim() : Buffer.from(raw.trim(), 'base64').toString('utf8');
      const j = JSON.parse(s);
      // projectId لازم يطابق المشروع اللي التوكن جاي منه، وإلا verifyIdToken بيرفض بـaud mismatch.
      return admin.initializeApp({
        credential: admin.credential.cert(j),
        projectId: process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai',
      });
    } catch (e) { /* fall through */ }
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

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(JSON.stringify({ ok: false, error: 'METHOD_NOT_ALLOWED' })); }

  let body = {};
  try { body = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}'); } catch (e) { body = {}; }
  const idToken = body.idToken || String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!idToken) { res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'مفيش جلسة' })); }

  let app;
  try { app = initApp(); } catch (e) { app = null; }
  if (!app) { res.statusCode = 503; return res.end(JSON.stringify({ ok: false, error: 'إعدادات السيرفر ناقصة (FIREBASE_SERVICE_ACCOUNT)' })); }

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    let isAdmin = decoded.admin === true || decoded.role === 'admin' ||
      SUPER_ADMIN_EMAILS.indexOf(String(decoded.email || '').toLowerCase()) > -1;
    if (!isAdmin) {
      const me = await admin.firestore().collection('users').doc(decoded.uid).get();
      isAdmin = me.exists && me.data() && me.data().role === 'admin';
    }
    if (!isAdmin) { res.statusCode = 403; return res.end(JSON.stringify({ ok: false, error: 'الحساب ده مش إدارة' })); }

    // 1) كل حسابات Auth
    const authUsers = [];
    let pageToken = undefined;
    for (let i = 0; i < 30; i++) {
      const page = await admin.auth().listUsers(1000, pageToken);
      (page.users || []).forEach((u) => authUsers.push(u));
      pageToken = page.pageToken;
      if (!pageToken) break;
    }

    // 2) مستندات users (الدور والاسم والصلاحيات) + كروت الوكلاء (مين وكيل)
    const [profiles, cards] = await Promise.all([
      admin.firestore().collection('users').get().catch(() => null),
      admin.firestore().collection('agentCards').get().catch(() => null),
    ]);
    const prof = {};
    if (profiles) profiles.forEach((d) => { prof[d.id] = d.data() || {}; });
    const agentUids = {};
    const agentSlugByUid = {};
    if (cards) cards.forEach((d) => {
      const x = d.data() || {};
      if (x.ownerUid) { agentUids[x.ownerUid] = true; agentSlugByUid[x.ownerUid] = d.id; }
    });

    const rows = authUsers.map((u) => {
      const p = prof[u.uid] || {};
      const email = String(u.email || '').toLowerCase();
      const isAgent = !!agentUids[u.uid] || AGENT_DOMAINS.some((d) => email.endsWith(d));
      return {
        id: u.uid,
        f: {
          uid: u.uid,
          name: p.name || p.displayName || u.displayName || '',
          email: u.email || '',
          role: p.role || (isAgent ? 'وكيل' : 'طالب'),
          createdAt: (u.metadata && u.metadata.creationTime) || '',
          lastLogin: (u.metadata && u.metadata.lastSignInTime) || '',
          disabled: !!u.disabled,
          isAgent: isAgent,
          agentCard: agentSlugByUid[u.uid] || '',
          hasProfile: !!prof[u.uid],
          phone: p.phone || '',
          country: p.country || '',
        },
      };
    }).sort((a, b) => String(b.f.createdAt).localeCompare(String(a.f.createdAt)));

    res.statusCode = 200;
    return res.end(JSON.stringify({ ok: true, total: rows.length, agents: rows.filter((r) => r.f.isAgent).length, rows: rows }));
  } catch (e) {
    res.statusCode = 500;
    return res.end(JSON.stringify({ ok: false, error: String((e && e.message) || e).slice(0, 200) }));
  }
};
