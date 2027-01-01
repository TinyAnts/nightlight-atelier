import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DB} from '../dev.mjs'
import worker from '../worker.mjs'
import {edit,publicLedger} from '../worker.mjs'
const id=()=>crypto.randomUUID().replaceAll('-','')
let ip=1
const session=()=>({device:id(),addr:'198.51.100.'+ip++})
async function post(who,data,{origin='https://pet.aivet.work',type='application/json',method='POST',raw}={}){
 const headers={'CF-Connecting-IP':who.addr,'content-type':type,origin,cookie:who.cookie||''}
 const r=await worker.fetch(new Request('https://pet.aivet.work/api/studio',{method,headers,body:method==='POST'?raw??JSON.stringify({device:who.device,...data}):undefined}),{DB})
 const body=await r.json()
 const cookie=r.headers.get('set-cookie')?.split(';')[0]
 if(cookie)who.cookie=cookie
 return {...body,status:r.status}
}
const fresh=async()=>{const owner=session(),s=await post(owner,{op:'load'});return {owner,room:s.room}}
const reqPlan=(room,rev,pet='kiko')=>({room,rev,op:'plan_create',pet,nights:2,rollover:true,event:id(),style:'hearth'})
const reqRun=(room,rev,plan,pet='kiko',days=[3,4],cycle=1,rollover=false)=>({room,rev,op:'plan_run',plan,event:id(),cycle,pet,days,confirm:true,rollover})
test('anonymous monthly plan requires explicit simulation and stays private; duplicate retries never charge twice',async()=>{
 const {owner,room}=await fresh()
 const visitor=session(),other=session()
 const a=reqPlan(room,0),created=await post(visitor,a)
 assert.equal(created.status,200)
 assert.equal(created.plans.length,1);assert.equal(created.plans[0].cycle,0);assert.equal(created.ledger.gross,0)
 assert.equal((await post(visitor,a)).rev,1)
 assert.equal((await post(other,a)).status,409)
 assert.equal((await post(other,{room,op:'load'})).plans.length,0)
 const r=reqRun(room,1,a.event)
 assert.equal((await post(visitor,{...r,confirm:false})).status,400)
 assert.equal((await post(other,r)).status,404)
 assert.equal((await post(visitor,{...r,pet:'pepper',days:[0,1]})).status,403)
 assert.equal((await post(visitor,{...r,days:[3]})).status,400)
 const paid=await post(visitor,r)
 assert.equal(paid.status,200);assert.equal(paid.plans[0].cycle,1)
 assert.equal(paid.ledger.gross,1000);assert.equal(paid.ledger.fees,130);assert.equal(paid.ledger.net,870);assert.equal(paid.ledger.match,1000);assert.equal(paid.ledger.care,1870)
 assert.equal(paid.receipts[0].plan,a.event)
 assert.equal((await post(visitor,r)).rev,2)
 assert.equal((await post(visitor,{...r,days:[4,3]})).status,409)
 assert.equal((await post(visitor,{...r,event:id(),rev:2,days:[5,6]})).status,409)
 const publicView=await post(other,{room,op:'load'})
 assert.equal(publicView.receipts.length,0);assert.equal(publicView.plans.length,0)
 assert.equal(publicView.ledger.entries.length,1)
 const ledger=JSON.stringify(publicView.ledger)
 assert.ok(!ledger.includes(a.event)&&!ledger.includes(r.event)&&!ledger.includes(visitor.device)&&!ledger.includes('visitor')&&!ledger.includes('custom'))
 assert.deepEqual(Object.keys(publicView.ledger.entries[0]).sort(),['day','fees','gross','kind','match','net','nights','number','pet'].sort())
 const second=reqRun(room,2,a.event,'kiko',[5,6],2)
 const finished=await post(visitor,second)
 assert.equal(finished.plans[0].cycle,2);assert.equal(finished.ledger.entries.length,2)
 assert.equal(finished.pets[0].days.length,7)
 assert.equal((await post(visitor,reqRun(room,3,a.event,'kiko',[5,6],3))).status,409)
 assert.equal((await post(other,{room,rev:3,op:'plan_cancel',plan:a.event})).status,404)
 const stop={room,rev:3,op:'plan_cancel',plan:a.event}
 const stopped=await post(visitor,stop)
 assert.equal(stopped.plans[0].active,false);assert.equal(stopped.ledger.gross,2000)
 assert.equal((await post(visitor,stop)).rev,4)
 assert.equal((await post(visitor,reqRun(room,4,a.event,'kiko',[5,6],3))).status,400)
})
test('adoption pauses monthly plan and allows a new target only with rollover opt-in and explicit confirmation',async()=>{
 const {owner,room}=await fresh(),visitor=session(),noRollover=session()
 const a=reqPlan(room,0),b={...reqPlan(room,1),rollover:false}
 assert.equal((await post(visitor,a)).status,200)
 assert.equal((await post(noRollover,b)).status,200)
 const adopted=await post(owner,{op:'update',room,rev:2,pet:'kiko',note:'Adopted in this simulated update.',closed:true})
 assert.equal(adopted.status,200)
 const snapshot=adopted.pets[0].updates
 assert.equal(snapshot[0].when,null);assert.equal(snapshot[1].closed,true);assert.ok(snapshot[1].when)
 assert.equal(adopted.ledger.gross,0)
 assert.equal((await post(visitor,reqRun(room,3,a.event))).status,400)
 assert.equal((await post(visitor,reqRun(room,3,a.event,'pepper',[0,1]))).status,403)
 assert.equal((await post(noRollover,reqRun(room,3,b.event,'pepper',[0,1],1,true))).status,403)
 const r=reqRun(room,3,a.event,'pepper',[0,1],1,true)
 const moved=await post(visitor,r)
 assert.equal(moved.status,200);assert.equal(moved.plans[0].pet,'pepper')
 assert.equal(moved.ledger.entries[0].pet,'pepper')
 assert.equal((await post(visitor,r)).rev,4)
 assert.equal((await post(visitor,{...r,rollover:false})).status,409)
})
test('parallel requests cannot duplicate care nights, double release a match, or consume a plan cycle twice',async()=>{
 const {owner,room}=await fresh(),a=session(),b=session()
 const cap=await post(owner,{room,op:'cap',rev:0,cap:600})
 assert.equal(cap.remaining,600)
 const create=reqPlan(room,1,'pepper')
 assert.equal((await post(a,create)).status,200)
 const run=reqRun(room,2,create.event,'pepper',[0,1])
 const parallel={room,rev:2,op:'give',pet:'pepper',event:id(),days:[0,1],style:'hearth'}
 const same=await Promise.all([post(a,run),post(a,run),post(b,parallel)])
 assert.ok(same.some(x=>x.status===200));assert.ok(same.some(x=>x.status===409))
 const latest=await post(owner,{room,op:'load'})
 assert.equal(latest.ledger.entries.length,1)
 assert.equal(latest.ledger.match,600);assert.equal(latest.remaining,0)
 assert.equal(latest.ledger.nights,2)
 assert.deepEqual(latest.pets.find(p=>p.id==='pepper').days,[0,1])
 const updated=await Promise.all([post(a,{...parallel,rev:latest.rev,event:id(),days:[2]}),post(b,{...parallel,rev:latest.rev,event:id(),days:[3]})])
 assert.equal(updated.filter(x=>x.status===200).length,1)
 assert.equal(updated.filter(x=>x.status===409).length,1)
 assert.equal((await post(owner,{op:'load',room})).ledger.match,600)
})
test('anti-abuse checks reject malformed nights, counterfeit events, cross-origin and oversized requests, with IP throttle',async()=>{
 const {room}=await fresh(),guest=session()
 const gift={room,rev:0,op:'give',pet:'pepper',days:[0],event:id(),style:'hearth'}
 for(const invalid of [{days:[0,0]},{days:[-1]},{days:[7]},{days:['0']},{event:'bad'},{style:'<script>'}]){
   assert.equal((await post(guest,{...gift,...invalid})).status,400)
 }
 assert.equal((await post(guest,gift,{origin:'https://example.invalid'})).status,403)
 assert.equal((await post(guest,gift,{method:'GET'})).status,405)
 assert.equal((await post(guest,gift,{type:'text/plain'})).status,405)
 assert.equal((await post(guest,gift,{raw:JSON.stringify({...gift,device:guest.device,padding:'x'.repeat(5000)})})).status,400)
 const accepted=await post(guest,gift)
 assert.equal(accepted.ledger.entries.length,1)
 assert.equal((await post(session(),gift)).status,409)
 const abusive=session()
 const observed=await Promise.all(Array.from({length:121},()=>post(abusive,{room,op:'load'})))
 assert.ok(observed.some(x=>x.status===429))
 assert.equal((await post(abusive,{room,op:'load'})).status,429)
})
test('care updates preserve actual note history, use valid photos and keep at most 12 entries',async()=>{
 const {owner,room}=await fresh(),foreign=session()
 assert.equal((await post(foreign,{room,rev:0,op:'update',pet:'kiko',note:'Intruder',closed:false})).status,403)
 const bad={room,rev:0,op:'update',pet:'kiko',note:'New note',closed:false,pic:13}
 assert.equal((await post(owner,bad)).status,400)
 const updated=await post(owner,{...bad,pic:8})
 assert.equal(updated.pets[0].updates[0].when,null);assert.equal(updated.pets[0].updates[0].pic,0);assert.equal(updated.pets[0].pic,8)
 let rev=1
 for(let i=0;i<15;i++)assert.equal((await post(owner,{...bad,pic:8,rev:rev++,note:'Demo note '+i})).status,200)
 const read=await post(owner,{room,op:'load'})
 assert.equal(read.pets[0].updates.length,12);assert.equal(read.pets[0].updates.at(-1).note,'Demo note 14')
 assert.ok(read.pets[0].updates.every(u=>Number.isSafeInteger(u.when)))
})
