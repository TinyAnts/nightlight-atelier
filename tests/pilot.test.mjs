import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DB} from '../dev.mjs'
import worker from '../worker.mjs'
import {validPilot,summaryPilot} from '../pilot.mjs'
const id=()=>crypto.randomUUID().replaceAll('-','')
const fixture={role:'shelter',region:'malaysia',add:'done',duplicate:'done',model:'help',gift:'done',portrait:'skipped',ledger:'done',fee:'1840',fit:4,prep:'5to15',barrier:'time'}
const post=async data=>{const r=await worker.fetch(new Request('https://pet.aivet.work/api/pilot',{method:'POST',headers:{'content-type':'application/json','CF-Connecting-IP':'198.51.100.99'},body:JSON.stringify(data)}),{DB});return {status:r.status,...await r.json()}}
test('professional pilot is empty, consented, isolated and idempotent',async()=>{
 const participant=id()
 assert.equal((await post({op:'summary'})).n,0)
 assert.equal((await post({op:'submit',id:participant,consent:false,answers:fixture})).status,400)
 assert.equal((await post({op:'submit',id:participant,consent:true,answers:{...fixture,name:'private'}})).status,400)
 assert.equal((await post({op:'submit',id:participant,consent:true,answers:fixture})).accepted,true)
 assert.equal((await post({op:'submit',id:participant,consent:true,answers:{...fixture,fit:1}})).alreadySubmitted,true)
 const summary=await post({op:'summary'});assert.equal(summary.n,1);assert.equal(summary.summary,null)
 assert.equal((await post({op:'withdraw',id:participant})).withdrawn,true)
 assert.equal((await post({op:'summary'})).n,0)
})
test('pilot aggregate is thresholded and validates fixed responses',()=>{
 assert.equal(validPilot(fixture),true);assert.equal(validPilot({...fixture,fit:6}),false)
 const summary=summaryPilot(Array.from({length:5},()=>({answers:JSON.stringify(fixture)})))
 assert.equal(summary.n,5);assert.equal(summary.summary.independent.add,5);assert.equal(summary.summary.meanFit,4)
})
