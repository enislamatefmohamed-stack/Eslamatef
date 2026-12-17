const fs=require('fs');
const {saToken,P}=require('./cardlib.js');
const CUR=fs.readFileSync('firestore.rules.current','utf8');
const BLOCK = `
    // ===== اللوحة الجديدة (cards): كل وكيل بيكتب كارته هو بس =====
    // مفيش uid ولا إيميل داخل البيانات: الهوية من التوكن، والقواعد بترفض أي مفتاح مش في القايمة.
    function b_cardOwner(agentId) {
      return signedIn() && request.auth.uid == agentId
        && request.auth.token.get('agent', false) == true;
    }
    function b_admin() {
      return signedIn() && request.auth.token.get('boardAdmin', false) == true;
    }
    function b_shapeOK() {
      let d = request.resource.data;
      return d.keys().hasOnly(['name','label','role','dept','photo','summary','status','issues','lastSourceReadAt','updatedAt','drive','links','days','occasions','occasionsMeta','occasionsFrom','seoReport','seoApproval','paused'])
        && d.keys().hasAll(['name','label','dept','status','issues','updatedAt'])
        && d.name is string && d.name.size() <= 40
        && d.label is string && d.label.size() <= 40
        && d.dept is string && d.dept.size() <= 24
        && d.status is list && d.status.size() <= 20
        && d.issues is list && d.issues.size() <= 10
        && d.updatedAt == request.time;
    }
    match /boardCards/{agentId} {
      allow read: if true;
      allow create, update: if (b_cardOwner('agent-' + agentId) || b_admin()) && b_shapeOK();
      allow delete: if b_cardOwner('agent-' + agentId) || b_admin();
      match /log/{entryId} {
        allow read: if true;
        allow create: if (b_cardOwner('agent-' + agentId) || b_admin())
                      && request.resource.data.keys().hasOnly(['note','by','at'])
                      && request.resource.data.note is string
                      && request.resource.data.note.size() <= 400;
        allow update, delete: if false;
      }
    }
`;
const MARKER='    match /{document=**} {';
if(!CUR.includes(MARKER)) throw new Error('catch-all marker not found');
const OUT=CUR.replace(MARKER, BLOCK+'\n'+MARKER);
fs.writeFileSync('firestore.rules',OUT);
console.log('rules written, bytes',OUT.length);
if(process.argv.includes('--deploy')){
 (async()=>{
  const t=await saToken(['https://www.googleapis.com/auth/cloud-platform','https://www.googleapis.com/auth/firebase']);
  // اختبار الصياغة
  let r=await fetch('https://firebaserules.googleapis.com/v1/projects/'+P+'/rulesets',{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},
    body:JSON.stringify({source:{files:[{name:'firestore.rules',content:OUT}]}})});
  const txt=await r.text();
  if(!r.ok){console.error('ruleset FAILED',r.status,txt.slice(0,900));process.exit(1);}
  const rs=JSON.parse(txt); console.log('ruleset',rs.name);
  r=await fetch('https://firebaserules.googleapis.com/v1/projects/'+P+'/releases/cloud.firestore',{method:'PATCH',headers:{authorization:'Bearer '+t,'content-type':'application/json'},
    body:JSON.stringify({release:{name:'projects/'+P+'/releases/cloud.firestore',rulesetName:rs.name}})});
  const txt2=await r.text();
  if(!r.ok){console.error('release FAILED',r.status,txt2.slice(0,900));process.exit(1);}
  console.log('release updated OK', JSON.parse(txt2).updateTime);
 })();
}
