import {renderJourney,renderGiftPanel,saveCertificate,shareCertificate} from './journey.mjs?v=gallery10'
import {sponsorship,sponsorshipLink,sponsorshipAction,sponsorshipSubmit} from './sponsorship.mjs?v=gallery10'
import {setupLocale} from './locale.mjs?v=gallery10'
import {collection as art,seeds,predict,promptFor,sen,catalogue,galleryKeys,photoChoices,defaultPhoto,published,pairedArt,pairedURL,duplicatePhoto} from './shared.mjs?v=gallery10'
const $=q=>document.querySelector(q), main=$('main'), modal=$('dialog')
const uuid=()=>crypto.randomUUID().replaceAll('-',''), device=localStorage.nlDevice ||= uuid()
const keys=galleryKeys, days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const rm=v=>(v<0?'−':'')+'RM'+(Math.abs(v)/100).toFixed(2), img=k=>'/assets/'+k+'.webp'
const paths={moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',star:'M12 2q-1 9-10 10 9 1 10 10 1-9 10-10Q13 11 12 2Z',frame:'M3 3h18v18H3z M6 6h12v12H6z M6 15l4-4 3 3 2-2 3 3',heart:'M12 21S2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-10 13-10 13Z',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',check:'M4 13l5 5L20 6',brush:'M9 14L19 3a2 2 0 0 1 2 2L11 16M10 15C5 12 6 19 2 20c4 2 12 0 8-5Z',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'}
const ico=n=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'
const btn=(a,t,c='pill',extra='')=>'<button type="button" class="'+c+'" data-do="'+a+'" '+extra+'>'+t+'</button>'
function photo(p,c='',painted=false){
 if(typeof p==='number')p=seeds[p]||{pic:p}
 const i=p.pic>=0?p.pic:photoChoices(p.fields[0])[0]
 const single=painted&&i>=8?pairedURL(i):published[i]?.photo
 if(single)return `<div class="photo ${c}" role="img" aria-label="${esc(p.name||('Demo photo '+i))}${painted?' portrait':''}" style="background:url(${single}) center / cover"></div>`
 const sheet=painted&&i<8?(i<4?'paint':'salon'):['animals','friends','pups','kittens'][Math.floor(i/4)]
 const pos=(i%2?100:0)+'% '+(i%4>1?100:0)+'%'
 return `<div class="photo ${c}" role="img" aria-label="${esc(p.name||('Demo photo '+(i%4+1)))}${painted?' portrait':''}" style="background-image:url(/assets/${sheet}.webp);--pos:${pos}"></div>`
}
const hasPair=p=>(p.pic>=0&&p.pic<8)||!!pairedURL(p.pic)
const artMini=k=>`<img class="avatar" alt="${art[k][0]}" src="${img(k+'-sm')}">`
const avatar=p=>photo(p,'avatar')
const status=p=>p.archived?'Archived':p.closed?'Adopted':left(p)===0?'Fully covered':left(p)+' open night'+(left(p)===1?'':'s')
const strip=p=>`<div class="weekstrip" aria-label="Nights covered">${days.map((d,i)=>`<span title="${d} · ${p.days.includes(i)?'Covered':'Open'}" class="${p.days.includes(i)?'lit':''}">${ico(p.days.includes(i)?'check':'moon')}<span class="sr">${d} ${p.days.includes(i)?'covered':'open'}</span></span>`).join('')}</div>`
let choseArt=false,displayMode='Mix',compareId=0,returnTo=null
function duo(p,i=0){
 const painted=hasPair(p)&&(displayMode==='Portraits'||displayMode==='Mix'&&[1,2].includes(i%4))
 return `<button class="duo" data-do="${hasPair(p)?'compare:':'care:'}${p.id}" aria-label="${hasPair(p)?'Compare photo and portrait of ':'View '}${esc(p.name)}">${photo(p,'face',painted)}${hasPair(p)?photo(p,'cameo',!painted):''}</button>`
}
function compare(p){
 return `<div class="compare">${photo(p,'after',true)}${photo(p,'prior')}<div class="divider"><span>↔</span></div><b>Photo</b><b>Portrait</b><input type="range" min="0" max="100" value="48" aria-label="Show more of ${esc(p.name)}’s photo"></div>`
}
const switches=()=>`<div class="tabs switch">${['Mix','Photos','Portraits'].map(x=>btn('display:'+x,x,displayMode===x?'active':'','aria-pressed="'+(x===displayMode)+'"')).join('')}</div>`
const heading=(k,t)=>'<div class="kicker">'+k+'</div><h2>'+t+'</h2>'
const dialog=(title,body)=>{modal.className='';modal.innerHTML='<div class="between"><h3>'+title+'</h3>'+btn('close','×','','aria-label="Close"')+'</div><div class="stack">'+body+'</div>';if(!modal.open)modal.showModal()}
let timer,installPrompt,S=null,model,choice='noir',picked=[],current,receipt,pt='sample',refPic=null,original=false,busy=false,portraitSet={},eventId=uuid(),filter='All'
let room=new URL(location.href).searchParams.get('week')||null
const say=t=>{let el=$('#notice');if(modal.open){el=modal.querySelector('.msg')||modal.appendChild(document.createElement('p'));el.className='msg'}el.hidden=false;el.textContent=t;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,5000)}
async function call(op,data={}){
 const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,device,room,rev:S?.rev,...data})})
 const v=await r.json()
 if(!r.ok){const e=new Error(v.error||'Try again later.');e.code=r.status;throw e}
 return v
}
function adopt(s){S=s;room=S.room;$('#account').textContent=S.member?'My studio':'Sign in';$('#status').hidden=true}
async function load(reset=false){
 if(reset){room=null;history.replaceState(null,'',location.pathname+location.hash)}
 adopt(await call('load'))
}
const open=p=>p&&!p.archived&&!p.closed&&p.days.length<7
const left=p=>7-p.days.length
const portraits=()=>pt==='own'?Object.keys(portraitSet):keys
const source=k=>pt==='own'?portraitSet[k]?.url:img(k)
const ranked=()=>!S?[]:S.pets.filter(p=>!p.archived).sort((a,b)=>Number(open(b))-Number(open(a))||(model?predict(model,b.fields)-predict(model,a.fields):0))
const suggested=()=>{const a=ranked().filter(open);return a.length&&Math.floor(Date.now()/3600000)%4===0?a[Math.floor(Date.now()/14400000)%a.length]:a[0]}
const find=id=>S?.pets.find(p=>p.id===id)
const route=()=>location.hash.slice(1).split('/')[0]||'home'
function go(hash){if(location.hash==='#'+hash)draw();else location.hash=hash}
let loading=true
const offline=()=>loading?'<p role="status">Loading this week…</p>':'<div class="paper"><p>The gallery is available. Connect to load the rescue week.</p>'+btn('retry','Load week','text')+' · '+btn('mine','My own week','text')+'</div>'
const linkWeek=pet=>location.origin+'/?week='+room+'#care/'+pet
async function copy(t){try{await navigator.clipboard.writeText(t);say('Copied')}catch{dialog('Copy this text','<textarea readonly>'+esc(t)+'</textarea>')}}
const saved=new Set((localStorage.nlSaved||'').split(',').filter(k=>keys.includes(k)))
let exhibit='noir', finish='Walnut',mode='Artwork',viewList=keys
const pinned=k=>btn('pin:'+k,ico('heart'),'pin '+(saved.has(k)?'loved':''),'aria-label="'+(saved.has(k)?'Unsave ':'Save ')+art[k][0]+'" aria-pressed="'+saved.has(k)+'"')
function heroArt(){
 return `<img class="heroart" alt="A chestnut spaniel, a silver cat and a ginger kitten on a velvet settee" src="${img('house')}" fetchpriority="high">
 <div class="lead"><div class="kicker">Portraits for rescue care</div>
 <h1>Until they find home,<br><i>let them find you.</i></h1>
 <p>One night of care from RM5. A portrait to remember the rescue you helped.</p>
 <div class="actions"><a class="light" href="#rescue">${ico('moon')}Sponsor a night</a><a class="text" href="#gallery">Explore portraits</a></div></div>
 <button class="plate" aria-label="View The Velvet Room" data-do="salon">${ico('frame')} <i>The Velvet Room</i></button>`
}
function selection(){
 return keys.filter(k=>filter==='All'||(filter==='Saved'?saved.has(k):filter==='Dogs'||filter==='Cats'?[filter.slice(0,-1),'Both'].includes(catalogue[k][1]):catalogue[k][3]===filter))
}
function gallery(){
 const show=selection()
 return `<div class="between"><div>${heading('The collection · 12 portraits','Find your <i>favorite</i>')}</div>
 <div class="tabs" aria-label="Filter paintings">${['All','Cats','Dogs','Classics','On paper','Malaysia','Saved'].map(f=>btn('filter:'+f,f==='Saved'?ico('heart')+' '+saved.size:f,f===filter?'active':'','aria-pressed="'+(f===filter)+'" aria-label="'+f+'"')).join('')}</div></div>
 ${show.length?`<div class="grid works">${show.map(k=>`<article class="piece">
  <button class="art" data-do="view:${k}"><figure><img alt="${catalogue[k][2]}" loading="lazy" decoding="async" src="${img(k+'-sm')}"><span>View portrait ↗</span></figure>
  <h3>${art[k][0]}</h3><p>${art[k][1]} <i>·</i> ${catalogue[k][0]}</p></button>${pinned(k)}</article>`).join('')}</div>`:
 '<div class="paper"><h3>Your gallery is waiting</h3><p>Tap the heart on a portrait to keep it on this device.</p>'+btn('filter:All','Browse all paintings','text')+'</div>'}
 <div class="fine legend">${ico('heart')} Save favorites on this device. Choose any style for your own dog or cat.</div>`
}
function showExhibit(){
 const k=exhibit,home=mode==='In a room',zoom=mode==='Detail',own=mode==='My wall'
 const src=own?source(k):img(k)
 const display=(home||own)?`<div class="wall"><div class="mount ${finish}"><img alt="Framed painting" src="${src}"></div></div>`:`<button class="canvas ${zoom?'zoom':''}" data-do="mode:${zoom?'Artwork':'Detail'}" aria-label="${zoom?'Zoom out':'Zoom in'}"><img src="${src}" alt="${catalogue[k][2]}"></button>`
 modal.className='exhibition'
 modal.innerHTML=`<button class="exit" data-do="close" aria-label="Close">×</button><div class="viewwork">${display}</div>
 <div class="caption stack">
 <div class="kicker">${own?'Your portrait':'Plate '+String(keys.indexOf(k)+1).padStart(2,'0')+' / 12'}</div>
 <h2>${art[k][0]}</h2><i>${art[k][1]}</i>
 ${own?'':'<p>'+catalogue[k][2]+'</p><div class="tabs">'+['Artwork','Detail','In a room'].map(m=>btn('mode:'+m,m,mode===m?'active':'','aria-pressed="'+(mode===m)+'"')).join('')+'</div>'}
 ${home||own?'<div class="row frames">'+['Walnut','Gilt','Black'].map(f=>btn('frame:'+f,'<b class="'+f+'"></b>'+f,finish===f?'on':'','aria-pressed="'+(f===finish)+'"')).join('')+'</div><small>Room preview only. All rewards are digital.</small>':''}
 ${own?btn('close','Back to the studio'):btn('style:'+k,ico('brush')+' Use this style')+
 '<div class="between pager">'+btn('step:prev',ico('prev')+' Previous','','aria-label="Previous portrait"')+pinned(k)+btn('step:next','Next '+ico('next'),'','aria-label="Next portrait"')+'</div>'}
 </div>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.addEventListener('close',()=>{if(!modal.open)modal.className=''})
modal.addEventListener('keydown',e=>{
 if(modal.className!=='exhibition'||mode==='My wall'||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault();action('step',e.key==='ArrowLeft'?'prev':'next')
})
function cards(){
 if(!S)return offline()
 const first=suggested(),list=ranked().sort((a,b)=>Number(b===first)-Number(a===first))
 const tiles=list.map((p,i)=>`<article class="rescue">${duo(p,i)}<div class="between"><h3>${esc(p.name)}</h3><small>${p===first?'✧ Spotlight':p.fields[0]===1?'Dog':'Cat'}</small></div>
 <small>${status(p)}</small>${strip(p)}${btn('care:'+p.id,open(p)?'Sponsor a night':'View week','dark small')}</article>`).join('')
 return `<div class="grid picks">${tiles}</div>${!first?'<p class="paper">No nights are open this week.</p>':''}<div class="actions"><a href="#profile" class="text">How we choose the spotlight</a>${S.admin?'<a href="#lab" class="text">Manage this week</a>':''}</div>`
}
function how(){
 const p=seeds[compareId]
 return `${compare(p)}<div class="stack">${heading('How it works','From photo to <i>portrait</i>')}
 <div class="row sitters">${[0,1,6,7].map(i=>btn('sitter:'+i,avatar(seeds[i])+seeds[i].name,i===compareId?'selected':'','aria-label="Compare '+seeds[i].name+'" aria-pressed="'+(i===compareId)+'"')).join('')}</div>
 <div class="instruction">${ico('brush')}<span>Pick a sample or import your own artwork.</span></div>
 <div class="instruction">${ico('moon')}<span>Sponsor four nights or the last open night.</span></div>
 <div class="instruction">${ico('frame')}<span>Download a portrait and print it at home.</span></div>
 <div class="row">${btn('style:'+['hearth','window','','','','','palm','noir'][compareId],compareId<2?'Try this style':'Try a similar style')}<a class="text" href="#rescue">Give care only</a></div></div>`
}
function home(){
 return `<section id="hero" class="hero">${heroArt()}</section><div class="demo">${ico('moon')} Interactive demo · Fictional rescues · No real charges</div>
 <section id="gallery" class="section">${gallery()}</section>
 <section id="how" class="section work">${how()}</section>
 <section id="rescue" class="section"><div class="between"><div>${heading('RM5 per night · Demo','Meet the rescues')}</div>${switches()}</div>${cards()}</section>`
}
function studio(){
 const k=choice,own=pt==='own',u=source(k)
 const preview=original?(own&&refPic?'<img src="'+refPic+'" alt="Reference">':photo(k==='window'?1:0)):u?'<img alt="Portrait preview" src="'+u+'">':refPic?'<img src="'+refPic+'" alt="Your reference photograph">':'<img alt="Sample style" src="'+img(k)+'">'
 return '<section class="page work"><div class="painting">'+preview+(u?'<div class="row">'+(own&&refPic||!own&&['hearth','window'].includes(k)?btn('flip',original?'Show painting':'View original','text'):'')+btn('wall',ico('frame')+' See on a wall','text')+'</div>':'<small>'+(refPic?'Your photo':'Style example')+' · Files stay on this device</small>')+'</div><div class="stack">'+heading('Portrait studio',art[k][0])+'<div class="tabs">'+btn('sample','Try a sample',!own?'active':'')+btn('own','Use my photo',own?'active':'')+'</div><div class="thumbs">'+keys.map(x=>btn('choose:'+x,'<img alt="'+art[x][0]+'" src="'+img(x+'-sm')+'">',k===x?'active':'','title="'+art[x][0]+'"')).join('')+'</div><p>'+art[k][1]+' · '+(own?(u?'Imported artwork':'Style reference'):'Gallery sample')+'</p>'+
 (own?`<label class="file">Reference photo (optional)<input type="file" id="reference" accept="image/png,image/webp,image/jpeg"></label>
 <div>${btn('prompt','Copy style prompt','outline small')}</div><small>Use the prompt with your photo in an image editor. Save the painting, then import it here.</small>
 <label class="file">Import finished painting<input id="result" type="file" accept="image/png,image/webp,image/jpeg"></label><small>Save a copy. Local images clear on reload.</small>`:'<small>Try the sample, or import a portrait of your own pet.</small>')+
 btn('support',returnTo?'Return to '+esc(find(returnTo)?.name||'calendar'):'Choose a rescue','pill',u?'':'disabled')+'<a href="#gallery" class="text">Back to collection</a></div></section>'
}
function rescuePicker(){
 return '<section class="page">'+'<div class="row">'+artMini(choice)+'<div>'+heading(art[choice][0],'Choose a rescue')+'</div></div>'+'<p>Four nights or the last open night unlock one portrait. Seven nights unlock the set.</p>'+cards()+'</section>'
}
const available=p=>days.map((_,i)=>i).filter(i=>!p.days.includes(i))
function selectPet(id){
 const p=find(id)
 if(!p||p.archived)return go('rescue')
 returnTo=null;current=id;picked=open(p)?available(p).slice(0,4):[];eventId=uuid();go('care/'+id)
}
function care(){
 const id=location.hash.split('/')[1],p=find(id)
 if(!p||p.archived)return '<section class="page"><p>This profile is unavailable.</p><a class="text" href="#rescue">Browse the rescues</a></section>'
 if(!choseArt&&pt==='sample')choice=pairedArt[p.pic]||['hearth','window','dune','orchid','spring','ink','palm','noir'][p.pic]||(p.fields[0]===1?'moor':'river')
 if(current!==id){returnTo=null;current=id;picked=open(p)?available(p).slice(0,4):[];eventId=uuid()}
 const n=picked.length,amt=sen(n),set=n===7,qualify=n>=4||n===left(p)
 return '<section class="page work"><div class="stack"><div class="carePic">'+(hasPair(p)?compare(p):photo(p))+'</div><h3>'+esc(p.name)+'</h3><p>'+esc(p.note)+'</p><div class="row">'+btn('share:'+p.id,'Copy week link','text')+'<a href="#rescue" class="text">Other rescues</a></div>'+renderJourney(p,S,photo)+sponsorshipLink(p.id)+'</div><div class="stack">'+heading('Demo week · '+p.days.length+' of 7 covered',open(p)?'Sponsor '+esc(p.name)+'’s care':p.closed?'Home at last':'A full week of care')+
 '<div class="nights">'+days.map((d,i)=>btn('night:'+i,ico(p.days.includes(i)?'check':'moon')+d,picked.includes(i)?'picked':'','aria-pressed="'+picked.includes(i)+'" '+(!open(p)||p.days.includes(i)?'disabled':''))).join('')+'</div>'+
 (open(p)?'<small>✓ Already covered · Dark green = your selection · Tap any open night</small><div class="total"><b>'+n+' night'+(n===1?'':'s')+' selected</b><span>'+picked.map(i=>days[i]).join(' · ')+'</span></div>'+
 btn('one','<b>One night <span>RM5</span></b><small>Care only. A last open night also unlocks one portrait.</small>','choice '+(n===1?'active':''))+
 (left(p)>4?btn('four','<b>Four nights <span>RM20</span></b><small>One digital portrait with a home print layout</small>','choice '+(n===4?'active':'')):'')+
 (left(p)>1?btn('all','<b>Finish the week <span>RM'+left(p)*5+'</span></b><small>'+(left(p)===7?'Full gallery set · '+portraits().length+' available paintings':'Includes one digital portrait')+'</small>','choice '+(n===left(p)?'active':'')):'')+
 (n&&qualify&&pairedURL(p.pic)?'<div class="row">'+photo(p,'avatar',true)+'<b>Includes '+esc(p.name)+'’s portrait</b></div>':'')+
 (n&&qualify?'<div class="row"><img class="mini" src="'+(source(choice)||img(choice))+'" alt=""><div><b>'+(set?'Gallery set':art[choice][0])+'</b><br>'+btn('backstudio','Change portrait','text')+'</div></div>':'')+
 (n?'<div class="stack paper"><div class="total"><span>'+n+' × RM5</span><strong>'+rm(amt.gross)+'</strong></div><div class="total"><span>Estimated card fee</span><span>−'+rm(amt.fees)+'</span></div><div class="total strong"><span>Net gift to care fund</span><span>'+rm(amt.net)+'</span></div><div class="total"><span>Separate sponsor match</span><span>+'+rm(Math.min(S.remaining,amt.gross))+'</span></div><div class="total strong"><span>Total toward care</span><strong>'+rm(amt.net+Math.min(S.remaining,amt.gross))+'</strong></div><small>You would pay '+rm(amt.gross)+' total. Fees come out of that amount; the sponsor match adds to care, not to your bill.</small></div>':'')+
 '<small>RM5 is a contribution toward care, not the full boarding cost. Demo only. Gifts stay in the shared care fund after adoption. Matching limit '+rm(S.totals.match+S.remaining)+'. <a href="#sponsor" class="text">View budget</a></small>'+btn('confirm',n?'Simulate '+rm(amt.gross)+' gift':'Select nights','pill',n?'':'disabled'):'<p>This campaign is closed. Choose a different animal to continue.</p><a href="#rescue" class="pill">Choose another rescue</a>')+'</div></section>'
}
function thanks(){
 const r=S.receipts.find(x=>x.id===location.hash.split('/')[1])
 if(!r)return accountPage()
 receipt=r;pt=r.custom?'own':'sample';choice=r.style
 const p=find(r.pet),unlock=r.days.length>=4||r.finish
 const ks=r.days.length===7&&portraits().length?portraits():[r.style]
 return '<section class="page work"><div class="painting">'+(unlock&&source(r.style)?'<img alt="Selected artwork" src="'+source(r.style)+'">':photo(p||0))+'</div><div class="stack">'+heading('Simulated receipt · No charge',esc(r.name)+' has '+r.days.length+' more night'+(r.days.length===1?'':'s')+' covered.')+'<div class="row">'+avatar(p||0)+'<p>'+r.days.map(i=>days[i]).join(' · ')+'</p></div><div class="paper"><div class="total"><span>Gift</span><b>'+rm(r.gross)+'</b></div><div class="total"><span>Fee estimate</span><span>'+rm(r.fees)+'</span></div><div class="total"><span>Net care fund</span><b>'+rm(r.net)+'</b></div><div class="total"><span>Separate sponsor match</span><b>'+rm(r.match)+'</b></div></div>'+
 (unlock&&pairedURL(p?.pic)?'<a class="outline" href="'+pairedURL(p.pic)+'" download="Rescue-portrait.webp">'+ico('down')+'Save '+esc(r.name)+'’s portrait</a>':'')+
 (unlock?'<h3>Your artwork</h3>'+ks.map(k=>source(k)?'<div class="row reward"><img class="avatar" alt="" src="'+source(k)+'"><a class="outline small" href="'+source(k)+'" download="Nightlight-'+k+'.'+(pt==='own'?portraitSet[k].ext:'webp')+'">'+ico('down')+art[k][0]+'</a>'+btn('print:'+k,'Print & frame','text')+'</div>':'<p>Imported art stays on the original device. <a class="text" href="#studio">Reimport your copy</a> to print.</p>').join(''):'<p>Thank you for trying a care-only gift.</p>')+
 '<p class="fine">Simulation reference '+r.id.slice(0,8)+' · Local images are never saved to your online history.</p>'+btn('download','Save demo receipt','outline')+'<a class="text" href="#sponsor">See the matching fund</a>'+(p&&!p.archived?btn('share:'+r.pet,'Share the care calendar'):'')+'<a class="text" href="#history">My receipts</a><a href="#rescue" class="text">Meet another rescue</a>'+renderGiftPanel(r,p,photo)+sponsorshipLink(r.pet)+'</div></section>'
}
const opts=(name,label,vals)=>'<label>'+label+'<select name="'+name+'">'+vals.map((x,i)=>'<option value="'+(i+1)+'">'+x+'</option>').join('')+'</select></label>'
const titles={supporter:'Supporter',guest:'Guest',sponsor:'Sponsor',rescue:'Rescuer'}
const panelNav=()=>`<div class="panelNav"><a href="#history">${titles[S.role]} studio</a><a href="#rescue">Give care</a>${S.admin?'<a href="#lab">Manage pets</a>':''}<a href="#sponsor">${S.budget?'Manage match':'View fund'}</a>${sponsorshipLink()}${S.member?btn('logout','Sign out'):''}</div>`
const inviteControls=()=>S.admin&&S.member?(S.linked?btn('uninvite','Revoke sponsor key','text'):btn('issue','Invite sponsor','outline small')):''
function lab(){
 const active=S.pets.filter(p=>!p.archived)
 const list=[...active.filter(p=>p.id.length===32).reverse(),...active.filter(p=>p.id.length!==32)],removed=S.pets.filter(p=>p.archived)
 const first=suggested()
 return `<section class="page">${panelNav()}
 <div class="between"><div>${heading('Rescue lab · '+list.length+' pets',S.admin?'Manage this week':'This week’s rescues')}</div>
 <div class="row">${S.admin?btn('new','Start a new week','outline small')+'<a class="pill small" href="#profile">+ Add a pet</a>':'<a class="pill small" href="#profile">Test the model</a>'}</div></div>
 <div class="tools">${switches()}<div class="row">${S.admin?btn('shareList','Copy week link','text'):''}${inviteControls()}${btn('retry','Refresh','text')}</div></div>
 <div class="grid picks roster">${list.map((p,i)=>`<article class="rescue">${duo(p,i)}
 <div class="between"><h3>${esc(p.name)}</h3>${p===first?'<small class="spot">✧ Spotlight</small>':''}</div>
 <small>${status(p)}</small>${strip(p)}
 <div class="row controls">${btn('care:'+p.id,'View','outline small','aria-label="View '+esc(p.name)+'"')}${S.admin?btn('edit:'+p.id,'Update','dark small','aria-label="Update '+esc(p.name)+'"'):''}</div></article>`).join('')}</div>
 ${list.length?'':'<p class="paper">No active pets. Add a profile or restore one below.</p>'}
 ${S.admin&&removed.length?`<section class="stack archived"><h3>Removed from this week</h3>${removed.map(p=>`<div class="row">${avatar(p)}<b>${esc(p.name)}</b>${btn('restore:'+p.id,'Restore','outline small')}</div>`).join('')}</section>`:''}
 <div class="actions"><a href="#profile" class="text">Test the spotlight model</a><a href="#sponsor" class="text">View care fund · ${rm(S.totals.net+S.totals.match)}</a></div></section>`
}
function options(type){
 const selected=defaultPhoto(type,S.pets)
 return photoChoices(type).map(i=>`<label><input type="radio" name="pic" value="${i}" ${i===selected&&!duplicatePhoto(S.pets,i)?'checked':''} ${duplicatePhoto(S.pets,i)?'disabled':''} required>${photo(i)}${duplicatePhoto(S.pets,i)?'<span class="pairedBadge">In use</span>':pairedURL(i)?'<span class="pairedBadge" title="Portrait included">'+ico('frame')+'</span>':''}</label>`).join('')
}
function profile(){
 return `<section class="page"><div class="between"><div>${heading('Rescue lab · Demo',S.admin?'Add a pet':'Try a profile')}</div><a class="text" href="#lab">Back to week</a></div>
 <div class="work"><form id="profile" class="stack paper">
 <div class="selects"><label>Name<input name="name" maxlength="30" value="Luna" required></label>${opts('species','Species',['Dog','Cat'])}</div>
 <fieldset><legend>Choose a demo photo</legend><div class="faceOptions">${options(1)}</div><small>${ico('frame')} Prepared portrait · Photos already in active use are unavailable.</small></fieldset>
 <div class="selects"><label>Age in months<input type="number" min="0" max="360" name="age" value="16" required></label>
 ${opts('sex','Sex',['Male','Female'])}${opts('size','Adult size',['Small','Medium','Large','Extra large'])}${opts('fur','Coat length',['Short','Medium','Long'])}</div>
 <div id="prediction" class="paper" aria-live="polite"></div>
 <label>Care update<textarea maxlength="170" required name="note">Settling into a foster home and learning the morning routine.</textarea></label>
 <small>Shared by link. Use fictional information only. A demo login does not verify shelter identity.</small>
 ${S.admin?'<button class="pill">Add to this week</button>':'<small>Only the rescuer can publish to this week.</small>'}</form>
 <div class="stack"><h3>AI that gives waiting pets a turn</h3>
 <p>Five models learn from actual historical adoption labels: CatBoost handles categories; LightGBM and XGBoost learn nonlinear patterns; Extra Trees and logistic regression provide alternative signals. A fitted blend estimates the chance of no recorded adoption by day 30.</p><div class="paper"><b>2 KB. No inference API.</b><p>All 672 supported profiles are exported as a compact lookup. Every fourth hour, the spotlight rotates. This is not a diagnosis, medical urgency score or donation prediction.</p></div>
 <div class="paper stack"><b>Historical replay · 11,565 single-pet listings</b>
 ${[['Five-input ensemble',65.57],['Age and species',59.42],['Random selection',48.63]].map(([label,v])=>`<div><div class="total"><span>${label}</span><b>${v}%</b></div><div class="progress"><i style="width:${v}%"></i></div></div>`).join('')}
 <small>Share of featured pets without a recorded adoption by day 30. The replay featured 20% of listings, a quarter selected randomly. Five folds separated rescuers. ROC AUC 0.665 · Brier 0.229.</small><a class="text" href="/research/">Explore the DINOv2 and structured benchmarks ↗</a></div></div></div></section>`
}
function fields(f){const a=new FormData(f);return ['species','age','sex','size','fur'].map(x=>Number(a.get(x)))}
function score(){
 const f=$('#profile')
 if(!f)return
 const v=fields(f)
 if(!model||!f.elements.age.validity.valid){$('#prediction').textContent='Enter an age from 0 to 360 months.';return}
 const p=predict(model,v),order=ranked().filter(open).filter(x=>predict(model,x.fields)>p).length+1
 const index=Number(f.elements.pic.value);if(!f.elements.pic.value){$('#prediction').textContent='All demo photos for this species are in use. Choose another species or archive an unused listing.';return}
 $('#prediction').innerHTML=(pairedURL(index)?photo(index,'avatar',true):avatar(index))+'<div class="metric">'+(p*100).toFixed(1)+'%</div><p>Estimated chance of no recorded adoption by day 30.</p><small>Spotlight rank '+order+' before rotation · Historical estimate</small>'
}
function accountPage(){
 const menus={rescue:['Manage pets','Add, update or remove a listing','lab',2],supporter:['Sponsor a night','Choose a rescue and give from RM5','rescue',4],sponsor:['Matching fund','Set a limit and follow each gift','sponsor',1]}
 const list=S.role==='guest'?Object.values(menus):[menus[S.role]]
 const other=[...new Map([...(S.weeks||[]),...S.visits].map(w=>[w.room,w])).values()].filter(w=>w.room!==S.room)
 return `<section class="page">${panelNav()}${heading(titles[S.role]+' · demo','Your studio')}
 <div class="portals">${list.map(([name,desc,link,i])=>`<a class="portal" href="#${link}">${photo(i,'',true)}<div><h3>${name} ↗</h3><small>${desc}</small></div></a>`).join('')}</div>
 ${!S.own&&!S.budget?`<div class="actions">Shared week · ${btn('mine',S.assigned?'Return to assigned week':'Go to my workspace','text')}</div>`:''}
 <div class="work ledgers"><div class="stack paper"><h3>Your receipts</h3>
 ${S.receipts.slice().reverse().map(r=>btn('receipt:'+r.id,avatar(find(r.pet))+'<span><b>'+esc(r.name)+' · '+rm(r.gross)+'</b><small>'+r.days.map(d=>days[d]).join(', ')+' · View receipt</small></span>'+(r.finish||r.days.length>=4?artMini(r.style):''),'historyItem')).join('')||'<div class="row">'+avatar(3)+'<small>No gifts from you this week.</small></div>'}
 <a class="pill" href="#rescue">Sponsor a night</a><small>Demo only. Save imported artwork before leaving.</small></div>
 <div class="stack paper"><h3>This week · ${S.room.slice(0,6)}</h3><div class="row">${avatar(5)}<div><b>${rm(S.totals.net+S.totals.match)} toward care</b><br><a class="text" href="#sponsor">View breakdown</a></div></div>
 ${S.admin?btn('shareList','Copy supporter link','outline small')+inviteControls():''}
 ${other.length?'<h3>Other weeks</h3>':''}
 ${other.map(w=>`<a class="text" href="/?week=${w.room}#history">${(S.weeks||[]).some(x=>x.room===w.room)?'My week':'Shared week'} · ${new Date(w.touched).toLocaleDateString()} · ${w.room.slice(0,6)}</a>`).join('')}
 </div></div></section>`
}
function login(){
 dialog('Sign in to your studio',`<form class="stack" id="login"><label>Private studio or sponsor key<input name="code" type="password" required autocomplete="current-password" maxlength="128" placeholder="Paste your key"></label><button class="pill">Sign in</button></form>
 <h3>Create a demo account</h3><div class="roles">
 ${[['supporter',2,'Give nights and save receipts'],['rescue',7,'Manage pets and invite a sponsor'],['sponsor',1,'Try a separate matching budget']].map(([r,i,t])=>btn('register:'+r,photo(i,'avatar',r!=='rescue')+'<span><b>'+titles[r]+'</b><small>'+t+'</small></span> →','historyItem')).join('')}</div>
 <small>Invited sponsor? Sign in above. New accounts get a private key. Guest gifts stay in the guest studio.</small>
 <a class="text" href="#history">Explore as guest</a>`)
}
function sponsor(){
 const t=S.totals,cap=t.match+S.remaining,spent=cap?t.match*100/cap:0
 const budgetForm=S.budget?`<form id="budget" class="stack"><label>Weekly matching limit (RM)<input name="cap" type="number" step="1" min="${Math.ceil(t.match/100)}" max="500" required value="${cap/100}"></label><button class="pill">Save demo budget</button><small>Up to RM500. Only future matches change.</small></form>`:S.admin&&S.member?inviteControls():'<small>View only. Sign in with the sponsor key for this week to change its limit.</small>'
 return `<section class="page">${panelNav()}<div class="between"><div>${heading('Matching fund · simulation','Sponsor dashboard')}</div>${btn('retry','Refresh','text')}</div>
 <div class="work"><div class="stack paper"><div class="row">${photo(5,'avatar',true)}<h3>1 to 1 matching</h3></div>
 <p>Gifts are matched until this week’s limit runs out.</p>
 <div class="progress"><i style="width:${spent}%"></i></div><div class="total"><b>${rm(t.match)} released</b><span>${rm(S.remaining)} left</span></div>
 ${budgetForm}<small>Demo only · No charges.</small></div>
 <div class="stack paper"><div class="row">${avatar(4)}<h3>Where gifts go</h3></div>
 ${[['Simulated gifts',t.gross],['Estimated processing fees',t.net-t.gross],['Net gifts',t.net],['Sponsor match',t.match],['Total toward care',t.match+t.net]].map(([label,v])=>'<div class="total"><span>'+label+'</span><b>'+rm(v)+'</b></div>').join('')}
 <small>The fee estimate assumes RM1 plus 3% per gift. The demo excludes starting balances. It assumes no fee on the separate sponsor settlement.</small>
 <a href="#rescue" class="outline">Choose a rescue</a></div></div>
 <section class="section"><h3>Care by animal</h3><div class="fundGrid">${S.byPet.map((x,i)=>{
 const p=S.pets[i]
 const tag=p.archived?'div':'a'
 return `<${tag} ${p.archived?'':'href="#care/'+p.id+'"'} class="fundPet">${photo(p,'fundImg',hasPair(p)&&i%2===1)}<div><h3>${esc(p.name)}</h3><small>${status(p)}</small>${strip(p)}
 <div class="total"><span>Net gifts</span><b>${rm(x.net)}</b></div><div class="total"><span>Match</span><b>${rm(x.match)}</b></div></div></${tag}>`
 }).join('')}</div></section></section>`
}
function receiptText(r){
 return ['NIGHTLIGHT ATELIER','Simulated receipt · No charge · No tax value',new Date(r.when).toISOString(),'Reference '+r.id,'Rescue care fund · '+r.name,r.days.map(i=>days[i]).join(', '),'Demo gift '+rm(r.gross),'Estimated fee '+rm(r.fees),'Net gift '+rm(r.net),'Sponsor match '+rm(r.match),'Total toward care '+rm(r.net+r.match),r.finish||r.days.length>=4?'Portrait · '+art[r.style][0]:'Care only','https://pet.aivet.work/'].join('\n')
}
function printOptions(k){
 const src=source(k)
 if(!src)throw Error('Choose a painting first.')
 const test=new Image()
 test.onload=()=>dialog('Print at home','<img class="mini" alt="" src="'+src+'"><p>'+test.naturalWidth+' × '+test.naturalHeight+' pixels. Each layout puts the whole painting on white paper. Print at actual size on A4 or Letter, then trim along the fine outline for a standard frame.</p>'+[[10,15,8,10],[13,18,10,12.5],[15,20,13,16.25]].map(([w,h,aw,ah])=>btn('paper:'+k+','+w+','+h+','+aw+','+ah,'<b>'+w+' × '+h+' cm frame</b><small>'+aw+' × '+ah+' cm art area · '+Math.round(Math.max(test.naturalWidth*2.54/aw,test.naturalHeight*2.54/ah))+' ppi</small>','choice')).join('')+'<p class="fine">The smallest layout uses the least ink. Choose Save as PDF for a print file. Frames and prints are not sold here.</p>')
 test.src=src
}
function editPet(id){
 const p=find(id)
 dialog('Update '+esc(p.name),`<form class="stack" id="update" data-id="${p.id}">
 <div class="row editSummary">${avatar(p)}${hasPair(p)?photo(p,'avatar',true):''}<div>${status(p)}${strip(p)}</div></div>
 <label>Care update<textarea name="note" required maxlength="170">${esc(p.note)}</textarea></label>
 <details><summary>Update approved photo (optional)</summary><small>Use a new approved photo of this same animal only. These demo photos show fictional animals.</small><fieldset><legend>Approved photo</legend><div class="faceOptions">${[...new Set([p.pic,...photoChoices(p.fields[0])])].map(i=>`<label><input type="radio" name="pic" value="${i}" ${i===p.pic?'checked':''} ${duplicatePhoto(S.pets,i,p.id)?'disabled':''}>${photo(i)}</label>`).join('')}</div></fieldset></details>
 <label><input type="checkbox" name="closed" ${p.closed?'checked':''}> Adopted · Close sponsorship</label>
 <button class="pill">Save update</button>${btn('remove:'+p.id,'Remove from week','text')}</form>`)
}
function draw(scroll=true){
 if(modal.open)modal.close()
 const page=route()==='vote'?'gallery':route()
 document.title=({plans:'Monthly care & ledger',lab:'Rescue lab',history:'My studio',sponsor:'Sponsor dashboard',care:'Sponsor a night',profile:'Pet profile',thanks:'Demo receipt',studio:'Portrait studio',choose:'Choose a rescue',how:'How it works',gallery:'Portraits',rescue:'Meet the rescues'}[page]||'Pet portraits for rescue care')+' · Nightlight Atelier'
 const views={plans:()=>sponsorship(S),sponsor,studio,choose:rescuePicker,care,thanks,lab,profile,history:accountPage}
 main.className='wrap'
 main.innerHTML=Object.hasOwn(views,page)?(page==='studio'||S?views[page]():'<section class="page">'+offline()+'</section>'):home()
 if(page==='profile')score()
 if(page!=='studio')returnTo=null
 for(const a of document.querySelectorAll('nav a,.panelNav a')){if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 if(scroll){
  const area=(['gallery','rescue','how'].includes(page)?document.getElementById(page):main)
  if(area){area.tabIndex=-1;area.focus({preventScroll:true})}
  if(['gallery','rescue','how'].includes(page))document.getElementById(page)?.scrollIntoView();else window.scrollTo(0,0)}
 $('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')
}
async function action(op,v){
 if(op.startsWith('plan-'))return sponsorshipAction(op,v,{state:S,call,adopt,draw,go,say,dialog})
 switch(op){
 case 'certificate':case 'sharecertificate':{const detail={recipient:$('#gift-recipient')?.value,message:$('#gift-message')?.value};const text=await (op==='certificate'?saveCertificate:shareCertificate)(receipt,find(receipt.pet),detail);if(text)say(text);return}
 case 'close':return modal.close()
 case 'sitter':compareId=Number(v);$('#how').innerHTML=how();return $('[data-do="sitter:'+v+'"]').focus({preventScroll:true})
 case 'display':displayMode=v;draw(false);return $('[data-do="display:'+v+'"]')?.focus({preventScroll:true})
 case 'compare':{
   const p=find(v)
   return dialog(esc(p.name),compare(p)+'<p>'+esc(p.note)+'</p>'+btn('care:'+v,open(p)?'Sponsor a night':'View week'))
 }
 case 'shareList':return copy(location.origin+'/?week='+room+'#rescue')
 case 'remove':return dialog('Remove '+esc(find(v).name)+'?',avatar(find(v))+'<p>Hide this pet and stop new gifts. Existing receipts and matches stay on record. Restore the listing from the rescue lab.</p>'+btn('archive:'+v,'Remove from week')+btn('edit:'+v,'Cancel','text'))
 case 'archive':case 'restore':adopt(await call(op,{pet:v}));current=null;draw(false);say(op==='archive'?'Removed · Restore below the cards':'Listing restored');return
 case 'uninvite':return dialog('End sponsor access?','<p>The sponsor loses budget access for this week. Past matches stay in the ledger. You can invite another sponsor.</p>'+btn('revoke','End access')+btn('close','Cancel','text'))
 case 'revoke':await call('revoke');S.linked=false;draw(false);say('Sponsor access removed');return
 case 'start':returnTo=null;choice='noir';pt='sample';original=false;return go('studio')
 case 'salon':
    dialog('The Velvet Room','<img src="'+img('house')+'" alt="A spaniel and two cats on velvet"><p>One spaniel, two cats and the softest seat in the house. An original AI painting inspired by 17th-century Dutch interiors.</p><a class="pill" href="#gallery">See the collection</a>')
    modal.className='salon';return
 case 'filter':filter=v;$('#gallery').innerHTML=gallery();return
 case 'pin':{
    if(saved.has(v))saved.delete(v);else saved.add(v)
    localStorage.nlSaved=[...saved].join(',')
    if($('#gallery'))$('#gallery').innerHTML=gallery()
    if(modal.open)showExhibit()
    else document.querySelector('[data-do="pin:'+v+'"]')?.focus({preventScroll:true})
    return
 }
 case 'view':viewList=selection();exhibit=v;mode='Artwork';return showExhibit()
 case 'wall':exhibit=choice;mode='My wall';return showExhibit()
 case 'step':exhibit=viewList[(viewList.indexOf(exhibit)+(v==='next'?1:-1)+viewList.length)%viewList.length];return showExhibit()
 case 'mode':mode=v;return showExhibit()
 case 'frame':finish=v;return showExhibit()
 case 'style':returnTo=null;pt='sample';choice=v;original=false;modal.close();return go('studio')
 case 'choose':choice=v;original=false;return draw(false)
 case 'sample':case 'own':pt=op;original=false;return draw(false)
 case 'flip':original=!original;return draw(false)
 case 'prompt':return copy(promptFor(choice))
 case 'backstudio':returnTo=current;original=false;return go('studio')
 case 'support':choseArt=true;original=false;return go(returnTo?'care/'+returnTo:'choose')
 case 'care':return selectPet(v)
 case 'one':case 'four':case 'all':picked=available(find(current)).slice(0,op==='one'?1:op==='four'?4:7);eventId=uuid();return draw(false)
 case 'night':{const d=Number(v);picked=picked.includes(d)?picked.filter(x=>x!==d):[...picked,d].sort();eventId=uuid();return draw(false)}
 case 'confirm':{
   if(pt==='own'&&!source(choice)&&(picked.length>=4||picked.length===left(find(current))))throw Error('Import your painting or choose a sample first.')
   const s=await call('give',{pet:current,days:picked,style:choice,custom:pt==='own',event:eventId})
   adopt(s);receipt=S.receipts.find(x=>x.id===eventId)
   current=null;picked=[];return go('thanks/'+receipt.id)
 }
 case 'share':return copy(linkWeek(v))
 case 'print':return printOptions(v)
 case 'paper':{
    const [k,w,h,aw,ah]=v.split(',')
    const print=$('#print');print.style.width=w+'cm';print.style.height=h+'cm';print.innerHTML='<img alt="" style="width:'+aw+'cm;height:'+ah+'cm" src="'+source(k)+'">'
    await print.firstChild.decode();modal.close();window.print();return
 }
 case 'privacy':return dialog('Your privacy','<p>Photos you select stay in browser memory. Imported pictures clear on reload. Campaign details can be shared by link. Use fictional names and updates.</p><p>A browser identifier maintains your guest week. Signed-in studios use a private key and a 30-day session. Demo records remain until the competition environment is cleared. No real payment information is collected.</p><p>Saved favorites stay in this browser.</p>')
 case 'account':if(loading)await ready;if(S?.member)return go('history');return login()
 case 'download':{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([receiptText(receipt)],{type:'text/plain;charset=utf-8'}))
   a.download='Nightlight-demo-'+receipt.id.slice(0,8)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return
 }
 case 'issue':return dialog('Give sponsor access?','<p>This creates one private sponsor key for this week. Its holder can adjust future matching up to RM500, but cannot edit animal profiles. Save it before closing. No email will be sent.</p>'+btn('invite','Create sponsor key')+btn('close','Cancel','text'))
 case 'invite':{
    const {code}=await call('invite');S.linked=true;draw(false)
    return dialog('Private sponsor key','<p>For the intended demo sponsor only. They can sign in with this key to manage this week’s matching limit.</p><code>'+code+'</code>'+btn('copykey','Copy sponsor key','outline')+btn('close','I’ve saved it'))
 }
 case 'register':{
    const role=v
    const {code}=await call('register',{role})
    try{await afterLogin(role==='supporter');draw()}catch{say('Save the key, then reload to open your studio.')}
    return dialog('Save this private key','<p>This is your only login key. Anyone who has it can access your studio. Save it privately now. It cannot be recovered.</p><code>'+code+'</code>'+btn('copykey','Copy my key','outline')+btn('close','I’ve saved it'))
 }
 case 'copykey':try{await navigator.clipboard.writeText(modal.querySelector('code').textContent);say('Key copied')}catch{say('Select the key above and copy it manually.')}return
 case 'logout':choseArt=false;await call('logout');for(const art of Object.values(portraitSet))URL.revokeObjectURL(art.url);portraitSet={};if(refPic)URL.revokeObjectURL(refPic);refPic=null;original=false;pt='sample';$('#print').replaceChildren();await load(true);current=null;receipt=null;return go('home')
 case 'receipt':receipt=S.receipts.find(r=>r.id===v);choice=receipt.style;pt=receipt.custom?'own':'sample';return go('thanks/'+receipt.id)
 case 'edit':return editPet(v)
 case 'new':dialog('Start a fresh week?','<p>You will switch to a new simulation. Copy a current week link first if you want to revisit it.</p>'+btn('fresh','Start fresh')+btn('close','Keep this week','text'));return
 case 'fresh':adopt(await call('new',{room:null}));history.replaceState(null,'',location.pathname+'#lab');current=null;receipt=null;return draw()
 case 'mine':await load(true);current=null;receipt=null;return go(S.role==='sponsor'?'sponsor':S.admin?'lab':'history')
 case 'retry':current=null;await load();draw(false);say('Week refreshed');return
 case 'install':if(installPrompt){await installPrompt.prompt();installPrompt=null;return}return dialog('Install Nightlight','<p>In Chrome or Edge, open your browser menu and select Install app. On iPhone, open Safari, tap Share and select Add to Home Screen.</p><p>The gallery works offline after the first visit. Sponsorships require a connection.</p>')
 }
}
async function afterLogin(keepShared=true){
 const shared=keepShared&&new URL(location.href).searchParams.has('week')
 const previous=current,selected=picked
 current=null;receipt=null
 await load(!shared)
 if(shared&&S.role!=='supporter')await load(true)
 const pet=location.hash.split('/')[1]
 if(shared&&S.role==='supporter'&&pet===previous&&open(find(pet))){
   current=pet;picked=selected.filter(n=>!find(pet).days.includes(n));eventId=uuid()
 }
 const dest=S.role==='sponsor'?'sponsor':S.role==='rescue'?'lab':shared?(route()==='care'&&find(pet)?'care/'+pet:'rescue'):'history'
 history.replaceState(null,'',location.pathname+location.search+'#'+dest)
}
async function attempt(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(err){
   if(err.code===409){try{await load();picked=[];eventId=uuid();draw(false)}catch{}}
   say(err.message||'Something went wrong. Please retry.')
 }finally{busy=false}
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#menu')&&$('nav').classList.contains('open')){$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}
 const button=e.target.closest('[data-do]')
 if(button){e.preventDefault();const [op,v]=button.dataset.do.split(':');attempt(async()=>{
  await action(op,v)
  if(!button.isConnected&&['filter','choose','sample','own','flip','night','one','four','all','frame','mode','step'].includes(op))document.querySelector('[data-do="'+button.dataset.do+'"]')?.focus({preventScroll:true})
 })}
 if(e.target.closest('a[href^="#"]')){modal.close();$('nav').classList.remove('open');if(e.target.closest('a').hash===location.hash)draw()}
})
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f))
 attempt(async()=>{
   if(f.id.startsWith('plan-'))return sponsorshipSubmit(f,d,{state:S,call,adopt,draw,go,say,dialog})
   if(f.id==='login'){await call('enter',{code:d.code.trim()});await afterLogin();return draw()}
   if(f.id==='budget'){adopt(await call('cap',{cap:Number(d.cap)*100}));draw(false);say('Matching budget saved');return}
   if(f.id==='profile'){adopt(await call('add',{fields:fields(f),pic:Number(d.pic),name:d.name,note:d.note}));say(d.name+' added to your week');return go('lab')}
   if(f.id==='update'){adopt(await call('update',{pet:f.dataset.id,note:d.note,closed:!!d.closed,pic:Number(d.pic)}));current=null;draw(false);say('Profile updated');return}
 })
})
document.addEventListener('input',e=>{
 if(e.target.type==='range')e.target.parentElement.style.setProperty('--split',e.target.value+'%')
 if(e.target.name==='species')$('.faceOptions').innerHTML=options(Number(e.target.value))
 if(e.target.form?.id==='profile')score()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav').classList.contains('open')){$('#menu').click();$('#menu').focus()}})
document.addEventListener('change',e=>{
 const f=e.target.files?.[0];if(!f)return
 attempt(async()=>{
  if(!['image/jpeg','image/webp','image/png'].includes(f.type)||f.size>16*1024*1024)throw Error('Use a JPG, PNG or WebP under 16 MB.')
  const test=new Image(),url=URL.createObjectURL(f);test.src=url
  try{await test.decode();if(test.naturalWidth*test.naturalHeight>32000000)throw Error()}catch{URL.revokeObjectURL(url);throw Error('Choose a valid photo under 32 megapixels.')}
  if(e.target.id==='reference'){if(refPic)URL.revokeObjectURL(refPic);refPic=url;original=true}
  else {if(portraitSet[choice])URL.revokeObjectURL(portraitSet[choice].url);portraitSet[choice]={url,ext:f.type.split('/')[1]};original=false}
  draw(false)
 })
})
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',String($('nav').classList.toggle('open')))
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
window.addEventListener('hashchange',()=>draw())
window.addEventListener('online',()=>load().then(()=>draw(false)).catch(()=>say('Please reconnect.')))
window.addEventListener('offline',()=>{$('#status').textContent='Offline · Gallery only. Reconnect for sponsorships.';$('#status').hidden=false})
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
setupLocale()
const ready=Promise.all([fetch('/spotlight.json').then(r=>r.json()).then(m=>model=m),load()])
main.innerHTML='<section class="page" role="status">'+avatar(0)+'<p>Loading your week…</p></section>'
if(route()==='home')draw()
try{await ready;loading=false;if(!modal.open)draw(route()!=='home');else if($('#rescue [role="status"]'))$('#rescue [role="status"]').outerHTML=cards()}catch{loading=false;$('#status').textContent='Could not load the demo week. The art collection is still available.';$('#status').hidden=false;draw()}
