const {app,BrowserWindow,shell,Menu,ipcMain,globalShortcut,screen,dialog,net}=require('electron');
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const OLDNAME='Monsters and Memories Guidebook';
/* One-time move from the old app name: copy saved data and backups into the new folders, never delete the old ones */
(function(){try{const cp=(a,b,f)=>fs.cpSync(a,b,{recursive:true,filter:f});
 const nu=app.getPath('userData'),old=path.join(path.dirname(nu),OLDNAME);
 if(old!==nu&&fs.existsSync(path.join(old,'Local Storage'))&&!fs.existsSync(path.join(nu,'Local Storage')))cp(old,nu,p=>!/(Singleton|lockfile|\.lock$|Cache|GPUCache|Code Cache)/i.test(path.basename(p)));
 const dn=path.join(app.getPath('documents'),'Camp Tools'),dold=path.join(app.getPath('documents'),OLDNAME);
 if(fs.existsSync(dold)&&!fs.existsSync(dn))cp(dold,dn)}catch(x){}})();
const dir=()=>path.join(app.getPath('documents'),'Camp Tools','Backups');
const OK=/^backup-\d{4}-\d{2}-\d{2}(-\d+)?\.json$/;
ipcMain.handle('bk:write',(e,name,text)=>{try{if(!OK.test(name)||typeof text!=='string'||text.length>50e6)return false;
 fs.mkdirSync(dir(),{recursive:true});fs.writeFileSync(path.join(dir(),name),text);
 fs.readdirSync(dir()).filter(f=>OK.test(f)).sort().slice(0,-10).forEach(f=>{try{fs.unlinkSync(path.join(dir(),f))}catch(x){}});return true}catch(x){return false}});
ipcMain.handle('bk:list',()=>{try{return fs.readdirSync(dir()).filter(f=>OK.test(f)).sort().reverse()}catch(x){return[]}});
ipcMain.handle('bk:read',(e,name)=>{if(!OK.test(name))return null;try{return fs.readFileSync(path.join(dir(),name),'utf8')}catch(x){return null}});
ipcMain.handle('bk:open',()=>{try{fs.mkdirSync(dir(),{recursive:true});return shell.openPath(dir())}catch(x){return''}});

