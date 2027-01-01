// Run from the repository root. This command never pushes or deploys anything.
import {readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {fingerprint,audit} from './photo-audit.mjs'
import {published} from '../web/shared.mjs'
const [kind,photo,art,confirmation,override]=process.argv.slice(2)
if(!['cat','dog'].includes(kind)||!photo||!art||confirmation!=='--approved-public')throw Error('Usage: node studio/publish.mjs cat|dog photo.jpg portrait.png --approved-public')
const id=Math.max(15,...Object.keys(published).map(Number))+1
const data={species:kind==='dog'?1:2}
const scratch=mkdtempSync(join(tmpdir(),'rescue-'))
const magick=process.env.MAGICK||'convert'
try{
 for(const [key,input,size] of [['photo',photo,960],['portrait',art,4096]]){
  const filename=resolve(input)
  if(!/\.(webp|png|jpe?g)$/i.test(filename)||!existsSync(filename))throw Error('Use an approved JPG, PNG or WebP')
  const out=join(scratch,key+'.webp')
  execFileSync(magick,[filename+'[0]','-auto-orient','-strip','-resize',size+'x'+size+'>','-quality','93',out])
  const [w,h]=execFileSync(magick,[out,'-format','%w %h','info:'],{encoding:'utf8'}).split(' ').map(Number)
  if(Math.min(w,h)<(key==='photo'?480:1000)||readFileSync(out).length>6000000)throw Error('Check image size. Minimum short edges are 480 / 1000 px. Maximum file is 6 MB.')
  data[key]='/assets/intake'+id+key+'.webp'
  if(existsSync('web'+data[key]))throw Error('Existing file at '+data[key])
 }
 const matches=audit(fingerprint(join(scratch,'photo.webp')),Object.entries(published).map(([id,p])=>({id,...fingerprint('web'+p.photo)})))
 if(matches.length&&override!=='--reviewed-similarity')throw Error('Possible reused reference: '+JSON.stringify(matches)+'. Inspect before publishing. Only append --reviewed-similarity after manual review.')
 const files=['web/shared.mjs','web/app.mjs','web/index.html','web/sw.js','build.mjs','web/journey.mjs','web/sponsorship.mjs']
 const next=files.map(f=>readFileSync(f,'utf8').replace(/gallery(\d+)/g,(_,n)=>'gallery'+(Number(n)+1)).replace(/atelier-(\d+)/g,(_,n)=>'atelier-'+(Number(n)+1)))
 if(!next[0].includes('export const published = {}')&&!/export const published = \{.+\}/.test(next[0]))throw Error('Missing operator catalog')
 next[0]=next[0].replace(/export const published = \{.*\}/,'export const published = '+JSON.stringify({...published,[id]:data}))
 for(const key of ['photo','portrait'])copyFileSync(join(scratch,key+'.webp'),'web'+data[key])
 files.forEach((f,i)=>writeFileSync(f,next[i]))
 console.log('Prepared pair',id,'for local review. Run npm test and npm run build, then review the result before pushing.')
}finally{rmSync(scratch,{recursive:true,force:true})}
