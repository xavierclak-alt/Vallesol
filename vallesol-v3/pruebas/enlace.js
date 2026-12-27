const fs=require('fs');
require('./h.js')(process.argv[2], async({p,shot})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 const r=await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; j.sim.ilimitado=true; document.getElementById('avisoGL')?.remove(); const C=j.calles, out={};
  // enlace: desde una calle cercana a la autopista
  let hecho=[]; const A=C.chains.filter(c=>c.cls==='auto'); j.setTool({k:'via',tipo:'calle'});
  for(const a of A){ for(let i=20;i<a.pts.length-20&&hecho.length<3;i+=25){ const q=a.pts[i]; if(q.bridge) continue; for(const sd of [1,-1]){ const e={x:q.x-q.tz*sd*70,z:q.z+q.tx*sd*70}; const c=C.cercano(e.x,e.z,60,(h)=>h.tipo!=='autopista'&&h.cls==='via'&&!h.nivel); if(!c) continue; const P=C.plan(c.p.x,c.p.z,q.x,q.z,'calle',{}); if(!P.ok||!P.enlace){ out.raz=(out.raz||[]).concat(P.razon).slice(0,8); continue;} const n0=C.segs.size; if(j._trazarMulti([{x:c.p.x,z:c.p.z},{x:q.x,z:q.z}])){ hecho.push([Math.round(q.x),Math.round(q.z),C.segs.size-n0]); break; } } } }
  out.enl=hecho; out.cruce=(()=>{const a=A[0],q=a.pts.find((v,i)=>i>10&&!v.bridge); return C.plan(q.x-q.tz*60,q.z+q.tx*60,q.x+q.tz*60,q.z-q.tx*60,'calle',{}).razon;})();
  // rotonda sobre un cruce con sitio
  const nd=[...C.nodes.values()].filter(n=>n.segs.size===4&&[...n.segs].every(s=>{const g=C.segs.get(s);return !g.fijo&&g.tipo!=='rail'&&!g.nivel;})); let rr=null; for(const n of nd){ const nr=C.rotondas.length; const pl=C.planRotonda(n.x,n.z,26,'calle',{}); if(!pl.ok) continue; j._rotondaHacer({x:n.x,z:n.z},26); if(C.rotondas.length>nr){ rr=[Math.round(n.x),Math.round(n.z)]; break; } } out.rot=rr; out.anillo=C.chains.filter(c=>c.rot).length; return out; });
 console.log(JSON.stringify(r));
 console.log(JSON.stringify(await p.evaluate((r)=>{ const j=vallesol,T=j.trafico; j.setTool(null); if(j.anillos)j.anillos.visible=false; for(const l of j.edificios.lotes.values()) l._x=0; j.servicios.calcular(j.sim.pop,j.sim.empleos); const S=j.servicios; for(let i=0;i<40;i++) j.transporte.flujo_([...j.edificios.lotes.values()],S.presupuesto);
  T.update(0.1); let lleg=0,mal=0,atasc=0,enAnillo=0,enEnlace=0,viaj=0; const d0=T._stepCar.bind(T); T._stepCar=(c,dt)=>{ const v=c.dead; d0(c,dt); if(c.dead&&!v){ if(c.stuck>40) atasc++; else if(c.meta!=null) lleg++; } if(c.st==='ch'&&c.ch.rot){enAnillo++; if(c.dir!==c.ch.rot) mal++;} if(c.st==='cn'&&T.nodes.get(c.node).enl) enEnlace++; };
  // mirar cerca de los enlaces y la rotonda: rutas forzadas
  const t=performance.now(); for(let i=0;i<500;i++) T.update(0.2); const ms=performance.now()-t; for(const c of T.cars) if(c.viaje) viaj++;
  return {autos:T.cars.length,viaj,lleg,atasc,mal,enAnillo,enEnlace,msPorSeg:+(ms/100).toFixed(1),aPie:+j.transporte.aPie.toFixed(2),flujo:j.transporte.flujo,enl:[...T.nodes.values()].filter(n=>n.enl).length}; },r)));
 let k=0; for(const e of r.enl.slice(0,2)) await shot('/tmp/t/e'+(k++)+'.jpg',{x:e[0],z:e[1],d:85,p:1.25}); if(r.rot) await shot('/tmp/t/e2.jpg',{x:r.rot[0],z:r.rot[1],d:130,p:1.0});
});
