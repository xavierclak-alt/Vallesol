const fs=require('fs');
require('./h.js')(process.argv[2], async({p,prof})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=vallesol,t=performance.now(); await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; const S=j.calles.chains.filter(c=>c.tipo==='calle'&&c.len>70); return [performance.now()-t|0,j.edificios.lotes.size,j.sim.pop,j.manz.parcelas.length,j.calles.segs.size,j.calles.chains.length,[...new Set(j.calles.chains.map(c=>c.tipo))],S.length]; })));
 await prof('trazar',()=>{ const j=vallesol; j.setTool({k:'via',tipo:'calle'}); const n=j.calles.segs.size; j._trazarMulti([{x:300,z:150},{x:420,z:190}]); return j.calles.segs.size-n; });
 await prof('deshacer',()=>{ const j=vallesol; j.deshacer(); return [j.calles.segs.size,j.edificios.lotes.size]; });
},{top:28});
