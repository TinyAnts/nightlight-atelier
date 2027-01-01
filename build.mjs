import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {collection,galleryKeys,published} from './web/shared.mjs'
for(const k of [...Object.keys(collection),...galleryKeys.map(k=>k+"-sm"),"animals","house","friends","paint","salon","pups","kittens","room"])if(file('web/assets/'+k+'.webp').length<1024)throw Error('Missing artwork')
if(createHash('sha256').update(file('web/spotlight.json')).digest('hex')!=='f852d0eb363409a25c50342167646f9a589568c6ddce19af6e5c09d54faf598a')throw Error('Model hash mismatch')
console.log('Verified all art assets and Kaggle export')

const sw=file('web/sw.js','utf8'), html=file('web/index.html','utf8'), app=file('web/app.mjs','utf8')
for (const [source,asset] of [[html,'app.mjs'],[html,'style.css'],[app,'shared.mjs']]){
 if(!source.includes(asset+'?v=gallery10')||!sw.includes(asset+'?v=gallery10'))throw Error('PWA version mismatch for '+asset)
}
for(const [id,p] of Object.entries(published)){
 if(!/^[1-9][0-9]+$/.test(id)||Number(id)<16||![1,2].includes(p.species))throw Error('Invalid intake entry')
 for(const k of ['photo','portrait'])if(p[k]!=='/assets/intake'+id+k+'.webp'||file('web'+p[k]).length<1024)throw Error('Invalid intake image')
}

const {execFileSync}=await import('node:child_process')
execFileSync(process.execPath,['research/render-evidence.mjs','--check'])
