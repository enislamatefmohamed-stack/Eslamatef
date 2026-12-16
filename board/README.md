# لوحة أقسام Code&AI — البناء الجديد

Firebase Hosting + Firestore. مصدر واحد للبيانات، قراءة لايف بـ onSnapshot.

## الملفات
- `site/` — الموقع (٣٦ صفحة: رئيسية + ٨ أقسام + ٢٦ وكيل + إدارة).
- `firestore.rules` — قواعد Firestore المنشورة (القديمة زي ما هي + بلوك `cards`).
- `firebase.json` — إعدادات النشر (cleanUrls، no-store، الريديركتس).
- `tools/` — سكربتات: توليد الصفحات، ترحيل الكروت، نشر القواعد، النشر على Hosting.

## النشر
```
node tools/rules.js --deploy          # قواعد Firestore
node tools/deploy.js --channel staging  # قناة معاينة
node tools/deploy.js --live             # اللايف (بموافقة إسلام بس)
```

## البيانات
`cards/{agentId}`: name, label, role, dept, photo, summary, status[], issues[], lastSourceReadAt, updatedAt
`cards/{agentId}/log/{id}`: note, by, at

مفيش uid ولا إيميل في البيانات: القواعد بترفض أي مفتاح برّه القايمة.
