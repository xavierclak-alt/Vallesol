const fs=require('fs');
require('./h.js')(process.argv[2], async({p})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 const R=async(n,f)=>console.log('·',n,JSON.stringify(await p.evaluate(f)));
 await R('carga partida clásica',async()=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; const z={}; for(const l of j.edificios.lotes.values()) z[l.info.zona+'/'+l.info.dens]=(z[l.info.zona+'/'+l.info.dens]||0)+1; return [j.edificios.lotes.size,j.sim.pop,j.servicios.movilidad,z,j.manz.parcelas.filter(q=>q.zona&&q.estado==='vacio').length]; });
 await R('demanda según movilidad',()=>{ const j=vallesol,s=j.sim,o={},m=j.servicios.movilidad; for(const v of [0,.3,.6,.9]){ j.servicios.movilidad=v; s._demanda(); o[v]=s.demanda[1].map(x=>+x.toFixed(2)); } j.servicios.movilidad=m; s._demanda(); return o; });
 await R('correr',()=>{ const j=vallesol,s=j.sim; for(let i=0;i<200;i++) s.update(1); return [s.pop,j.edificios.lotes.size,j.servicios.movilidad]; });
 await R('vistas',()=>{ const S=vallesol.servicios,o=[]; for(const v of ['val','soc','tr','pol']){ S.vista=v; S._vistaMalla(); o.push(v+':'+!!S.vistaMesh); } S.vista=null; S._vistaMalla(); return o; });
 await R('panel',()=>{ const j=vallesol; document.getElementById('hud').classList.remove('oculto'); j.panelEco(); return [...document.querySelectorAll('#peFel .prob')].map(e=>e.innerText.replace(/\s+/g,' ')); });
 await R('demoler: zona, todo, destruir',()=>{ const j=vallesol,o=[]; const L=()=>[...j.edificios.lotes.values()].filter(l=>l.estado==='listo'); for(const t of [{k:'demoler',m:'zona'},{k:'demoler',m:'todo'},{k:'destruir'}]){ const l=L()[500],n=j.edificios.lotes.size,q=l.parcelas[0]; j.setTool(t); j._toolApply({x:l.cx,z:l.cz,y:0},true); o.push([t.m||t.k,n-j.edificios.lotes.size,q.zona]); } return o; });
 await R('guardar y cargar',async()=>{ const j=vallesol,a=[j.edificios.lotes.size,j.sim.pop]; await j.cargarCiudad(JSON.parse(JSON.stringify(j.serializar()))); j.sim._totales(); return [a,[j.edificios.lotes.size,j.sim.pop]]; });
});
