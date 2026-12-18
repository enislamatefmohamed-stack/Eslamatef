// api/_lib/agentpage.js  —  the page one agent (كريم) signs in to and writes his own cards on.
// Everything it shows comes from the agent's own document `agentCards/{slug}` in Firestore, read
// with the agent's own ID token, so the Firestore rules decide what he may see and write.
// Nothing here invents a number: an empty card says «لسه مفيش تحديث».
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
.lg{background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:16px 14px;margin-top:12px;max-width:420px}
.lg h2{font-size:16px;font-weight:900;margin:0 0 12px}
.lg label{display:block;font-size:12.5px;font-weight:800;color:#475569;margin-bottom:10px}
.lg input{width:100%;margin-top:5px;border:1px solid #DCE6F1;border-radius:11px;padding:11px 12px;font-family:inherit;font-size:14px;background:#FBFDFF}
.lg button{width:100%;border:0;border-radius:12px;padding:12px;font-family:inherit;font-size:14px;font-weight:900;color:#fff;background:#0284C7}
.err{color:#DC2626;font-size:12.5px;font-weight:800;margin-top:10px;min-height:16px}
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
.pb{display:inline-flex;align-items:center;gap:6px;background:#EAF6FE;color:#0369A1;border:1px solid #BAE6FD;border-radius:10px;padding:7px 11px;font-size:12px;font-weight:900;text-decoration:none}
.pb.off{background:#F6F8FB;color:#94A3B8;border-color:#E8EDF3}
.add{border:1px dashed #93C5FD;color:#0369A1;background:#F5FAFF;border-radius:11px;padding:9px 12px;font-family:inherit;font-size:12.5px;font-weight:900;width:100%;margin:2px 0 10px}
.sv{border:0;border-radius:12px;padding:11px 14px;font-family:inherit;font-size:13.5px;font-weight:900;color:#fff;background:#0284C7;width:100%}
.sv[disabled]{opacity:.6}
.msg{font-size:12px;font-weight:800;margin-top:9px;min-height:15px;color:#059669}
.msg.bad{color:#DC2626}
.empty{font-size:12.5px;font-weight:800;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:14px;text-align:center;margin-bottom:10px}
.adm{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#fff;border:1px solid #BFDBFE;border-radius:16px;padding:12px 14px;margin-top:12px}
.adm b{font-size:13px;font-weight:900;color:#0F172A;display:block}
.adm span{font-size:12px;font-weight:700;color:#64748B}
.adm button{margin-inline-start:auto;border:0;border-radius:11px;padding:9px 13px;font-family:inherit;font-size:12.5px;font-weight:900;color:#fff;background:#0284C7}
.deny{background:#fff;border:1px solid #FECACA;border-radius:16px;padding:16px 14px;margin-top:12px;font-size:13px;font-weight:800;color:#B91C1C;text-align:center}
.note{font-size:12px;font-weight:800;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:9px 11px;margin-bottom:10px}
.warn{font-size:12px;font-weight:800;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:11px;padding:9px 11px;margin:12px 0 0}
</style>`;

  const BODY = `<div class="aw">
  <div class="top">
    <img src="/agents/__SLUG__.webp" alt="">
    <span><b>__NAME__</b><small>__DEPT__ · __SUB__</small></span>
    <a class="lo" href="/admin/logout" id="logout" style="display:none">خروج</a>
  </div>

  <div class="adm" id="adm" style="display:none">
    <div><b>أنت داخل كأدمن</b><span>تقدر تفتح كارت __NAME__ وتعدله من هنا.</span></div>
    <button id="admGo">فتح بجلسة الأدمن</button>
    <div class="err" id="admErr"></div>
  </div>

  <div class="deny" id="deny" style="display:none"></div>

  <div class="lg" id="login">
    <h2>دخول __NAME__</h2>
    <div class="note" id="lgNote" style="display:none">الحساب لسه مش متعمل. الأدمن بس اللي يقدر يفتح الكارت دلوقتي.</div>
    <label>الإيميل<input id="em" type="email" autocomplete="username" dir="ltr"></label>
    <label>كلمة السر<input id="pw" type="password" autocomplete="current-password" dir="ltr"></label>
    <button id="go">دخول</button>
    <div class="err" id="lerr"></div>
  </div>

  <div id="panel" style="display:none">
    <div id="warn"></div>

    <section class="cd">
      <div class="cdh"><span class="dot"></span><h2>كارت الحالة · يوتيوب</h2><span class="stamp none" id="stA">لسه مفيش تحديث</span></div>
      <div class="cdb">
        <div class="todayline" id="todayA" style="display:none"></div>
        <label class="ck"><input type="checkbox" id="nochange"> تم الدخول النهاردة ومفيش أي تعديلات</label>
        <div class="sub">الكورسات المرفوعة</div>
        <div id="rowsA"></div>
        <button class="add" id="addA">+ إضافة كورس</button>
        <button class="sv" id="svA">حفظ كارت الحالة</button>
        <div class="msg" id="msgA"></div>
      </div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#DB2777"></span><h2>كارت الريلز</h2><span class="stamp none" id="stB">لسه مفيش تحديث</span></div>
      <div class="cdb">
        <div class="f2">
          <label class="f">عدد الريلز المرفوعة<input id="bcount" inputmode="numeric"></label>
          <label class="f">متجدول لغاية<input id="buntil" type="date"></label>
        </div>
        <div class="sub">الريلز المتجدولة</div>
        <div id="rowsB"></div>
        <button class="add" id="addB">+ إضافة ريلز متجدول</button>
        <label class="f">مشاكل<textarea id="bprob"></textarea></label>
        <button class="sv" id="svB">حفظ كارت الريلز</button>
        <div class="msg" id="msgB"></div>
      </div>
    </section>

    <section class="cd">
      <div class="cdh"><span class="dot" style="background:#16A34A"></span><h2>كارت المناسبات</h2><span class="stamp none" id="stC">لسه مفيش تحديث</span></div>
      <div class="cdb">
        <div class="sub">المناسبات المتجدولة</div>
        <div id="rowsC"></div>
        <button class="add" id="addC">+ إضافة مناسبة</button>
        <div class="f2">
          <label class="f">الناقص<textarea id="cmiss"></textarea></label>
          <label class="f">المحتاجه<textarea id="cneed"></textarea></label>
        </div>
        <button class="sv" id="svC">حفظ كارت المناسبات</button>
        <div class="msg" id="msgC"></div>
      </div>
    </section>
  </div>
</div>`;

  const JS = `<script>
var SLUG='__SLUG__', NAME='__NAME__', OWNER_EMAIL='__EMAIL__', OWNER_UID='__OWNERUID__', ADMIN_COOKIE=__ADMIN__;
firebase.initializeApp({apiKey:'__KEY__',authDomain:'__PROJECT__.firebaseapp.com',projectId:'__PROJECT__'});
var auth=firebase.auth(), db=firebase.firestore(), ME=null, DATA=null, READERR='';
var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function el(id){return document.getElementById(id);}
function two(n){return (n<10?'0':'')+n;}
function clock(d){var h=d.getHours(),m=d.getMinutes(),ap=h<12?'ص':'م';h=h%12;if(h===0)h=12;return h+':'+two(m)+' '+ap;}
function fmt(ts){if(!ts)return '';var d=(ts.toDate?ts.toDate():new Date(ts));if(isNaN(d.getTime()))return '';return 'يوم '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()+' الساعة '+clock(d);}
function esc2(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
function stamp(id,st){var e=el(id);if(st&&st.at){e.className='stamp';e.textContent='تمت الكتابة بواسطة '+NAME+' — '+fmt(st.at);}else{e.className='stamp none';e.textContent='لسه مفيش تحديث';}}

function login(){
  var em=(el('em').value||'').trim(), pw=el('pw').value||'';
  el('lerr').textContent=''; el('go').disabled=true;
  auth.signInWithEmailAndPassword(em,pw).then(function(){el('go').disabled=false;}).catch(function(e){
    el('go').disabled=false;
    var c=(e&&e.code)||'';
    var m='تعذر الدخول.';
    if(c==='auth/invalid-email')m='الإيميل مش مظبوط.';
    else if(c==='auth/wrong-password'||c==='auth/invalid-credential'||c==='auth/invalid-login-credentials')m='كلمة السر غلط.';
    else if(c==='auth/user-not-found')m='مفيش حساب بالإيميل ده.';
    else if(c==='auth/too-many-requests')m='محاولات كتير. استنى شوية وجرّب تاني.';
    else if(c==='auth/operation-not-allowed')m='الدخول بالإيميل مش مفعّل على المشروع.';
    else if(c==='auth/network-request-failed')m='النت فصل. جرّب تاني.';
    else m='تعذر الدخول: '+c;
    el('lerr').textContent=m;
  });
}

function courseRow(c){
  c=c||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>كورس</b><button class="del" type="button">حذف</button></div>'
   +'<label class="f">اسم الكورس<input data-k="title" value="'+esc2(c.title)+'"></label>'
   +'<label class="f">لينك قائمة التشغيل<input data-k="playlist" dir="ltr" value="'+esc2(c.playlist)+'"></label>'
   +'<div class="f2">'
   +'<label class="f">عدد المحاضرات<input data-k="lectures" inputmode="numeric" value="'+esc2(c.lectures)+'"></label>'
   +'<label class="f">مواعيد النشر<input data-k="publish" value="'+esc2(c.publish)+'"></label>'
   +'</div>'
   +'<div class="f2">'
   +'<label class="f">يبدأ<input data-k="start" type="date" value="'+esc2(c.start)+'"></label>'
   +'<label class="f">يخلّص<input data-k="end" type="date" value="'+esc2(c.end)+'"></label>'
   +'</div>'
   +'<label class="ck"><input type="checkbox" data-k="uploading"'+(c.uploading?' checked':'')+'> بيرفع حاليًا</label>'
   +'<div class="f2">'
   +'<label class="f">الناقص<textarea data-k="missing">'+esc2(c.missing)+'</textarea></label>'
   +'<label class="f">الزايد<textarea data-k="extra">'+esc2(c.extra)+'</textarea></label>'
   +'</div>'
   +'<div class="pbwrap"></div>';
  var del=d.querySelector('.del'); del.onclick=function(){d.remove();syncPlay();};
  d.querySelector('[data-k=playlist]').addEventListener('input',function(){syncPlay();});
  function syncPlay(){var w=d.querySelector('.pbwrap');var u=(d.querySelector('[data-k=playlist]').value||'').trim();
    w.innerHTML=u?'<a class="pb" target="_blank" rel="noopener" href="'+esc2(u)+'">فتح قائمة التشغيل ↗</a>':'<span class="pb off">قائمة التشغيل لسه</span>';}
  syncPlay();
  return d;
}
function pairRow(p,label){
  p=p||{};
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="rh"><b>'+label+'</b><button class="del" type="button">حذف</button></div>'
   +'<label class="f">الاسم<input data-k="name" value="'+esc2(p.name)+'"></label>'
   +'<label class="f">موعد النشر<input data-k="at" type="datetime-local" value="'+esc2(p.at)+'"></label>';
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function readPairs(box){var out=[];box.querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){o[i.getAttribute('data-k')]=i.value.trim();});
  if(o.name||o.at)out.push(o);});return out;}
function readCourses(){var out=[];el('rowsA').querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){o[i.getAttribute('data-k')]=i.type==='checkbox'?i.checked:i.value.trim();});
  if(o.title||o.playlist||o.lectures)out.push(o);});return out;}

function paint(){
  var s=(DATA&&DATA.status)||{}, b=(DATA&&DATA.reels)||{}, c=(DATA&&DATA.events)||{}, st=(DATA&&DATA.stamps)||{};
  stamp('stA',st.status); stamp('stB',st.reels); stamp('stC',st.events);
  var tA=el('todayA');
  if(s.noteAt){tA.style.display='block';tA.textContent='تم الدخول '+fmt(s.noteAt)+' ولا يوجد أي تعديلات.';}else{tA.style.display='none';}
  el('nochange').checked=!!s.nochange;
  el('rowsA').innerHTML=''; (s.courses||[]).forEach(function(x){el('rowsA').appendChild(courseRow(x));});
  if(!(s.courses||[]).length){el('rowsA').innerHTML='<div class="empty">لسه مفيش كورسات متسجلة</div>';}
  el('bcount').value=b.count||''; el('buntil').value=b.until||''; el('bprob').value=b.problems||'';
  el('rowsB').innerHTML=''; (b.scheduled||[]).forEach(function(x){el('rowsB').appendChild(pairRow(x,'ريلز'));});
  if(!(b.scheduled||[]).length){el('rowsB').innerHTML='<div class="empty">لسه مفيش ريلز متجدول</div>';}
  el('cmiss').value=c.missing||''; el('cneed').value=c.needed||'';
  el('rowsC').innerHTML=''; (c.scheduled||[]).forEach(function(x){el('rowsC').appendChild(pairRow(x,'مناسبة'));});
  if(!(c.scheduled||[]).length){el('rowsC').innerHTML='<div class="empty">لسه مفيش مناسبات متجدولة</div>';}
}

function whoami(t){return fetch('/api/whoami',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t})}).then(function(r){return r.json();}).catch(function(){return {admin:false};});}
// Who may open this card: its own agent account, or an admin.
function gate(u){
  var owner=(DATA&&DATA.ownerUid)?DATA.ownerUid:(OWNER_UID||'');
  if(owner&&owner===u.uid)return Promise.resolve(true);
  if(OWNER_EMAIL&&u.email&&u.email.toLowerCase()===OWNER_EMAIL.toLowerCase())return Promise.resolve(true);
  if(!owner&&!OWNER_EMAIL)return Promise.resolve(true);
  return u.getIdToken().then(whoami).then(function(j){return !!(j&&j.admin);});
}
function load(){
  el('login').style.display='none'; el('deny').style.display='none';
  return db.collection('agentCards').doc(SLUG).get().then(function(d){
    READERR=''; DATA=d.exists?d.data():null;
  }).catch(function(e){ READERR=(e&&e.code)||'error'; DATA=null; })
  .then(function(){ return gate(ME); })
  .then(function(ok){
    if(!ok){
      el('panel').style.display='none'; el('adm').style.display='none';
      el('deny').style.display='block';
      el('deny').textContent='الحساب ده ('+(ME.email||'')+') مش لكارت '+NAME+' ومش إدارة.';
      return;
    }
    el('deny').style.display='none'; el('adm').style.display='none'; el('panel').style.display='block';
    el('warn').innerHTML=READERR?'<div class="warn">مش قادر أقرأ بيانات الكارت من فايربيز دلوقتي ('+esc2(READERR)+'). اللي تحت ممكن يكون قديم.</div>':'';
    paint();
  });
}

function save(kind,payload,msgId){
  payload.ownerUid=(DATA&&DATA.ownerUid)||OWNER_UID||''; payload.slug=SLUG; payload.name=NAME;
  var st={}; st[kind]={at:firebase.firestore.FieldValue.serverTimestamp(),by:ME.uid,byName:NAME};
  payload.stamps=st;
  var m=el(msgId); m.className='msg'; m.textContent='بنحفظ…';
  db.collection('agentCards').doc(SLUG).set(payload,{merge:true}).then(function(){
    m.textContent='اتحفظ ✓'; return load();
  }).catch(function(e){
    m.className='msg bad'; m.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ');
  });
}

el('go').onclick=login;
el('pw').addEventListener('keydown',function(e){if(e.key==='Enter')login();});
el('addA').onclick=function(){var e0=el('rowsA').querySelector('.empty'); if(e0)e0.remove(); el('rowsA').appendChild(courseRow({}));};
el('addB').onclick=function(){var e0=el('rowsB').querySelector('.empty'); if(e0)e0.remove(); el('rowsB').appendChild(pairRow({},'ريلز'));};
el('addC').onclick=function(){var e0=el('rowsC').querySelector('.empty'); if(e0)e0.remove(); el('rowsC').appendChild(pairRow({},'مناسبة'));};
el('svA').onclick=function(){
  var now=new Date();
  save('status',{status:{courses:readCourses(),nochange:el('nochange').checked,noteAt:el('nochange').checked?firebase.firestore.Timestamp.fromDate(now):null}},'msgA');
};
el('svB').onclick=function(){save('reels',{reels:{count:el('bcount').value.trim(),until:el('buntil').value,scheduled:readPairs(el('rowsB')),problems:el('bprob').value.trim()}},'msgB');};
el('svC').onclick=function(){save('events',{events:{scheduled:readPairs(el('rowsC')),missing:el('cmiss').value.trim(),needed:el('cneed').value.trim()}},'msgC');};

el('admGo').onclick=function(){
  el('admErr').textContent='';
  auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(function(e){
    el('admErr').textContent='تعذر الدخول: '+((e&&e.code)||'');
  });
};

auth.onAuthStateChanged(function(u){
  ME=u;
  if(!u){
    el('panel').style.display='none'; el('deny').style.display='none'; el('logout').style.display='none';
    el('adm').style.display=ADMIN_COOKIE?'flex':'none';
    el('lgNote').style.display=OWNER_EMAIL?'none':'block';
    el('login').style.display=OWNER_EMAIL?'block':'none';
    return;
  }
  el('logout').style.display='inline-block';
  load();
});
</script>`;

  return function renderAgentPage(slug, cfg) {
    const html = BODY
      .split('__SLUG__').join(slug)
      .split('__NAME__').join(esc(cfg.name))
      .split('__DEPT__').join(esc(cfg.dept))
      .split('__SUB__').join(esc(cfg.sub));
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
