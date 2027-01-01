import {test} from 'node:test'
import assert from 'node:assert/strict'
import {journeyState,renderJourney,renderGiftPanel,certificateDetails,artworkSource} from '../web/journey.mjs'
const pet={id:'kiko',name:'Kiko',note:'Latest note',pic:0,days:[0,1,1,2],closed:false}
const r={id:'1234567890abcdef',pet:'kiko',name:'Kiko',days:[3,4],gross:1000,fees:130,net:870,match:1000}
const photo=()=>'<div class="photo"></div>'
test('timeline reflects only actual demo state and personal receipts',()=>{
 const j=journeyState(pet,{receipts:[r,{...r,pet:'miso'}]});assert.equal(j.covered,3);assert.equal(j.personalNights,2);assert.equal(j.personalNet+j.personalMatch,1870);assert.equal(j.updates[0].when,null);assert.equal(j.updates[0].note,pet.note)
 assert.doesNotMatch(renderJourney(pet,{receipts:[]},photo),/Your part/);assert.match(renderJourney(pet,{receipts:[r]},photo),/RM18\.70/)
})
test('rendered history is chronological and cannot insert operator html',()=>{
 const updated={...pet,name:'<img onerror=alert(1)>',closed:true,updates:[{when:null,note:'Old note',closed:false,pic:0},{when:1700000000000,note:'<script>bad</script>',closed:true,pic:8}]};const h=renderJourney(updated,{receipts:[]},photo);assert.ok(h.indexOf('&lt;script&gt;bad')<h.indexOf('Old note'));assert.doesNotMatch(h,/<script>|<img onerror=/);assert.match(h,/Adopted in this demo/)
})
test('dedication remains bounded and card uses only actual receipt totals',()=>{
 const d=certificateDetails(r,{recipient:'x'.repeat(100),message:'y'.repeat(200)});assert.equal(d.nights,2);assert.equal(d.gift,'RM10.00');assert.equal(d.care,'RM18.70');assert.equal(d.reference,'12345678');assert.equal(d.recipient.length,44);assert.equal(d.message.length,100);assert.throws(()=>certificateDetails(null));assert.match(renderGiftPanel(r,pet,photo),/Demo sponsorship keepsake/);assert.match(renderGiftPanel(r,pet,photo),/No tax value/)
})
test('certificate portrait uses published pairs or the correct 2x2 sprite tile',()=>{
 assert.deepEqual(artworkSource(0),{url:'/assets/hearth.webp',sheet:false});assert.deepEqual(artworkSource(3),{url:'/assets/paint.webp',sheet:true,col:1,row:1});assert.deepEqual(artworkSource(7),{url:'/assets/salon.webp',sheet:true,col:1,row:1});assert.deepEqual(artworkSource(10),{url:'/assets/pups.webp',sheet:true,col:0,row:1});assert.equal(artworkSource(-1),null);assert.equal(artworkSource('0'),null)
})
