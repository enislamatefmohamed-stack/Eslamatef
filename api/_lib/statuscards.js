// api/_lib/statuscards.js  —  كارت الحالة وكارت المشاكل لوكيل، مقروءين من
// agentCards/<slug>/cards/<id> (قراءة عامة على الكروت) ومترندرين على أي صفحة وكيل.
// الحقول: rows = [{h} عنوان قسم | {t,v,n} صف]، و stamp.at وقت آخر تحديث.
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function fmt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).reduce((a, x) => (a[x.type] = x.value, a), {});
  let h = Number(p.hour);
  const ap = h >= 12 ? 'م' : 'ص';
  h = h % 12 || 12;
  return 'يوم ' + Number(p.day) + ' ' + MONTHS[Number(p.month) - 1] + ' ' + p.year + ' الساعة ' + h + ':' + p.minute + ' ' + ap;
}

const CSS = `<style>
.sc{margin-top:12px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;overflow:hidden}
.sc .sch{display:flex;align-items:center;gap:9px;padding:13px 14px;border-bottom:1px solid #F1F5F9}
.sc .sch i{width:9px;height:9px;border-radius:50%;flex:none}
.sc .sch h2{font-size:14.5px;font-weight:900;margin:0;flex:1}
.sc .st{font-size:10.5px;font-weight:800;color:#64748B;background:#F1F5F9;border-radius:999px;padding:4px 9px;white-space:nowrap;max-width:58%;overflow:hidden;text-overflow:ellipsis}
.sc .st.none{color:#94A3B8;background:#F6F8FB}
.sc .scb{padding:12px 14px 14px}
.sc .h{font-size:12.5px;font-weight:900;color:#0369A1;background:#EAF6FE;border:1px solid #BAE6FD;border-radius:10px;padding:8px 10px;margin-bottom:9px}
.sc .r{font-size:12.5px;font-weight:700;color:#334155;line-height:1.75;margin-bottom:9px}
.sc .r b{font-weight:900;color:#0F172A}
.sc .wait{font-size:12.5px;font-weight:800;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:14px;text-align:center}
</style>`;

function val(f) {
  if (!f) return null;
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.integerValue !== undefined) return Number(f.integerValue);
  if (f.booleanValue !== undefined) return f.booleanValue;
  if (f.timestampValue !== undefined) return f.timestampValue;
  if (f.arrayValue !== undefined) return (f.arrayValue.values || []).map(val);
  if (f.mapValue !== undefined) {
    const o = {};
    const fl = f.mapValue.fields || {};
    for (const k in fl) o[k] = val(fl[k]);
    return o;
  }
  return null;
}

async function readCard(slug, id) {
  try {
    const r = await fetch(`${BASE}/agentCards/${encodeURIComponent(slug)}/cards/${encodeURIComponent(id)}?key=${KEY}`);
    if (!r.ok) return null;
    const j = await r.json();
    const f = j.fields || {};
    const rows = val(f.rows) || [];
    const stamp = val(f.stamp) || {};
    return { rows, at: stamp.at || null, title: val(f.title) || '' };
  } catch (e) { return null; }
}

function rowsHtml(rows, esc) {
  return rows.map((r) => {
    if (!r) return '';
    if (r.h) return `<div class="h">${esc(r.h)}</div>`;
    const t = r.t ? `<b>${esc(r.t)}${r.n ? ':' : ''}</b> ` : '';
    const v = r.v ? esc(r.v) : '';
    const n = r.n ? ` <b>${esc(r.n)}</b>` : '';
    return `<div class="r">${t}${v}${n}</div>`;
  }).join('');
}

// cards = [[id, title, dotColor], ...] — returns the html for all of them.
async function render(slug, cards, esc) {
  const docs = await Promise.all(cards.map((c) => readCard(slug, c[0])));
  const body = docs.map((d, i) => {
    const [id, title, dot] = cards[i];
    const at = d && d.at ? fmt(d.at) : '';
    const rows = d && d.rows && d.rows.length ? rowsHtml(d.rows, esc) : '<div class="wait">لسه مفيش تحديث — الكارت مستني صاحبه يكتبه</div>';
    return `<div class="sc"><div class="sch"><i style="background:${dot || '#0284C7'}"></i><h2>${esc(title)}</h2>`
      + `<span class="st${at ? '' : ' none'}">${at ? 'آخر تحديث: ' + esc(at) : 'لسه مفيش تحديث'}</span></div>`
      + `<div class="scb">${rows}</div></div>`;
  }).join('');
  return CSS + body;
}


