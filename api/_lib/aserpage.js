// api/_lib/aserpage.js — one agent's cards, as a list he can grow himself.
// Every card is a document in agentCards/{agent}/cards/{cardId}: a title, and rows that are either
// a heading ({h}) or a row of label / value / note ({t,v,n}). Same shape the management board used.
// The page can add a card with any name, edit its rows, rename it, and delete the cards it created.
// The owner of the cards sees the editors; everybody else, the admin included, reads them.
// Who may read or write is decided by the Firestore rules, not by this file.
module.exports = function build(deps) {
  const adminDoc = deps.adminDoc, esc = deps.esc;

  const CSS = `<style>
body{background:radial-gradient(1100px 260px at 82% -70px,rgba(56,189,248,.30),transparent 72%),radial-gradient(900px 220px at 12% -80px,rgba(129,140,248,.22),transparent 72%),linear-gradient(180deg,#EAF4FF 0,#F5FAFF 300px,#F8FBFF 100%);background-repeat:no-repeat;background-attachment:fixed}
.aw{max-width:780px;margin:0 auto;padding:14px 12px 46px}
.top{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:12px 14px}
.top .avfb{width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;background:#E0F2FE;color:#0369A1;font-size:17px;font-weight:900}
.top b{display:block;font-size:15.5px;font-weight:900}
.top small{display:block;font-size:12px;color:#64748B;font-weight:700;margin-top:1px}
.top .lo{margin-inline-start:auto;font-size:12px;font-weight:800;color:#0F172A;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:10px;padding:7px 11px;text-decoration:none}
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
.vh{font-size:12.5px;font-weight:900;color:#0369A1;background:#EFF8FF;border:1px solid #DBEAFE;border-radius:10px;padding:7px 10px;margin:10px 0 8px}
.vrow{border:1px solid #EDF2F8;border-radius:13px;padding:11px;margin-bottom:9px;background:#FCFDFF}
.vrow .vt{font-size:13px;font-weight:900;color:#0F172A;margin-bottom:6px}
.vrow .vv{font-size:13px;font-weight:800;color:#0F172A;word-break:break-word}
.vrow .vn{font-size:12px;font-weight:800;color:#475569;margin-top:6px;background:#F8FAFC;border-radius:9px;padding:7px 9px;word-break:break-word}
.vnote{font-size:12.5px;font-weight:800;color:#334155;background:#F8FAFC;border-radius:10px;padding:9px 11px;margin-bottom:9px}
.empty{font-size:12.5px;font-weight:800;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:14px;text-align:center;margin-bottom:10px}
.row{border:1px solid #EDF2F8;border-radius:13px;padding:10px;margin-bottom:9px;background:#FCFDFF}
.row .rh{display:flex;align-items:center;gap:7px;margin-bottom:8px}
.row .rh b{font-size:12px;font-weight:900;color:#0F172A;flex:1}
.row .del{border:1px solid #FCA5A5;color:#DC2626;background:#FEF2F2;border-radius:9px;padding:4px 9px;font-size:11px;font-weight:900;font-family:inherit}
.f{display:block;font-size:11.5px;font-weight:800;color:#64748B;margin-bottom:7px}
.f input,.f textarea{width:100%;margin-top:4px;border:1px solid #DCE6F1;border-radius:10px;padding:9px 10px;font-family:inherit;font-size:13px;background:#fff;color:#0F172A}
.f textarea{min-height:58px;resize:vertical}
.add{border:1px dashed #93C5FD;color:#0369A1;background:#F5FAFF;border-radius:11px;padding:9px 12px;font-family:inherit;font-size:12.5px;font-weight:900;width:100%;margin:2px 0 10px}
.sv{border:0;border-radius:12px;padding:11px 14px;font-family:inherit;font-size:13.5px;font-weight:900;color:#fff;background:#0284C7;width:100%}
.sv.ghost{background:#FEF2F2;color:#DC2626;border:1px solid #FCA5A5;margin-top:8px}
.msg{font-size:12px;font-weight:800;margin-top:9px;min-height:15px;color:#059669}
.msg.bad{color:#DC2626}
.warn{font-size:12px;font-weight:800;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:11px;padding:9px 11px;margin:12px 0 0}
.acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.newc{background:#fff;border:1px dashed #93C5FD;border-radius:16px;padding:13px 14px;margin-top:12px}
.newc h2{font-size:14px;font-weight:900;margin:0 0 10px;color:#0369A1}
.sblk{margin:0 0 10px}
.shd{display:flex;align-items:center;gap:8px;justify-content:space-between}
.sok{font-size:11px;font-weight:900;color:#059669;background:rgba(16,185,129,.14);border-radius:999px;padding:4px 9px;white-space:nowrap}
.sno{font-size:11px;font-weight:900;color:#B45309;background:rgba(245,158,11,.16);border-radius:999px;padding:4px 9px;white-space:nowrap}
.sact{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 6px}
.sact .ok{border:0;border-radius:10px;padding:8px 14px;font-family:inherit;font-size:12.5px;font-weight:900;color:#fff;background:#059669}
.sact .ed{border:1px solid #BAE6FD;border-radius:10px;padding:8px 14px;font-family:inherit;font-size:12.5px;font-weight:900;color:#0369A1;background:#EAF6FE}
.sedit{width:100%}
.sedit textarea{width:100%;min-height:52px;border:1px solid #DCE6F1;border-radius:10px;padding:9px 10px;font-family:inherit;font-size:13px;background:#fff;color:#0F172A}
.sedit .sv{width:auto;padding:9px 14px;margin-top:6px}
.snote{margin-top:6px}
.pb{display:inline-flex;align-items:center;gap:6px;background:#EAF6FE;color:#0369A1;border:1px solid #BAE6FD;border-radius:10px;padding:8px 12px;font-size:12.5px;font-weight:900;text-decoration:none;margin:0 0 8px 6px}
</style>`;

  const BODY = `<div class="aw">
  <div class="top">
    <span class="avfb">__INITIAL__</span>
    <span><b>__NAME__</b><small>__DEPTSUB__</small></span>
    <a class="lo" href="/admin/logout" id="logout" style="display:none">خروج</a>
  </div>
  <div class="ro" id="roline" style="display:none"></div>
  <div class="deny" id="deny" style="display:none"></div>
  <div class="lg" id="login" style="display:none">
    <h2>دخول __NAME__</h2>
    <label>الإيميل<input id="em" type="email" autocomplete="username" dir="ltr"></label>
    <label>كلمة السر<input id="pw" type="password" autocomplete="current-password" dir="ltr"></label>
    <button id="go">دخول</button>
    <div class="err" id="lerr"></div>
  </div>
  <div id="warn"></div>
  <div id="cards"></div>
  <div class="newc" id="newc" style="display:none">
    <h2>+ كارت جديد</h2>
    <label class="f">اسم الكارت<input id="newtitle" placeholder="مثال: خطة الأسبوع، مشاكل الرفع، تسليمات العميل"></label>
    <button class="sv" id="mkcard">أضف الكارت</button>
    <div class="msg" id="mkmsg"></div>
  </div>
</div>`;

  const JS = `<script>
var SLUG='__SLUG__', NAME='__NAME__', EDIT_EMAIL='__EDITEMAIL__', ADMIN=__ADMIN__, SERIES=__SERIES__;
firebase.initializeApp({apiKey:'__KEY__',authDomain:'__PROJECT__.firebaseapp.com',projectId:'__PROJECT__'});
var auth=firebase.auth(), db=firebase.firestore(), ME=null, CARDS=[], MODE='', READERR='';
var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function el(id){return document.getElementById(id);}
function two(n){return (n<10?'0':'')+n;}
function clock(d){var h=d.getHours(),m=d.getMinutes(),ap=h<12?'ص':'م';h=h%12;if(h===0)h=12;return h+':'+two(m)+' '+ap;}
function fmt(ts){if(!ts)return '';var d=(ts.toDate?ts.toDate():new Date(ts));if(isNaN(d.getTime()))return '';return 'يوم '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()+' الساعة '+clock(d);}
function esc2(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
function myEmail(){return ((ME&&ME.email)||'').toLowerCase();}
function mine(c){return c&&c.createdBy&&c.createdBy===myEmail();}

function login(){
  var em=(el('em').value||'').trim(), pw=el('pw').value||'';
  el('lerr').textContent=''; el('go').disabled=true;
  auth.signInWithEmailAndPassword(em,pw).then(function(){el('go').disabled=false;}).catch(function(e){
    el('go').disabled=false; var c=(e&&e.code)||''; var m='تعذر الدخول.';
    if(c==='auth/invalid-email')m='الإيميل مش مظبوط.';
    else if(c==='auth/wrong-password'||c==='auth/invalid-credential'||c==='auth/invalid-login-credentials')m='كلمة السر غلط.';
    else if(c==='auth/user-not-found')m='مفيش حساب بالإيميل ده.';
    else if(c==='auth/too-many-requests')m='محاولات كتير. استنى شوية وجرّب تاني.';
    else m='تعذر الدخول: '+c;
    el('lerr').textContent=m;
  });
}

function cardsRef(){return db.collection('agentCards').doc(SLUG).collection('cards');}

/* ---------- موافقة السلاسل (البودكاست) ---------- */
function sState(c,key){var m=(c&&c.series)||{};return m[key]||{};}
function sBadge(st){return (st&&st.status==='approved')?'<span class="sok">معتمد \u2713</span>':'<span class="sno">\u0645\u0633\u062a\u0646\u064a \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629</span>';}
function sNote(st){return (st&&st.note)?('<div class="vnote snote">\u0645\u0644\u0627\u062d\u0638\u0629: '+esc2(st.note)+'</div>'):'';}
function sBtns(key){
  return '<div class="sact"><button type="button" class="ok" data-ok="'+esc2(key)+'">\u0623\u0648\u0627\u0641\u0642</button>'
    +'<button type="button" class="ed" data-ed="'+esc2(key)+'">\u062a\u0639\u062f\u064a\u0644</button>'
    +'<div class="sedit" style="display:none"><textarea data-note="'+esc2(key)+'" placeholder="\u0645\u0644\u0627\u062d\u0638\u0629 \u0639\u0644\u0649 \u0627\u0644\u0633\u0644\u0633\u0644\u0629"></textarea>'
    +'<button type="button" class="sv" data-sn="'+esc2(key)+'">\u062d\u0641\u0638 \u0627\u0644\u0645\u0644\u0627\u062d\u0638\u0629</button><div class="msg"></div></div></div>';
}
function saveSeries(card,key,patch,msgEl){
  var cur=Object.assign({},(card&&card.series)||{});
  cur[key]=Object.assign({},cur[key]||{},patch);
  if(msgEl){msgEl.className='msg';msgEl.textContent='\u0628\u0646\u062d\u0641\u0638\u2026';}
  return cardsRef().doc(card.id).set({series:cur},{merge:true}).then(function(){return load();})
    .catch(function(e){if(msgEl){msgEl.className='msg bad';msgEl.textContent='\u0645\u0642\u062f\u0631\u062a\u0634 \u0623\u062d\u0641\u0638: '+((e&&e.code)||'\u062e\u0637\u0623');}});
}
function wireSeries(scope,card){
  scope.querySelectorAll('[data-ok]').forEach(function(b){
    b.onclick=function(){
      b.disabled=true; b.textContent='\u0628\u0646\u062d\u0641\u0638\u2026';
      saveSeries(card,b.getAttribute('data-ok'),{status:'approved',at:firebase.firestore.FieldValue.serverTimestamp(),by:myEmail()},null);
    };
  });
  scope.querySelectorAll('[data-ed]').forEach(function(b){
    b.onclick=function(){
      var box=b.parentNode.querySelector('.sedit'); if(!box)return;
      var show=box.style.display==='none';
      box.style.display=show?'block':'none';
      var ta=box.querySelector('textarea');
      if(show&&ta&&!ta.value) ta.value=(sState(card,b.getAttribute('data-ed')).note||'');
    };
  });
  scope.querySelectorAll('[data-sn]').forEach(function(b){
    b.onclick=function(){
      var box=b.parentNode, ta=box.querySelector('textarea'), m=box.querySelector('.msg');
      saveSeries(card,b.getAttribute('data-sn'),{note:(ta&&ta.value||'').trim()},m);
    };
  });
}

/* ---------- read-only ---------- */
function paintView(){
  el('newc').style.display='none';
  var host=el('cards'); host.innerHTML='';
  if(!CARDS.length){host.innerHTML='<div class="cd"><div class="cdb"><div class="empty">\u0644\u0633\u0647 \u0645\u0641\u064a\u0634 \u0643\u0631\u0648\u062a \u0644\u0644\u0648\u0643\u064a\u0644 \u062f\u0647.</div></div></div>';return;}
  CARDS.forEach(function(c){
    var out='', open=false, key='';
    (c.rows||[]).forEach(function(r){
      if(!r)return;
      if(r.h){
        if(open)out+='</div>';
        key=String(r.h);
        out+='<div class="sblk"><div class="vh shd"><span class="snm">'+esc2(r.h)+'</span>'+(SERIES?sBadge(sState(c,key)):'')+'</div>';
        if(SERIES&&MODE)out+=sNote(sState(c,key))+sBtns(key);
        open=true;
        return;
      }
      if(r.u){out+='<a class="pb" target="_blank" rel="noopener" href="'+esc2(r.u)+'">'+esc2(r.t||r.u)+' \u2197</a>';return;}
      if(r.t&&(r.v||r.n)){
        out+='<div class="vrow">'+(r.t?'<div class="vt">'+esc2(r.t)+'</div>':'')
          +(r.v?'<div class="vv">'+esc2(r.v)+'</div>':'')
          +(r.n?'<div class="vn">'+esc2(r.n)+'</div>':'')+'</div>';
        return;
      }
      var plain=r.t||r.n||'';
      if(plain)out+='<div class="vnote">'+esc2(plain)+'</div>';
    });
    if(open)out+='</div>';
    var sec=document.createElement('section'); sec.className='cd';
    sec.innerHTML='<div class="cdh"><span class="dot"></span><h2>'+esc2(c.title||'\u0643\u0627\u0631\u062a')+'</h2>'
      +'<span class="stamp'+((c.stamp&&c.stamp.at)?'':' none')+'">'+((c.stamp&&c.stamp.at)?('\u0622\u062e\u0631 \u062a\u062d\u062f\u064a\u062b: '+fmt(c.stamp.at)):'\u0644\u0633\u0647 \u0645\u0641\u064a\u0634 \u062a\u062d\u062f\u064a\u062b')+'</span></div>'
      +'<div class="cdb">'+(out||'<div class="empty">\u0641\u0627\u0636\u064a \u2014 \u0645\u0633\u062a\u0646\u064a</div>')+'</div>';
    host.appendChild(sec);
    if(SERIES&&MODE)wireSeries(sec,c);
  });
}

/* ---------- editor ---------- */
function rowEl(kind,val){
  var d=document.createElement('div'); d.className='row';
  if(kind==='h'){
    d.innerHTML='<div class="rh"><b>عنوان</b><button class="del" type="button">حذف</button></div>'
      +'<label class="f">نص العنوان<input data-k="h" value="'+esc2(val&&val.h)+'"></label>';
  }else{
    d.innerHTML='<div class="rh"><b>صف</b><button class="del" type="button">حذف</button></div>'
      +'<label class="f">اسم البند<input data-k="t" value="'+esc2(val&&val.t)+'"></label>'
      +'<label class="f">القيمة<input data-k="v" value="'+esc2(val&&val.v)+'"></label>'
      +'<label class="f">رابط (اختياري — يبقى زرار)<input data-k="u" dir="ltr" value="'+esc2(val&&val.u)+'"></label>'
      +'<label class="f">ملاحظة<textarea data-k="n">'+esc2(val&&val.n)+'</textarea></label>';
  }
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function readRows(box){var out=[];box.querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){var v=i.value.trim();if(v)o[i.getAttribute('data-k')]=v;});
  if(o.h||o.t||o.v||o.n||o.u)out.push(o);});return out;}

function paintEdit(){
  el('newc').style.display='block';
  var host=el('cards'); host.innerHTML='';
  if(!CARDS.length){host.innerHTML='<div class="cd"><div class="cdb"><div class="empty">لسه مفيش كروت — ابدأ بكارت جديد تحت.</div></div></div>';}
  CARDS.forEach(function(c){
    var sec=document.createElement('section'); sec.className='cd';
    sec.innerHTML='<div class="cdh"><span class="dot"></span><h2>'+esc2(c.title||'كارت')+'</h2>'
      +'<span class="stamp'+((c.stamp&&c.stamp.at)?'':' none')+'">'+((c.stamp&&c.stamp.at)?('آخر تحديث: '+fmt(c.stamp.at)):'لسه مفيش تحديث')+'</span></div>'
      +'<div class="cdb"><label class="f">اسم الكارت<input class="ctitle" value="'+esc2(c.title||'')+'"></label>'
      +'<div class="rows"></div>'
      +'<div class="acts"><button class="add" data-add="row">+ صف</button><button class="add" data-add="head">+ عنوان</button></div>'
      +'<button class="sv" data-save="1">حفظ الكارت</button>'
      +(mine(c)?'<button class="sv ghost" data-del="1">حذف الكارت</button>':'')
      +'<div class="msg"></div></div>';
    var rowsBox=sec.querySelector('.rows');
    (c.rows||[]).forEach(function(r){ if(r) rowsBox.appendChild(rowEl(r.h?'h':'r',r)); });
    sec.querySelector('[data-add="row"]').onclick=function(){rowsBox.appendChild(rowEl('r',null));};
    sec.querySelector('[data-add="head"]').onclick=function(){rowsBox.appendChild(rowEl('h',null));};
    sec.querySelector('[data-save]').onclick=function(){
      var m=sec.querySelector('.msg'), title=(sec.querySelector('.ctitle').value||'').trim();
      if(!title){m.className='msg bad';m.textContent='الكارت محتاج اسم.';return;}
      m.className='msg'; m.textContent='بنحفظ…';
      cardsRef().doc(c.id).set({title:title,rows:readRows(rowsBox),stamp:{at:firebase.firestore.FieldValue.serverTimestamp(),by:myEmail(),byName:NAME},slug:SLUG},{merge:true})
        .then(function(){m.textContent='اتحفظ ✓';return load();})
        .catch(function(e){m.className='msg bad';m.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ');});
    };
    var delBtn=sec.querySelector('[data-del]');
    if(delBtn)delBtn.onclick=function(){
      if(!confirm('تحذف الكارت «'+(c.title||'')+'»؟')) return;
      var m=sec.querySelector('.msg'); m.className='msg'; m.textContent='بنحذف…';
      cardsRef().doc(c.id).delete().then(function(){return load();})
        .catch(function(e){m.className='msg bad';m.textContent='مقدرتش أحذف: '+((e&&e.code)||'خطأ');});
    };
    host.appendChild(sec);
  });
}

function whoami(t){return fetch('/api/whoami',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t})}).then(function(r){return r.json();}).catch(function(){return {admin:false};});}
function gate(u){
  if(EDIT_EMAIL&&EDIT_EMAIL.toLowerCase().split(',').indexOf(myEmail())>-1)return Promise.resolve('edit');
  return u.getIdToken().then(whoami).then(function(j){return (j&&j.admin)?'admin':'';});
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
  return cardsRef().get().then(function(q){
    READERR=''; CARDS=[];
    q.forEach(function(d){var x=d.data();x.id=d.id;CARDS.push(x);});
    CARDS.sort(function(a,b){return ((a.order||0)-(b.order||0))||String(a.title||'').localeCompare(String(b.title||''));});
  }).catch(function(e){ READERR=(e&&e.code)||'error'; CARDS=[]; })
  .then(function(){ return gate(ME); })
  .then(function(mode){
    MODE=mode||'';
    if(!MODE){
      el('roline').style.display='none'; el('newc').style.display='none';
      el('deny').style.display='block';
      el('deny').textContent='الحساب ده ('+((ME&&ME.email)||'')+') مش مصرّح له بكروت '+NAME+'.';
      el('cards').innerHTML='';
      return;
    }
    // الإدارة بتشوف عرض بس في الوضع العادي. التحرير لصاحب الكارت، أو للإدارة لو فتحت ?edit=1 بنفسها.
    if(MODE==='admin') MODE=/[?&]edit=1/.test(location.search)?'edit':'view';
    if(MODE==='edit'&&SERIES&&!/[?&]full=1/.test(location.search)) MODE='own';
    el('deny').style.display='none';
    if(MODE==='own'){el('roline').style.display='none';el('roline').innerHTML='<a href="?full=1" style="color:#0369A1;text-decoration:none">\u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0643\u0627\u0631\u062a (\u0635\u0641\u0648\u0641 \u0648\u0628\u0646\u0648\u062f) \u2190</a>';}
    else el('roline').style.display='none';
    el('warn').innerHTML=READERR?'<div class="warn">مش قادر أقرأ كروت الوكيل من فايربيز دلوقتي ('+esc2(READERR)+').</div>':'';
    if(MODE==='edit'){paintEdit();}else{paintView();}
  });
}

el('mkcard').onclick=function(){
  var t=(el('newtitle').value||'').trim(), m=el('mkmsg');
  if(!t){m.className='msg bad';m.textContent='اكتب اسم الكارت الأول.';return;}
  m.className='msg'; m.textContent='بنضيف…';
  cardsRef().add({title:t,rows:[],order:Date.now(),createdBy:myEmail(),createdAt:firebase.firestore.FieldValue.serverTimestamp(),slug:SLUG})
    .then(function(){el('newtitle').value='';m.textContent='اتضاف ✓';return load();})
    .catch(function(e){m.className='msg bad';m.textContent='مقدرتش أضيف: '+((e&&e.code)||'خطأ');});
};
el('go').onclick=login;
el('pw').addEventListener('keydown',function(e){if(e.key==='Enter')login();});
el('logout').onclick=function(e){if(!ME)return;e.preventDefault();auth.signOut().then(function(){location.reload();});};
auth.onAuthStateChanged(function(u){
  ME=u;
  if(!u){
    el('logout').style.display='none';
    el('login').style.display=ADMIN?'none':'block';
    el('newc').style.display='none';
    el('cards').innerHTML='';
    return;
  }
  el('logout').style.display='inline-block';
  load();
});
</script>`;

  return function renderAserPage(cfg) {
    // القسم والسطر الفرعي في سطر واحد؛ لو الاتنين بنفس النص يظهر القسم مرة واحدة.
    const deptsub = esc(cfg.dept || '') + (cfg.sub && cfg.sub !== cfg.dept ? ' · ' + esc(cfg.sub) : '');
    const html = BODY
      .split('__INITIAL__').join(esc(String(cfg.name || '؟').slice(0, 1)))
      .split('__NAME__').join(esc(cfg.name))
      .split('__DEPTSUB__').join(deptsub)
      .split('__DEPT__').join(esc(cfg.dept || ''))
      .split('__SUB__').join(esc(cfg.sub || ''));
    const js = JS
      .split('__SLUG__').join(cfg.doc)
      .split('__NAME__').join(String(cfg.name || '').replace(/\\/g, '').replace(/'/g, "\\'"))
      .split('__EDITEMAIL__').join(cfg.editEmail || '')
      .split('__ADMIN__').join(cfg.admin ? 'true' : 'false')
      .split('__SERIES__').join(cfg.seriesApprove ? 'true' : 'false')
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
