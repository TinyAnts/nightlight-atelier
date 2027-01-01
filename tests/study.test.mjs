import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {studyAPI,validateAnswers,summarizeStudy} from '../study.mjs'
function database(){
 const sql=new DatabaseSync(':memory:')
 return {prepare(txt){let args=[];const stmt=()=>sql.prepare(txt);return {bind(...values){args=values;return this},first(){return stmt().get(...args)},run(){return stmt().run(...args)},all(){return {results:stmt().all(...args)}}}},async batch(statements){sql.exec('BEGIN');try{const result=statements.map(x=>x.run());sql.exec('COMMIT');return result}catch(err){sql.exec('ROLLBACK');throw err}}}
}
const uid=()=>crypto.randomUUID().replaceAll('-','')
const valid={amount:20,trust:4,calendar:'done',receipt:'help',portrait:'skipped',fee:'1840',simulation:'yes',format:'digital',pet:'prefer_not',region:'prefer_not'}
async function post(db,payload,headers={}){
 const r=await studyAPI(new Request('https://pet.example/api/study',{method:'POST',headers:{'content-type':'application/json','CF-Connecting-IP':'192.0.2.1',...headers},body:JSON.stringify(payload)}),db)
 return {status:r.status,...await r.json()}
}
test('consent and assignment are persistent; zero live data in a new database',async()=>{
 const db=database(),id=uid()
 assert.equal((await post(db,{op:'summary'})).completed,0)
 assert.equal((await post(db,{op:'start',id,consent:false})).status,400)
 const start=await post(db,{op:'start',id,consent:true})
 assert.ok(['portrait','care'].includes(start.arm))
 assert.equal((await post(db,{op:'start',id,consent:true})).arm,start.arm)
 const empty=await post(db,{op:'summary'})
 assert.equal(empty.enrolled,1);assert.equal(empty.completed,0)
 assert.ok(empty.arms.every(x=>x.summary===null))
})
test('submit requires consent, validates strict fields and cannot overwrite a completed response',async()=>{
 const db=database(),id=uid()
 assert.equal((await post(db,{op:'submit',id,answers:valid})).status,409)
 await post(db,{op:'start',id,consent:true})
 for(const bad of [{...valid,amount:-5},{...valid,trust:6},{...valid,amount:'20'},{...valid,comment:'private'},{...valid,region:'Wrocław'},{...valid,fee:undefined}]){
   assert.equal((await post(db,{op:'submit',id,answers:bad})).status,400)
 }
 const results=await Promise.all([post(db,{op:'submit',id,answers:valid}),post(db,{op:'submit',id,answers:{...valid,amount:0}})])
 assert.ok(results.every(x=>x.accepted));assert.equal(results.filter(x=>x.alreadySubmitted).length,1)
 assert.equal((await post(db,{op:'summary'})).completed,1)
 assert.equal((await post(db,{op:'start',id,consent:true})).completed,true)
 const w=await post(db,{op:'withdraw',id})
 assert.equal(w.withdrawn,true);assert.equal((await post(db,{op:'summary'})).completed,0)
})
test('malformed or cross-origin requests cannot mutate data',async()=>{
 const db=database()
 assert.equal((await post(db,{op:'start',id:uid(),consent:true},{Origin:'https://example.net'})).status,403)
 assert.equal((await post(db,{op:'start',id:'invalid',consent:true})).status,400)
 assert.equal((await post(db,{op:'summary',extra:2})).status,400)
 assert.equal((await post(db,{op:'summary'})).completed,0)
})
test('aggregate summary uses only valid completions and hides small group metrics',()=>{
 const rows=Array.from({length:5},()=>({arm:'care',completed:1,answers:JSON.stringify({...valid,amount:5})}))
 rows.push(...Array.from({length:5},()=>({arm:'portrait',completed:1,answers:JSON.stringify(valid)})))
 rows.push({arm:'portrait',completed:null,answers:null},{arm:'portrait',completed:1,answers:'{}'})
 const d=summarizeStudy(rows)
 assert.equal(d.completed,10);assert.equal(d.enrolled,12)
 assert.equal(d.arms[0].summary.meanIntentRM,5);assert.equal(d.arms[1].summary.meanIntentRM,20)
 assert.equal(d.contrast.intentDifferenceRM,15)
 assert.equal(summarizeStudy(rows.slice(0,4)).arms[0].summary,null)
 assert.equal(validateAnswers({...valid,amount:40}),false)
})
test('request quota is enforced without returning network-identifying data',async()=>{
 const db=database()
 let r
 for(let i=0;i<121;i++)r=await post(db,{op:'summary'})
 assert.equal(r.status,429)
 assert.deepEqual(Object.keys(r).sort(),['error','status'])
})
