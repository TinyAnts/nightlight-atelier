// Anonymous, consent-based randomized vignette study. Never seed this database.
export const STUDY_VERSION='portrait-offer-v1'
const ddl=[
  'CREATE TABLE IF NOT EXISTS study_person (id TEXT PRIMARY KEY, version TEXT NOT NULL, arm TEXT NOT NULL, started INTEGER NOT NULL, completed INTEGER, answers TEXT)',
  'CREATE TABLE IF NOT EXISTS study_quota (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, ttl INTEGER NOT NULL)'
]
const ready=new WeakMap()
const day=86400000
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('')
const json=(val,status=200)=>Response.json(val,{status,headers:{'Cache-Control':'private, no-store'}})
class StudyError extends Error{constructor(message,status=400){super(message);this.status=status}}
function require(ok,msg,status=400){if(!ok)throw new StudyError(msg,status)}
const fields={
 amount:[0,5,10,20],trust:[1,2,3,4,5],
 calendar:['done','help','skipped'],receipt:['done','help','skipped'],portrait:['done','help','skipped'],
 fee:['1840','2000','3840','unsure'],simulation:['yes','no','unsure'],
 format:['digital','print','framed','none'],pet:['yes','no','prefer_not'],
 region:['malaysia','elsewhere','prefer_not']
}
export function validateAnswers(a){
 return !!a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===Object.keys(fields).length&&Object.entries(fields).every(([k,allowed])=>Object.hasOwn(a,k)&&allowed.includes(a[k]))
}
export function summarizeStudy(rows){
 const arms=['care','portrait'].map(arm=>{
   const enrolled=rows.filter(r=>r.arm===arm)
   const complete=enrolled.filter(r=>r.completed!==null&&r.completed!==undefined&&r.answers)
     .map(r=>{try{return typeof r.answers==='string'?JSON.parse(r.answers):r.answers}catch{return null}})
     .filter(validateAnswers)
   const n=complete.length
   // Publish group summaries only when at least five responses are present.
   const count=fn=>complete.filter(fn).length
   return {arm,enrolled:enrolled.length,n,
     summary:n<5?null:{
       positiveIntent:count(a=>a.amount>0),meanIntentRM:complete.reduce((total,a)=>total+a.amount,0)/n,
       meanTrust:complete.reduce((total,a)=>total+a.trust,0)/n,
       calendarDone:count(a=>a.calendar==='done'),calendarHelp:count(a=>a.calendar==='help'),calendarSkipped:count(a=>a.calendar==='skipped'),
       receiptDone:count(a=>a.receipt==='done'),receiptHelp:count(a=>a.receipt==='help'),receiptSkipped:count(a=>a.receipt==='skipped'),
       portraitDone:count(a=>a.portrait==='done'),portraitHelp:count(a=>a.portrait==='help'),portraitSkipped:count(a=>a.portrait==='skipped'),
       understoodFees:count(a=>a.fee==='1840'),understoodSimulation:count(a=>a.simulation==='yes'),
       format:Object.fromEntries(fields.format.map(k=>[k,count(a=>a.format===k)])),
     }}
 })
 return {version:STUDY_VERSION,enrolled:arms.reduce((sum,a)=>sum+a.enrolled,0),completed:arms.reduce((sum,a)=>sum+a.n,0),arms,contrast:arms.every(a=>a.summary)?{intentDifferenceRM:arms[1].summary.meanIntentRM-arms[0].summary.meanIntentRM,positiveIntentDifferencePoints:100*(arms[1].summary.positiveIntent/arms[1].n-arms[0].summary.positiveIntent/arms[0].n)}:null}
}
export async function studyAPI(req,db){
 try{
   const now=Date.now(),url=new URL(req.url)
   require(req.method==='POST'&&req.headers.get('content-type')?.split(';')[0]==='application/json','JSON POST required.',405)
   require(!req.headers.get('origin')||req.headers.get('origin')===url.origin,'Origin denied.',403)
   require(Number(req.headers.get('content-length')||0)<=2048,'Body too large.',413)
   let a
   try{const raw=await req.text();require(raw.length<=2048,'Body too large.',413);a=JSON.parse(raw)}catch(e){if(e instanceof StudyError)throw e;throw new StudyError('Invalid request.')}
   require(a&&typeof a==='object'&&!Array.isArray(a)&&['start','submit','summary','withdraw'].includes(a.op),'Invalid request.')
   const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
   if(!ready.has(db))ready.set(db,db.batch(ddl.map(x=>q(x))).catch(e=>{ready.delete(db);throw e}))
   await ready.get(db)
   // Day-specific hashed network bucket, kept separately and never returned.
   const bucket=await digest('study-quota:'+Math.floor(now/day)+':'+(req.headers.get('CF-Connecting-IP')||'local'))
   const hits=await q('INSERT INTO study_quota VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',bucket,now+2*day).first()
   require(hits.hits<=120,'Please return tomorrow if you need to try again.',429)
   if(hits.hits===1)await db.batch([
     q('DELETE FROM study_quota WHERE ttl<?',now),
     q('DELETE FROM study_person WHERE (completed IS NULL AND started<?) OR (completed IS NOT NULL AND completed<?)',now-30*day,now-180*day)
   ])
   if(a.op==='summary'){
     require(Object.keys(a).length===1,'Invalid request.')
     const rows=(await q('SELECT arm,completed,answers FROM study_person WHERE version=? LIMIT 20000',STUDY_VERSION).all()).results
     return json(summarizeStudy(rows))
   }
   require(typeof a.id==='string'&&/^[a-f0-9]{32}$/.test(a.id),'Invalid participant key.')
   const id=await digest('study-person:'+STUDY_VERSION+':'+a.id)
   if(a.op==='withdraw'){
     require(Object.keys(a).length===2,'Invalid request.')
     await q('DELETE FROM study_person WHERE id=? AND version=?',id,STUDY_VERSION).run()
     return json({withdrawn:true})
   }
   if(a.op==='start'){
     require(a.consent===true&&Object.keys(a).length===3,'Consent is required.')
     const arm=crypto.getRandomValues(new Uint8Array(1))[0]%2?'portrait':'care'
     // Avoid unlimited public storage. Existing participant retries remain valid.
     let row=await q('SELECT arm,completed FROM study_person WHERE id=?',id).first()
     if(!row){
       const total=await q('SELECT COUNT(*) AS n FROM study_person WHERE version=?',STUDY_VERSION).first()
       require(total.n<20000,'This study is closed to new participants.',429)
       await q('INSERT INTO study_person (id,version,arm,started) VALUES (?,?,?,?) ON CONFLICT(id) DO NOTHING',id,STUDY_VERSION,arm,now).run()
       row=await q('SELECT arm,completed FROM study_person WHERE id=?',id).first()
     }
     return json({version:STUDY_VERSION,arm:row.arm,completed:row.completed!=null})
   }
   require(Object.keys(a).length===3&&validateAnswers(a.answers),'Please answer each question using the provided choices.')
   const existing=await q('SELECT arm,completed FROM study_person WHERE id=? AND version=?',id,STUDY_VERSION).first()
   require(existing,'Please start the study first.',409)
   if(existing.completed!=null)return json({accepted:true,alreadySubmitted:true})
   // Atomic response lock: concurrent submissions cannot overwrite a completed response.
   const saved=await q('UPDATE study_person SET completed=?,answers=? WHERE id=? AND completed IS NULL RETURNING completed',now,JSON.stringify(a.answers),id).first()
   return json({accepted:true,alreadySubmitted:!saved})
 }catch(e){
   if(e instanceof StudyError)return json({error:e.message},e.status)
   console.error('Study temporarily unavailable.',e.name)
   return json({error:'Study temporarily unavailable. Try again later.'},503)
 }
}
