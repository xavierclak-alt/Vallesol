const fs=require('fs');
require('./h.js')(process.argv[2], async({p})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=vallesol; const d=JSON.parse(await leer()); await j.cargarCiudad(d); j.vel=0; const o=[d.edificios.length,j.edificios.lotes.size];
  const s=JSON.parse(JSON.stringify(j.serializar())); await j.cargarCiudad(s); j.vel=0; o.push(j.edificios.lotes.size); const hay=new Set(); for(const l of j.edificios.lotes.values()) for(const q of l.parcelas) hay.add(q.cx.toFixed(2)+','+q.cz.toFixed(2));
  o.push(s.edificios.filter(e=>!e.c.some(c=>hay.has(c[0].toFixed(2)+','+c[1].toFixed(2)))).slice(0,6).map(e=>{ const p=j.manz.parcelaEn(...e.c[0]); return [e.c, p&&p.estado,p&&p.zona,p&&p.cx,p&&p.cz]; })); return o; })));
});
