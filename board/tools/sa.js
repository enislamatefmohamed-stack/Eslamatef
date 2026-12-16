const crypto=require('crypto'), fs=require('fs');
const KEY=process.env.SA_KEY||'/home/sandbox/.vault/ghorfet-el-edara-deploy-service-account-fcb4d6/password';
function b64u(b){return Buffer.from(b).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
async function token(scopes){
  if(typeof scopes==='string') scopes=[scopes];
  const sa=JSON.parse(fs.readFileSync(KEY,'utf8'));
  const now=Math.floor(Date.now()/1000);
  const h=b64u(JSON.stringify({alg:'RS256',typ:'JWT'}));
  const c=b64u(JSON.stringify({iss:sa.client_email,scope:(scopes||['https://www.googleapis.com/auth/datastore','https://www.googleapis.com/auth/firebase']).join(' '),aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600}));
  const s=crypto.createSign('RSA-SHA256'); s.update(h+'.'+c);
  const sig=b64u(s.sign(sa.private_key));
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:h+'.'+c+'.'+sig})});
  const j=await r.json(); if(!j.access_token) throw new Error(JSON.stringify(j));
  return j.access_token;
}
module.exports={token,KEY};
if(require.main===module){ token(process.argv[2]?process.argv[2].split(','):undefined).then(t=>console.log(t)).catch(e=>{console.error('ERR',e.message);process.exit(1)}); }
