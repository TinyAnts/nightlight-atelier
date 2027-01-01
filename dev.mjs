import http from 'node:http'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import worker from './worker.mjs'
const sql=new DatabaseSync(':memory:')
export const DB={prepare(txt){const stmt=()=>sql.prepare(txt);let args=[];return {bind(...values){args=values;return this},first(){return stmt().get(...args)},run(){return stmt().run(...args)},all(){return {results:stmt().all(...args)}}}},async batch(statements){sql.exec('BEGIN');try{let rs=statements.map(x=>x.run());sql.exec('COMMIT');return rs}catch(err){sql.exec('ROLLBACK');throw err}}}
if(process.argv[1]===import.meta.filename){
const server=http.createServer(async(req,res)=>{
try{
 const url=new URL(req.url,'http://'+req.headers.host),file=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname
 if(file.startsWith('/api/')){
  const parts=[];for await(const chunk of req)parts.push(chunk)
  const headers=new Headers(req.headers);headers.delete('origin')
  const result=await worker.fetch(new Request(url,{method:req.method,headers,body:req.method==='POST'?Buffer.concat(parts):undefined}),{DB})
  res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text())
 }else{
 const data=await readFile('./web'+file)
 res.writeHead(200,{'content-type':({'.webp':'image/webp','.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.webmanifest':'application/manifest+json','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream'});res.end(data)}
}catch{res.writeHead(404);res.end()}})
server.listen(Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||5173,'127.0.0.1')
}
