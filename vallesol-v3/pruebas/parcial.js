// recálculo parcial = recálculo entero; deshacer devuelve calles, relieve, lotes y edificios; guardar y cargar conserva
const fs=require('fs');
require('./h.js')(process.argv[2], async({p})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0;
  const H=(a)=>{let h=0;for(let i=0;i<a.length;i++)h=(Math.imul(h,31)+Math.round(a[i]*50))|0;return h;};
  const est=()=>({ed:j.edificios.lotes.size,par:j.manz.parcelas.length,seg:j.calles.segs.size,H:H(j.mundo.H),zon:H(j.manz.zon),mask:H(j.manz.mask),mesh:[...j.calles.teselas.values()].reduce((a,t)=>a+(t.via?t.via.geometry.attributes.position.count:0)+(t.luz?t.luz.geometry.attributes.position.count:0),0),sem:j.calles.semaforos.length,suma:[...j.calles.teselas.values()].reduce((a,t)=>{ if(!t.via) return a; const p=t.via.geometry.attributes.position.array; let s=0; for(let i=0;i<p.length;i++) s+=p[i]; return a+s;},0)|0});
  const lleno=()=>{ j.calles._todo=true; j.calles.rebuild(); const m=j.manz.mask; j.manz.mask=null; const e=j.manz._mascara(); j.manz.mask=e; let dif=0; for(let i=0;i<m.length;i++) if(m[i]!==e[i]) dif++; j.calles.cambios={todo:false,l:[]}; return dif; };
  const out={}; out.ini=est(); j.setTool({k:'via',tipo:'calle'});
  // calle que atraviesa manzanas construidas
  const L=[...j.edificios.lotes.values()]; j.sim.dinero=5e6; let l; for(let i=1500;i<1600;i++){ l=L[i]; if(j._trazarMulti([{x:l.cx-60,z:l.cz-45},{x:l.cx+70,z:l.cz+50}])) break; } out.traz=est(); out.difMask=lleno(); out.trazLleno=est();
  j.deshacer(); out.und=est(); out.difMask2=lleno(); out.undLleno=est();
  // demoler con pincel y deshacer
  j.setTool({k:'demoler',m:'todo'}); j._pincelIni(); j._toolApply({x:l.cx,z:l.cz},true); j._toolApply({x:l.cx+20,z:l.cz+15},false); j._toolApply({x:l.cx+40,z:l.cz+25},false); j._pincelFin(); out.dem=est(); j.deshacer(); out.demUnd=est();
  // terreno
  j.setTool({k:'terreno',m:'up'}); j._pincelIni(); for(let i=0;i<8;i++) j._toolApply({x:900+i*10,z:900},!i); j._pincelFin(); out.ter=est(); j.deshacer(); out.terUnd=est();
  const s=JSON.stringify(j.serializar()); out.tam=s.length; await j.cargarCiudad(JSON.parse(s)); j.vel=0; out.recarga=est();
  return out; }),null,0).replace(/\},/g,'},\n'));
});
