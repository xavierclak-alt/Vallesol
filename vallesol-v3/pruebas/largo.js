const fs=require('fs');
require('./h.js')(process.argv[2], async({p,prof,shot,errs})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; });
 for(let k=0;k<4;k++) console.log(JSON.stringify(await p.evaluate(()=>{ const j=window.vallesol,s=j.sim; for(let i=0;i<450;i++) s.update(1); gc(); const e={}; for(const l of j.edificios.lotes.values())e[l.estado]=(e[l.estado]||0)+1; return {dia:Math.round(s.fecha/200),pop:s.pop,emp:s.empleos,e,din:s.dinero|0,fel:j.servicios.felicidad,mem:Math.round(performance.memory.usedJSHeapSize/1e6),movs:j.vida.movs.length,fuegos:j.vida.fuegos.length,hist:s.hist.length,arb:j.arboles.x.length,nan:[s.dinero,s.pop,j.servicios.felicidad].some(v=>!Number.isFinite(v)),acu:+(j.ambiente.acuK||0).toFixed(2),mej:s.mejoras,dem:s.demolidos}; })));
});
