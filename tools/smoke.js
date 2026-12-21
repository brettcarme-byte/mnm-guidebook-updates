// Usage: NODE_PATH=$(npm root -g) node tools/smoke.js index.html   (needs playwright)
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(process.argv[2]||'index.html'));await p.waitForTimeout(500);
const n=await p.locator('#navlinks a').count();console.log('nav links',n);
for(const id of await p.evaluate(()=>CHAPTERS.map(c=>c[0]))){await p.evaluate(i=>go(i),id);if(!(await p.innerText('#main')).trim())errs.push('empty chapter '+id)}
await p.evaluate(()=>{S.notes.push({id:'t',t:'x',txt:'x'});save()});
console.log(errs.length?'FAIL '+JSON.stringify(errs):'PASS');await b.close();process.exit(errs.length?1:0)})()
