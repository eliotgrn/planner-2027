/* Faux Cloudflare : sert public/ et la fonction API avec une base SQLite en mémoire. node tests/serveur.mjs [port] [seed.json] */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import{DatabaseSync}from'node:sqlite';import{fileURLToPath,pathToFileURL}from'node:url';import os from'node:os';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'pl-')),'api.mjs');fs.copyFileSync(R+'/functions/api/[[path]].js',tmp);
const{onRequest}=await import(pathToFileURL(tmp));const db=new DatabaseSync(':memory:');
const st=(q,a=[])=>({bind:(...b)=>st(q,b),run:async()=>{const r=db.prepare(q).run(...a);return{meta:{last_row_id:Number(r.lastInsertRowid)}}},first:async c=>{const r=db.prepare(q).get(...a);return r?c?r[c]:r:null},all:async()=>({results:db.prepare(q).all(...a)})});
const DB={prepare:q=>st(q),batch:async L=>{for(const x of L)await x.run()}};
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json'};
const port=+process.argv[2]||8787;
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://localhost:'+port);if(u.pathname.startsWith('/api/')){const c=[];for await(const x of q)c.push(x);const r=await onRequest({request:new Request(u,{method:q.method,headers:q.headers,body:q.method==='GET'?undefined:Buffer.concat(c)}),env:{DB,VIE_ITER:1000}});const h=Object.fromEntries(r.headers);s.writeHead(r.status,h);return s.end(await r.text())}
 const f=path.join(R,'public',u.pathname==='/'?'index.html':path.normalize(u.pathname));fs.readFile(f,(e,b)=>{s.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});s.end(b)})}).listen(port,async()=>{
 const seed=process.argv[3];if(seed){const o='http://localhost:'+port,h={'content-type':'application/json','x-vie':'1'},r=await fetch(o+'/api/inscription',{method:'POST',headers:h,body:JSON.stringify({email:'test@exemple.fr',mdp:'motdepasse'})}),k=r.headers.get('set-cookie').split(';')[0],L=JSON.parse(fs.readFileSync(seed));for(let i=0;i<L.length;i+=400)await fetch(o+'/api/sync',{method:'POST',headers:{...h,cookie:k},body:JSON.stringify({items:L.slice(i,i+400)})})}
 console.log('prêt')});
