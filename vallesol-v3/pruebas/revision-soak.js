const fs=require('fs');
require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,500);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('carga',async()=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; document.getElementById('hud').classList.remove('oculto'); j.sim.dinero=9e7; return {ed:j.edificios.lotes.size,sv:j.servicios.items.length}; });
 await R('sim 600s',async()=>{ const j=vallesol; j.vel=1; const t=performance.now(); for(let i=0;i<600;i++){ j.sim.update(1); } return {ms:Math.round(performance.now()-t),pop:j.sim.pop,din:Math.round(j.sim.dinero),ed:j.edificios.lotes.size}; });
 await R('servicios todos',()=>{ const j=vallesol,S=j.servicios,out=[]; j.sim.ilimitado=true; const L=[...j.edificios.lotes.values()]; let k=0; for(const d of S.constructor.DEFS){ if(d.libre) continue; let ok=false; for(let t=0;t<60&&!ok;t++){ const l=L[(k*37+t*131)%L.length]; const n=S.items.length; try{ S.colocar(l.cx,l.cz,d.id);}catch(e){out.push(d.id+' EXC '+e.message.slice(0,100)); break;} if(S.items.length>n) ok=true; } k++; if(!ok) out.push(d.id+' ✗'); } return {fallos:out,n:S.items.length}; });
 await R('sim 600s con servicios',async()=>{ const j=vallesol; for(let i=0;i<600;i++) j.sim.update(1); return {pop:j.sim.pop,din:Math.round(j.sim.dinero)}; });
 await R('vistas',()=>{ const j=vallesol,S=j.servicios,v=[]; for(let i=0;i<30;i++) v.push(S.vistaSiguiente&&S.vistaSiguiente()); return [...new Set(v)]; });
 await R('menus',()=>{ const U=V3.UI; const out=[]; for(const m of ['alcalde','dios']){ U.modo=m; U.construir(); for(const t of U.menu) for(const s of (t.subs||[])) for(const it of (s.items||[])){ try{ if(it.tool) vallesol.setTool(it.tool); }catch(e){ out.push(t.id+'/'+s.nombre+'/'+(it.nombre||it.id)+' '+e.message.slice(0,80)); } } } vallesol.setTool(null); return out; });
 await R('guardar-cargar',async()=>{ const j=vallesol; const d=JSON.parse(JSON.stringify(j.serializar())); await j.cargarCiudad(d); j.vel=0; return {ed:j.edificios.lotes.size,sv:j.servicios.items.length,tam:JSON.stringify(d).length}; });
 await R('sim post-carga',async()=>{ const j=vallesol; for(let i=0;i<300;i++) j.sim.update(1); return j.sim.pop; });
});
