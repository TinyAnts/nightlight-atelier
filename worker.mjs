import {seeds,valid,collection,sen,photoChoices,defaultPhoto} from './web/shared.mjs'
const ddl=[
'CREATE TABLE IF NOT EXISTS member (id TEXT PRIMARY KEY, credential TEXT UNIQUE NOT NULL, joined INTEGER NOT NULL)',
'CREATE TABLE IF NOT EXISTS login (token TEXT PRIMARY KEY, owner TEXT NOT NULL, expiry INTEGER NOT NULL)',
'CREATE TABLE IF NOT EXISTS studio (id TEXT PRIMARY KEY, owner TEXT NOT NULL, value TEXT NOT NULL, rev INTEGER NOT NULL, touched INTEGER NOT NULL)',
'CREATE INDEX IF NOT EXISTS own ON studio(owner,touched)',
'CREATE TABLE IF NOT EXISTS membership (owner TEXT PRIMARY KEY, role TEXT NOT NULL, assigned TEXT UNIQUE)',
'CREATE TABLE IF NOT EXISTS visit (owner TEXT, room TEXT, touched INTEGER, PRIMARY KEY(owner,room))',
'CREATE TABLE IF NOT EXISTS throttle (bucket TEXT PRIMARY KEY, hits INTEGER, ttl INTEGER)'
]
const id=()=>crypto.randomUUID().replaceAll('-','')
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('')
const json=(data,status=200,h={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',...h}})
class Problem extends Error{constructor(message,status=400){super(message);this.status=status}}
const check=(ok,message,status)=>{if(!ok)throw new Problem(message,status)}
const key=s=>/^[a-f0-9]{32}$/.test(s||'')
const style=k=>typeof k==='string'&&Object.hasOwn(collection,k)
const clean=(s,n)=>{check(typeof s==='string'&&s.trim().length>0&&s.length<=n,'Please check the text length.');return s.trim()}
const make=()=>({pets:seeds.map(x=>({...x,days:Array.from({length:x.used},(_,i)=>i),closed:false})),receipts:[],remaining:10000})
export function edit(state,a,admin,visitor){
 const s=structuredClone(state)
 if(a.op==='cap'){
   const released=s.receipts.reduce((v,r)=>v+r.match,0)
   check(Number.isSafeInteger(a.cap)&&a.cap>=released&&a.cap<=50000&&a.cap%100===0,'Choose a whole RM amount up to RM500 that covers all released matches.')
   s.remaining=a.cap-released
 }else if(a.op==='add'){
   check(admin,'Owner access required.',403)
   check(s.pets.length<20&&valid(a.fields),'Enter a valid pet profile. Each week can have up to 20 animals.')
   const pic=a.pic===undefined?defaultPhoto(a.fields[0],s.pets):a.pic
   check(photoChoices(a.fields[0]).includes(pic),'Choose a photo for this species.')
   s.pets.push({id:id(),fields:a.fields,name:clean(a.name,30),note:clean(a.note,170),pic,days:[],closed:false})
 }else{
   const p=s.pets.find(x=>x.id===a.pet)
   check(p,'Choose another animal.',404)
   if(a.op==='archive'||a.op==='restore'){
     check(admin,'Owner access required.',403)
     p.archived=a.op==='archive'
   }else if(a.op==='update'){
     check(admin,'Owner access required.',403)
     check(!p.archived&&typeof a.closed==='boolean','Check this profile and its adoption status.')
     p.note=clean(a.note,170);p.closed=!!a.closed
   }else if(a.op==='give'){
     check(key(a.event)&&style(a.style)&&!p.closed&&!p.archived,'This campaign is unavailable.')
     const days=a.days
     check(Array.isArray(days)&&days.length>0&&days.length<=7&&new Set(days).size===days.length&&days.every(d=>Number.isInteger(d)&&d>=0&&d<=6),'Check your nights.')
     check(days.every(d=>!p.days.includes(d)),'Someone has taken a night. Please review the updated week.',409)
     const amounts=sen(days.length)
     const match=Math.min(s.remaining,amounts.gross)
     s.remaining-=match;p.days.push(...days)
     s.receipts.push({id:a.event,pet:p.id,name:p.name,days,style:a.style,when:Date.now(),finish:p.days.length===7,custom:a.custom===true,visitor,...amounts,match})
   }else throw new Problem('Unsupported request.')
 }
 return s
}
const ready=new WeakMap()
async function api(req,db){
 const now=Date.now(),url=new URL(req.url)
 check(req.method==='POST'&&req.headers.get('content-type')?.split(';')[0]==='application/json','JSON POST required',405)
 check(!req.headers.get('origin')||req.headers.get('origin')===url.origin,'Origin denied.',403)
 check(Number(req.headers.get('content-length')||0)<4096,'Body too large.',413)
 let a
 try{const raw=await req.text();if(raw.length>4096)throw Error();a=JSON.parse(raw)}catch{throw new Problem('Invalid request.')}
 check(a&&typeof a.op==='string','Invalid request.')
 const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 if(!ready.has(db))ready.set(db,db.batch(ddl.map(x=>q(x))).catch(e=>{ready.delete(db);throw e}))
 await ready.get(db)
 const addr=await hash((req.headers.get('CF-Connecting-IP')||'local')+'-'+Math.floor(now/60000))
 const quota=await q('INSERT INTO throttle VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',addr,now+120000).first()
 check(quota.hits<=120,'Please wait a minute and try again.',429)
 if(quota.hits===1)await db.batch([q('DELETE FROM throttle WHERE ttl<?',now),q('DELETE FROM login WHERE expiry<?',now)])
 const cookie=req.headers.get('cookie')?.match(/(?:^|; *)__Host-night=([0-9a-f]{64})(?:;|$)/)?.[1]||''
 const tag=await hash(cookie)
 let owner=cookie?(await q('SELECT owner FROM login WHERE token=? AND expiry>?',tag,now).first())?.owner:null
 const setCookie=(value,ttl)=>({'set-cookie':'__Host-night='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+ttl})
 if(a.op==='logout'){
   await q('DELETE FROM login WHERE token=?',tag).run()
   return json({ok:true},200,setCookie('',0))
 }
 if(a.op==='enter'||a.op==='register'){
   check(quota.hits<=50,'Try again in one minute.',429)
   const creating=a.op==='register'
   const code=creating?id()+id():a.code
   check(typeof code==='string'&&/^[a-f0-9]{64}$/.test(code),'Enter the full private access key.')
   const digest=await hash('key:'+code), token=id()+id()
   if(creating){
     const role=a.role??'supporter'
     check(['rescue','supporter','sponsor'].includes(role),'Select a demo role.')
     owner=id()
     await db.batch([q('INSERT INTO member VALUES (?,?,?)',owner,digest,now),q('INSERT INTO membership VALUES (?,?,NULL)',owner,role)])
   }else owner=(await q('SELECT id FROM member WHERE credential=?',digest).first())?.id
   check(owner,'We could not find this key.',401)
   await db.batch([q('DELETE FROM login WHERE token=?',tag),q('INSERT INTO login VALUES (?,?,?)',await hash(token),owner,now+2592000000)])
   return json({code:creating?code:null},200,setCookie(token,2592000))
 }
 check(key(a.device),'Missing demo session.')
 const visitor=await hash('guest:'+a.device)
 const actor=owner||visitor
 const access=owner?await q('SELECT role,assigned FROM membership WHERE owner=?',owner).first():null
 // Pre-role accounts retain control of the weeks they previously created.
 const role=owner?(access?.role||'rescue'):'guest'
 const assigned=access?.assigned
 check(['load','new','give','cap','update','add','invite','archive','restore','revoke'].includes(a.op),'Unsupported request.')
 if(assigned&&a.op==='new')throw new Problem('This key only manages one sponsor budget.',403)
 if(assigned&&!a.room)a.room=assigned
 let room
 if(a.room){check(key(a.room),'Invalid shared week.');room=await q('SELECT * FROM studio WHERE id=?',a.room).first();check(room,'This week no longer exists.',404)}
 else if(a.op!=='new')room=await q('SELECT * FROM studio WHERE owner=? ORDER BY touched DESC LIMIT 1',actor).first()
 if(!room){
   check(a.op==='load'||a.op==='new','Load your week first.')
   room={id:id(),owner:actor,value:JSON.stringify(make()),rev:0,touched:now}
   await q('INSERT INTO studio VALUES(?,?,?,?,?)',room.id,actor,room.value,0,now).run()
 }
 let state=JSON.parse(room.value)
 if(room.rev===0&&state.pets.length===4)state=make()
 const own=room.owner===actor
 const admin=own&&(role==='guest'||role==='rescue')
 const budget=(own&&(role==='guest'||role==='sponsor'))||assigned===room.id
 if(a.op==='cap')check(budget,'Only the assigned sponsor can set this budget.',403)
 if(a.op==='revoke'){
   check(admin&&role==='rescue','Rescuer access required.',403)
   await q('UPDATE membership SET assigned=NULL WHERE assigned=?',room.id).run()
   return json({ok:true})
 }
 if(a.op==='invite'){
   check(admin&&role==='rescue','Only a signed-in rescuer can issue sponsor access.',403)
   const sponsor=id(),code=id()+id()
   try{
    await db.batch([q('INSERT INTO member VALUES (?,?,?)',sponsor,await hash('key:'+code),now),q('INSERT INTO membership VALUES (?,?,?)',sponsor,'sponsor',room.id)])
   }catch(e){if(/unique/i.test(e.message))throw new Problem('This week already has a sponsor key.',409);throw e}
   return json({code})
 }
 if(a.op!=='load'&&a.op!=='new'){
   const dup=a.op==='give'&&state.receipts.find(r=>r.id===a.event)
   if(dup)check(dup.visitor===actor&&dup.pet===a.pet&&dup.style===a.style&&JSON.stringify(dup.days)===JSON.stringify(a.days),'Event already used.',409)
   else{
     check(a.rev===room.rev,'The week changed. Please review it again.',409)
     state=edit(state,a,admin,actor)
     const updated=await q('UPDATE studio SET value=?,rev=rev+1,touched=? WHERE id=? AND rev=? RETURNING rev',JSON.stringify(state),now,room.id,room.rev).first()
     check(updated,'Another visitor just updated this week. Please try again.',409)
     room.rev=updated.rev
   }
 }
 const totals=state.receipts.reduce((t,r)=>({net:t.net+r.net,gross:t.gross+r.gross,match:t.match+r.match}),{net:0,gross:0,match:0})
 if(a.op==='give')await q('INSERT OR REPLACE INTO visit VALUES (?,?,?)',actor,room.id,now).run()
 const weeks=assigned?[]:(await q('SELECT id AS room,touched FROM studio WHERE owner=? ORDER BY touched DESC LIMIT 20',actor).all()).results
 const visits=(await q('SELECT room,touched FROM visit WHERE owner=? ORDER BY touched DESC LIMIT 20',actor).all()).results
 const linked=admin&&role==='rescue'&&!!(await q('SELECT owner FROM membership WHERE assigned=?',room.id).first())
 const byPet=state.pets.map(p=>state.receipts.filter(r=>r.pet===p.id).reduce((t,r)=>({name:p.name,net:t.net+r.net,match:t.match+r.match,nights:t.nights+r.days.length}),{name:p.name,net:0,match:0,nights:0}))
 return json({room:room.id,rev:room.rev,admin,member:!!owner,role,budget,linked,assigned:!!assigned,own,weeks,visits,byPet,pets:state.pets,remaining:state.remaining,totals,
   receipts:state.receipts.filter(r=>r.visitor===actor).map(({visitor,...r})=>r)})
}
export default {async fetch(req,env){
 if(new URL(req.url).pathname!=='/api/studio')return env.ASSETS.fetch(req)
 try{return await api(req,env.DB)}catch(e){if(e instanceof Problem)return json({error:e.message},e.status); console.error(e.name,e.message);return json({error:'Studio temporarily unavailable. Please try again.'},503)}
}}
