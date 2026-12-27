// arnés: abre el juego sin dibujar y con la simulación en manos de la prueba
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs');
module.exports = async (html, fn, o={}) => {
 const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--js-flags=--expose-gc --max-old-space-size=4096']});
 const p = await b.newPage({viewport:{width:o.w||1280,height:o.h||720}}); p.setDefaultTimeout(0);
 const errs=[]; p.on('console',m=>{const t=m.text(); if(m.type()==='error'||(m.type()==='warning'&&!/GL Driver|GPU stall/.test(t))) errs.push(m.type()+': '+t.slice(0,300)); else if(m.type()==='log') console.log('[pag]',t.slice(0,600));}); p.on('pageerror',e=>errs.push('PAGEERR '+(e.stack||e.message).split('\n').slice(0,5).join(' | ')));
 await p.goto('file://'+html); await p.waitForFunction(()=>window.vallesol);
 await p.evaluate(()=>{ const j=window.vallesol; const R=j.renderer, r0=R.render.bind(R); window.__r=()=>{ j._luz&&j._luz(); const d=window.__draw; window.__draw=true; if(window.V3&&V3.Calidad&&V3.Calidad.dibujar) V3.Calidad.dibujar(j); else r0(j.scene,j.cam); window.__draw=d; }; R.render=(s,c)=>{ if(window.__draw) r0(s,c); }; j.vel=0; const el=document.getElementById('pantallas'); if(el) el.style.display='none';
  window.__obras=()=>{ const ed=j.edificios; let n=0; while(ed.obras&&ed.obras.length&&n++<500) ed.avanzar(5); return n; }; });
 const cdp=await p.context().newCDPSession(p); await cdp.send('Profiler.enable');
 const prof=async(name,f,arg)=>{ await cdp.send('Profiler.start'); const t=Date.now(); const r=await p.evaluate(f,arg); const {profile}=await cdp.send('Profiler.stop'); const self={}, dtm=(profile.endTime-profile.startTime)/1000/profile.samples.length, id={}; profile.nodes.forEach(n=>id[n.id]=n); profile.samples.forEach(s=>{const c=id[s].callFrame,k=c.functionName+':'+(c.lineNumber+1); self[k]=(self[k]||0)+dtm;}); console.log('##',name,Date.now()-t,'ms',JSON.stringify(r)); console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,o.top||9).map(([k,v])=>'   '+Math.round(v)+' '+k).join('\n')); return r; };
 const shot=async(f,cam)=>{ const u=await p.evaluate(async(cam)=>{const j=window.vallesol; if(cam){j.camTarget.set(cam.x,cam.h!=null?cam.h:j.mundo.heightAt(cam.x,cam.z),cam.z); if(cam.d)j.camDist=cam.d; if(cam.y!=null)j.camYaw=cam.y; if(cam.p!=null)j.camPitch=cam.p; if(j._distObj!=null&&cam.d)j._distObj=cam.d; j._updateCam();} for(let q=0;q<2;q++) await new Promise(r=>requestAnimationFrame(r)); window.__r(); return j.renderer.domElement.toDataURL('image/jpeg',0.88);},cam); fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64')); };
 try { await fn({p,prof,shot,errs,fs}); } catch(e){ console.log('FALLO',e.message.slice(0,1500)); }
 console.log('ERRORES:',errs.length,'\n'+[...new Set(errs)].slice(0,20).join('\n')); await b.close();
};
