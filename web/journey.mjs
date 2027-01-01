// A rescue's journey is based on the saved demo week and its operator's updates.
// A certificate is a keepsake generated on this device, not a financial receipt.
import {published,pairedURL} from './shared.mjs?v=gallery10'

const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x])
const money=v=>'RM'+(Math.max(0,Number(v)||0)/100).toFixed(2)
const plural=(n,w)=>n+' '+w+(n===1?'':'s')
const date=t=>typeof t==='number'&&Number.isFinite(t)&&t>0?new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Earlier update'
const validPic=pic=>Number.isSafeInteger(pic)&&(pic>=0&&pic<=15||Object.hasOwn(published,pic))
const cleanPhotos=updates=>updates.filter(u=>u&&typeof u.note==='string'&&typeof u.closed==='boolean').slice(-12)

export function journeyState(p,state){
 if(!p||!Array.isArray(p.days))return null
 const counts=state?.receipts?.filter(r=>r.pet===p.id)||[]
 const personalNights=counts.reduce((sum,r)=>sum+(Array.isArray(r.days)?r.days.length:0),0)
 const personalNet=counts.reduce((sum,r)=>sum+(Number(r.net)||0),0)
 const personalMatch=counts.reduce((sum,r)=>sum+(Number(r.match)||0),0)
 const updates=cleanPhotos(Array.isArray(p.updates)?p.updates:[])
 if(!updates.length)updates.push({when:null,note:p.note,closed:!!p.closed,pic:p.pic})
 return {covered:new Set(p.days.filter(d=>Number.isInteger(d)&&d>=0&&d<=6)).size,closed:!!p.closed,archived:!!p.archived,personalNights,personalNet,personalMatch,updates}
}

export function renderJourney(p,state,photo){
 const j=journeyState(p,state)
 if(!j)return ''
 const name=esc(p.name)
 const stage=j.archived?'Listing archived':j.closed?'Adopted in this demo':j.covered===7?'Week fully covered':'Waiting for a home'
 const entries=j.updates.slice().reverse().map((u,i)=>{
 const thumb={...p,pic:validPic(u.pic)?u.pic:p.pic}
 return `<li><div class="journey-thumb">${photo(thumb)}</div><div class="journey-note"><small>${esc(u.when?date(u.when):'Starting note')}${i===0?' · Latest':''}${u.closed?' · Marked adopted':''}</small><p>${esc(u.note)}</p></div></li>`
 }).join('')
 return `<section class="journey" aria-label="${name}’s rescue journey">
 <div class="journey-header"><div><small>Rescue journey · Demo</small><h3>${name}’s story</h3></div><span class="journey-status">${stage}</span></div>
 <div class="journey-progress"><div><b>${j.covered} / 7 nights covered</b><div class="journey-dots" role="img" aria-label="${j.covered} of 7 nights covered">${Array.from({length:7},(_,i)=>`<span class="${i<j.covered?'covered':''}"></span>`).join('')}</div></div><small>${j.closed?'Care calendar closed.':j.covered===7?'Thank you for covering the week.':`${7-j.covered} open ${7-j.covered===1?'night':'nights'}`}</small></div>
 ${j.personalNights?`<div class="journey-personal"><b>Your part in this story</b><span>${plural(j.personalNights,'night')} · ${money(j.personalNet+j.personalMatch)} simulated care including match</span><a class="text" href="#history">Open your keepsakes</a></div>`:''}
 <h4>Care updates</h4><ol class="journey-events">${entries}</ol>
 <small>Updates are written by the demo rescuer. No real animal or payment is represented.</small>
 </section>`
}

