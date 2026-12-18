// Local, sequential simulation with no external network requests or real users.
import {DB} from '../../dev.mjs'
import worker from '../../worker.mjs'
import {predict,seeds} from '../../web/shared.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const model=JSON.parse(readFileSync('web/spotlight.json'))
const profile=(age)=>{const p=predict(model,[1,age,1,2,1]);return [(p*100).toFixed(1),1+seeds.filter(x=>predict(model,x.fields)>p).length]}
assert.deepEqual(profile(2),['38.3',8]);assert.deepEqual(profile(36),['68.1',3])
const id=i=>i.toString(16).padStart(32,'0')
const sizes=[],times=[]
async function request(i,data){
 const start=performance.now()
 const res=await worker.fetch(new Request('https://demo.invalid/api/studio',{method:'POST',headers:{'content-type':'application/json','CF-Connecting-IP':'test-client-'+i},body:JSON.stringify({device:id(i),...data})}),{DB})
 const body=await res.text()
 times.push(performance.now()-start)
 sizes.push(Buffer.byteLength(body))
 assert.equal(res.status,200,body)
 return JSON.parse(body)
}
let gross=0,net=0,match=0,nights=0
for(let wk=0;wk<4;wk++){
 const i=wk*250+1
 const {room}=await request(i,{op:'load'})
 let state=await request(i,{op:'cap',cap:2500,rev:0,room})
 for(let j=1;j<250;j++){
  const visitor=await request(i+j,{op:'load',room})
  assert.equal(visitor.receipts.length,0)
  if(j>5)continue
  const p=visitor.pets.filter(x=>7-x.days.length>=4)[0]
  const days=[0,1,2,3,4,5,6].filter(d=>!p.days.includes(d)).slice(0,4)
  state=await request(i+j,{op:'give',room,pet:p.id,days,rev:visitor.rev,event:id(2000+i+j),style:'hearth'})
  assert.equal(state.receipts.length,1)
  nights+=days.length
 }
 assert.equal(state.remaining,0)
 gross+=state.totals.gross;net+=state.totals.net;match+=state.totals.match
}
assert.deepEqual([gross,net,match,nights],[40000,36800,10000,80])
const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1]
console.log({actors:1000,requests:sizes.length,bytes:sizes.reduce((a,b)=>a+b),p95Bytes:p95(sizes),localP95ms:p95(times).toFixed(2),nights,gross: gross/100,net:net/100,match:match/100,total: (net+match)/100})
