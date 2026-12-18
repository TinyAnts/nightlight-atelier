import {test,beforeEach} from 'node:test'
import assert from 'node:assert/strict'
import {DB} from '../dev.mjs'
import worker from '../worker.mjs'
import {predict} from '../web/shared.mjs'
import {readFileSync} from 'node:fs'
const model=JSON.parse(readFileSync('web/spotlight.json'))
test('all 672 combinations and exact Kaggle parity',()=>{
 let values=[]
 for(let sp of [1,2])for(let age of [...model.bounds,121])for(let sex of [1,2])for(let size of [1,2,3,4])for(let fur of [1,2,3])values.push(predict(model,[sp,age,sex,size,fur]))
 assert.equal(values.length,672);assert.ok(values.every(x=>x>=0&&x<=1))
 assert.deepEqual([0,17,321,410,671].map(i=>Math.round(values[i]*65535)),[26762,17217,35593,20833,26968])
 assert.throws(()=>predict(model,[1,-1,2,1,1]))
})
const id=()=>crypto.randomUUID().replaceAll('-',''),device=id()
let network=0
beforeEach(()=>{network++})
async function post(data,cookie=''){
 const r=await worker.fetch(new Request('https://pet.aivet.work/api/studio',{method:'POST',headers:{'CF-Connecting-IP':'192.0.2.'+network,'content-type':'application/json',cookie},body:JSON.stringify({device,...data})}),{DB})
 const body=await r.json()
 return {...body,status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0]}
}
test('idempotent sponsor, shared conflict and capped matching',async()=>{
 const {room}=await post({op:'load'})
 const a={op:'give',room,pet:'kiko',rev:0,event:id(),days:[3,4,5,6],style:'hearth'}
 const paid=await post(a)
 assert.equal(paid.receipts[0].net,1840);assert.equal(paid.receipts[0].finish,true)
 assert.equal((await post(a)).rev,1)
 assert.equal((await post({...a,event:id()})).status,409)
 assert.equal((await post({...a,rev:1,event:id()})).status,409)
 const friend=id(),view=await post({room,device:friend,op:'load'})
 assert.equal(view.admin,false);assert.equal(view.receipts.length,0)
 assert.equal((await post({room,device:friend,op:'update',pet:'kiko',note:'no',rev:1})).status,403)
 const p=await post({...a,rev:1,event:id(),days:[0,1,2,3,4,5,6],pet:'pip'})
 assert.equal(p.totals.gross,5500)
 let rev=2
 for(let i=0;i<3;i++){
 const b=await post({op:'add',room,rev:rev++,fields:[1,6,1,2,1],name:'Luna',note:'fixture'})
 const c=await post({...a,rev:rev++,event:id(),days:[0,1,2,3,4,5,6],pet:b.pets.at(-1).id})
 if(i===2)assert.equal(c.totals.match,10000)
 }
})
test('key sign-in, sign-out, session recovery',async()=>{
 const {code,cookie}=await post({op:'register'})
 const acc=await post({op:'load'},cookie)
 assert.equal(acc.member,true)
 await post({op:'logout'},cookie)
 assert.equal((await post({op:'load'},cookie)).member,false)
 const relog=await post({op:'enter',code})
 assert.equal((await post({op:'load'},relog.cookie)).room,acc.room)
})
test('invited sponsor, shelter and supporter use separate permissions on the same ledger',async()=>{
 const shelter=(await post({op:'register',role:'rescue'})).cookie
 const {room,admin,pets}=await post({op:'load'},shelter)
 assert.equal(pets.length,8);assert.ok(admin)
 const sponsorKey=await post({op:'invite',room},shelter)
 assert.equal(sponsorKey.code.length,64)
 assert.equal((await post({op:'invite',room},shelter)).status,409)
 const sponsor=(await post({op:'enter',code:sponsorKey.code})).cookie
 const link=await post({op:'load'},sponsor)
 assert.equal(link.room,room);assert.equal(link.admin,false);assert.ok(link.budget)
 const cfg={op:'cap',cap:900,rev:0,room}
 const buyer=(await post({op:'register',role:'supporter'})).cookie
 for(const c of [shelter,buyer,''])assert.equal((await post(cfg,c)).status,403)
 assert.equal((await post(cfg,sponsor)).remaining,900)
 const change={op:'update',pet:'fig',note:'Adopted',closed:true,room,rev:1}
 for(const c of [buyer,sponsor,''])assert.equal((await post(change,c)).status,403)
 assert.equal((await post(change,shelter)).rev,2)
 const gift={op:'give',pet:'kiko',rev:2,room,event:id(),style:'silk',days:[3,4,5,6]}
 const r=await post(gift,buyer)
 assert.equal(r.visits[0].room,room)
 assert.equal(r.receipts.length,1);assert.equal(r.totals.match,900)
 assert.equal(r.byPet[0].net,1840);assert.equal(r.remaining,0)
 const after=await post({op:'load'},sponsor)
 assert.equal(after.receipts.length,0);assert.equal(after.totals.match,900)
 assert.equal((await post({...cfg,cap:800,rev:3},sponsor)).status,400)
 assert.equal((await post({...cfg,cap:1100,rev:3},sponsor)).remaining,200)
 assert.equal((await post({...gift,role:'sponsor',op:'cap',cap:8000,rev:4},buyer)).status,403)
 assert.equal((await post({op:'register',role:'admin'})).status,400)
})
test('public gallery has 12 distinct images and no voting endpoints',async()=>{
 const {galleryKeys,catalogue,collection}=await import('../web/shared.mjs')
 assert.equal(galleryKeys.length,12)
 assert.equal(new Set(galleryKeys.map(k=>catalogue[k][0])).size,12)
 for(const k of galleryKeys){
  assert.ok(collection[k]);assert.ok(['Dog','Cat','Both'].includes(catalogue[k][1]))
  assert.ok(readFileSync('web/assets/'+k+'-sm.webp').length>5000)
 }
 assert.equal((await post({op:'vote',pick:'noir'})).status,400)
})
test('a removed pet stops accepting gifts, keeps prior receipts and can be restored by its rescuer',async()=>{
 const shelter=(await post({op:'register',role:'rescue'})).cookie
 const {room}=await post({op:'load'},shelter)
 const visitor=(await post({op:'register',role:'supporter'})).cookie
 const add={op:'add',room,fields:[2,12,2,2,1],name:'Luna',note:'Foster update',pic:13,rev:0}
 assert.equal((await post(add,visitor)).status,403)
 for(const pic of [8,-1,'13',Number.MAX_SAFE_INTEGER])assert.equal((await post({...add,pic},shelter)).status,400)
 const saved=await post(add,shelter), pet=saved.pets.at(-1).id
 assert.equal(saved.pets.at(-1).pic,13)
 const gift={op:'give',pet,room,rev:1,days:[0],style:'window',event:id()}
 const first=await post(gift,visitor)
 assert.equal(first.receipts[0].net,385)
 const archive={op:'archive',pet,room,rev:2}
 assert.equal((await post(archive,visitor)).status,403)
 assert.equal((await post(archive,shelter)).pets.at(-1).archived,true)
 assert.equal((await post({...gift,rev:3,event:id(),days:[1]},visitor)).status,400)
 const read=await post({op:'load',room},visitor)
 assert.deepEqual(read.receipts,first.receipts)
 assert.equal(read.totals.match,500)
 const restore={...archive,op:'restore',rev:3}
 assert.equal((await post(restore,visitor)).status,403)
 assert.equal((await post(restore,shelter)).pets.at(-1).archived,false)
 const change={op:'update',room,rev:4,pet,note:'Home',closed:true}
 assert.equal((await post({...change,closed:'false'},shelter)).status,400)
 assert.equal((await post(change,shelter)).pets.at(-1).closed,true)
 assert.equal((await post({...gift,event:id(),rev:5,days:[1]},visitor)).status,400)
 await post({...change,closed:false,rev:5},shelter)
 assert.equal((await post({...gift,event:id(),rev:6,days:[1]},visitor)).receipts.length,2)
 const next=await post({op:'new'},shelter)
 assert.ok(next.weeks.some(x=>x.room===room))
 assert.equal((await post({op:'load'},visitor)).visits[0].room,room)
})
test('revoking a sponsor prevents edits from existing sessions and permits a replacement',async()=>{
 const rescue=(await post({op:'register',role:'rescue'})).cookie
 const {room}=await post({op:'load'},rescue)
 const invite={op:'invite',room}
 const sponsor=(await post({op:'enter',code:(await post(invite,rescue)).code})).cookie
 const revoke={op:'revoke',room}
 assert.equal((await post(revoke,sponsor)).status,403)
 assert.ok((await post(revoke,rescue)).ok)
 assert.equal((await post({op:'cap',room,rev:0,cap:400},sponsor)).status,403)
 assert.equal((await post({op:'load',room},sponsor)).budget,false)
 const next=(await post({op:'enter',code:(await post(invite,rescue)).code})).cookie
 assert.equal((await post({op:'cap',room,rev:0,cap:400},next)).remaining,400)
})
test('prepared images stay tied to the correct rescue and species',async()=>{
 const {pairedURL,photoChoices}=await import('../web/shared.mjs')
 assert.equal(pairedURL(12),'/assets/noir.webp')
 assert.equal(pairedURL(8),'/assets/dune.webp')
 assert.ok(!photoChoices(2).includes(8))
 assert.equal(pairedURL(10),null)
 for(const i of [...photoChoices(1),...photoChoices(2)])if(pairedURL(i))assert.ok(readFileSync('web'+pairedURL(i)).length>1024)
})
