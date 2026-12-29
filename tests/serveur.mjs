/* Sert docs/ sous /planner-2027/, comme GitHub Pages. node tests/serveur.mjs [port] */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../docs'),B='/planner-2027/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json'};
http.createServer((q,s)=>{const u=new URL(q.url,'http://x').pathname;if(!u.startsWith(B)){s.writeHead(404);return s.end()}const f=path.join(R,path.normalize('/'+(u.slice(B.length)||'index.html')));fs.readFile(f,(e,b)=>{s.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});s.end(b)})}).listen(+process.argv[2]||8787);
