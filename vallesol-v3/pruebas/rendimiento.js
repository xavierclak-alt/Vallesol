const fs=require('fs'); const tag=process.argv[4];
require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,prof,shot})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync(process.argv[3],'utf8'));
 console.log('carga',await p.evaluate(async()=>{ const j=window.vallesol,t=performance.now(); await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; const h=document.getElementById('hud'); h&&h.classList.remove('oculto'); return Math.round(performance.now()-t); }));
 // determinista: cercano + calcular
 fs.writeFileSync(`/home/user/t/det-${tag}.json`, await p.evaluate(()=>{ const j=window.vallesol,C=j.calles; let s=12345; const r=()=>(s=(s*1103515245+12345)%2147483648)/2147483648; const out=[]; for(let i=0;i<20000;i++){ const c=C.cercano(r()*2600-60,r()*2600-60,[20,40,60,90,150][i%5],i%2?(ch)=>ch.cls==='via':null); out.push(c?[c.d,c.borde,c.i,C.chains.indexOf(c.ch)]:0); }
  const q=j.servicios.calcular(20000,9000); const L=[...j.edificios.lotes.values()].map(l=>[l.srv,l.poll,l.ruido,l.vivo]); return JSON.stringify({out,q:[q.en,q.ag,q.al,q.ba,q.cob,q.ingreso,q.mant,q.merc],mp:j.ambiente.mp,mr:j.ambiente.mr,L}); }));
 const sombra=process.argv[5]==='1';
 for(const [n,d,pit] of [['cerca',160,0.6],['media',450,0.75],['lejos',1300,0.9]]){
  await p.evaluate((d)=>{const j=window.vallesol;j.camTarget.set(1214,j.mundo.heightAt(1214,1313),1313);j.camDist=d[0];j.camPitch=d[1];j.camYaw=.6;if(j._distObj!=null)j._distObj=d[0];j._updateCam();if(d[2])j.sun.castShadow=true;if(V3.Vista)V3.Vista.calc(j.cam,j.camDist);for(let i=0;i<40;i++)j.sim.update(.05);j._aparc;},[d,pit,sombra]);
  await shot(`/home/user/t/${tag}-${n}.jpg`,{x:1214,z:1313,d,y:0.6,p:pit});
  console.log(n,JSON.stringify(await p.evaluate(()=>{const j=window.vallesol,R=j.renderer; R.info.autoReset=false; const f=(k)=>{R.info.reset(); const o=j.camTarget.x; for(let i=0;i<k;i++) window.__r(); return [Math.round(R.info.render.calls/k),Math.round(R.info.render.triangles/k)];}; const a=f(8); const cs=j.sun.castShadow; j.sun.castShadow=false; const b=f(2); j.sun.castShadow=cs; R.info.autoReset=true; return {conSombra:a,sinSombra:b,castShadow:cs}; })));
 }
 const r=await prof('bucle 300',()=>{ const j=window.vallesol; j.vel=1; const raf=window.requestAnimationFrame; window.requestAnimationFrame=()=>0; const T=[],pn=performance.now.bind(performance); let v=pn(); j._t0=v; performance.now=()=>v; for(let i=0;i<300;i++){ v+=16.7; const a=pn(); j.loop(); T.push(pn()-a);} delete performance.now; window.requestAnimationFrame=raf; j.vel=0; const m=T.reduce((a,b)=>a+b)/T.length; T.sort((a,b)=>b-a); return {media:+m.toFixed(2),p50:+T[150].toFixed(2),max:T.slice(0,12).map(Math.round),autos:j.trafico.cars.length,peds:j.trafico.peds.length}; });
 await prof('calcular x15',()=>{const j=window.vallesol,T=[];for(let i=0;i<15;i++){const t=performance.now();j.servicios.calcular(j.sim.pop,j.sim.empleos);T.push(performance.now()-t);}return T.map(Math.round);});
 await prof('crecer x15',()=>{const j=window.vallesol,T=[];for(let i=0;i<15;i++){const t=performance.now();j.sim._crecer();T.push(performance.now()-t);}return T.map(Math.round);});
},{top:14});