export function renderGiftPanel(r,p,photo){
 if(!r||!Array.isArray(r.days)||!r.days.length)return ''
 const name=esc(r.name)
 return `<section class="journey certificate-panel" aria-label="Gift keepsake"><div class="journey-header"><div><small>Keep or give</small><h3>A little piece of ${name}’s story</h3></div></div>
 <div class="certificate-preview"><div class="certificate-thumb">${p?photo(p):''}</div><div><small>NIGHTLIGHT ATELIER</small><b>${name} · ${plural(r.days.length,'night')}</b><span>Demo sponsorship keepsake</span></div></div>
 <p>Make a high-resolution digital thank-you card for yourself or a friend. The gift details stay on this device, and there is no charge.</p>
 <label>Dedicated to (optional)<input id="gift-recipient" maxlength="44" placeholder="Name or occasion" autocomplete="off"></label>
 <label>A short message (optional)<textarea id="gift-message" maxlength="100" rows="2" placeholder="A little care in your honour"></textarea></label>
 <div class="journey-buttons"><button type="button" class="pill small" data-do="certificate">Save keepsake (PNG)</button><button type="button" class="outline small" data-do="sharecertificate">Share keepsake</button></div><small>For a simulated contribution. No tax value. No email or other contact details collected.</small></section>`
}

// No certificate data or names are persisted, transmitted or embedded as metadata.
export function certificateDetails(r,{recipient='',message=''}={}){
 if(!r||!Array.isArray(r.days)||!r.days.length||r.days.length>7)throw Error('Open a demo receipt first.')
 return {pet:String(r.name||'Rescue pet').slice(0,30),nights:r.days.length,care:money((Number(r.net)||0)+(Number(r.match)||0)),gift:money(r.gross),match:money(r.match),reference:String(r.id||'').slice(0,8),recipient:String(recipient).trim().slice(0,44),message:String(message).trim().slice(0,100)}
}

export function artworkSource(pic){
 if(!validPic(pic))return null
 const pair=pairedURL(pic)
 if(pair)return {url:pair,sheet:false}
 if(pic<8)return {url:'/assets/'+(pic<4?'paint':'salon')+'.webp',sheet:true,col:pic%2,row:Math.floor(pic%4/2)}
 if(published[pic]?.photo)return {url:published[pic].photo,sheet:false}
 return {url:'/assets/'+['animals','friends','pups','kittens'][Math.floor(pic/4)]+'.webp',sheet:true,col:pic%2,row:Math.floor(pic%4/2)}
}

