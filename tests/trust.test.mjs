import {test} from 'node:test'
import assert from 'node:assert/strict'
import {edit,publicLedger} from '../worker.mjs'
import {seeds,duplicatePhoto} from '../web/shared.mjs'
import {reconcileLedger} from '../web/sponsorship.mjs'
import {hamming,audit} from '../studio/photo-audit.mjs'
const make=()=>({pets:seeds.map(x=>({...x,days:[],closed:false})),receipts:[],remaining:10000})
const add={op:'add',fields:[1,6,1,2,1],name:'Luna',note:'Demo',pic:8}
test('duplicate catalogue photos cannot be attached to two active animals, even through the API',()=>{
 const s=edit(make(),add,true,'owner')
 assert.equal(duplicatePhoto(s.pets,8),true)
 assert.throws(()=>edit(s,{...add,name:'Other'},true,'owner'),/already belongs/)
 assert.throws(()=>edit(s,{op:'update',pet:'kiko',pic:8,closed:false,note:'Changed'},true,'owner'),/already belongs/)
 const archived=edit(s,{op:'archive',pet:s.pets.at(-1).id},true,'owner')
 const reused=edit(archived,add,true,'owner')
 assert.throws(()=>edit(reused,{op:'restore',pet:s.pets.at(-1).id},true,'owner'),/assigned/)
})
test('public ledger reconciliation detects altered totals or line items but does not assert payout',()=>{
 const s=edit(make(),{op:'give',pet:'kiko',days:[0,1],style:'hearth',event:'a'.repeat(32)},false,'donor')
 const l=publicLedger(s)
 assert.equal(reconcileLedger(l),true)
 assert.equal(reconcileLedger({...l,care:l.care+1}),false)
 assert.equal(reconcileLedger({...l,entries:[{...l.entries[0],fees:0}]}),false)
 assert.equal(reconcileLedger({...l,entries:[{...l.entries[0],match:-1}]}),false)
})
test('image review detects exact and nearby 64-bit fingerprints',()=>{
 assert.equal(hamming('0000000000000000','ffffffffffffffff'),64)
 const a={sha256:'a',dhash:'0000000000000000'}
 assert.deepEqual(audit(a,[{id:'one',...a},{id:'two',sha256:'b',dhash:'000000000000000f'},{id:'far',sha256:'c',dhash:'ffffffffffffffff'}]).map(x=>x.id),['one','two'])
})
