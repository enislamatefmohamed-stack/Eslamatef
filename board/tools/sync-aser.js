/* مزامنة عرض أحادية الاتجاه: aserDepts (قراءة أدمن) -> agentCards (حقول عامة بس).
   ممنوع نسخ: secret / uid / notes / أي نص تحرير داخلي.
   البنود: عنوان «لا يوجد مشاكل» بيتشال، البند المقفول بيتحول لبند بتاريخه، وكل بند مفتوح صف لوحده. */
const fs=require('fs');
const {saToken,P,enc}=require('./cardlib.js');
const meta=JSON.parse(fs.readFileSync(__dirname+'/../data/agents-meta.json','utf8')).filter(a=>a.owner==='aser');
const byName={}; meta.forEach(a=>byName[a.name]=a);
const DOCS='https://firestore.googleapis.com/v1/projects/'+P+'/databases/(default)/documents/';
const COMMIT=DOCS+':commit';
const dec=v=>{if(!v||typeof v!=='object')return null;
 if('stringValue'in v)return v.stringValue; if('integerValue'in v)return Number(v.integerValue);
 if('doubleValue'in v)return v.doubleValue; if('booleanValue'in v)return v.booleanValue;
 if('timestampValue'in v)return v.timestampValue; if('nullValue'in v)return null;
 if('arrayValue'in v)return (v.arrayValue.values||[]).map(dec);
 if('mapValue'in v){const o={};for(const k in (v.mapValue.fields||{}))o[k]=dec(v.mapValue.fields[k]);return o;} return null;};
const NONE=/^\s*(لا|مفيش|ما)?\s*(يوجد|فيه|فيهاش)?\s*(مشاكل|مشكلة|مشكله)\s*$/;
const NONE_PREFIX=/^\s*(لا|مفيش)\s*(يوجد|فيه)?\s*(مشاكل|مشكلة)\s*[—\-–:]\s*/;
const CLOSED=/اتقفل|اتقفلت|خلص|خلصت|تم التنفيذ|تم الانتهاء|اتعمل|انتهى|منتهي/;
function issuesOf(card){
  const out=[];
  for(const pr of (card.problems||[])){
    const title=String((pr&&pr.title)||'').trim();
    const items=(pr&&pr.items||[]).map(x=>String(x||'').trim().replace(NONE_PREFIX,'')).filter(Boolean);
    if(items.length){
      for(const it of items){ if(NONE.test(it)) continue; out.push({t: CLOSED.test(it)?('مقفول — '+it):it}); }
    } else if(title && !NONE.test(title)){
      out.push({t: CLOSED.test(title)?('مقفول — '+title):title});
    }
  }
  return out;
}
(async()=>{const sa=await saToken();
 const plan=[];
 for(const slug of ['courses','lessons','marketing','hacker']){
  const r=await fetch(DOCS+'aserDepts/'+slug,{headers:{authorization:'Bearer '+sa}});
  const j=await r.json();
  const upd=(j.fields.updatedAt&&j.fields.updatedAt.timestampValue)||null;
  const o=JSON.parse(j.fields.json.stringValue);
  for(const c of (o.cards||[])){
   const a=byName[c.name]; if(!a){console.log('SKIP no-id',c.name);continue;}
   const status=[];
   for(const s of (c.status||[])){ if(!s)continue;
     if(s.head){status.push({head:String(s.head)});continue;}
     status.push({label:String(s.label||''),value:String(s.value||''),note:String(s.note||'')}); }
   plan.push({id:a.id,slug:slug,name:c.name,role:c.role||'',status:status,issues:issuesOf(c),lastUpdate:upd});
  }
 }
 let ok=0;
 for(const p of plan){
  const cur=await fetch(DOCS+'agentCards/'+p.id,{headers:{authorization:'Bearer '+sa}});
  const cj=await cur.json();
  const cf=cj.fields?Object.fromEntries(Object.entries(cj.fields).map(([k,v])=>[k,dec(v)])):{};
  const lastUpdate=p.lastUpdate||cf.lastUpdate||new Date().toISOString();
  const fields={name:enc(cf.name||p.name),dept:enc(cf.dept||p.slug),order:enc(cf.order||0),
    uid:enc(cf.uid||''),role:enc(p.role),status:enc(p.status),issues:enc(p.issues),lastUpdate:enc(lastUpdate)};
  const mask=Object.keys(fields);
  if(cf.notes!==undefined) mask.push('notes');
  const w={update:{name:'projects/'+P+'/databases/(default)/documents/agentCards/'+p.id,fields:fields},
    updateMask:{fieldPaths:mask},updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]};
  const rr=await fetch(COMMIT,{method:'POST',headers:{authorization:'Bearer '+sa,'content-type':'application/json'},body:JSON.stringify({writes:[w]})});
  if(rr.ok) ok++; else console.log(p.id,'FAIL',rr.status,(await rr.text()).replace(/\s+/g,' ').slice(0,140));
 }
 console.log('synced OK:',ok,'of',plan.length);
})();