/* ---- character ledgers (read-only) ---- */
const LEDGER=/^([A-Za-z0-9_\-]{1,40})_Character_(\d{4}-\d{2}-\d{2})\.json$/,SAFEN=/^[A-Za-z0-9_\- .']{1,64}$/;
const rootFile=()=>path.join(app.getPath('userData'),'game-folder.txt');
const defRoot=()=>path.join(app.getPath('home'),'AppData','LocalLow','Niche Worlds Cult','Monsters and Memories');
const isDir=p=>{try{return fs.statSync(p).isDirectory()}catch(x){return false}};
function curRoot(){try{const t=fs.readFileSync(rootFile(),'utf8').trim();if(t&&isDir(t))return t}catch(x){}return defRoot()}
function scan(root){const out=[];try{for(const sv of fs.readdirSync(root)){if(!SAFEN.test(sv))continue;const sp=path.join(root,sv);if(!isDir(sp))continue;
 for(const ch of fs.readdirSync(sp)){if(!SAFEN.test(ch))continue;const lp=path.join(sp,ch,'Ledger');if(!isDir(lp))continue;
  for(const f of fs.readdirSync(lp)){const m=LEDGER.exec(f);if(!m)continue;try{const st=fs.statSync(path.join(lp,f));if(st.isFile()&&st.size<40e6)out.push({server:sv,char:ch,day:m[2],full:path.join(lp,f),mtime:st.mtimeMs,size:st.size})}catch(x){}}}}}catch(x){}return out}
ipcMain.handle('ch:root',()=>{const r=curRoot();return {root:r,found:scan(r).length>0}});
ipcMain.handle('ch:pick',async()=>{const r=await dialog.showOpenDialog(win||undefined,{title:'Choose the Monsters and Memories data folder',properties:['openDirectory'],defaultPath:curRoot()});
 if(r.canceled||!r.filePaths[0])return {cancelled:true};const p=r.filePaths[0];if(!scan(p).length)return {error:'No character ledger files were found in that folder. Pick the folder named Monsters and Memories inside LocalLow > Niche Worlds Cult.',root:p};
 try{fs.writeFileSync(rootFile(),p)}catch(x){}return {root:p,found:true}});
ipcMain.handle('ch:sig',()=>{const L=scan(curRoot());let m=0,z=0;L.forEach(f=>{m=Math.max(m,f.mtime);z+=f.size});return L.length+':'+Math.round(m)+':'+z});
ipcMain.handle('ch:read',(e,since)=>{since=+since||0;const L=scan(curRoot()),newest={};L.forEach(f=>{const k=f.server+'/'+f.char;if(!newest[k]||f.day>newest[k].day)newest[k]=f});
 return L.filter(f=>f.mtime>since||newest[f.server+'/'+f.char]===f).map(f=>{try{return {server:f.server,char:f.char,day:f.day,mtime:f.mtime,text:fs.readFileSync(f.full,'utf8')}}catch(x){return null}}).filter(Boolean)});
ipcMain.handle('pl:read',(e,off)=>{try{const f=path.join(curRoot(),'Player.log'),st=fs.statSync(f);off=Math.max(0,+off||0);let reset=false;if(st.size<off){off=0;reset=true}
 let start=off;if(st.size-start>4e6)start=st.size-4e6;const len=st.size-start;if(len<=0)return {off:st.size,text:'',reset,mtime:st.mtimeMs};
 const fd=fs.openSync(f,'r');const buf=Buffer.alloc(len);try{fs.readSync(fd,buf,0,len,start)}finally{fs.closeSync(fd)}
 const nl=buf.lastIndexOf(10);if(nl<0)return {off:start,text:'',reset,mtime:st.mtimeMs};
 return {off:start+nl+1,text:buf.slice(0,nl+1).toString('utf8'),reset,mtime:st.mtimeMs}}catch(x){return {off:0,text:'',missing:true}}});

/* ---- content updates: the guide itself updates from a public GitHub repo; the app shell does not ---- */
const FEED=process.env.MNM_FEED||'https://raw.githubusercontent.com/brettcarme-byte/mnm-guidebook-updates/main/',SHELL=2;
const cdir=()=>path.join(app.getPath('userData'),'content'),bundled=()=>path.join(__dirname,'index.html');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),bOf=t=>{const m=/const BUILD="(\d{4}-\d{2}-\d{2}-\d{2})"/.exec(t);return m?m[1]:''};
const bundledBuild=()=>{try{return bOf(fs.readFileSync(bundled(),'utf8'))}catch(e){return''}};
function stagedMeta(){try{const m=JSON.parse(fs.readFileSync(path.join(cdir(),'meta.json'),'utf8')),b=fs.readFileSync(path.join(cdir(),'index.html'));
 if(sha(b)===m.sha256&&bOf(b.toString('utf8'))===m.build&&m.build>bundledBuild())return m}catch(e){}return null}
const pagePath=()=>stagedMeta()?path.join(cdir(),'index.html'):bundled();
async function fetchLim(url,max){const r=await net.fetch(url,{headers:{'cache-control':'no-cache'}});if(!r.ok)throw new Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length>max)throw new Error('File too large');return b}
ipcMain.handle('upd:state',()=>({build:(stagedMeta()||{}).build||bundledBuild(),bundled:bundledBuild(),staged:!!stagedMeta(),shell:SHELL}));
ipcMain.handle('upd:check',async()=>{try{const j=JSON.parse((await fetchLim(FEED+'latest.json',65536)).toString('utf8'));
 if(!/^\d{4}-\d{2}-\d{2}-\d{2}$/.test(j.build||'')||!/^[a-f0-9]{64}$/.test(j.sha256||''))throw new Error('The update notice is not valid');
 const cur=(stagedMeta()||{}).build||bundledBuild(),notes=String(j.notes||'').slice(0,500);
 if(j.build<=cur)return {status:'current',build:cur};
 if((+j.shell||1)>SHELL)return {status:'shell',build:j.build,notes};
 const b=await fetchLim(FEED+'index.html',8e6);if(sha(b)!==j.sha256)throw new Error('The download did not match its checksum, so it was not used');
 if(bOf(b.toString('utf8'))!==j.build)throw new Error('The download is not the version announced');
 fs.mkdirSync(cdir(),{recursive:true});fs.writeFileSync(path.join(cdir(),'index.html'),b);fs.writeFileSync(path.join(cdir(),'meta.json'),JSON.stringify({build:j.build,sha256:j.sha256,got:Date.now()}));
 return {status:'ready',build:j.build,notes}}catch(e){return {status:'error',error:String(e&&e.message||e)}}});
