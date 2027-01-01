/* Sert docs/ sous /planner-2027/, comme GitHub Pages. node tests/serveur.mjs [port] */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../docs'),B='/planner-2027/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json'};
http.createServer((q,s)=>{const u=new URL(q.url,'http://x').pathname;if(!u.startsWith(B)){s.writeHead(404);return s.end()}const f=path.join(R,path.normalize('/'+(u.slice(B.length)||'index.html')));fs.readFile(f,(e,b)=>{s.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});s.end(b)})}).listen(+process.argv[2]||8787);
/* faux Cloudflare sur le port 8788 : même Worker, base SQLite en mémoire, compte test@exemple.fr / motdepasse */
import{DatabaseSync}from'node:sqlite';import{pbkdf2Sync,createHash}from'node:crypto';
const api=(await import('../server/worker.js')).default,db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,hash TEXT,salt TEXT,created INTEGER);CREATE TABLE sessions(token TEXT PRIMARY KEY,uid INTEGER,expire INTEGER);CREATE TABLE items(uid INTEGER,col TEXT,id TEXT,data TEXT,maj INTEGER,del INTEGER DEFAULT 0,PRIMARY KEY(uid,col,id));CREATE TABLE essais(ip TEXT,t INTEGER);CREATE TABLE codes(h TEXT PRIMARY KEY,uid INTEGER,expire INTEGER)');
db.prepare('INSERT INTO users VALUES(1,?,?,?,0)').run('test@exemple.fr',pbkdf2Sync('motdepasse','sel',1000,32,'sha256').toString('hex'),'sel');
db.prepare('INSERT INTO codes VALUES(?,1,?)').run(createHash('sha256').update('ABCD2345').digest('hex'),Date.now()+1e7);
const depart=process.argv[3]&&JSON.parse(fs.readFileSync(process.argv[3])).data;if(depart)for(const c in depart)for(const i in depart[c])db.prepare('INSERT INTO items VALUES(1,?,?,?,?,0)').run(c,i,JSON.stringify(depart[c][i]),1798555000000);
const st=(q,a=[])=>({bind:(...b)=>st(q,b),run:async()=>({meta:{changes:Number(db.prepare(q).run(...a).changes)}}),first:async()=>db.prepare(q).get(...a)||null,all:async()=>({results:db.prepare(q).all(...a)})});
const DB={prepare:q=>st(q),batch:async L=>{const r=[];for(const x of L)r.push(await x.run());return r}};
http.createServer(async(q,s)=>{const c=[];for await(const x of q)c.push(x);const r=await api.fetch(new Request('http://localhost:8788'+q.url,{method:q.method,headers:q.headers,body:q.method==='POST'?Buffer.concat(c):undefined}),{DB,ITER:1000,SITE:'http://localhost:'+(process.argv[2]||8787)});s.writeHead(r.status,Object.fromEntries(r.headers));s.end(await r.text())}).listen(8788);
