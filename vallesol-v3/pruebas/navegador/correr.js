// uso: ini.js html puerto ancho alto etiqueta movil ; ejecuta pasos.js (expresiones) y toma fotos
const [html,port,w,h,tag,movil]=Deno.args, S=Deno.cwd();
const pr=new Deno.Command('/usr/bin/chromium',{args:['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+S+'/perfil'+port,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','about:blank'],stdout:'null',stderr:'null'}).spawn();
const z=(ms)=>new Promise(r=>setTimeout(r,ms)); setTimeout(()=>{console.log('TOPE');try{pr.kill()}catch{};Deno.exit(2)},105000);
let T; for(let i=0;i<60&&!T;i++){ try{T=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page')}catch{} await z(200); }
const ws=new WebSocket(T.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let n=0; const P=new Map(), errs=[];
ws.onmessage=(e)=>{const m=JSON.parse(e.data); if(m.id){P.get(m.id)(m);P.delete(m.id)} else if(m.method==='Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description||'').slice(0,300)); else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errs.push('console: '+m.params.args.map(a=>a.value||a.description).join(' ').slice(0,300));};
const c=(method,params={})=>new Promise(r=>{const id=++n;P.set(id,r);ws.send(JSON.stringify({id,method,params}))});
const ev=async(x)=>{const r=await c('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true}); if(r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description||'eval'); return r.result.result.value;};
const foto=async(f)=>{const r=await c('Page.captureScreenshot',{format:'png'}); Deno.writeFileSync(`${S}/${tag}-${f}.png`,Uint8Array.from(atob(r.result.data),q=>q.charCodeAt(0)));};
const clic=async(q)=>{const r=await ev(`(()=>{const b=document.querySelector(${JSON.stringify(q)});if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [x,y,b.contains(document.elementFromPoint(x,y))]})()`); if(!r||!r[2]) {console.log('NO CLICABLE',q,r);} if(r) for(const type of ['mousePressed','mouseReleased']) await c('Input.dispatchMouseEvent',{type,x:r[0],y:r[1],button:'left',clickCount:1}); await z(500);};
try{ await c('Runtime.enable'); await c('Page.enable'); await c('Emulation.setDeviceMetricsOverride',{width:+w,height:+h,deviceScaleFactor:1,mobile:!!movil});
 await c('Page.navigate',{url:'file://'+html}); for(let i=0;i<100;i++){ if(await ev('!!(window.vallesol&&window.V3&&V3.Inicio&&document.querySelector("#bNueva"))').catch(()=>0)) break; await z(200);}
 const pasos=(await import(new URL(Deno.args[6]||'barrio.js',import.meta.url).href)).default; await pasos({ev,foto,clic,z,c});
}catch(e){console.log('FALLO',e.message)} console.log('ERRORES',errs.length,[...new Set(errs)].slice(0,6).join('\n')); pr.kill(); Deno.exit(0);
