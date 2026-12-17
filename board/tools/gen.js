const fs=require('fs'), path=require('path');
const meta=JSON.parse(fs.readFileSync('data/agents-meta.json','utf8'));
const SITE='site';
const photoOf=id=>fs.existsSync(path.join(SITE,'assets/agents',id+'.png'))?('assets/agents/'+id+'.png'):'';
const agents=meta.map(a=>({id:a.id,name:a.name,label:a.label,role:a.role,dept:a.dept,owner:a.owner,photo:photoOf(a.id)}));
fs.writeFileSync(path.join(SITE,'assets/agents.js'),'window.AGENTS = '+JSON.stringify(agents,null,0)+';\n');
const depts={social:'السوشيال',planning:'التخطيط والترفيه',site:'الموقع',freelance:'الفريلانسر',courses:'الكورسات',lessons:'الدروس والمراجعات',marketing:'التسويق',hacker:'الهاكر'};
function shell(title,bodyAttrs){
 return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css">
</head>
<body ${bodyAttrs}>
<header id="hd"></header>
<main id="main"></main>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script src="/assets/meta.js"></script>
<script src="/assets/agents.js"></script>
<script src="/assets/app.js"></script>
</body>
</html>`;
}
fs.writeFileSync(path.join(SITE,'index.html'), shell('لوحة أقسام Code&AI','data-view="home"'));
fs.writeFileSync(path.join(SITE,'admin.html'), shell('الإدارة — لوحة Code&AI','data-view="admin"'));
for(const d in depts) fs.writeFileSync(path.join(SITE,d+'.html'), shell(depts[d]+' — لوحة Code&AI',`data-view="dept" data-dept="${d}"`));
for(const a of agents) fs.writeFileSync(path.join(SITE,'agent-'+a.id+'.html'), shell(a.name+' — '+a.label+' — لوحة Code&AI',`data-view="agent" data-agent="${a.id}"`));
console.log('pages:', 2+Object.keys(depts).length+agents.length, '| agents:', agents.length);
console.log(agents.filter(a=>!a.photo).map(a=>a.id).join(',')||'all photos ok');