// كارت «أسئلة الصفوف»: تلات خانات (نزل النهاردة / اللي جاي بكره / ناقص)، بيتقرا من
// agentCards/<doc>/cards/questions، وصاحب الكارت (إيميله) بيعدّله من نفس الصفحة.
const QCSS = `<style>
.qc{margin-top:12px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;overflow:hidden}
.qc .qch{display:flex;align-items:center;gap:9px;padding:13px 14px;border-bottom:1px solid #F1F5F9}
.qc .qch i{width:9px;height:9px;border-radius:50%;background:#7C3AED;flex:none}
.qc .qch h2{font-size:14.5px;font-weight:900;margin:0;flex:1}
.qc .qch .st{font-size:10.5px;font-weight:800;color:#64748B;background:#F1F5F9;border-radius:999px;padding:4px 9px;white-space:nowrap;max-width:56%;overflow:hidden;text-overflow:ellipsis}
.qc .qcb{padding:12px 14px 14px}
.qc .qslot{border:1px solid #EDF2F8;border-radius:12px;padding:10px 11px;margin-bottom:9px;background:#FCFDFF}
.qc .qslot b{display:block;font-size:12px;font-weight:900;color:#0369A1;margin-bottom:5px}
.qc .qslot span{font-size:12.5px;font-weight:700;color:#334155;line-height:1.7;white-space:pre-wrap}
.qc .qslot .none{color:#94A3B8;font-weight:800}
.qc textarea{width:100%;min-height:64px;border:1px solid #DCE6F1;border-radius:10px;padding:9px 10px;font-family:inherit;font-size:13px;margin-top:4px}
.qc .qsave{border:0;border-radius:12px;padding:11px 14px;font-family:inherit;font-size:13.5px;font-weight:900;color:#fff;background:#0284C7;width:100%}
.qc .qmsg{font-size:12px;font-weight:800;margin-top:8px;min-height:15px;color:#059669}
.qc .qmsg.bad{color:#DC2626}
</style>`;

