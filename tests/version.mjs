/* les quatre numéros de version doivent être identiques */
import fs from'node:fs';const l=f=>fs.readFileSync(new URL('../docs/'+f,import.meta.url),'utf8'),h=l('index.html');
const v=[l('sw.js').match(/N="(\d+)"/)[1],h.match(/data-ver="(\d+)"/)[1],l('app.js').match(/VER='(\d+)'/)[1],...[...h.matchAll(/\?v=(\d+)/g)].map(x=>x[1])];
if(new Set(v).size>1){console.log('VERSIONS DIFFÉRENTES',v);process.exit(1)}console.log('version',v[0]);
