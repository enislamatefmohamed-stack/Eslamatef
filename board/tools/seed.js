const fs=require('fs');
const {saToken,P,mask}=require('./cardlib.js');
const raw=JSON.parse(fs.readFileSync('data/agentCards.json','utf8'));
const meta=JSON.parse(fs.readFileSync('data/agents-meta.json','utf8'));
const byId={}; meta.forEach(a=>byId[a.id]=a);
const ADAM=meta.filter(a=>a.owner==='adam').map(a=>a.id);
const DRIVE={site:'keranlab2'};
const driveOf=id=>DRIVE[byId[id].dept]||'en.islam';
function encRaw(v){
  if(v===null||v===undefined) return {nullValue:null};
  if(typeof v==='string') return {stringValue:mask(v)};
  if(typeof v==='number') return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
  if(typeof v==='boolean') return {booleanValue:v};
  if(Array.isArray(v)) return {arrayValue:{values:v.map(encRaw)}};
  if(v&&typeof v==='object'){const f={};for(const k in v)f[k]=encRaw(v[k]);return {mapValue:{fields:f}};}
  return {nullValue:null};
}
(async()=>{
  const t=await saToken();
  const out=[];
  for(const id of ADAM){
    const c=raw[id]; if(!c){console.log('MISSING',id);continue;}
    const m=byId[id];
    const atISO=c.updatedAt||null;
    const status=[];
    (c.status||[]).forEach(r=>{
      if(!r) return;
      if(r.head) status.push({h:r.head});
      else if(r.label||r.value) status.push({t:r.label||'',v:r.value||'',n:r.note||'',at:atISO});
      else if(r.note) status.push({h:r.note});
    });
    const NO_PROB=/لا\s*يوجد\s*(مشاكل|مشكلة)|لا\s*توجد\s*(مشاكل|مشكلة)|مفيش\s*(مشاكل|مشكلة)|مفيش\s*مشاكل\s*تقنية/;
    const issues=[];
    (c.issues||[]).forEach(r=>{
      if(!r) return;
      if(typeof r==='string'){ if(!NO_PROB.test(r)) issues.push({t:r,at:atISO}); return; }
      const title=(r.title||r.t||r.text||r.label||'').trim();
      if(!title||NO_PROB.test(title)) return;
      const detail=Array.isArray(r.items)? r.items.filter(Boolean).join(' · ') : (r.note||'');
      issues.push({t:title,n:detail||'',at:atISO});
    });
    // أيام الأسبوع: من صفوف الحالة اللي بتبدأ باسم اليوم
    const DAYS=[['sat','السبت'],['sun','الأحد'],['mon','الاتنين'],['tue','التلات'],['wed','الأربع'],['thu','الخميس'],['fri','الجمعة']];
    const days=[];
    DAYS.forEach(function(dd){
      const row=(c.status||[]).filter(function(r){ return r && typeof r.label==='string' && r.label.indexOf(dd[1])===0; })[0];
      if(row) days.push({d:dd[0],label:row.label,value:row.value||'',note:row.note||'',at:atISO});
    });
    const doc={name:c.name||m.name,label:m.label||'',role:m.role||'',dept:c.dept||m.dept,
      photo:'assets/agents/'+id+'.png',summary:'',drive:driveOf(id),links:[],days:days,occasions:[],status,issues,lastSourceReadAt:c.lastUpdate||''};
    const f={}; for(const k in doc) f[k]=encRaw(doc[k]); const body={fields:f};
    if(atISO) body.fields.updatedAt={timestampValue:atISO};
    const fieldPaths=Object.keys(body.fields);
    const base='https://firestore.googleapis.com/v1/projects/'+P+'/databases/(default)/documents/boardCards/'+id;
    let r=await fetch(base+'?updateMask.fieldPaths='+fieldPaths.join('&updateMask.fieldPaths='),
      {method:'PATCH',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify(body)});
    if(!r.ok){console.log('FAIL',id,r.status,(await r.text()).slice(0,200));continue;}
    if(atISO){
      const lg={fields:{note:{stringValue:'ترحيل الكارت من اللوحة القديمة — آخر كتابة للوكيل '+atISO},by:{stringValue:'migration'},at:{timestampValue:atISO}}};
      await fetch(base+'/log?documentId=mig-'+id,{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify(lg)});
    }
    out.push({id,status:status.length,issues:issues.length,at:atISO});
  }
  console.table(out);
})();