function questions(slug, docSlug, ownerEmail, esc) {
  const id = 'q_' + docSlug;
  const html = QCSS + `<div class="qc" id="${id}"><div class="qch"><i></i><h2>أسئلة الصفوف</h2>`
    + `<span class="st none" id="${id}_st">لسه مفيش تحديث</span></div><div class="qcb">`
    + `<div class="qslot"><b>نزل النهاردة</b><span class="none" id="${id}_a">لسه متكتبش</span></div>`
    + `<div class="qslot"><b>اللي جاي بكره</b><span class="none" id="${id}_b">لسه متكتبش</span></div>`
    + `<div class="qslot"><b>ناقص</b><span class="none" id="${id}_c">لسه متكتبش</span></div>`
    + `<div id="${id}_edit" style="display:none">`
    + `<textarea id="${id}_ta" placeholder="نزل النهاردة"></textarea>`
    + `<textarea id="${id}_tb" placeholder="اللي جاي بكره"></textarea>`
    + `<textarea id="${id}_tc" placeholder="ناقص"></textarea>`
    + `<button class="qsave" id="${id}_go">حفظ</button><div class="qmsg" id="${id}_msg"></div></div>`
    + `</div></div>`;
  const js = `<script>(function(){
  var SLUG='${docSlug}', OWNER='${String(ownerEmail || '').toLowerCase()}', ID='${id}';
  function el(x){return document.getElementById(ID+'_'+x);}
  function paint(d){
    var rows=(d&&d.rows)||[], map={};
    rows.forEach(function(r){ if(r&&r.t) map[r.t]=r.v||''; });
    var pairs=[['a','نزل النهاردة'],['b','اللي جاي بكره'],['c','ناقص']];
    pairs.forEach(function(p){
      var box=el(p[0]); if(!box) return;
      var v=map[p[1]]||'';
      box.textContent=v||'لسه متكتبش';
      box.className=v?'':'none';
      var ta=el('t'+p[0]); if(ta) ta.value=v;
    });
    var st=el('st');
    if(st){ if(d&&d.at){ st.className='st'; st.textContent='آخر تحديث: '+d.at; } else { st.className='st none'; st.textContent='لسه مفيش تحديث'; } }
  }
  function boot(){
    if(typeof firebase==='undefined'||!firebase.firestore){ setTimeout(boot,400); return; }
    var db=firebase.firestore();
    var ref=db.collection('agentCards').doc(SLUG).collection('cards').doc('questions');
    ref.get().then(function(s){
      var d=null;
      if(s.exists){ var x=s.data()||{}; d={rows:x.rows||[], at:(x.stamp&&x.stamp.at)?(x.stamp.at.toDate?x.stamp.at.toDate().toLocaleString('ar-EG'):String(x.stamp.at)):''}; }
      paint(d);
      var u=(firebase.auth&&firebase.auth().currentUser)||null;
      if(u && OWNER && String(u.email||'').toLowerCase()===OWNER){ el('edit').style.display='block'; }
    }).catch(function(){ paint(null); });
    el('go').onclick=function(){
      var u=(firebase.auth&&firebase.auth().currentUser)||null;
      if(!u){ el('msg').className='qmsg bad'; el('msg').textContent='لازم تسجل دخول الأول.'; return; }
      var rows=[{t:'نزل النهاردة',v:(el('ta').value||'').trim()},{t:'اللي جاي بكره',v:(el('tb').value||'').trim()},{t:'ناقص',v:(el('tc').value||'').trim()}];
      el('msg').className='qmsg'; el('msg').textContent='بيتحفظ…'; el('go').disabled=true;
      ref.set({slug:SLUG,title:'أسئلة الصفوف',rows:rows,stamp:{at:firebase.firestore.FieldValue.serverTimestamp(),by:String(u.email||'')}},{merge:true})
        .then(function(){ el('go').disabled=false; el('msg').textContent='اتحفظ ✅'; ref.get().then(function(s){ var x=s.data()||{}; paint({rows:x.rows||[],at:new Date().toLocaleString('ar-EG')}); }); })
        .catch(function(e){ el('go').disabled=false; el('msg').className='qmsg bad'; el('msg').textContent='الحفظ فشل: '+((e&&e.code)||'صلاحية'); });
    };
  }
  boot();
})();</script>`;
  return html + js;
}


