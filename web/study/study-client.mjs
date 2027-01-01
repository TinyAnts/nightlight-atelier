const stage=document.getElementById('stage')
const status=document.getElementById('status')
const withdraw=document.getElementById('withdraw')
const keyName='nightlight-study-v1'
let participant=null,arm=null,answers={}
try{participant=localStorage.getItem(keyName)}catch{}
const original=stage.innerHTML
let inFlight=false
const setStatus=t=>status.textContent=t
const navigate=html=>{stage.innerHTML=html;stage.focus();window.scrollTo(0,0)}
function id(){
  if(!participant){
    participant=crypto.randomUUID().replaceAll('-','')
    localStorage.setItem(keyName,participant)
  }
  return participant
}
const api=async payload=>{
  let r
  try{r=await fetch('/api/study',{method:'POST',headers:{'content-type':'application/json'},cache:'no-store',credentials:'omit',body:JSON.stringify(payload)})}
  catch{throw Error('Could not connect. Your response has not been confirmed. Try again on this page.')}
  const data=await r.json().catch(()=>({}))
  if(!r.ok)throw Error(data.error||'The study could not save your request. Please try again.')
  return data
}
async function busy(button,fn){
 if(inFlight)return
 inFlight=true;if(button)button.disabled=true;setStatus('')
 try{await fn()}catch(err){setStatus(err.message||'Something went wrong. Please try again.')}
 finally{inFlight=false;if(button)button.disabled=false}
}
function radio(name,label,options,extra=''){
 return `<fieldset class="choice-group" ${extra}><legend>${label}</legend><div class="choices">${options.map(([value,title])=>`<label class="choice"><input required type="radio" name="${name}" value="${value}">${title}</label>`).join('')}</div></fieldset>`
}
function val(form,name){return new FormData(form).get(name)}
function connectWelcome(){
 document.getElementById('begin')?.addEventListener('click',e=>busy(e.currentTarget,async()=>{
  if(!document.getElementById('consent').checked)throw Error('Please read the information and tick the consent box to continue.')
  if(!window.crypto?.randomUUID)throw Error('Please open this study over a secure HTTPS connection.')
  try{id()}catch{throw Error('Please allow browser storage so you can submit and withdraw your response.')}
  const data=await api({op:'start',consent:true,id:participant})
  if(data.completed)return finished()
  arm=data.arm
  if(!['care','portrait'].includes(arm))throw Error('Could not assign a study version. Please try again.')
  withdraw.hidden=false
  scenario()
 }))
}
function scenario(){
 const reward=arm==='portrait'
 navigate(`<div class="progress">1 of 3 · One small decision</div>
 <div class="scenario">
  <div class="pattern">
   <div class="pictures ${reward?'has-portrait':''}"><div class="pet-photo" role="img" aria-label="Kiko, a fictional tricolor rescue dog"></div>${reward?'<div class="portrait-photo" role="img" aria-label="An illustrated portrait of Kiko"></div>':''}</div>
   <div class="picture-note">Fictional example · AI-generated imagery</div>
  </div>
  <div class="paper">
   <h2>Meet Kiko</h2><p>Kiko has four open nights this week. Each RM5 contributes toward his rescue's pooled care costs. Four nights total RM20.</p>
   <div class="days" aria-label="Monday through Wednesday already covered; Thursday through Sunday open">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=>`<div class="${i<3?'covered':''}">${day}<span>${i<3?'✓':'RM5'}</span></div>`).join('')}</div>
   <p>${reward?"Finish the week with a RM20 gift and you would also receive a digital painting of Kiko to keep.":'A gift would go toward the rescue care fund. You would see which nights it helped cover.'}</p>
   <form id="offer">
    ${radio('amount','If this were a real and trusted rescue campaign, what would you personally consider giving?',[[0,'Nothing'],[5,'RM5'],[10,'RM10'],[20,'RM20']])}
    ${radio('trust','How confident would you feel about this offer?',[[1,'1 · Not confident'],[2,'2'],[3,'3'],[4,'4'],[5,'5 · Very confident']])}
    <p class="hint">No charges are made, and you are welcome to choose nothing.</p>
    <button class="primary" type="submit">Continue</button>
   </form>
  </div>
 </div>`)
 document.getElementById('offer').addEventListener('submit',e=>{
   e.preventDefault();answers={amount:Number(val(e.target,'amount')),trust:Number(val(e.target,'trust'))};tasks()
 })
}
const taskChoices=[['done','Completed alone'],['help','Tried, needed help'],['skipped','Did not attempt']]
function task(name,title,instructions,href,action){
 return `<div class="task"><h3>${title}</h3><p>${instructions}</p><a href="${href}" target="_blank" rel="noopener">${action} ↗</a>${radio(name,'How did it go?',taskChoices)}</div>`
}
function tasks(){
 navigate(`<div class="standalone"><p class="progress">2 of 3 · Try the demo</p><h2>Explore at your pace.</h2><p>Each opens Nightlight in a new tab. Come back here after trying it. Use guest mode; no real details or payment are needed. It's fine to skip a task.</p>
 <form id="tasks">
  ${task('calendar','Find four open nights','Open Kiko’s page and select Thursday through Sunday in a fresh demo week. If the nights are taken, use Start a new week in the rescue lab.','/#care/kiko','Open Kiko’s calendar')}
  ${task('receipt','Find the simulated receipt','Try the RM20 simulated gift and find the receipt in the studio. If you have not completed the previous task, feel free to skip this one.','/#history','Open the studio')}
  ${task('portrait','Find Kiko’s painting','Look for the before-and-after photo and painting.','/#care/kiko','View Kiko')}
  <button class="primary" type="submit">Continue</button>
 </form></div>`)
 document.getElementById('tasks').addEventListener('submit',e=>{
   e.preventDefault();for(const name of ['calendar','receipt','portrait'])answers[name]=val(e.target,name);feedback()
 })
}
function feedback(){
 navigate(`<div class="standalone"><p class="progress">3 of 3 · What did you take away?</p><h2>One last look.</h2><form id="feedback">
 ${radio('fee','A RM20 gift has a RM1 fee plus 3%. How much goes toward care before sponsor matching?', [['1840','RM18.40'],['2000','RM20'],['3840','RM38.40'],['unsure','Not sure']])}
 ${radio('simulation','Does the competition demo process real donations?', [['no','Yes'],['yes','No, all gifts are simulated'],['unsure','Not sure']])}
 ${radio('format','Which of these keepsakes would you most like?', [['digital','Digital portrait'],['print','Printed portrait'],['framed','Framed portrait'],['none','None']])}
 ${radio('pet','Do you currently have a companion animal?', [['yes','Yes'],['no','No'],['prefer_not','Prefer not to say']])}
 ${radio('region','Are you currently in Malaysia?', [['malaysia','Yes'],['elsewhere','No'],['prefer_not','Prefer not to say']])}
 <button class="primary" type="submit">Send anonymous response</button>
 <p class="hint">Your response is a measure of hypothetical intention and self-reported task completion only. It will be combined with other responses.</p>
 </form></div>`)
 document.getElementById('feedback').addEventListener('submit',e=>{
  e.preventDefault();const form=e.target
  busy(form.querySelector('button'),async()=>{
   for(const name of ['fee','simulation','format','pet','region'])answers[name]=val(form,name)
   const result=await api({op:'submit',id:participant,answers})
   if(result.accepted)finished()
   else throw Error('Could not verify submission. Please try again.')
  })
 })
}
function finished(){
 withdraw.hidden=false
 navigate(`<div class="complete"><div class="stars" aria-hidden="true">✦</div><h2>Thank you.</h2><p>Your response is saved. Your feedback helps us understand what a supporter actually sees in the demo.</p><a class="primary" href="/">Return to Nightlight Atelier</a><p class="hint">You can withdraw this response from this browser using the link at the bottom of the page.</p></div>`)
}
function results(){
 if(inFlight)return
 navigate('<div class="standalone"><h2>Study results</h2><p>Loading actual submitted responses…</p></div>')
 busy(null,async()=>{
  const d=await api({op:'summary'})
  const fmt=(n,d=1)=>Number(n).toFixed(d)
  const percent=(n,total)=>total?fmt(n*100/total,0)+'%':'—'
  const card=a=>{
   const summary=a.summary,n=a.n
   const line=(label,value)=>`<div class="pair"><span>${label}</span><b>${value}</b></div>`
   const taskLine=(l,done,help,skipped)=>line(l,`${done} / ${help} / ${skipped}`)
   return `<section class="standalone"><h3>${a.arm==='portrait'?'Care + portrait':'Care calendar only'}</h3><p class="num">${Number(n)}</p><p>Completed responses · ${Number(a.enrolled)} enrolled</p>${summary?line('Positive gift intention',percent(summary.positiveIntent,n))+line('Mean intended gift','RM'+fmt(summary.meanIntentRM,2))+line('Mean trust',fmt(summary.meanTrust,2)+'/5')+line('Fee understood',percent(summary.understoodFees,n))+line('Simulation understood',percent(summary.understoodSimulation,n))+'<p class="hint">Task counts · alone / needed help / skipped</p>'+taskLine('Calendar',summary.calendarDone,summary.calendarHelp,summary.calendarSkipped)+taskLine('Receipt',summary.receiptDone,summary.receiptHelp,summary.receiptSkipped)+taskLine('Portrait',summary.portraitDone,summary.portraitHelp,summary.portraitSkipped)+line('Keepsake · digital / print / framed / none',`${summary.format.digital} / ${summary.format.print} / ${summary.format.framed} / ${summary.format.none}`):'<p class="hint">Group metrics withheld until at least 5 genuine responses have been submitted.</p>'}</section>`
  }
  navigate(`<h2 class="section-title">Study results</h2><p>${Number(d.completed)} completed · ${Number(d.enrolled)} enrolled</p><p>These are anonymous submitted responses, not payment events. Only complete records contribute to the group summaries.</p><div class="results">${d.arms.map(card).join('')}</div>${d.contrast?`<div class="standalone"><h3>Observed difference</h3><p class="num">${d.contrast.intentDifferenceRM>=0?'+':''}${fmt(d.contrast.intentDifferenceRM,2)} RM</p><p>Mean hypothetical gift, portrait offer minus care-only. This is exploratory; no causal claim about actual donations, significance or generalizability is made.</p></div>`:''}<p class="hint">Browser-based exclusion prevents repeat responses with the same key; it does not establish one response per human. The sample is voluntary, self-selected and may not represent Malaysian donors.</p><button class="quiet" id="refresh" type="button">Refresh results</button> · <a href="/study/index.html">Study overview</a>`)
  document.getElementById('refresh').addEventListener('click',results)
 })
}
function welcome(){
 stage.innerHTML=original;connectWelcome();withdraw.hidden=!participant
}
function route(){
 if(location.hash==='#results')results()
 else welcome()
}
withdraw.addEventListener('click',e=>busy(e.currentTarget,async()=>{
 if(!participant)return welcome()
 if(!confirm('Withdraw this anonymous study entry and remove its saved answers?'))return
 await api({op:'withdraw',id:participant})
 try{localStorage.removeItem(keyName)}catch{}
 participant=null;arm=null;answers={};welcome();setStatus('Your study response has been withdrawn.')
}))
window.addEventListener('hashchange',route)
route()
