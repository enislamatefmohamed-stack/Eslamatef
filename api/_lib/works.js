// api/_lib/works.js  —  the freelance agents (كفيل، مستقل، أمازون). Exactly three cards on
// their pages: كارت الحالة، كارت أوامر الشغل، كارت التسليمات. No fourth card. Same look as كريم's
// cards: a title, rows, and a «آخر قراءة» stamp per card. Money on a delivery is written by Islam,
// not by the agent: the card only shows it once it arrives.
module.exports = function build(deps) {
  const adminDoc = deps.adminDoc, esc = deps.esc;

  const CSS = `<style>
body{background:radial-gradient(1100px 260px at 82% -70px,rgba(56,189,248,.30),transparent 72%),radial-gradient(900px 220px at 12% -80px,rgba(129,140,248,.22),transparent 72%),linear-gradient(180deg,#EAF4FF 0,#F5FAFF 300px,#F8FBFF 100%);background-repeat:no-repeat;background-attachment:fixed}
.aw{max-width:780px;margin:0 auto;padding:14px 12px 46px}
.top{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:12px 14px}
.top img{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none;background:#E0F2FE}
.top .avfb{width:46px;height:46px;border-radius:50%;flex:none;position:relative;overflow:hidden;display:grid;place-items:center;background:#E0F2FE;color:#0369A1;font-size:17px;font-weight:900}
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
.cdh{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:13px 14px;border-bottom:1px solid #F1F5F9}
.cdh .dot{width:9px;height:9px;border-radius:50%;background:#0284C7;flex:none}
.cdh h2{font-size:14.5px;font-weight:900;margin:0;flex:1 1 auto;min-width:118px}
.stamp{font-size:10.5px;font-weight:800;color:#64748B;background:#F1F5F9;border-radius:12px;padding:5px 10px;white-space:normal;line-height:1.6;max-width:100%}
.stamp.none{color:#94A3B8;background:#F6F8FB}
.cdb{padding:12px 14px 14px}
.cap{font-size:11.5px;font-weight:800;color:#64748B;background:#F8FAFC;border-bottom:1px solid #F1F5F9;padding:9px 14px;line-height:1.7}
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
.dreply{margin-top:10px;background:#F8FAFC;border:1px solid #E8EDF3;border-radius:11px;padding:10px}
.dreply .dlab{display:block;font-size:11.5px;font-weight:900;color:#0369A1;margin-bottom:6px}
.dreply .dtext{font-size:13px;font-weight:800;color:#0F172A;line-height:1.8;white-space:pre-wrap}
.dreply .dtext.empty2{color:#94A3B8;font-weight:700}
.dec{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}
.dec button{border:0;border-radius:10px;padding:8px 14px;font-family:inherit;font-size:12.5px;font-weight:900;color:#fff;cursor:pointer}
.dec .ok{background:#059669}.dec .no{background:#DC2626}.dec .ed{background:#0284C7}
.dec .ok[disabled],.dec .no[disabled],.dec .ed[disabled]{opacity:.5}
.dbadge{display:inline-block;font-size:11px;font-weight:900;border-radius:999px;padding:4px 9px;margin-inline-start:6px}
.dbadge.a{background:rgba(16,185,129,.14);color:#059669}
.dbadge.r{background:rgba(220,38,38,.12);color:#B91C1C}
.dbadge.e{background:rgba(2,132,199,.12);color:#0369A1}
.dnote{font-size:12px;font-weight:800;color:#334155;background:#F8FAFC;border-radius:9px;padding:8px 10px;margin-top:8px}
.dedit{width:100%;margin-top:8px;display:none}
.dedit textarea{width:100%;min-height:56px;border:1px solid #DCE6F1;border-radius:10px;padding:9px 10px;font-family:inherit;font-size:13px;background:#fff;color:#0F172A}
.dedit .sv{width:auto;margin-top:6px;padding:9px 14px}
.vrow{border:1px solid #EDF2F8;border-radius:13px;padding:11px;margin-bottom:9px;background:#FCFDFF}
.vrow .vt{font-size:13px;font-weight:900;color:#0F172A;margin-bottom:7px}
.vk{display:grid;grid-template-columns:1fr;gap:6px}
.vp{display:block;font-size:12px;margin-bottom:7px}
.vp:last-child{margin-bottom:0}
.vp span{display:block;color:#64748B;font-weight:800;font-size:11.5px;margin-bottom:3px}
.vp b{display:block;color:#0F172A;font-weight:800;line-height:1.85;word-break:break-word}
.vnote{font-size:12px;font-weight:800;color:#334155;background:#F8FAFC;border-radius:10px;padding:9px 11px;margin-top:6px}
.big{font-size:13px;font-weight:900;color:#0F172A}
.vrow .vp[style]{display:flex;align-items:baseline;gap:6px}
.vrow .vp[style] span,.vrow .vp[style] b{display:inline}
.waiting{font-size:13px;font-weight:900;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:18px 14px 20px;line-height:1.9;text-align:center}
</style>`;

  const BODY = `<div class="aw">
  <div class="top">
    __AVATAR__
    <span><b>__NAME__</b><small>__DEPT__ · __SUB__</small></span>
    <a class="lo" href="/admin/logout" id="logout" style="display:none">خروج</a>
  </div>

  <div class="vrow" style="margin-top:10px;text-align:center"><div class="vp" style="justify-content:center"><span>الدرايف:</span><b id="drvval">لا يوجد</b></div></div>
  <div class="vrow" id="agentrow" style="margin-top:8px;text-align:center;display:none"><div class="vp" style="justify-content:center"><span>الوكيل المسؤول:</span><b id="agentval"></b></div></div>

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
      <div class="cap">حالة الحساب على المنصة، وأي حاجة واقفة قدامه.</div>
      <div class="cdb" id="bd0"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#0284C7"></span><h2>كارت أوامر الشغل</h2><span class="stamp none" id="st1">لسه مفيش تحديث</span></div>
      <div class="cap">أوامر الشغل اللي جاية، ووصل كل واحد فيها لفين.</div>
      <div class="cdb" id="bd1"></div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#16A34A"></span><h2>كارت التسليمات</h2><span class="stamp none" id="st2">لسه مفيش تحديث</span></div>
      <div class="cap">الشغل اللي اتسلّم فعلاً، والفلوس بتظهر لما إسلام يبعتها.</div>
      <div class="cdb" id="bd2"></div>
    </section>

    <section class="cd" id="cd3" style="display:none">
      <div class="cdh"><span class="dot" style="background:#7C3AED"></span><h2 id="t3">__OFFERS_TITLE__</h2><span class="stamp none" id="st3">لسه مفيش تحديث</span></div>
      <div class="cap">كل مشروع جديد بترشحه، وقرار إسلام عليه: موافق = ابعته للعميل، رفض = يتحذف، تعديل = فيه نص هيوصلك.</div>
      <div class="cdb" id="bd3"></div>
    </section>
  </div>
</div>`;

  const EDIT = {
    S: '<label class="f">الحساب<textarea id="saccount"></textarea></label>'
      + '<label class="f">حالة الحساب<select id="sstate"><option value="شغال">شغال</option><option value="واقف">واقف</option></select></label>'
      + '<label class="f">أعطال أو مشاكل<textarea id="sissues"></textarea></label>'
      + '<label class="f">اللي اتعمل عليه<textarea id="sactions"></textarea></label>'
      + '<div id="propWrap"><div class="sub">المشاريع اللي قدم عليها</div><div id="rowsP"></div>'
      + '<button class="add" id="addP">+ إضافة مشروع</button></div>'
      + '<button class="sv" id="svS">حفظ كارت الحالة</button><div class="msg" id="msgS"></div>',
    W: '<div id="rowsW"></div><button class="add" id="addW">+ إضافة أمر شغل</button>'
      + '<button class="sv" id="svW">حفظ كارت أوامر الشغل</button><div class="msg" id="msgW"></div>',
    D: '<div id="rowsD"></div><button class="add" id="addD">+ إضافة تسليم</button>'
      + '<div class="note">الفلوس (التكلفة والواصل) إسلام هو اللي بيبعتها — سيبها فاضية لحد ما تيجي.</div>'
      + '<button class="sv" id="svD">حفظ كارت التسليمات</button><div class="msg" id="msgD"></div>',
  };

  const JS = `<script>
var SLUG='__SLUG__', NAME='__NAME__', OWNER_EMAIL='__EMAIL__', OWNER_UID='__OWNERUID__', ADMIN_COOKIE=__ADMIN__;
var EDIT_HTML={S:${JSON.stringify(EDIT.S)},W:${JSON.stringify(EDIT.W)},D:${JSON.stringify(EDIT.D)}};
firebase.initializeApp({apiKey:'__KEY__',authDomain:'__PROJECT__.firebaseapp.com',projectId:'__PROJECT__'});
var auth=firebase.auth(), db=firebase.firestore(), ME=null, DATA=null, READERR='', MODE='';
var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function el(id){return document.getElementById(id);}
function two(n){return (n<10?'0':'')+n;}
function clock(d){var h=d.getHours(),m=d.getMinutes(),ap=h<12?'ص':'م';h=h%12;if(h===0)h=12;return h+':'+two(m)+' '+ap;}
function fmt(ts){if(!ts)return '';var d=(ts.toDate?ts.toDate():new Date(ts));if(isNaN(d.getTime()))return '';return arNum(d.getDate()+' '+MON[d.getMonth()]+'، '+clock(d));}
function esc2(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
function stamp(i,st){var e=el('st'+i);if(!e)return;if(st&&st.at){e.className='stamp';e.textContent='آخر تحديث: '+fmt(st.at);}else{e.className='stamp none';e.textContent='لسه مفيش تحديث';}}
function vp(k,v){return v?'<div class="vp"><span>'+k+':</span><b>'+esc2(v)+'</b></div>':'';}
function emptyCard(m){return '<div class="waiting">'+m+'</div>';}
function ard(s){if(!s)return '';var p=String(s).slice(0,10).split('-');if(p.length!==3)return s;
 var d=parseInt(p[2],10),mo=parseInt(p[1],10),y=parseInt(p[0],10);if(!d||!mo||!y)return s;
 var ar=function(n){return String(n).replace(/[0-9]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'[c];});};
 return ar(d)+' '+MON[mo-1]+' '+ar(y);}
function arNum(v){return String(v==null?'':v).replace(/[0-9]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'[c];});}
function drvShort(v){var n=String(v==null?'':v).trim(); if(!n) return 'لا يوجد';
 if(n.indexOf('@')>-1) n=n.split('@')[0];
 if(n==='يوتيوب'||/شغل/.test(n)) return 'لا يوجد';
 return n;}
function showDrive(){ el('drvval').textContent=drvShort(DATA&&DATA.driveName); }
function showAgent(){ var r=el('agentrow'); if(!r) return; var a=DATA&&DATA.agentName;
  if(a){ r.style.display='block'; el('agentval').textContent=a; } else { r.style.display='none'; } }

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
function workRow(x){
  x=x||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>أمر شغل</b><button class="del" type="button">حذف</button></div>'
   +'<div class="f2"><label class="f">الشغل<input data-k="title" value="'+esc2(x.title)+'"></label>'
   +'<label class="f">العميل<input data-k="client" value="'+esc2(x.client)+'"></label></div>'
   +'<label class="f">التفاصيل<textarea data-k="details">'+esc2(x.details)+'</textarea></label>'
   +'<div class="f2"><label class="f">تاريخ نزول المشروع<input data-k="posted" type="date" value="'+esc2(x.posted)+'"></label>'
   +'<label class="f">قدّمنا؟<select data-k="submitted">'
   +['قدّمنا','لسه ما قدمناش','اتلغى'].map(function(v){return '<option value="'+v+'"'+(x.submitted===v?' selected':'')+'>'+v+'</option>';}).join('')
   +'</select></label></div>'
   +'<div class="f2"><label class="f">وصل لإيه<textarea data-k="progress">'+esc2(x.progress)+'</textarea></label>'
   +'<label class="f">اتعمل فيه إيه<textarea data-k="done">'+esc2(x.done)+'</textarea></label></div>'
   +'<input type="hidden" data-k="id" value="'+esc2(x.id||'')+'">';
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function delivRow(x){
  x=x||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>تسليم</b><button class="del" type="button">حذف</button></div>'
   +'<div class="f2"><label class="f">اسم الشغل<input data-k="name" value="'+esc2(x.name)+'"></label>'
   +'<label class="f">العميل<input data-k="client" value="'+esc2(x.client)+'"></label></div>'
   +'<label class="f">تاريخ التسليم<input data-k="date" type="date" value="'+esc2(x.date)+'"></label>'
   +'<div class="f2"><label class="f">التكلفة (من إسلام)<input data-k="cost" value="'+esc2(x.cost)+'"></label>'
   +'<label class="f">الواصل (من إسلام)<input data-k="received" value="'+esc2(x.received)+'"></label></div>';
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function proposalRow(x){
  x=x||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>مشروع</b><button class="del" type="button">حذف</button></div>'
   +'<label class="f">اسم المشروع<input data-k="project" value="'+esc2(x.project)+'"></label>'
   +'<div class="f2"><label class="f">اتقدم في<input data-k="date" type="date" value="'+esc2(x.date)+'"></label>'
   +'<label class="f">السعر اللي اتقدم بيه<input data-k="price" value="'+esc2(x.price)+'"></label></div>'
   +'<div class="f2"><label class="f">الحالة<input data-k="state" value="'+esc2(x.state)+'"></label>'
   +'<label class="f">ملاحظة<input data-k="note" value="'+esc2(x.note)+'"></label></div>';
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function readRows(box){var out=[];box.querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){o[i.getAttribute('data-k')]=i.type==='checkbox'?i.checked:i.value.trim();});
  var any=false; for(var k in o){ if(o[k]) any=true; }
  if(any)out.push(o);});return out;}

function paintEdit(){
  var st=(DATA&&DATA.stamps)||{}, s=(DATA&&DATA.status)||{}, w=(DATA&&DATA.work)||{}, dl=(DATA&&DATA.deliveries)||{};
  el('bd0').innerHTML=EDIT_HTML.S; el('bd1').innerHTML=EDIT_HTML.W; el('bd2').innerHTML=EDIT_HTML.D;
  stamp(0,st.status); stamp(1,st.work); stamp(2,st.deliveries);
  el('saccount').value=s.account||''; el('sstate').value=s.state||'شغال'; el('sissues').value=s.issues||''; el('sactions').value=s.actions||'';
  if(SLUG!=='mahmoud' && !((s.proposals||s.projects||s.bids||[]).length)){ var pw=el('propWrap'); if(pw) pw.style.display='none'; }
  (s.proposals||s.projects||s.bids||[]).forEach(function(x){el('rowsP').appendChild(proposalRow(x));});
  el('addP').onclick=function(){el('rowsP').appendChild(proposalRow({}));};
  el('svS').onclick=function(){save('status',{status:{account:el('saccount').value.trim(),state:el('sstate').value,issues:el('sissues').value.trim(),actions:el('sactions').value.trim(),proposals:readRows(el('rowsP'))}},'msgS');};
  (w.items||[]).forEach(function(x){el('rowsW').appendChild(workRow(x));});
  el('addW').onclick=function(){el('rowsW').appendChild(workRow({}));};
  el('svW').onclick=function(){
    var items=readRows(el('rowsW'));
    var oldItems=(w.items||[]);
    items.forEach(function(it){
      if(!it.id){ it.id='w'+Date.now()+Math.random().toString(36).slice(2,7); }
      for(var j=0;j<oldItems.length;j++){ if(oldItems[j].id===it.id && oldItems[j].decision){ it.decision=oldItems[j].decision; } }
    });
    save('work',{work:{items:items}},'msgW');
  };
  (dl.items||[]).forEach(function(x){el('rowsD').appendChild(delivRow(x));});
  el('addD').onclick=function(){el('rowsD').appendChild(delivRow({}));};
  el('svD').onclick=function(){save('deliveries',{deliveries:{items:readRows(el('rowsD'))}},'msgD');};
}

/* ---------- read-only ---------- */
function paintView(){
  var st=(DATA&&DATA.stamps)||{}, s=(DATA&&DATA.status)||{}, w=(DATA&&DATA.work)||{}, dl=(DATA&&DATA.deliveries)||{};
  stamp(0,st.status); stamp(1,st.work); stamp(2,st.deliveries);
  el('roline').style.display='block';

  var A='';
  if(s.state||s.issues||s.actions||s.account){
    A='<div class="vrow"><div class="vk">'
      +vp('الحساب',s.account)
      +'<div class="vp"><span>حالة الحساب:</span><b>'+esc2(s.state||'—')+'</b></div>'
      +vp('أعطال أو مشاكل',s.issues||'لا يوجد مشاكل')+vp('اللي اتعمل عليه',s.actions)
      +'</div></div>';
  } else { A=emptyCard('فاضي — مستني'); }
  var props=(s.proposals||s.projects||s.bids||[]), P='';
  if(SLUG==='mahmoud'||props.length){
  P='<div class="sub">المشاريع اللي قدم عليها</div>';
  if(!props.length){ P+=emptyCard('فاضي — مستني'); }
  props.forEach(function(x){
    P+='<div class="vrow"><div class="vt">'+esc2(x.project||x.title||'مشروع')+'</div><div class="vk">'
      +vp('اتقدم في',ard(x.date))
      +'<div class="vp"><span>السعر اللي اتقدم بيه:</span><b>'+esc2(x.price?arNum(x.price):'فاضي — مستني')+'</b></div>'
      +vp('الحالة',x.state)+vp('ملاحظة',x.note)
      +'</div></div>';
  });
  }
  el('bd0').innerHTML=A+(P?'<div style="margin-top:14px;padding-top:12px;border-top:1px solid #F1F5F9">'+P+'</div>':'');

  var B='';
  var wi=(w.items||[]);
  if(!wi.length){B=emptyCard('فاضي — مستني');}
  wi.forEach(function(x,i){
    var d=(x.decision&&x.decision.status)||'';
    var badge=d==='approved'?'<span class="dbadge a">موافق ✓</span>':(d==='rejected'?'<span class="dbadge r">مرفوض</span>':'<span class="dbadge">مستني قرار</span>');
    B+='<div class="vrow"><div class="vt">'+esc2(x.title||'أمر شغل')+badge+'</div><div class="vk">'
      +vp('العميل',x.client)
      +'<div class="vp"><span>تاريخ نزول المشروع:</span><b>'+(x.posted?ard(x.posted):'مش متسجل')+'</b></div>'
      +'<div class="vp"><span>قدّمنا؟:</span><b>'+esc2(x.submitted||'مش محدد')+'</b></div>'
      +vp('التفاصيل',x.details)+vp('وصل لإيه',x.progress)+vp('اتعمل فيه إيه',x.done)
      +'</div>'
      +(x.decision&&x.decision.note?'<div class="dnote">ملاحظة إسلام: '+esc2(x.decision.note)+'</div>':'')
      +'<div class="dec"><button type="button" class="ok" data-wdec="approved" data-wi="'+i+'"'+(d==='approved'?' disabled':'')+'>موافق</button>'
      +'<button type="button" class="no" data-wdec="rejected" data-wi="'+i+'"'+(d==='rejected'?' disabled':'')+'>رفض</button></div>'
      +'<div class="msg"></div>'
      +'</div>';
  });
  el('bd1').innerHTML=B;
  el('bd1').querySelectorAll('[data-wdec]').forEach(function(b){
    b.onclick=function(){
      workDecide(+b.getAttribute('data-wi'), b.getAttribute('data-wdec'), b.parentNode.parentNode.querySelector('.msg'));
    };
  });

  var C='';
  var di=(dl.items||[]);
  if(!di.length){C=emptyCard('فاضي — مستني');}
  di.forEach(function(x){
    C+='<div class="vrow"><div class="vt">'+esc2(x.name||'تسليم')+'</div><div class="vk">'
      +vp('العميل',x.client)+vp('تاريخ التسليم',ard(x.date))
      +'<div class="vp"><span>اتسلّم للعميل:</span><b>أيوه</b></div>'
      +'<div class="vp"><span>التكلفة:</span><b>'+esc2(x.cost||'فاضي — مستني')+'</b></div>'
      +'<div class="vp"><span>الواصل:</span><b>'+esc2(x.received||'فاضي — مستني')+'</b></div>'
      +'</div></div>';
  });
  el('bd2').innerHTML=C;
  paintOffers();
}

var OFFERS_TITLE = SLUG==='mahmoud' ? 'مشروعات جديدة' : (SLUG==='medhat' ? 'عروض' : (SLUG==='jobs' ? 'شغل جديد' : ''));

function decStatus(x){ return (x&&x.decision&&x.decision.status)||''; }
function decBadge(x){
  var st=decStatus(x);
  if(st==='approved') return '<span class="dbadge a">موافق ✓</span>';
  if(st==='rejected') return '<span class="dbadge r">مرفوض</span>';
  if(st==='edit') return '<span class="dbadge e">تعديل مطلوب</span>';
  return '<span class="dbadge">مستني قرار</span>';
}
function paintOffers(){
  if(!OFFERS_TITLE) return;
  var wrap=el('cd3'); if(!wrap) return;
  wrap.style.display='block'; el('t3').textContent=OFFERS_TITLE;
  var o=(DATA&&DATA.offers)||{}, items=(o.items||[]);
  var h='';
  if(!items.length){ h=emptyCard('فاضي — مستني مشاريع جديدة'); }
  items.forEach(function(x,i){
    var st=decStatus(x);
    if(MODE==='edit'){
      h+='<div class="vrow"><div class="vt">'+esc2(x.title||'فرصة جديدة')+decBadge(x)+'</div>'
        +'<label class="f">اسم الفرصة / المشروع<input data-f="title" data-i="'+i+'" value="'+esc2(x.title||'')+'"></label>'
        +'<label class="f">العميل أو المصدر<input data-f="client" data-i="'+i+'" value="'+esc2(x.client||'')+'"></label>'
        +'<label class="f">السعر أو الميزانية<input data-f="price" data-i="'+i+'" value="'+esc2(x.price||'')+'"></label>'
        +'<label class="f">التفاصيل واللينك<textarea data-f="details" data-i="'+i+'">'+esc2(x.details||'')+'</textarea></label>'
        +'<div class="dec"><button type="button" class="ok" data-saveoffer="'+i+'">حفظ الفرصة</button>'
        +'<button type="button" class="no" data-deloffer="'+i+'">حذف الفرصة</button></div>';
    } else {
      h+='<div class="vrow"><div class="vt">'+esc2(x.title||'مشروع')+decBadge(x)+'</div><div class="vk">'
        +vp('العميل',x.client)+vp('السعر',x.price?arNum(x.price):'')+vp('التفاصيل',x.details||x.note)
        +'</div>';
    }
      +'<div class="dreply"><span class="dlab">نص الرد اللي هنبعته للعميل</span>'
      +(x.reply?'<div class="dtext">'+esc2(x.reply)+'</div>':'<div class="dtext empty2">فاضي — مستني</div>')
      +(MODE==='edit'?'<div class="dedit" style="display:block"><textarea data-replybox="'+i+'">'+esc2(x.reply||'')+'</textarea>'
        +'<button type="button" class="sv" data-savereply="'+i+'">حفظ نص الرد</button></div>':'')
      +'</div>'
      +(x.decision&&x.decision.note?'<div class="dnote">ملاحظة إسلام: '+esc2(x.decision.note)+'</div>':'')
      +'<div class="dec"><button type="button" class="ok" data-dec="approved" data-i="'+i+'"'+(st==='approved'?' disabled':'')+'>موافق</button>'
      +'<button type="button" class="no" data-dec="rejected" data-i="'+i+'"'+(st==='rejected'?' disabled':'')+'>رفض</button>'
      +'<button type="button" class="ed" data-dec="edit" data-i="'+i+'">تعديل</button></div>'
      +'<div class="dedit"><textarea placeholder="النص اللي هيوصل لصاحب الكارت"></textarea>'
      +'<button type="button" class="sv" data-savenote="'+i+'">حفظ النص</button></div>'
      +'<div class="msg"></div>'
      +'</div>';
  });
  if(MODE==='edit'){ h+='<button class="add" data-addoffer="1">+ إضافة فرصة</button>'; }
  el('bd3').innerHTML=h;
  el('bd3').querySelectorAll('[data-addoffer]').forEach(function(b){
    b.onclick=function(){
      var items2=((DATA&&DATA.offers&&DATA.offers.items)||[]).slice();
      items2.push({title:'',client:'',price:'',details:'',reply:''});
      saveOffers(items2,null);
    };
  });
  el('bd3').querySelectorAll('[data-saveoffer]').forEach(function(b){
    b.onclick=function(){
      var i=+b.getAttribute('data-saveoffer');
      var items2=((DATA&&DATA.offers&&DATA.offers.items)||[]).slice();
      if(!items2[i]) return;
      el('bd3').querySelectorAll('[data-f]').forEach(function(inp){
        if(+inp.getAttribute('data-i')!==i) return;
        var k=inp.getAttribute('data-f');
        items2[i][k]=inp.value.trim();
      });
      saveOffers(items2,b.parentNode.parentNode.querySelector('.msg'));
    };
  });
  el('bd3').querySelectorAll('[data-deloffer]').forEach(function(b){
    b.onclick=function(){
      var i=+b.getAttribute('data-deloffer');
      if(!confirm('تحذف الفرصة دي؟')) return;
      var items2=((DATA&&DATA.offers&&DATA.offers.items)||[]).slice();
      items2.splice(i,1);
      saveOffers(items2,b.parentNode.parentNode.querySelector('.msg'));
    };
  });
  el('bd3').querySelectorAll('[data-dec]').forEach(function(b){
    b.onclick=function(){
      var i=+b.getAttribute('data-i'), kind=b.getAttribute('data-dec');
      if(kind==='edit'){
        var box=b.parentNode.parentNode.querySelector('.dedit');
        box.style.display = box.style.display==='block' ? 'none' : 'block';
        return;
      }
      b.disabled=true;
      writeDecision(i,kind,'',b.parentNode.parentNode.querySelector('.msg'));
    };
  });
  el('bd3').querySelectorAll('[data-savereply]').forEach(function(b){
    b.onclick=function(){
      var i=+b.getAttribute('data-savereply');
      var ta=el('bd3').querySelector('[data-replybox="'+i+'"]');
      writeReply(i,(ta&&ta.value||'').trim(),b.parentNode.parentNode.querySelector('.msg'));
    };
  });
  el('bd3').querySelectorAll('[data-savenote]').forEach(function(b){
    b.onclick=function(){
      var i=+b.getAttribute('data-savenote');
      var box=b.parentNode, ta=box.querySelector('textarea'), m=b.parentNode.parentNode.querySelector('.msg');
      writeDecision(i,'edit',(ta.value||'').trim(),m);
    };
  });
}
function saveOffers(items,msgEl){
  if(msgEl){msgEl.className='msg';msgEl.textContent='بنحفظ…';}
  db.collection('agentCards').doc(SLUG).set({offers:{items:items},slug:SLUG,stamps:{offers:{at:firebase.firestore.FieldValue.serverTimestamp(),by:(ME&&ME.uid)||'',byName:NAME}}},{merge:true}).then(function(){
    if(msgEl) msgEl.textContent='اتحفظ ✓';
    return load();
  }).catch(function(e){ if(msgEl){msgEl.className='msg bad';msgEl.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ');} });
}

function writeReply(i,text,msgEl){
  var items=((DATA&&DATA.offers&&DATA.offers.items)||[]).slice();
  if(!items[i]) return;
  items[i].reply=text;
  if(msgEl){msgEl.className='msg';msgEl.textContent='بنحفظ…';}
  db.collection('agentCards').doc(SLUG).set({offers:{items:items},slug:SLUG,stamps:{offers:{at:firebase.firestore.FieldValue.serverTimestamp(),by:(ME&&ME.uid)||'',byName:NAME}}},{merge:true}).then(function(){
    if(msgEl) msgEl.textContent='اتحفظ ✓';
    return load();
  }).catch(function(e){ if(msgEl){msgEl.className='msg bad';msgEl.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ');} });
}

function writeDecision(i,status,note,msgEl){
  var items=((DATA&&DATA.offers&&DATA.offers.items)||[]).slice();
  if(!items[i]) return;
  items[i].decision={status:status,note:note||'',at:new Date().toISOString(),by:(ME&&ME.email)||''};
  if(msgEl){msgEl.className='msg';msgEl.textContent='بنحفظ…';}
  db.collection('agentCards').doc(SLUG).set({offers:{items:items},slug:SLUG,stamps:{offers:{at:firebase.firestore.FieldValue.serverTimestamp(),by:(ME&&ME.uid)||'',byName:NAME}}},{merge:true}).then(function(){
    if(msgEl) msgEl.textContent='اتحفظ ✓';
    return load();
  }).catch(function(e){ if(msgEl){msgEl.className='msg bad';msgEl.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ');} });
}

function workDecide(i,status,msgEl){
  var items=((DATA&&DATA.work&&DATA.work.items)||[]).slice();
  if(!items[i]) return;
  items[i].decision={status:status,note:'',at:new Date().toISOString(),by:(ME&&ME.email)||''};
  if(msgEl){msgEl.className='msg';msgEl.textContent='بنحفظ…';}
  db.collection('agentCards').doc(SLUG).set({work:{items:items},slug:SLUG,stamps:{work:{at:firebase.firestore.FieldValue.serverTimestamp(),by:(ME&&ME.uid)||'',byName:NAME}}},{merge:true}).then(function(){
    if(msgEl) msgEl.textContent='اتحفظ ✓';
    return load();
  }).catch(function(e){ if(msgEl){msgEl.className='msg bad';msgEl.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ');} });
}

function paint(){ showDrive(); showAgent(); if(MODE==='edit'){paintEdit();} else {paintView();} paintOffers(); }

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

  return function renderWorks(cfg) {
    const slug = cfg.slug || '';
    // The initial shows through when the agent has no photo file yet.
    const initial = esc(String(cfg.name || '؟').slice(0, 1));
    // The offers card is titled per agent on the server too, so it is right before the data loads.
    const offersTitle = slug === 'mahmoud' ? 'مشروعات جديدة' : (slug === 'medhat' ? 'عروض' : (slug === 'jobs' ? 'شغل جديد' : ''));
    const avatar = cfg.photo === false
      ? `<span class="avfb">${initial}</span>`
      : `<span class="avfb" style="position:relative;overflow:hidden">${initial}`
        + `<img src="/agents/${slug}.webp" alt="" style="position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover" onerror="this.remove()"></span>`;
    const html = BODY
      .split('__AVATAR__').join(avatar)
      .split('__NAME__').join(esc(cfg.name))
      .split('__DEPT__').join(esc(cfg.dept))
      .split('__SUB__').join(esc(cfg.sub))
      .split('__OFFERS_TITLE__').join(esc(offersTitle));
    const js = JS
      .split('__SLUG__').join(slug)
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
