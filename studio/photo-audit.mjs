// Local operator review. No image ever leaves the operator's machine.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {published} from '../web/shared.mjs'
import {pathToFileURL} from 'node:url'
export function fingerprint(file,magick=process.env.MAGICK||'convert'){
 const bytes=readFileSync(file)
 const pixels=execFileSync(magick,[file+'[0]','-auto-orient','-colorspace','gray','-resize','9x8!','-depth','8','gray:-'])
 if(pixels.length!==72)throw Error('Could not decode a 9×8 fingerprint')
 let d=0n
 for(let y=0;y<8;y++)for(let x=0;x<8;x++)d=(d<<1n)|BigInt(pixels[y*9+x]>pixels[y*9+x+1])
 return {sha256:createHash('sha256').update(bytes).digest('hex'),dhash:d.toString(16).padStart(16,'0')}
}
export function hamming(a,b){
 let x=BigInt('0x'+a)^BigInt('0x'+b),n=0
 while(x){n++;x&=x-1n}return n
}
export function audit(candidate,references){
 return references.map(({id,...r})=>({id,exact:candidate.sha256===r.sha256,distance:hamming(candidate.dhash,r.dhash)})).filter(r=>r.exact||r.distance<=6).sort((a,b)=>a.distance-b.distance)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const file=process.argv[2];if(!file)throw Error('Usage: node studio/photo-audit.mjs candidate.jpg')
 const refs=Object.entries(published).map(([id,p])=>({id,...fingerprint('web'+p.photo)}))
 console.log(JSON.stringify({referenceCount:refs.length,review:audit(fingerprint(file),refs),note:'Heuristic review only; an empty registry or no match does not establish identity.'},null,2))
}
