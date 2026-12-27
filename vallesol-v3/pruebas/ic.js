// uso: node ic.js <html> <tipo> <prefijo> [esc]
const fs=require('fs');
require('./h.js')(process.argv[2], async({p,shot})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 const tipo=process.argv[3], esc=+(process.argv[5]||0.6);
 const r=await p.evaluate(async([tipo,esc])=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; j.sim.ilimitado=true; document.getElementById('avisoGL')?.remove(); const C=j.calles;
  let found=null,raz={}; for(const a of C.chains.filter(c=>c.cls==='auto'&&!c.nivel)){ for(let i=10;i<a.pts.length-10;i+=6){ const q=a.pts[i]; const pl=C.planIntercambio(tipo,q.x,q.z,esc); if(pl.ok){found={q,pl};break;} raz[pl.razon]=(raz[pl.razon]||0)+1; } if(found)break; }
  if(!found) return {raz}; j.sim.dinero=1e9; C.hacerIntercambio(found.pl); j.manz.recalc(); window.__q=found.q; return {x:found.q.x,z:found.q.z,costo:found.pl.costo,segs:C.segs.size}; },[tipo,esc]);
 console.log(JSON.stringify(r)); if(!r.x) return;
 const pre=process.argv[4]||'/tmp/t/ic';
 await shot(pre+'-a.jpg',{x:r.x,z:r.z,d:520,p:1.0,y:0.6}); await shot(pre+'-b.jpg',{x:r.x,z:r.z,d:260,p:0.7,y:2.2});
 console.log(JSON.stringify(await p.evaluate(()=>{const j=vallesol,T=j.trafico; for(let i=0;i<300;i++)T.update(0.2); const ns=[...T.nodes.values()].length; return {autos:T.cars.length,ns};})));
});