ipcMain.handle('upd:apply',()=>{if(win&&!win.isDestroyed()){win.loadFile(pagePath());watch();return true}return false});
ipcMain.handle('upd:reset',()=>{try{fs.rmSync(cdir(),{recursive:true,force:true})}catch(e){}if(win&&!win.isDestroyed())win.loadFile(bundled());return true});
function watch(){if(!stagedMeta()||!win)return;const w=win;setTimeout(()=>{if(w.isDestroyed())return;w.webContents.executeJavaScript('window.__mnmOk===true').then(ok=>{if(!ok){try{fs.rmSync(cdir(),{recursive:true,force:true})}catch(e){}w.loadFile(bundled())}}).catch(()=>{})},25000)}
let win=null,ov={on:false,opacity:0.85,through:false,hidden:false},saved=null;
function applyOv(){if(!win||win.isDestroyed())return;
 if(ov.on){if(!saved)saved=win.getBounds();
  win.setAlwaysOnTop(true,'screen-saver');try{win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true})}catch(x){}
  win.setOpacity(ov.opacity);win.setIgnoreMouseEvents(!!ov.through,{forward:true})}
 else{win.setIgnoreMouseEvents(false);win.setOpacity(1);win.setAlwaysOnTop(false);try{win.setVisibleOnAllWorkspaces(false)}catch(x){}
  ov.through=false;if(saved){win.setBounds(saved);saved=null}}
 win.webContents.send('ov:state',{on:ov.on,opacity:ov.opacity,through:ov.through})}
function toCompact(){const d=screen.getDisplayMatchingPoint?screen.getPrimaryDisplay().workArea:{x:0,y:0,width:1280,height:800};
 win.setBounds({x:d.x+d.width-500,y:d.y+40,width:480,height:Math.min(760,d.height-80)})}
function setOv(o){if(!o||typeof o!=='object')return ov;
 if(typeof o.opacity==='number')ov.opacity=Math.min(1,Math.max(0.3,o.opacity));
 if(typeof o.through==='boolean')ov.through=ov.on&&o.through;
 if(typeof o.on==='boolean'){const was=ov.on;ov.on=o.on;if(ov.on&&!was){applyOv();toCompact();return ov}}
 applyOv();return ov}
ipcMain.handle('ov:get',()=>({on:ov.on,opacity:ov.opacity,through:ov.through}));
ipcMain.handle('ov:set',(e,o)=>{setOv(o);return {on:ov.on,opacity:ov.opacity,through:ov.through}});
function keys(){const reg=(k,f)=>{try{globalShortcut.register(k,f)}catch(x){}};
 reg('CommandOrControl+Alt+O',()=>setOv({on:!ov.on}));
 reg('CommandOrControl+Alt+G',()=>{if(ov.on)setOv({through:!ov.through})});
 reg('CommandOrControl+Alt+H',()=>{if(!win)return;if(win.isVisible()&&!win.isMinimized())win.hide();else{win.show()}});
 reg('CommandOrControl+Alt+Up',()=>{if(ov.on)setOv({opacity:ov.opacity+0.1})});
 reg('CommandOrControl+Alt+Down',()=>{if(ov.on)setOv({opacity:ov.opacity-0.1})});
 reg('CommandOrControl+Alt+C',()=>{if(win&&!win.isDestroyed())win.webContents.send('wb:toggle')})}
function create(){
  const w=new BrowserWindow({width:1280,height:850,title:'Camp Tools',icon:path.join(__dirname,'assets','icon256.png'),autoHideMenuBar:true,webPreferences:{contextIsolation:true,sandbox:true,preload:path.join(__dirname,'preload.js')}});
  win=w;w.on('closed',()=>{win=null});Menu.setApplicationMenu(null);
  w.loadFile(pagePath());watch();w.webContents.on('did-fail-load',(e,c,d,u,main)=>{if(main&&stagedMeta()){try{fs.rmSync(cdir(),{recursive:true,force:true})}catch(x){}w.loadFile(bundled())}});
  w.webContents.setWindowOpenHandler(({url})=>{ if(/^https:\/\//.test(url)) shell.openExternal(url); return {action:'deny'}; });
  w.webContents.on('will-navigate',(e,url)=>{ if(!url.startsWith('file:')){ e.preventDefault(); if(/^https:\/\//.test(url)) shell.openExternal(url);} });
}
app.whenReady().then(()=>{create();keys()});
app.on('will-quit',()=>globalShortcut.unregisterAll());
app.on('window-all-closed',()=>app.quit());
