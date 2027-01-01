// Separate voluntary professional pilot; never seed responses or modify the A/B study.
const days=86400000, version='shelter-pilot-v1'
const ddl=['CREATE TABLE IF NOT EXISTS pilot_response (id TEXT PRIMARY KEY, version TEXT NOT NULL, submitted INTEGER NOT NULL, answers TEXT NOT NULL)','CREATE TABLE IF NOT EXISTS pilot_quota (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, ttl INTEGER NOT NULL)']
const ready=new WeakMap()
const task=['add','duplicate','model','gift','portrait','ledger']
const choices={role:['shelter','rescuer','vet','volunteer','other'],region:['malaysia','elsewhere','prefer_not'],...Object.fromEntries(task.map(k=>[k,['done','help','skipped']])),fee:['1840','2000','3840','unsure'],fit:[1,2,3,4,5],prep:['under5','5to15','15to30','over30','unsure'],barrier:['identity','fees','time','art','none','other']}
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('')
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
export function validPilot(a){return !!a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===Object.keys(choices).length&&Object.entries(choices).every(([k,v])=>Object.hasOwn(a,k)&&v.includes(a[k]))}
export function summaryPilot(rows){
 const a=rows.map(r=>{try{return JSON.parse(r.answers)}catch{return null}}).filter(validPilot)
 const n=a.length
 return {version,n,summary:n<5?null:{independent:Object.fromEntries(task.map(k=>[k,a.filter(x=>x[k]==='done').length])),understoodFee:a.filter(x=>x.fee==='1840').length,meanFit:a.reduce((s,x)=>s+x.fit,0)/n}}
}
export async function pilotAPI(req,db){
 try{
 const now=Date.now(),url=new URL(req.url)
 if(req.method!=='POST'||req.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'JSON POST required.'},405)
 if(req.headers.get('origin')&&req.headers.get('origin')!==url.origin)return json({error:'Origin denied.'},403)
 const raw=await req.text();if(raw.length>2048)return json({error:'Body too large.'},413)
 let a;try{a=JSON.parse(raw)}catch{return json({error:'Invalid request.'},400)}
 if(!a||!['submit','withdraw','summary'].includes(a.op))return json({error:'Invalid request.'},400)
 const q=(s,...args)=>args.length?db.prepare(s).bind(...args):db.prepare(s)
 if(!ready.has(db))ready.set(db,db.batch(ddl.map(s=>q(s))).catch(e=>{ready.delete(db);throw e}))
 await ready.get(db)
 const bucket=await digest('pilot-quota:'+Math.floor(now/days)+':'+(req.headers.get('CF-Connecting-IP')||'local'))
 const hits=await q('INSERT INTO pilot_quota VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',bucket,now+2*days).first()
 if(hits.hits>120)return json({error:'Please return tomorrow.'},429)
 if(hits.hits===1)await db.batch([q('DELETE FROM pilot_quota WHERE ttl<?',now),q('DELETE FROM pilot_response WHERE submitted<?',now-180*days)])
 if(a.op==='summary'){if(Object.keys(a).length!==1)return json({error:'Invalid request.'},400);return json(summaryPilot((await q('SELECT answers FROM pilot_response WHERE version=? LIMIT 20000',version).all()).results))}
 if(typeof a.id!=='string'||!/^[a-f0-9]{32}$/.test(a.id))return json({error:'Invalid participant key.'},400)
 const id=await digest('pilot:'+version+':'+a.id)
 if(a.op==='withdraw'){
  if(Object.keys(a).length!==2)return json({error:'Invalid request.'},400)
  await q('DELETE FROM pilot_response WHERE id=? AND version=?',id,version).run();return json({withdrawn:true})
 }
 if(Object.keys(a).length!==4||a.consent!==true||!validPilot(a.answers))return json({error:'Consent and all answers are required.'},400)
 const total=await q('SELECT COUNT(*) AS n FROM pilot_response WHERE version=?',version).first()
 if(total.n>=20000)return json({error:'Pilot closed.'},429)
 const saved=await q('INSERT INTO pilot_response VALUES (?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING id',id,version,now,JSON.stringify(a.answers)).first()
 return json({accepted:true,alreadySubmitted:!saved})
 }catch(e){console.error('Pilot unavailable',e.name);return json({error:'Pilot temporarily unavailable.'},503)}
}
