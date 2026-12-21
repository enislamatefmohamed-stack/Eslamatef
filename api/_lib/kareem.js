// api/_lib/kareem.js  —  كريم (يوتيوب): صفحته في اللوحة.
// الكروت: الكورسات · الريلز · المناسبات · الدروس التعليمية · البودكاست · البرامج.
// البيانات كلها من مستند واحد agentCards/kareem، والقراءة/الكتابة محكومة بقواعد فايرستور.
module.exports = function build(deps) {
  const adminDoc = deps.adminDoc, esc = deps.esc;

  const CSS = `<style>
body{background:radial-gradient(1100px 260px at 82% -70px,rgba(56,189,248,.30),transparent 72%),radial-gradient(900px 220px at 12% -80px,rgba(129,140,248,.22),transparent 72%),linear-gradient(180deg,#EAF4FF 0,#F5FAFF 300px,#F8FBFF 100%);background-repeat:no-repeat;background-attachment:fixed}
.aw{max-width:780px;margin:0 auto;padding:14px 12px 46px}
.top{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:12px 14px}
.top img{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none;background:#E0F2FE}
.top b{display:block;font-size:15.5px;font-weight:900}
.top small{display:block;font-size:12px;color:#64748B;font-weight:700;margin-top:1px}
.top .lo{margin-inline-start:auto;font-size:12px;font-weight:800;color:#0F172A;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:10px;padding:7px 11px;text-decoration:none}
.drvname{margin-top:10px;background:#fff;border:1px solid #E6EFF8;border-radius:14px;padding:10px 13px;font-size:12.5px;font-weight:800;color:#475569}
.drvname b{color:#0369A1;font-weight:900}
.ro{margin-top:10px;font-size:12px;font-weight:800;color:#475569;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:11px;padding:8px 11px;text-align:center}
.lg{background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:16px 14px;margin-top:12px;max-width:420px}
.lg h2{font-size:16px;font-weight:900;margin:0 0 12px}
.lg label{display:block;font-size:12.5px;font-weight:800;color:#475569;margin-bottom:10px}
.lg input{width:100%;margin-top:5px;border:1px solid #DCE6F1;border-radius:11px;padding:11px 12px;font-family:inherit;font-size:14px;background:#FBFDFF}
.lg button{width:100%;border:0;border-radius:12px;padding:12px;font-family:inherit;font-size:14px;font-weight:900;color:#fff;background:#0284C7}
.err{color:#DC2626;font-size:12.5px;font-weight:800;margin-top:10px;min-height:16px}
.deny{background:#fff;border:1px solid #FECACA;border-radius:16px;padding:16px 14px;margin-top:12px;font-size:13px;font-weight:800;color:#B91C1C;text-align:center}
.cd{background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:0;margin-top:12px;overflow:hidden}
.cdh{display:flex;align-items:center;gap:9px;padding:13px 14px;border-bottom:1px solid #F1F5F9}
.cdh .dot{width:9px;height:9px;border-radius:50%;background:#0284C7;flex:none}
.cdh h2{font-size:14.5px;font-weight:900;margin:0;flex:1}
.stamp{font-size:10.5px;font-weight:800;color:#64748B;background:#F1F5F9;border-radius:999px;padding:4px 9px;white-space:nowrap;max-width:56%;overflow:hidden;text-overflow:ellipsis}
.stamp.none{color:#94A3B8;background:#F6F8FB}
.cdb{padding:12px 14px 14px}
.todayline{font-size:12.5px;font-weight:800;color:#0E7490;background:#ECFEFF;border:1px solid #CFFAFE;border-radius:11px;padding:9px 11px;margin-bottom:11px}
.sub{font-size:12.5px;font-weight:900;color:#334155;margin:4px 0 8px}
.row{border:1px solid #EDF2F8;border-radius:13px;padding:10px;margin-bottom:9px;background:#FCFDFF}
.row .rh{display:flex;align-items:center;gap:7px;margin-bottom:8px}
.row .rh b{font-size:12px;font-weight:900;color:#0F172A;flex:1}
.row .del{border:1px solid #FCA5A5;color:#DC2626;background:#FEF2F2;border-radius:9px;padding:4px 9px;font-size:11px;font-weight:900;font-family:inherit}
.f2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.f{display:block;font-size:11.5px;font-weight:800;color:#64748B;margin-bottom:7px}
.f input,.f textarea{width:100%;margin-top:4px;border:1px solid #DCE6F1;border-radius:10px;padding:9px 10px;font-family:inherit;font-size:13px;background:#fff;color:#0F172A}
.f textarea{min-height:64px;resize:vertical}
.ck{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:800;color:#334155;margin:2px 0 10px}
.ck input{width:17px;height:17px;margin:0}
.pb{display:inline-flex;align-items:center;gap:6px;background:#EAF6FE;color:#0369A1;border:1px solid #BAE6FD;border-radius:10px;padding:8px 12px;margin-top:9px;font-size:12px;font-weight:900;text-decoration:none}
.pb.off{background:#F6F8FB;color:#94A3B8;border-color:#E8EDF3}
.add{border:1px dashed #93C5FD;color:#0369A1;background:#F5FAFF;border-radius:11px;padding:9px 12px;font-family:inherit;font-size:12.5px;font-weight:900;width:100%;margin:2px 0 10px}
.sv{border:0;border-radius:12px;padding:11px 14px;font-family:inherit;font-size:13.5px;font-weight:900;color:#fff;background:#0284C7;width:100%}
.msg{font-size:12px;font-weight:800;margin-top:9px;min-height:15px;color:#059669}
.msg.bad{color:#DC2626}
.empty{font-size:12.5px;font-weight:800;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:14px;text-align:center;margin-bottom:10px}
.warn{font-size:12px;font-weight:800;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:11px;padding:9px 11px;margin:12px 0 0}
.vrow{border:1px solid #EDF2F8;border-radius:13px;padding:11px;margin-bottom:9px;background:#FCFDFF}
.vrow .vt{font-size:13px;font-weight:900;color:#0F172A;margin-bottom:7px}
.vk{display:grid;grid-template-columns:1fr;gap:6px}
.vp{display:flex;align-items:baseline;gap:6px;font-size:12px}
.vp span{color:#64748B;font-weight:800;flex:none}
.vp b{color:#0F172A;font-weight:800;word-break:break-word}
.vnote{font-size:12px;font-weight:800;color:#334155;background:#F8FAFC;border-radius:10px;padding:9px 11px;margin-top:6px}
.big{font-size:13px;font-weight:900;color:#0F172A}
.waiting{font-size:13px;font-weight:900;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:16px;text-align:center}
</style>`;

  const BODY = `<div class="aw">
  <div class="top">
    <img src="/agents/kareem.webp" alt="">
    <span><b>كريم</b><small>السوشيال · يوتيوب</small></span>
    <a class="lo" href="/admin/logout" id="logout" style="display:none">خروج</a>
  </div>

  <div class="drvname" id="drvname">الدرايف: <b id="drvval">—</b></div>
  <div class="ro" id="roline" style="display:none">العرض للقراءة فقط — الكتابة على صاحب الكارت نفسه.</div>
  <div class="deny" id="deny" style="display:none"></div>

  <div class="lg" id="login" style="display:none">
    <h2>دخول كريم</h2>
    <label>الإيميل<input id="em" type="email" autocomplete="username" dir="ltr"></label>
    <label>كلمة السر<input id="pw" type="password" autocomplete="current-password" dir="ltr"></label>
    <button id="go">دخول</button>
    <div class="err" id="lerr"></div>
  </div>

  <div id="panel" style="display:none">
    <div id="warn"></div>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#EA580C"></span><h2>إحصائيات القناة</h2><span class="stamp none" id="st4">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd4"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#DB2777"></span><h2>الريلز</h2><span class="stamp none" id="st1">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd1"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#7C3AED"></span><h2>المراجعات</h2><span class="stamp none" id="st3">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd3"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot"></span><h2>الكورسات</h2><span class="stamp none" id="st0">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd0"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#16A34A"></span><h2>المناسبات</h2><span class="stamp none" id="st2">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd2"></div>
    </section>

  </div>
</div>`;

  const JS = `<script>
var OWNER_EMAIL='__EMAIL__', OWNER_UID='__OWNERUID__', ADMIN_COOKIE=__ADMIN__;
firebase.initializeApp({apiKey:'__KEY__',authDomain:'__PROJECT__.firebaseapp.com',projectId:'__PROJECT__'});
var auth=firebase.auth(), db=firebase.firestore(), ME=null, DATA=null, READERR='', MODE='';
var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function el(id){return document.getElementById(id);}
function two(n){return (n<10?'0':'')+n;}
function clock(d){var h=d.getHours(),m=d.getMinutes(),ap=h<12?'ص':'م';h=h%12;if(h===0)h=12;return h+':'+two(m)+' '+ap;}
function fmt(ts){if(!ts)return '';var d=(ts.toDate?ts.toDate():new Date(ts));if(isNaN(d.getTime()))return '';return 'يوم '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()+' الساعة '+clock(d);}
function esc2(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
function stamp(i,st){var e=el('st'+i);if(st&&st.at){e.className='stamp';e.textContent='تمت الكتابة بواسطة كريم — '+fmt(st.at);}else{e.className='stamp none';e.textContent='لسه مفيش تحديث';}}
function drvShort(v){var n=String(v==null?'':v).trim(); if(!n) return 'لا يوجد';
 if(n.indexOf('@')>-1) n=n.split('@')[0];
 if(n==='يوتيوب'||/شغل/.test(n)) return 'لا يوجد';
 return n;}
function showDrive(){ el('drvval').textContent=drvShort(DATA&&DATA.driveName); }

/* ---------- helpers للعرض ---------- */
function vp(k,v){return v?'<div class="vp"><span>'+k+':</span><b>'+esc2(v)+'</b></div>':'';}
function emptyCard(msg){return '<div class="waiting">'+msg+'</div>';}

/* ---------- التحرير ---------- */
function fld(k,label,val,type){return '<label class="f">'+label+'<input data-k="'+k+'"'+(type?' type="'+type+'"':'')+' value="'+esc2(val)+'"></label>';}
function pairRow(p,label){
  p=p||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>'+label+'</b><button class="del" type="button">حذف</button></div>'
   +'<label class="f">الاسم<input data-k="name" value="'+esc2(p.name)+'"></label>'
   +'<label class="f">موعد النشر<input data-k="at" value="'+esc2(p.at)+'"></label>';
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function courseRow(c){
  c=c||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>كورس</b><button class="del" type="button">حذف</button></div>'
   +'<label class="f">اسم الكورس<input data-k="title" value="'+esc2(c.title)+'"></label>'
   +'<label class="f">لينك قائمة التشغيل<input data-k="playlist" dir="ltr" value="'+esc2(c.playlist)+'"></label>'
   +'<div class="f2"><label class="f">عدد المحاضرات<input data-k="lectures" inputmode="numeric" value="'+esc2(c.lectures)+'"></label>'
   +'<label class="f">مواعيد النشر<input data-k="publish" value="'+esc2(c.publish)+'"></label></div>'
   +'<div class="f2"><label class="f">يبدأ<input data-k="start" type="date" value="'+esc2(c.start)+'"></label>'
   +'<label class="f">يخلّص<input data-k="end" type="date" value="'+esc2(c.end)+'"></label></div>'
   +'<label class="ck"><input type="checkbox" data-k="uploading"'+(c.uploading?' checked':'')+'> بيرفع حاليًا</label>'
   +'<div class="f2"><label class="f">الناقص<textarea data-k="missing">'+esc2(c.missing)+'</textarea></label>'
   +'<label class="f">الزايد<textarea data-k="extra">'+esc2(c.extra)+'</textarea></label></div><div class="pbwrap"></div>';
  d.querySelector('.del').onclick=function(){d.remove();syncPlay();};
  d.querySelector('[data-k=playlist]').addEventListener('input',syncPlay);
  function syncPlay(){var w=d.querySelector('.pbwrap');var u=(d.querySelector('[data-k=playlist]').value||'').trim();
    w.innerHTML=u?'<a class="pb" target="_blank" rel="noopener" href="'+esc2(u)+'">فتح قائمة التشغيل ↗</a>':'<span class="pb off">قائمة التشغيل لسه</span>';}
  syncPlay();
  return d;
}
function readRows(box){var out=[];box.querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){o[i.getAttribute('data-k')]=i.type==='checkbox'?i.checked:i.value.trim();});
  if(o.name||o.at)out.push(o);});return out;}
function readCourses(){var out=[];el('rowsC').querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){o[i.getAttribute('data-k')]=i.type==='checkbox'?i.checked:i.value.trim();});
  if(o.title||o.playlist||o.lectures)out.push(o);});return out;}

function paintEdit(){
  var s=(DATA&&DATA.status)||{}, r=(DATA&&DATA.reels)||{}, ev=(DATA&&DATA.events)||{},
      ls=(DATA&&DATA.lessons)||{}, pc=(DATA&&DATA.podcast)||{}, pg=(DATA&&DATA.programs)||{}, st=(DATA&&DATA.stamps)||{};
  stamp(0,st.status); stamp(1,st.reels); stamp(2,st.events); stamp(3,st.lessons); stamp(4,st.stats);
  // الكورسات
  el('bd0').innerHTML='<label class="f">الاسم المختصر للدرايف<input id="drvinput" placeholder="لا يوجد" value="'+esc2((DATA&&DATA.driveName)==='يوتيوب'?'':((DATA&&DATA.driveName)||''))+'"></label>'
   +'<label class="ck"><input type="checkbox" id="nochange"'+(s.nochange?' checked':'')+'> تم الدخول النهاردة ومفيش أي تعديلات</label>'
   +'<div class="sub">الكورسات المرفوعة</div><div id="rowsC"></div>'
   +'<button class="add" id="addC">+ إضافة كورس</button>'
   +'<label class="f">الأيام الفارغة في السنة (من ١ يناير ٢٠٢٧ — من جدول القناة الفعلي)<input id="emptyDays" value="'+esc2(s.emptyDays)+'"></label>'
   +'<button class="sv" id="sv0">حفظ الكورسات</button><div class="msg" id="m0"></div>';
  (s.courses||[]).forEach(function(x){el('rowsC').appendChild(courseRow(x));});
  if(!(s.courses||[]).length){el('rowsC').innerHTML='<div class="empty">فاضي — مستني</div>';}
  el('addC').onclick=function(){var e0=el('rowsC').querySelector('.empty'); if(e0)e0.remove(); el('rowsC').appendChild(courseRow({}));};
  el('sv0').onclick=function(){var now=new Date();
    save('status',{driveName:(el('drvinput').value||'').trim(),status:{courses:readCourses(),nochange:el('nochange').checked,emptyDays:(el('emptyDays').value||'').trim(),noteAt:el('nochange').checked?firebase.firestore.Timestamp.fromDate(now):null}},'m0');};
  // الريلز
  el('bd1').innerHTML='<div class="f2"><label class="f">عدد الريلز المرفوعة<input id="rcount" value="'+esc2(r.count)+'"></label>'
   +'<label class="f">متجدول لغاية<input id="runtil" type="date" value="'+esc2(r.until)+'"></label></div>'
   +'<div class="sub">الريلز المتجدولة</div><div id="rowsR"></div>'
   +'<button class="add" id="addR">+ إضافة ريلز متجدول</button>'
   +'<label class="f">مشاكل<textarea id="rprob">'+esc2(r.problems)+'</textarea></label>'
   +'<button class="sv" id="sv1">حفظ الريلز</button><div class="msg" id="m1"></div>';
  (r.scheduled||[]).forEach(function(x){el('rowsR').appendChild(pairRow(x,'ريلز'));});
  if(!(r.scheduled||[]).length){el('rowsR').innerHTML='<div class="empty">فاضي — مستني</div>';}
  el('addR').onclick=function(){var e0=el('rowsR').querySelector('.empty'); if(e0)e0.remove(); el('rowsR').appendChild(pairRow({},'ريلز'));};
  el('sv1').onclick=function(){save('reels',{reels:{count:el('rcount').value.trim(),until:el('runtil').value,scheduled:readRows(el('rowsR')),problems:el('rprob').value.trim()}},'m1');};
  // المناسبات
  el('bd2').innerHTML='<div class="sub">المناسبات المتجدولة</div><div id="rowsE"></div>'
   +'<button class="add" id="addE">+ إضافة مناسبة</button>'
   +'<div class="f2"><label class="f">الناقص<textarea id="emiss">'+esc2(ev.missing)+'</textarea></label>'
   +'<label class="f">المحتاجه<textarea id="eneed">'+esc2(ev.needed)+'</textarea></label></div>'
   +'<button class="sv" id="sv2">حفظ المناسبات</button><div class="msg" id="m2"></div>';
  (ev.scheduled||[]).forEach(function(x){el('rowsE').appendChild(pairRow(x,'مناسبة'));});
  if(!(ev.scheduled||[]).length){el('rowsE').innerHTML='<div class="empty">فاضي — مستني</div>';}
  el('addE').onclick=function(){var e0=el('rowsE').querySelector('.empty'); if(e0)e0.remove(); el('rowsE').appendChild(pairRow({},'مناسبة'));};
  el('sv2').onclick=function(){save('events',{events:{scheduled:readRows(el('rowsE')),missing:el('emiss').value.trim(),needed:el('eneed').value.trim()}},'m2');};
  // إحصائيات القناة
  var sg=(DATA&&DATA.stats)||{};
  el('bd4').innerHTML='<div class="f2"><label class="f">عدد المشتركين<input id="sgsubs" value="'+esc2(sg.subs)+'"></label>'
   +'<label class="f">مشاهدات آخر ٢٨ يوم<input id="sgv28" value="'+esc2(sg.views28)+'"></label></div>'
   +'<div class="f2"><label class="f">مشاهدات آخر ٤٨ ساعة<input id="sgv48" value="'+esc2(sg.views48)+'"></label>'
   +'<label class="f">وقت المشاهدة<input id="sgwatch" value="'+esc2(sg.watch)+'"></label></div>'
   +'<button class="sv" id="sv4">حفظ الإحصائيات</button><div class="msg" id="m4"></div>';
  el('sv4').onclick=function(){save('stats',{stats:{subs:el('sgsubs').value.trim(),views28:el('sgv28').value.trim(),views48:el('sgv48').value.trim(),watch:el('sgwatch').value.trim(),readAt:firebase.firestore.Timestamp.fromDate(new Date())}},'m4');};
  // الدروس المرفوعة
  [['3','lessons',ls,'الدروس المرفوعة','درس']].forEach(function(t){
    var i=t[0], key=t[1], obj=t[2], sub=t[3], one=t[4];
    el('bd'+i).innerHTML='<div class="sub">'+sub+'</div><div id="rows'+i+'"></div>'
      +'<button class="add" id="add'+i+'">+ إضافة '+one+'</button>'
      +'<label class="f">ملاحظات<textarea id="note'+i+'">'+esc2(obj.note)+'</textarea></label>'
      +'<button class="sv" id="sv'+i+'">حفظ</button><div class="msg" id="m'+i+'"></div>';
    (obj.items||[]).forEach(function(x){el('rows'+i).appendChild(pairRow(x,one));});
    if(!(obj.items||[]).length){el('rows'+i).innerHTML='<div class="empty">فاضي — مستني</div>';}
    el('add'+i).onclick=function(){var e0=el('rows'+i).querySelector('.empty'); if(e0)e0.remove(); el('rows'+i).appendChild(pairRow({},one));};
    el('sv'+i).onclick=function(){var p={}; p[key]={items:readRows(el('rows'+i)),note:el('note'+i).value.trim()}; save(key,p,'m'+i);};
  });
}

/* ---------- العرض للقراءة ---------- */
function paintView(){
  var s=(DATA&&DATA.status)||{}, r=(DATA&&DATA.reels)||{}, ev=(DATA&&DATA.events)||{},
      ls=(DATA&&DATA.lessons)||{}, pc=(DATA&&DATA.podcast)||{}, pg=(DATA&&DATA.programs)||{}, st=(DATA&&DATA.stamps)||{};
  stamp(0,st.status); stamp(1,st.reels); stamp(2,st.events); stamp(3,st.lessons); stamp(4,st.stats);
  el('roline').style.display='block';
  var A='';
  if(s.noteAt){A+='<div class="todayline">تم الدخول '+fmt(s.noteAt)+' ولا يوجد أي تعديلات.</div>';}
  (s.courses||[]).forEach(function(x){
    // Each course is a playlist on the channel: the button carries the playlist's name
    // (the course title) and opens it, so the list is one tap away from the card.
    var pl=String(x.playlist||'').trim();
    A+='<div class="vrow"><div class="vt">'+esc2(x.title||'كورس')+'</div><div class="vk">'
      +vp('عدد المحاضرات',x.lectures)+vp('مواعيد النشر',x.publish)+vp('يبدأ',x.start)+vp('يخلّص',x.end)
      +(x.uploading?'<div class="vp"><span>الحالة:</span><b>بيرفع حاليًا</b></div>':'')
      +vp('الناقص',x.missing)+vp('الزايد',x.extra)+'</div>'
      +(pl?'<a class="pb" target="_blank" rel="noopener" href="'+esc2(pl)+'">قائمة «'+esc2(x.title||'الكورس')+'» ↗</a>':'')
      +'</div>';
  });
  if(!(s.courses||[]).length){A+=emptyCard('فاضي — مستني');}
  A+='<div class="vrow"><div class="vt">الأيام الفارغة في السنة</div><div class="vk">'
    +(s.emptyDays?'<div class="vp"><b>'+esc2(s.emptyDays)+'</b></div>':'<div class="vp"><span>لسه متكتبتش — من جدول القناة الفعلي</span></div>')
    +'</div></div>';
  el('bd0').innerHTML=A;

  var B='<div class="vk">'+vp('عدد الريلز المرفوعة',r.count)+vp('متجدول لغاية',r.until)+'</div>';
  (r.scheduled||[]).forEach(function(x){B+='<div class="vrow" style="margin-top:9px"><div class="vt">'+esc2(x.name||'ريلز')+'</div><div class="vk">'+vp('موعد النشر',x.at)+'</div></div>';});
  if(!(r.scheduled||[]).length){B+=emptyCard('فاضي — مستني');}
  if(r.problems){B+='<div class="vnote">مشاكل: '+esc2(r.problems)+'</div>';}
  el('bd1').innerHTML=B;

  var C='';
  (ev.scheduled||[]).forEach(function(x){C+='<div class="vrow"><div class="vt">'+esc2(x.name||'مناسبة')+'</div><div class="vk">'+vp('موعد النشر',x.at)+'</div></div>';});
  if(!(ev.scheduled||[]).length){C+=emptyCard('فاضي — مستني');}
  if(ev.missing){C+='<div class="vnote">الناقص: '+esc2(ev.missing)+'</div>';}
  if(ev.needed){C+='<div class="vnote">المحتاجه: '+esc2(ev.needed)+'</div>';}
  el('bd2').innerHTML=C;

  var sg=(DATA&&DATA.stats)||{}, S='';
  if(sg.subs||sg.views28||sg.views48||sg.watch){
    S='<div class="vrow"><div class="vk">'
      +'<div class="vp"><span>عدد المشتركين:</span><b>'+esc2(sg.subs||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>مشاهدات آخر ٢٨ يوم:</span><b>'+esc2(sg.views28||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>مشاهدات آخر ٤٨ ساعة:</span><b>'+esc2(sg.views48||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>وقت المشاهدة:</span><b>'+esc2(sg.watch||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>تاريخ القراءة:</span><b>'+(sg.readAt?fmt(sg.readAt):'مش متسجل')+'</b></div>'
      +'</div></div>';
  } else { S=emptyCard('فاضي — مستني'); }
  el('bd4').innerHTML=S;

  [[3,ls]].forEach(function(t){
    var i=t[0], o=t[1], H='';
    (o.items||[]).forEach(function(x){H+='<div class="vrow"><div class="vt">'+esc2(x.name||'—')+'</div><div class="vk">'+vp('موعد النشر',x.at)+'</div></div>';});
    if(!(o.items||[]).length){H+=emptyCard('فاضي — مستني');}
    if(o.note){H+='<div class="vnote">'+esc2(o.note)+'</div>';}
    el('bd'+i).innerHTML=H;
  });
}

function paint(){ showDrive(); if(MODE==='edit'){paintEdit();} else {paintView();} }

function save(kind,payload,msgId){
  payload.ownerUid=(DATA&&DATA.ownerUid)||OWNER_UID||''; payload.slug='kareem'; payload.name='كريم';
  var st={}; st[kind]={at:firebase.firestore.FieldValue.serverTimestamp(),by:ME.uid,byName:'كريم'};
  payload.stamps=st;
  var m=el(msgId); if(m){m.className='msg'; m.textContent='بنحفظ…';}
  db.collection('agentCards').doc('kareem').set(payload,{merge:true}).then(function(){
    if(m) m.textContent='اتحفظ ✓'; return load();
  }).catch(function(e){ if(m){m.className='msg bad'; m.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ');} });
}

function whoami(t){return fetch('/api/whoami',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t})}).then(function(r){return r.json();}).catch(function(){return {admin:false};});}
function gate(u){
  var owner=(DATA&&DATA.ownerUid)?DATA.ownerUid:(OWNER_UID||'');
  if(owner&&owner===u.uid)return Promise.resolve('edit');
  if(OWNER_EMAIL&&u.email&&OWNER_EMAIL.toLowerCase().split(',').indexOf(u.email.toLowerCase())>-1)return Promise.resolve('edit');
  return u.getIdToken().then(whoami).then(function(j){return (j&&j.admin)?'view':'';});
}
function wipeCreds(){
  var e=document.getElementById('em'), p=document.getElementById('pw');
  if(e){e.value='';e.removeAttribute('value');}
  if(p){p.value='';p.removeAttribute('value');}
  var lg=document.getElementById('login');
  if(lg){lg.style.display='none';lg.innerHTML='';}
}
function load(){
  wipeCreds();
  el('login').style.display='none'; el('deny').style.display='none';
  return db.collection('agentCards').doc('kareem').get().then(function(d){
    READERR=''; DATA=d.exists?d.data():null;
  }).catch(function(e){ READERR=(e&&e.code)||'error'; DATA=null; })
  .then(function(){ return gate(ME); })
  .then(function(mode){
    MODE=mode||'';
    if(!MODE){
      el('panel').style.display='none'; el('roline').style.display='none';
      el('deny').style.display='block';
      el('deny').textContent='الحساب ده ('+(ME.email||'')+') مش لكارت كريم ومش إدارة.';
      return;
    }
    el('deny').style.display='none'; el('panel').style.display='block';
    el('warn').innerHTML=READERR?'<div class="warn">مش قادر أقرأ بيانات الكارت من فايربيز دلوقتي ('+esc2(READERR)+').</div>':'';
    paint();
  });
}

function login(){
  var em=(el('em').value||'').trim(), pw=el('pw').value||'';
  el('lerr').textContent=''; el('go').disabled=true;
  auth.signInWithEmailAndPassword(em,pw).then(function(){el('go').disabled=false;}).catch(function(e){
    el('go').disabled=false;
    var c=(e&&e.code)||''; var m='تعذر الدخول.';
    if(c==='auth/invalid-email')m='الإيميل مش مظبوط.';
    else if(c==='auth/wrong-password'||c==='auth/invalid-credential'||c==='auth/invalid-login-credentials')m='كلمة السر غلط.';
    else if(c==='auth/user-not-found')m='مفيش حساب بالإيميل ده.';
    else if(c==='auth/too-many-requests')m='محاولات كتير. استنى شوية.';
    else m='تعذر الدخول: '+c;
    el('lerr').textContent=m;
  });
}
el('go').onclick=login;
el('pw').addEventListener('keydown',function(e){if(e.key==='Enter')login();});
el('logout').onclick=function(e){ if(!ME) return; e.preventDefault(); auth.signOut().then(function(){location.reload();}); };

auth.onAuthStateChanged(function(u){
  ME=u;
  if(!u){
    if(MODE) return;
    el('panel').style.display='none'; el('deny').style.display='none'; el('roline').style.display='none'; el('logout').style.display='none';
    el('login').style.display=OWNER_EMAIL?'block':'none';
    return;
  }
  el('logout').style.display='inline-block';
  load();
});
</script>`;

  return function renderKareem(cfg) {
    const js = JS
      .split('__EMAIL__').join(cfg.email || '')
      .split('__OWNERUID__').join(cfg.ownerUid || '')
      .split('__ADMIN__').join(cfg.admin ? 'true' : 'false')
      .split('__KEY__').join(cfg.key)
      .split('__PROJECT__').join(cfg.project);
    return adminDoc({
      title: 'كريم · كروت الوكيل',
      email: '',
      css: CSS,
      body: BODY,
      scripts: cfg.sdk + js,
    });
  };
};
