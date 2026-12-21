const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('mnmFiles',{write:(n,t)=>ipcRenderer.invoke('bk:write',n,t),list:()=>ipcRenderer.invoke('bk:list'),read:n=>ipcRenderer.invoke('bk:read',n),open:()=>ipcRenderer.invoke('bk:open')});

contextBridge.exposeInMainWorld('mnmOverlay',{get:()=>ipcRenderer.invoke('ov:get'),set:o=>ipcRenderer.invoke('ov:set',o),onState:f=>{ipcRenderer.on('ov:state',(e,s)=>f(s))},onToggleCamp:f=>{ipcRenderer.on('wb:toggle',()=>f())}});

contextBridge.exposeInMainWorld('mnmChars',{root:()=>ipcRenderer.invoke('ch:root'),pick:()=>ipcRenderer.invoke('ch:pick'),sig:()=>ipcRenderer.invoke('ch:sig'),read:s=>ipcRenderer.invoke('ch:read',s),plRead:o=>ipcRenderer.invoke('pl:read',o)});

contextBridge.exposeInMainWorld('mnmUpd',{state:()=>ipcRenderer.invoke('upd:state'),check:()=>ipcRenderer.invoke('upd:check'),apply:()=>ipcRenderer.invoke('upd:apply'),reset:()=>ipcRenderer.invoke('upd:reset')});
