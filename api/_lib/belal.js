// api/_lib/belal.js  —  بلال's page (فيسبوك). Three cards on this page only, on top of his own
// status card: الجدولة، المحتوى الجاهز، المناسبات. Same look as كريم's cards: a title, rows, and a
// «آخر قراءة» stamp per card. What may be read or written is decided by the Firestore rules on
// agentCards/{slug}, not by this file.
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

  const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

  const BODY = `<div class="aw">
  <div class="top">
    __AVATAR__
    <span><b>__NAME__</b><small>__DEPT__ · __SUB__</small></span>
    <a class="lo" href="/admin/logout" id="logout" style="display:none">خروج</a>
  </div>

  <div class="vrow" style="margin-top:10px;text-align:center"><div class="vp" style="justify-content:center"><span>الدرايف:</span><b id="drvval">لا يوجد</b></div></div>

  <div class="ro" id="roline" style="display:none">العرض للقراءة فقط — الكتابة على صاحب الكارت نفسه.</div>
  <div class="deny" id="deny" style="display:none"></div>

  <div class="lg" id="look" style="display:none">
    <h2>عرض كارت __NAME__</h2>
    <div class="note">الشاشة دي للعرض بس. الكتابة على __NAME__ نفسه من حسابه.</div>
    <button id="lookGo">عرض الكارت</button>
    <div class="err" id="lookErr"></div>
  </div>

  <div class="lg" id="login" style="display:none">
    <h2>دخول __NAME__</h2>
    <div class="note" id="lgNote" style="display:none">الحساب لسه مش متعمل.</div>
    <label>الإيميل<input id="em" type="email" autocomplete="username" dir="ltr"></label>
    <label>كلمة السر<input id="pw" type="password" autocomplete="current-password" dir="ltr"></label>
    <button id="go">دخول</button>
    <div class="err" id="lerr"></div>
  </div>

  <div id="panel" style="display:none">
    <div id="warn"></div>

    <section class="cd">
      <div class="cdh"><span class="dot"></span><h2>كارت الحالة</h2><span class="stamp none" id="st0">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd0"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#0284C7"></span><h2>الجدولة</h2><span class="stamp none" id="st1">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd1"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#16A34A"></span><h2>المحتوى الجاهز</h2><span class="stamp none" id="st2">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd2"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#DB2777"></span><h2>المناسبات</h2><span class="stamp none" id="st3">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd3"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#EA580C"></span><h2>إحصائيات الصفحة</h2><span class="stamp none" id="st4">لسه مفيش تحديث</span></div>
      <div class="cdb" id="bd4"></div>
    </section>
  </div>
</div>`;

  const EDIT = {
    S: '<label class="f">شغل النهاردة<textarea id="stext" style="min-height:220px"></textarea></label>'
      + '<button class="sv" id="svS">حفظ كارت الحالة</button><div class="msg" id="msgS"></div>',
    A: '<label class="f">آخر يوم متاح جدولته على ميتا<input id="slast" type="date"></label>'
      + '<div class="f2"><label class="f">متجدول من<input id="sfrom" type="date"></label>'
      + '<label class="f">متجدول لـ<input id="sto" type="date"></label></div>'
      + '<label class="f">العدد المتجدول<input id="scount" inputmode="numeric"></label>'
      + '<div class="sub">أيام فاضية جوّه النافذة</div><div id="rowsE"></div>'
      + '<button class="add" id="addE">+ إضافة يوم فاضي</button>'
      + '<div class="sub">أول يوم بره النافذة</div>'
      + '<div class="f2"><label class="f">اليوم<input id="sout" type="date"></label>'
      + '<label class="f">محتواه<select id="soutready"><option value="1">جاهز</option><option value="0">ناقص</option></select></label></div>'
      + '<label class="f">الناقص / ملاحظة<input id="soutmiss"></label>'
      + '<label class="f">مشاكل<textarea id="sprob"></textarea></label>'
      + '<button class="sv" id="svA">حفظ كارت الجدولة</button><div class="msg" id="msgA"></div>',
    B: '<div id="days"></div><button class="sv" id="svB">حفظ كارت المحتوى الجاهز</button><div class="msg" id="msgB"></div>',
    C: '<div id="rowsV"></div><button class="add" id="addV">+ إضافة مناسبة</button>'
      + '<button class="sv" id="svC">حفظ كارت المناسبات</button><div class="msg" id="msgC"></div>',
  };

  const JS = `<script>
var SLUG='__SLUG__', NAME='__NAME__', OWNER_EMAIL='__EMAIL__', OWNER_UID='__OWNERUID__', ADMIN_COOKIE=__ADMIN__;
var EDIT_HTML={S:${JSON.stringify(EDIT.S)},A:${JSON.stringify(EDIT.A)},B:${JSON.stringify(EDIT.B)},C:${JSON.stringify(EDIT.C)}};
var DAYS=${JSON.stringify(DAYS)};
firebase.initializeApp({apiKey:'__KEY__',authDomain:'__PROJECT__.firebaseapp.com',projectId:'__PROJECT__'});
var auth=firebase.auth(), db=firebase.firestore(), ME=null, DATA=null, READERR='', MODE='';
var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function el(id){return document.getElementById(id);}
function two(n){return (n<10?'0':'')+n;}
function clock(d){var h=d.getHours(),m=d.getMinutes(),ap=h<12?'ص':'م';h=h%12;if(h===0)h=12;return h+':'+two(m)+' '+ap;}
function fmt(ts){if(!ts)return '';var d=(ts.toDate?ts.toDate():new Date(ts));if(isNaN(d.getTime()))return '';return 'يوم '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()+' الساعة '+clock(d);}
function esc2(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
function stamp(i,st){var e=el('st'+i);if(!e)return;if(st&&st.at){e.className='stamp';e.textContent='آخر قراءة: '+fmt(st.at);}else{e.className='stamp none';e.textContent='لسه مفيش تحديث';}}
function vp(k,v){return v?'<div class="vp"><span>'+k+':</span><b>'+esc2(v)+'</b></div>':'';}
function ard(s){if(!s)return '';var p=String(s).slice(0,10).split('-');if(p.length!==3)return s;
 var d=parseInt(p[2],10),mo=parseInt(p[1],10),y=parseInt(p[0],10);if(!d||!mo||!y)return s;
 var ar=function(n){return String(n).replace(/[0-9]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'[c];});};
 return ar(d)+' '+MON[mo-1]+' '+ar(y);}
function emptyCard(m){return '<div class="waiting">'+m+'</div>';}

function login(){
  var em=(el('em').value||'').trim(), pw=el('pw').value||'';
  el('lerr').textContent=''; el('go').disabled=true;
  auth.signInWithEmailAndPassword(em,pw).then(function(){el('go').disabled=false;}).catch(function(e){
    el('go').disabled=false;
    var c=(e&&e.code)||'', m='تعذر الدخول.';
    if(c==='auth/invalid-email')m='الإيميل مش مظبوط.';
    else if(c==='auth/wrong-password'||c==='auth/invalid-credential'||c==='auth/invalid-login-credentials')m='كلمة السر غلط.';
    else if(c==='auth/user-not-found')m='مفيش حساب بالإيميل ده.';
    else if(c==='auth/too-many-requests')m='محاولات كتير. استنى شوية وجرّب تاني.';
    else m='تعذر الدخول: '+c;
    el('lerr').textContent=m;
  });
}

/* ---------- editors (owner only) ---------- */
function emptyDayRow(x){
  x=x||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>يوم فاضي</b><button class="del" type="button">حذف</button></div>'
   +'<div class="f2"><label class="f">اليوم<input data-k="day" type="date" value="'+esc2(x.day)+'"></label>'
   +'<label class="f">الناقص<input data-k="missing" value="'+esc2(x.missing)+'"></label></div>';
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function eventRow(x){
  x=x||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>مناسبة</b><button class="del" type="button">حذف</button></div>'
   +'<div class="f2"><label class="f">المناسبة<input data-k="name" value="'+esc2(x.name)+'"></label>'
   +'<label class="f">التاريخ<input data-k="date" type="date" value="'+esc2(x.date)+'"></label></div>'
   +'<label class="f">المحتوى (نص/صورة/ريل)<input data-k="counts" value="'+esc2(x.counts)+'"></label>'
   +'<label class="ck"><input type="checkbox" data-k="ready"'+(x.ready?' checked':'')+'> جاهزة</label>'
   +'<label class="f">الناقص<textarea data-k="missing">'+esc2(x.missing)+'</textarea></label>';
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function readRows(box){var out=[];box.querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){o[i.getAttribute('data-k')]=i.type==='checkbox'?i.checked:i.value.trim();});
  if(o.day||o.name||o.missing)out.push(o);});return out;}
function readDays(){var out=[];el('days').querySelectorAll('.day').forEach(function(d){
  out.push({day:d.getAttribute('data-day'),
    content:(d.querySelector('[data-k=content]').value||'').trim(),
    missing:(d.querySelector('[data-k=missing]').value||'').trim()});});return out;}

function paintEdit(){
  var st=(DATA&&DATA.stamps)||{}, s=(DATA&&DATA.status)||{}, a=(DATA&&DATA.schedule)||{}, r=(DATA&&DATA.ready)||{}, ev=(DATA&&DATA.events)||{};
  el('bd0').innerHTML=EDIT_HTML.S; el('bd1').innerHTML=EDIT_HTML.A; el('bd2').innerHTML=EDIT_HTML.B; el('bd3').innerHTML=EDIT_HTML.C;
  stamp(0,st.status); stamp(1,st.schedule); stamp(2,st.ready); stamp(3,st.events); stamp(4,st.stats);
  el('stext').value=(s.text||'');
  if(!el('drvname')){
    var dd=document.createElement('label'); dd.className='f'; dd.innerHTML='الاسم المختصر للدرايف<input id="drvname" placeholder="لا يوجد">';
    el('bd0').insertBefore(dd, el('bd0').firstChild);
  }
  el('drvname').value=String((DATA&&DATA.driveName)||'').trim();
  el('svS').onclick=function(){save('status',{status:{text:el('stext').value},driveName:el('drvname').value.trim()},'msgS');};
  el('svS').onclick=function(){save('status',{status:{text:el('stext').value}},'msgS');};
  el('slast').value=a.lastAvailable||''; el('sfrom').value=a.from||''; el('sto').value=a.to||''; el('scount').value=a.count||''; el('sprob').value=a.problems||'';
  (a.gaps||[]).forEach(function(x){el('rowsE').appendChild(emptyDayRow(x));});
  el('addE').onclick=function(){el('rowsE').appendChild(emptyDayRow({}));};
  var out=a.outside||{};
  el('sout').value=out.day||''; el('soutready').value=out.ready===false?'0':'1'; el('soutmiss').value=out.missing||out.note||'';
  el('svA').onclick=function(){save('schedule',{schedule:{
    lastAvailable:el('slast').value,from:el('sfrom').value,to:el('sto').value,count:el('scount').value.trim(),
    gaps:readRows(el('rowsE')),
    outside:{day:el('sout').value,ready:el('soutready').value==='1',missing:el('soutmiss').value.trim()},
    problems:el('sprob').value.trim()}},'msgA');};
  var have={}; (r.days||[]).forEach(function(d){have[d.day]=d;});
  el('days').innerHTML=DAYS.map(function(d){
    var x=have[d]||{};
    return '<div class="row day" data-day="'+d+'"><div class="rh"><b>'+d+'</b></div>'
      +'<label class="f">الموجود<textarea data-k="content">'+esc2(x.content)+'</textarea></label>'
      +'<label class="f">الناقص<textarea data-k="missing">'+esc2(x.missing)+'</textarea></label></div>';
  }).join('');
  el('svB').onclick=function(){save('ready',{ready:{days:readDays()}},'msgB');};
  (ev.items||[]).forEach(function(x){el('rowsV').appendChild(eventRow(x));});
  el('addV').onclick=function(){el('rowsV').appendChild(eventRow({}));};
  el('svC').onclick=function(){save('events',{events:{items:readRows(el('rowsV'))}},'msgC');};
  // إحصائيات الصفحة
  var sg=(DATA&&DATA.stats)||{};
  el('bd4').innerHTML='<div class="f2"><label class="f">عدد المتابعين<input id="sgsubs" value="'+esc2(sg.subs)+'"></label>'
   +'<label class="f">مشاهدات آخر ٢٨ يوم<input id="sgv28" value="'+esc2(sg.views28)+'"></label></div>'
   +'<div class="f2"><label class="f">مشاهدات آخر ٤٨ ساعة<input id="sgv48" value="'+esc2(sg.views48)+'"></label>'
   +'<label class="f">وقت المشاهدة<input id="sgwatch" value="'+esc2(sg.watch)+'"></label></div>'
   +'<button class="sv" id="svSg">حفظ الإحصائيات</button><div class="msg" id="msgSg"></div>';
  el('svSg').onclick=function(){save('stats',{stats:{subs:el('sgsubs').value.trim(),views28:el('sgv28').value.trim(),views48:el('sgv48').value.trim(),watch:el('sgwatch').value.trim(),readAt:firebase.firestore.Timestamp.fromDate(new Date())}},'msgSg');};
}

/* ---------- read-only ---------- */
function paintView(){
  var st=(DATA&&DATA.stamps)||{}, s=(DATA&&DATA.status)||{}, a=(DATA&&DATA.schedule)||{}, r=(DATA&&DATA.ready)||{}, ev=(DATA&&DATA.events)||{};
  stamp(0,st.status); stamp(1,st.schedule); stamp(2,st.ready); stamp(3,st.events); stamp(4,st.stats);
  el('roline').style.display='block';

  el('bd0').innerHTML = s.text
    ? '<div class="vrow"><div class="vk" style="white-space:pre-line;line-height:1.9">'+esc2(s.text)+'</div></div>'
    : emptyCard('لسه مفيش حاجة متسجلة');

  var B='<div class="vk">'+vp('آخر يوم متاح جدولته على ميتا',ard(a.lastAvailable))+'</div>'
    +'<div class="vk">'+vp('المتجدول من',ard(a.from))+'</div>'
    +'<div class="vk">'+vp('متجدول لـ',ard(a.to))+'</div>'
    +'<div class="vk">'+vp('العدد المتجدول',a.count)+'</div>';
  var gaps=(a.gaps||[]);
  B+='<div class="sub" style="margin-top:11px">أيام فاضية جوّه النافذة</div>';
  if(!gaps.length){B+='<div class="vrow"><div class="vk"><div class="vp"><b>مفيش أيام فاضية جوّه النافذة</b></div></div></div>';}
  gaps.forEach(function(x){
    B+='<div class="vrow" style="margin-top:9px"><div class="vt">'+esc2(x.day||'يوم')+'</div><div class="vk">'+vp('الناقص',x.missing)+'</div></div>';
  });
  var out=a.outside||{};
  if(out.day){
    B+='<div class="sub" style="margin-top:11px">أول يوم بره النافذة</div>'
      +'<div class="vrow"><div class="vt">'+esc2(ard(out.day))+'</div><div class="vk">'
      +'<div class="vp"><span>محتواه:</span><b>'+(out.ready===false?'ناقص':'جاهز')+'</b></div>'
      +vp('ملاحظة',out.missing)+'</div></div>';
  }
  if(a.problems){B+='<div class="vnote">مشاكل: '+esc2(a.problems)+'</div>';}
  el('bd1').innerHTML=B;

  var have={}; (r.days||[]).forEach(function(d){have[d.day]=d;});
  var C='';
  DAYS.forEach(function(d){
    var x=have[d]||{};
    C+='<div class="vrow"><div class="vt">'+d+'</div><div class="vk">'
      +(x.content?'<div class="vp"><span>الموجود:</span><b>'+esc2(x.content)+'</b></div>':'<div class="vp"><span>الموجود:</span><b>فاضي</b></div>')
      +vp('الناقص',x.missing)+'</div></div>';
  });
  el('bd2').innerHTML=C;

  var D='';
  var items=(ev.items||[]);
  if(!items.length){D+=emptyCard('لسه مفيش مناسبات متسجلة');}
  items.forEach(function(x){
    D+='<div class="vrow"><div class="vt">'+esc2(x.name||'مناسبة')+'</div><div class="vk">'+vp('التاريخ',ard(x.date))+vp('المحتوى',x.counts)
      +'<div class="vp"><span>الحالة:</span><b>'+(x.ready?'جاهزة':'ناقصها '+(x.missing||'حاجة مش محددة'))+'</b></div></div></div>';
  });
  el('bd3').innerHTML=D;

  var sg=(DATA&&DATA.stats)||{}, S='';
  if(sg.subs||sg.views28||sg.views48||sg.watch){
    S='<div class="vrow"><div class="vk">'
      +'<div class="vp"><span>عدد المتابعين:</span><b>'+esc2(sg.subs||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>مشاهدات آخر ٢٨ يوم:</span><b>'+esc2(sg.views28||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>مشاهدات آخر ٤٨ ساعة:</span><b>'+esc2(sg.views48||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>وقت المشاهدة:</span><b>'+esc2(sg.watch||'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>تاريخ القراءة:</span><b>'+(sg.readAt?fmt(sg.readAt):'مش متسجل')+'</b></div>'
      +'</div></div>';
  } else { S='<div class="waiting">فاضي — مستني</div>'; }
  el('bd4').innerHTML=S;
}

function drvShort(v){var n=String(v==null?'':v).trim(); if(!n) return 'لا يوجد';
 if(n.indexOf('@')>-1) n=n.split('@')[0];
 if(n==='يوتيوب'||/شغل/.test(n)) return 'لا يوجد';
 return n;}
function showDrive(){ el('drvval').textContent=drvShort(DATA&&DATA.driveName); }
function paint(){ showDrive(); if(MODE==='edit'){paintEdit();} else {paintView();} }

function save(kind,payload,msgId){
  payload.ownerUid=(DATA&&DATA.ownerUid)||OWNER_UID||''; payload.slug=SLUG; payload.name=NAME;
  var st={}; st[kind]={at:firebase.firestore.FieldValue.serverTimestamp(),by:ME.uid,byName:NAME};
  payload.stamps=st;
  var m=el(msgId); m.className='msg'; m.textContent='بنحفظ…';
  db.collection('agentCards').doc(SLUG).set(payload,{merge:true}).then(function(){
    m.textContent='اتحفظ ✓'; return load();
  }).catch(function(e){ m.className='msg bad'; m.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ'); });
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
  el('login').style.display='none'; el('look').style.display='none'; el('deny').style.display='none';
  return db.collection('agentCards').doc(SLUG).get().then(function(d){
    READERR=''; DATA=d.exists?d.data():null;
  }).catch(function(e){ READERR=(e&&e.code)||'error'; DATA=null; })
  .then(function(){ return gate(ME); })
  .then(function(mode){
    MODE=mode||'';
    if(!MODE){
      el('panel').style.display='none'; el('roline').style.display='none';
      var hasAcc=!!OWNER_EMAIL;
      el('login').style.display=(hasAcc&&!ADMIN_COOKIE)?'block':'none';
      el('lgNote').style.display=hasAcc?'none':'block';
      el('look').style.display=ADMIN_COOKIE?'block':'none';
      if(READERR){ el('deny').style.display='block'; el('deny').textContent='مقدرتش أقرا الكارت ('+READERR+').'; }
      return;
    }
    el('panel').style.display='block';
    if(MODE==='view'){ el('roline').style.display='block'; }
    paint();
  });
}
el('go').onclick=login;
el('pw').addEventListener('keydown',function(e){ if(e.key==='Enter')login(); });
el('lookGo').onclick=function(){ MODE='view'; el('look').style.display='none'; el('panel').style.display='block'; el('roline').style.display='block'; paint(); };
el('logout').onclick=function(e){ e.preventDefault(); auth.signOut().then(function(){ location.href='/admin/logout'; }); };
auth.onAuthStateChanged(function(u){
  ME=u;
  if(!u){
    if(MODE) return;
    el('panel').style.display='none'; el('deny').style.display='none'; el('roline').style.display='none'; el('logout').style.display='none';
    var hasAcc=!!OWNER_EMAIL;
    el('login').style.display=(hasAcc&&!ADMIN_COOKIE)?'block':'none';
    el('lgNote').style.display=hasAcc?'none':'block';
    el('look').style.display=ADMIN_COOKIE?'block':'none';
    if(!hasAcc&&ADMIN_COOKIE){el('login').style.display='none';}
    return;
  }
  el('logout').style.display='inline-block';
  load();
});
</script>`;

  return function renderBelal(cfg) {
    const avatar = cfg.photo === false
      ? `<span class="avfb">${esc(String(cfg.name || '؟').slice(0, 1))}</span>`
      : `<img src="/agents/${'belal'}.webp" alt="">`;
    const html = BODY
      .split('__AVATAR__').join(avatar)
      .split('__NAME__').join(esc(cfg.name))
      .split('__DEPT__').join(esc(cfg.dept))
      .split('__SUB__').join(esc(cfg.sub));
    const js = JS
      .split('__SLUG__').join('belal')
      .split('__NAME__').join(cfg.name.replace(/\\/g, '').replace(/'/g, "\\'"))
      .split('__EMAIL__').join(cfg.email || '')
      .split('__OWNERUID__').join(cfg.ownerUid || '')
      .split('__ADMIN__').join(cfg.admin ? 'true' : 'false')
      .split('__KEY__').join(cfg.key)
      .split('__PROJECT__').join(cfg.project);
    return adminDoc({
      title: cfg.name + ' · كروت الوكيل',
      email: '',
      css: CSS,
      body: html,
      scripts: cfg.sdk + js,
    });
  };
};