function paintPortrait(ctx,image,src,x,y,w,h){
 const sw=image.naturalWidth/(src.sheet?2:1),sh=image.naturalHeight/(src.sheet?2:1),sx=sw*(src.col||0),sy=sh*(src.row||0)
 const ratio=Math.max(w/sw,h/sh),rw=w/ratio,rh=h/ratio
 ctx.drawImage(image,sx+(sw-rw)/2,sy+(sh-rh)/2,rw,rh,x,y,w,h)
}
function multiline(ctx,text,x,y,maxWidth,lineHeight,maxLines){
 // Force overly long words to fit too. Nothing can overflow the card panel.
 const chars=String(text);let line='',lines=[]
 for(const c of chars){
   if(ctx.measureText(line+c).width>maxWidth&&line){const cut=line.lastIndexOf(' ');if(cut>0){lines.push(line.slice(0,cut));line=line.slice(cut+1)+c}else{lines.push(line);line=c}}
   else line+=c
 }
 if(line)lines.push(line)
 if(lines.length>maxLines){lines=lines.slice(0,maxLines);while(ctx.measureText(lines.at(-1)+'…').width>maxWidth)lines[lines.length-1]=lines.at(-1).slice(0,-1);lines[lines.length-1]+='…'}
 lines.forEach((v,i)=>ctx.fillText(v,x,y+i*lineHeight));return y+lines.length*lineHeight
}
function fitText(ctx,text,x,y,width,size,font){
 let px=size;ctx.font=px+'px '+font
 while(ctx.measureText(text).width>width&&px>23){ctx.font=--px+'px '+font}
 ctx.fillText(text,x,y,width)
}
async function loadPicture(src){
 if(!src)return null
 const picture=new Image();picture.src=src.url
 try{await picture.decode();return picture}catch{return null}
}
export async function makeCertificate(r,p,detail){
 const d=certificateDetails(r,detail),canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1320
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Your browser cannot create a keepsake.')
 const cream='#fbf6e8',gold='#e3c18d',forest='#16372d',muted='#545e50'
 ctx.fillStyle=forest;ctx.fillRect(0,0,1920,1320);ctx.strokeStyle=gold;ctx.lineWidth=3;ctx.strokeRect(36,36,1848,1248);ctx.strokeRect(50,50,1820,1220)
 ctx.fillStyle=cream;ctx.fillRect(110,110,1700,1100)
 ctx.fillStyle=forest;ctx.fillRect(146,146,810,1028)
 const src=artworkSource(p?.pic),picture=await loadPicture(src)
 if(picture){ctx.save();ctx.beginPath();ctx.rect(181,181,740,870);ctx.clip();paintPortrait(ctx,picture,src,181,181,740,870);ctx.restore();ctx.strokeStyle=gold;ctx.lineWidth=5;ctx.strokeRect(181,181,740,870)}
 else {ctx.strokeStyle=gold;ctx.lineWidth=4;ctx.strokeRect(181,181,740,870);ctx.fillStyle=gold;ctx.font='88px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✳',551,590);ctx.textAlign='left';ctx.textBaseline='alphabetic'}
 ctx.fillStyle=cream;ctx.font='30px Georgia';ctx.textAlign='center';ctx.fillText(d.pet,551,1120,690);ctx.textAlign='left';
 const x=1020,w=724;ctx.fillStyle=forest;ctx.font='26px Arial';ctx.fillText('NIGHTLIGHT ATELIER',x,235)
 ctx.fillStyle='#935128';ctx.font='30px Arial';ctx.fillText('A KEEPSAKE OF CARE',x,300)
 ctx.fillStyle=forest;fitText(ctx,`${d.nights} ${d.nights===1?'night':'nights'} for ${d.pet}`,x,390,w,74,'Georgia');ctx.fillStyle=muted;ctx.font='30px Arial';ctx.fillText('In this fictional shelter demo',x,446)
 ctx.strokeStyle='#c9b184';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,487);ctx.lineTo(x+w,487);ctx.stroke()
 if(d.recipient){ctx.fillStyle=muted;ctx.font='24px Arial';ctx.fillText('DEDICATED TO',x,542);ctx.fillStyle=forest;fitText(ctx,d.recipient,x,604,w,50,'Georgia')}
 else {ctx.fillStyle=forest;ctx.font='48px Georgia';ctx.fillText('Thank you for trying',x,570,w);ctx.fillText('a little act of care.',x,625,w)}
 if(d.message){ctx.fillStyle=muted;ctx.font='italic 30px Georgia';multiline(ctx,d.message,x,678,w,41,3)}
 ctx.fillStyle=forest;ctx.font='38px Georgia';ctx.fillText(d.care+' toward demo care',x,868,w);ctx.fillStyle=muted;ctx.font='25px Arial';ctx.fillText('Gift '+d.gift+' · Separate match '+d.match,x,917,w)
 ctx.strokeStyle='#c9b184';ctx.beginPath();ctx.moveTo(x,963);ctx.lineTo(x+w,963);ctx.stroke();ctx.fillStyle=forest;ctx.font='bold 27px Arial';ctx.fillText('SIMULATION · NO CHARGE',x,1017,w);ctx.fillStyle=muted;ctx.font='24px Arial';ctx.fillText('Reference '+d.reference+' · No tax value',x,1063,w);ctx.fillText('pet.aivet.work',x,1106,w)
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not create the card. Try again.')),'image/png'))
}
function download(blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Nightlight-care-keepsake.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30_000)}
export async function saveCertificate(r,p,detail){download(await makeCertificate(r,p,detail));return 'Keepsake saved to downloads.'}
export async function shareCertificate(r,p,detail){
 const blob=await makeCertificate(r,p,detail),file=new File([blob],'Nightlight-care-keepsake.png',{type:'image/png'}),data={files:[file],title:'Nightlight Atelier · Demo keepsake'}
 try{if(navigator.canShare?.(data)){await navigator.share(data);return 'Keepsake shared.'}}catch(e){if(e.name==='AbortError')return '';}
 download(blob);return 'Keepsake saved. Attach the PNG to a message or post.'
}