// نسخة بتتكتب في مستند الوكيل نفسه (agentCards/<slug>) بدل مجموعة cards — عشان الحساب
// الأساسي للوكيل (اللي قواعد فايرستور بتسمح له يكتب المستند) يقدر يكتب كروته كلها.
// الحقول: statusCard{text,at} · issuesCard{text,at} · questionsCard{a,b,c,at}
function docFieldCards(slug, owners, esc) {
  const id = 'd_' + slug;
  const list = (owners || []).map((x) => String(x || '').toLowerCase()).filter(Boolean);
  const card = (key, title, dot, slots) => {
    const body = slots.map((sl) => `<div class="qslot"><b>${esc(sl.label)}</b><span class="none" id="${id}_${key}_${sl.k}">لسه متكتبش</span></div>`).join('');
    const edit = slots.map((sl) => `<textarea id="${id}_${key}_ta_${sl.k}" placeholder="${esc(sl.label)}"></textarea>`).join('');
    return `<div class="qc"><div class="qch"><i style="background:${dot}"></i><h2>${esc(title)}</h2>`
      + `<span class="st none" id="${id}_${key}_st">لسه مفيش تحديث</span></div><div class="qcb">${body}`
      + `<div id="${id}_${key}_edit" style="display:none">${edit}<button class="qsave" id="${id}_${key}_go">حفظ</button>`
      + `<div class="qmsg" id="${id}_${key}_msg"></div></div></div></div>`;
  };
  const html = QCSS + card('status', 'كارت الحالة', '#0284C7', [{ k: 't', label: 'الحالة' }])
    + card('issues', 'كارت المشاكل', '#DB2777', [{ k: 't', label: 'المشاكل' }])
    + card('questions', 'أسئلة الصفوف', '#7C3AED', [{ k: 'a', label: 'نزل النهاردة' }, { k: 'b', label: 'اللي جاي بكره' }, { k: 'c', label: 'ناقص' }]);
  const js = `<script>(function(){
  var SLUG='${slug}', ID='${id}', OWNERS=${JSON.stringify(list)};
  function el(x){return document.getElementById(ID+'_'+x);}
  function fmtAt(at){ if(!at) return ''; try{ var d=(at.toDate?at.toDate():new Date(at)); return isNaN(d.getTime())?'':('آخر تحديث: '+d.toLocaleString('ar-EG')); }catch(e){ return ''; } }
  function paint(){
    var ref=db.collection('agentCards').doc(SLUG);
    ref.get().then(function(s){
      var d=(s.exists?s.data():{})||{};
      ['status','issues'].forEach(function(k){
        var f=d[k+'Card']||{}, box=el(k+'_t'), ta=el(k+'_ta_t'), st=el(k+'_st');
        if(box){ box.textContent=f.text||'لسه متكتبش'; box.className=f.text?'':'none'; }
        if(ta) ta.value=f.text||'';
        if(st){ var a=fmtAt(f.at); st.className=a?'st':'st none'; st.textContent=a||'لسه مفيش تحديث'; }
      });
      var q=d.questionsCard||{};
      [['a','a'],['b','b'],['c','c']].forEach(function(p){
        var box=el('questions_'+p[0]), ta=el('questions_ta_'+p[1]);
        if(box){ box.textContent=q[p[0]]||'لسه متكتبش'; box.className=q[p[0]]?'':'none'; }
        if(ta) ta.value=q[p[0]]||'';
      });
      var qs=el('questions_st'); if(qs){ var a2=fmtAt(q.at); qs.className=a2?'st':'st none'; qs.textContent=a2||'لسه مفيش تحديث'; }
      var u=(firebase.auth&&firebase.auth().currentUser)||null;
      var em=String((u&&u.email)||'').toLowerCase();
      if(u && OWNERS.indexOf(em)>-1){ ['status','issues','questions'].forEach(function(k){ var e=el(k+'_edit'); if(e) e.style.display='block'; }); }
    }).catch(function(){});
  }
  var db=null;
  function boot(){
    if(typeof firebase==='undefined'||!firebase.firestore){ setTimeout(boot,400); return; }
    db=firebase.firestore(); paint();
    ['status','issues'].forEach(function(k){
      var go=el(k+'_go'); if(!go) return;
      go.onclick=function(){
        var u=(firebase.auth&&firebase.auth().currentUser)||null;
        if(!u){ el(k+'_msg').className='qmsg bad'; el(k+'_msg').textContent='سجّل دخول الأول.'; return; }
        var patch={}; patch[k+'Card']={text:(el(k+'_ta_t').value||'').trim(), at:firebase.firestore.FieldValue.serverTimestamp(), by:String(u.email||'')};
        go.disabled=true; el(k+'_msg').className='qmsg'; el(k+'_msg').textContent='بيتحفظ…';
        db.collection('agentCards').doc(SLUG).set(patch,{merge:true}).then(function(){ go.disabled=false; el(k+'_msg').textContent='اتحفظ ✅'; paint(); })
          .catch(function(e){ go.disabled=false; el(k+'_msg').className='qmsg bad'; el(k+'_msg').textContent='الحفظ فشل: '+((e&&e.code)||'صلاحية'); });
      };
    });
    var qgo=el('questions_go');
    if(qgo) qgo.onclick=function(){
      var u=(firebase.auth&&firebase.auth().currentUser)||null;
      if(!u){ el('questions_msg').className='qmsg bad'; el('questions_msg').textContent='سجّل دخول الأول.'; return; }
      var patch={questionsCard:{a:(el('questions_ta_a').value||'').trim(),b:(el('questions_ta_b').value||'').trim(),c:(el('questions_ta_c').value||'').trim(),at:firebase.firestore.FieldValue.serverTimestamp(),by:String(u.email||'')}};
      qgo.disabled=true; el('questions_msg').className='qmsg'; el('questions_msg').textContent='بيتحفظ…';
      db.collection('agentCards').doc(SLUG).set(patch,{merge:true}).then(function(){ qgo.disabled=false; el('questions_msg').textContent='اتحفظ ✅'; paint(); })
        .catch(function(e){ qgo.disabled=false; el('questions_msg').className='qmsg bad'; el('questions_msg').textContent='الحفظ فشل: '+((e&&e.code)||'صلاحية'); });
    };
  }
  boot();
})();</script>`;
  return html + js;
}

module.exports = { render, questions, docFieldCards, readCard, fmt };
