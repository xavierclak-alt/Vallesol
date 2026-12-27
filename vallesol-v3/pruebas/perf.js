const fs=require('fs');
require('./h.js')(process.argv[2], async({p,prof,shot,errs})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/c2.json','utf8'));
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; j.sim.update(1.2);j.sim.update(3); });
 const f=()=>{ const j=window.vallesol; const T=[]; for(let i=0;i<400;i++){const a=performance.now(); j.sim.update(.05); T.push(performance.now()-a);} T.sort((a,b)=>b-a); return {media:+(T.reduce((a,b)=>a+b)/T.length).toFixed(1),max:T.slice(0,10).map(Math.round),pop:j.sim.pop}; };
 await prof('20 s',f);
 await prof('construir 30',()=>{ const j=window.vallesol,ls=[...j.edificios.lotes.values()].slice(300,330); for(const l of ls) j.edificios.demoler(l); const a=performance.now(); let n=0; for(const l of ls){ const q=l.manzanaCompleta?V3.loteBloque(l.parcelas):V3.loteDe(l.parcelas,V3.Manzanas,j.manz); if(j.edificios.construir(q))n++; } return [n,(performance.now()-a)/n]; });
 fs.writeFileSync('/tmp/t/final.json',await p.evaluate(()=>JSON.stringify(window.vallesol.serializar())));
},{top:10});
