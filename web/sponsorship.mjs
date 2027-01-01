import {collection,galleryKeys,pairedArt,sen} from './shared.mjs?v=gallery10'

const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const rm=x=>'RM'+(Number(x||0)/100).toFixed(2)
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const uuid=()=>crypto.randomUUID().replaceAll('-','')
const active=p=>p&&!p.closed&&!p.archived
const available=p=>weekdays.map((_,i)=>i).filter(i=>!p.days.includes(i))
const button=(op,label,cls='outline small')=>'<button type="button" class="'+cls+'" data-do="'+esc(op)+'">'+esc(label)+'</button>'
const defaultStyle=p=>pairedArt[p?.pic]||'hearth'
const monthLabel=n=>rm(sen(n).gross)+' / simulated month'
export const sponsorshipLink=(pet)=>'<a class="text" href="#plans'+(typeof pet==='string'?'/'+encodeURIComponent(pet):'')+'">Monthly care &amp; public ledger</a>'

function newPlan(s,pet){
 const list=s.pets.filter(active)
 const selected=list.find(p=>p.id===pet)||list[0]
 if(!selected)return '<div class="paper"><p>No rescue is currently accepting sponsorship. Check back after the next update.</p></div>'
 return '<form id="plan-create" class="stack paper"><h3>Make care a monthly habit</h3>'+
 '<p>Choose a monthly care pledge. The first contribution happens only when you confirm a simulated month below.</p>'+
 '<input type="hidden" name="event" value="'+uuid()+'">'+
 '<label>Rescue<select name="pet" required>'+list.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected.id?'selected':'')+'>'+esc(p.name)+' · '+available(p).length+' open nights</option>').join('')+'</select></label>'+
 '<label>Monthly amount<select name="nights" required>'+[1,2,3,4,5,6,7].map(n=>'<option value="'+n+'" '+(n===4?'selected':'')+'>'+rm(n*500)+' · '+n+' night'+(n===1?'':'s')+'</option>').join('')+'</select></label>'+
 '<label>Portrait style<select name="style" required>'+galleryKeys.map(k=>'<option value="'+esc(k)+'" '+(k===defaultStyle(selected)?'selected':'')+'>'+esc(collection[k][0])+'</option>').join('')+'</select></label>'+
 '<label><input type="checkbox" name="rollover"> Offer to transfer my pledge to another rescue if this pet is adopted or removed.</label>'+
 '<small>Transfers still require your explicit confirmation. No payment details, billing or automatic renewal.</small><button class="pill" type="submit">Create monthly demo plan</button></form>'
}
function planCard(s,plan){
 const original=s.pets.find(p=>p.id===plan.pet)
 const transfer=!active(original)&&plan.rollover
 const targets=plan.active?(active(original)?[original]:transfer?s.pets.filter(active):[]).filter(p=>available(p).length>=plan.nights):[]
 const a=sen(plan.nights),match=Math.min(a.gross,s.remaining)
 return '<article class="paper stack"><div class="between"><div><h3>'+esc(original?.name||'Rescue')+'</h3><small>'+esc(monthLabel(plan.nights))+' · '+plan.cycle+' cycle'+(plan.cycle===1?'':'s')+' simulated</small></div><b>'+esc(plan.active?'Active demo':'Stopped')+'</b></div>'+
 '<small>'+esc(plan.rollover?'Rollover offered with consent':'Keep pledge with this rescue')+'</small>'+
 (plan.active?(targets.length?
 '<form class="stack" id="plan-run-'+esc(plan.id)+'"><input type="hidden" name="plan" value="'+esc(plan.id)+'"><input type="hidden" name="event" value="'+uuid()+'"><input type="hidden" name="cycle" value="'+(plan.cycle+1)+'">'+
 (transfer?'<p>'+esc(original?.name||'The original rescue')+' is no longer accepting gifts. Choose another rescue, or keep the plan paused.</p>':'')+
 '<label>Apply this cycle to<select name="pet" required>'+targets.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+available(p).slice(0,plan.nights).map(d=>weekdays[d]).join(', ')+'</option>').join('')+'</select></label>'+
 '<div class="total"><span>Gift</span><strong>'+rm(a.gross)+'</strong></div><div class="total"><span>Illustrative fee</span><span>−'+rm(a.fees)+'</span></div><div class="total"><span>Care fund</span><span>'+rm(a.net)+'</span></div><div class="total"><span>Separate match</span><span>+'+rm(match)+'</span></div>'+
 '<label><input type="checkbox" name="confirm" required> '+(transfer?'I approve moving this pledge to the selected rescue and running one simulated month.':'I approve running one simulated month in this demo week.')+'</label><button class="pill" type="submit">'+(transfer?'Confirm rollover &amp; simulate':'Simulate next month')+'</button></form>':
 '<p class="fine">'+(active(original)?'This demo week does not have enough open nights for this pledge. Leave it paused or stop it.':'This pet is unavailable. '+(plan.rollover?'No alternative has enough open nights.':'Rollover is disabled, so the pledge stays paused.'))+'</p>')+
 button('plan-cancel:'+plan.id,'Stop monthly plan','text'):'<small>Past simulated gifts remain in the care ledger.</small>')+'</article>'
}
// A consistency check, not an independently authenticated payout audit.
export function reconcileLedger(l){
 const sums={gross:0,fees:0,net:0,match:0,nights:0}
 if(!Array.isArray(l?.entries))return false
 for(const [i,e] of l.entries.entries()){
  if(e.number!==i+1||!Number.isInteger(e.nights)||e.nights<1||e.nights>7)return false
  const expected=sen(e.nights)
  if(e.gross!==expected.gross||e.fees!==expected.fees||e.net!==expected.net||!Number.isInteger(e.match)||e.match<0||e.match>e.gross)return false
  for(const key of Object.keys(sums))sums[key]+=e[key]
 }
 return Object.keys(sums).every(k=>sums[k]===l[k])&&l.care===sums.net+sums.match&&Number.isInteger(l.remaining)&&l.remaining>=0
}
export function renderPublicLedger(s){
 const l=s.ledger||{gross:0,fees:0,net:0,match:0,care:0,nights:0,remaining:s.remaining||0,entries:[]}
 const card=(label,x,format=rm)=>'<div class="total"><span>'+label+'</span><b>'+format(x)+'</b></div>'
 const items=[...l.entries].reverse()
 const entry=e=>'<article class="paper stack"><div class="between"><b>'+esc(s.pets.find(p=>p.id===e.pet)?.name||'Rescue')+'</b><small>#'+esc(e.number)+' · '+esc(e.day)+'</small></div>'+
 '<small>'+e.nights+' night'+(e.nights===1?'':'s')+' · '+(e.kind==='monthly'?'Monthly demo':'Single gift')+'</small>'+
 card('Gift',e.gross)+card('Estimated fee',e.fees,x=>'−'+rm(x))+card('Net care',e.net)+card('Separate match',e.match,x=>'+'+rm(x))+'</article>'
 return '<section id="public-ledger" class="stack"><div class="between"><div><div class="kicker">Open care fund</div><h2>Where every ringgit goes</h2></div>'+button('plan-share','Copy public ledger link')+'</div>'+
 '<div class="paper stack">'+card('Simulated gifts',l.gross)+card('Estimated fees',l.fees)+card('Net gifts',l.net)+card('Separate matching',l.match)+card('Total allocated to care',l.care)+card('Nights sponsored',l.nights,String)+card('Remaining match budget',l.remaining)+'</div><div class="paper"><b>'+(reconcileLedger(l)?'Ledger totals reconcile':'Ledger totals need review')+'</b><small> Checks each gift, fee and match against the totals. This is not proof of a real transfer or verified shelter identity.</small></div><small>Only this shared simulation is shown. Prefilled nights are excluded. Entries contain no donor accounts, receipt keys or personal details. Nothing has been charged or transferred.</small>'+
 (items.length?'<div class="stack">'+items.slice(0,12).map(entry).join('')+'</div>'+(items.length>12?'<details><summary>Earlier simulated gifts ('+(items.length-12)+')</summary><div class="stack">'+items.slice(12).map(entry).join('')+'</div></details>':''):'<div class="paper"><p>No simulated gifts yet. A receipt appears once someone confirms a gift.</p></div>')+'</section>'
}
export function sponsorship(s){
 const selected=decodeURIComponent(location.hash.split('/')[1]||'')
 return '<section class="page stack"><div class="panelNav"><a href="#history">My studio</a><a href="#rescue">Meet the rescues</a><a href="#sponsor">Match budget</a></div>'+
 '<div><div class="kicker">Monthly sponsorship · Simulation</div><h2>A little care, every month</h2><p>Set an amount and try one month at a time. This demo applies your gift to available nights in this shared week. No future billing is scheduled and no week resets automatically.</p></div>'+
 '<div class="work"><div class="stack">'+newPlan(s,selected)+'</div><div class="stack"><h3>Your monthly plans</h3>'+((s.plans||[]).length?s.plans.map(p=>planCard(s,p)).join(''):'<div class="paper"><p>No plans yet. Try a monthly pledge for a rescue you care about.</p></div>')+'</div></div>'+renderPublicLedger(s)+'</section>'
}
export async function sponsorshipAction(op,value,ctx){
 if(op==='plan-share'){
   const url=new URL(location.pathname,location.origin)
   url.searchParams.set('week',ctx.state.room)
   url.hash='plans'
   try{await navigator.clipboard.writeText(url.href);ctx.say('Public ledger link copied.')}catch{ctx.dialog('Public ledger link','<textarea readonly>'+esc(url.href)+'</textarea><p>Anyone with this link can see the simulated care totals.</p>')}
 }else if(op==='plan-cancel'){
   ctx.dialog('Stop this monthly plan?','<p>Existing gifts stay in the shared care fund. There are no scheduled charges.</p>'+button('plan-stop:'+value,'Stop plan','pill')+button('close','Keep plan','text'))
 }else if(op==='plan-stop'){
   ctx.adopt(await ctx.call('plan_cancel',{plan:value}));ctx.draw(false);ctx.say('Monthly plan stopped.')
 }
}
export async function sponsorshipSubmit(form,d,ctx){
 if(form.id==='plan-create'){
   const result=await ctx.call('plan_create',{event:d.event,pet:d.pet,nights:Number(d.nights),style:d.style,rollover:d.rollover==='on'})
   ctx.adopt(result);ctx.draw(false);ctx.say('Demo monthly plan created.')
 }else if(form.id.startsWith('plan-run-')){
   const plan=ctx.state.plans.find(p=>p.id===d.plan)
   const target=ctx.state.pets.find(p=>p.id===d.pet)
   if(!plan||!active(target)||d.confirm!=='on')throw Error('Choose a rescue and confirm the simulated month.')
   const days=available(target).slice(0,plan.nights)
   if(days.length!==plan.nights)throw Error('The selected rescue does not have enough open nights.')
   const result=await ctx.call('plan_run',{plan:d.plan,event:d.event,cycle:Number(d.cycle),pet:d.pet,days,confirm:true,rollover:d.pet!==plan.pet})
   ctx.adopt(result);ctx.go('thanks/'+d.event)
 }
}
