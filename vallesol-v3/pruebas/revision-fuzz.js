require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,500);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('fuzz',async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:777,agua:0,mundo:'costa',estilo:'europa',dinero:'inf'},sx:3,sy:3,nombre:'F',nueva:true}); document.getElementById('hud').classList.remove('oculto'); j.vel=1; j.sim.ilimitado=true;
  const U=V3.UI; const tools=[]; for(const m of ['alcalde','dios']){ U.modo=m; U.construir(); for(const t of U.menu) for(const s of (t.subs||[])) for(const it of (s.items||[])) if(it.tool) tools.push(it.tool); }
  let seed=12345; const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296; const errs=[]; let ops=0;
  const pos=()=>({x:200+rnd()*1500,z:200+rnd()*1500}); const H=(q)=>({x:q.x,z:q.z,y:j.mundo.heightAt(q.x,q.z)});
  for(let it=0;it<400;it++){ const t=tools[(rnd()*tools.length)|0]; try{ j.setTool(t); const a=pos(), b={x:a.x+(rnd()-.5)*300,z:a.z+(rnd()-.5)*300};
    const r=rnd();
    if(t.k==='via'){ j._trazarMulti([a,b]); }
    else if(j._pincelIni&&['terreno','demoler','flora'].includes(t.k)){ j._pincelIni(); j._toolApply(a,true); j._toolApply(b,false); j._pincelFin&&j._pincelFin(); }
    else if(j.servicios&&t.k==='parque'){ j.servicios.parqueClic(H(a)); j.servicios.parqueClic(H({x:a.x+50,z:a.z})); j.servicios.parqueClic(H({x:a.x+50,z:a.z+50})); }
    else { j._toolApply&&j._toolApply(a,true); j._toolApply&&j._toolApply(b,false); }
    ops++; if(r<0.15) j.deshacer(); if(r>0.9) for(let k=0;k<20;k++) j.sim.update(1); }catch(e){ errs.push(JSON.stringify(t).slice(0,60)+' → '+e.message.slice(0,120)); } }
  j.setTool(null); for(let k=0;k<100;k++) j.sim.update(1);
  const d=JSON.parse(JSON.stringify(j.serializar())); try{ await j.cargarCiudad(d); }catch(e){ errs.push('recarga '+e.message); }
  return {ops,errs:[...new Set(errs)].slice(0,15),ed:j.edificios.lotes.size,ch:j.calles.chains.length,etRes:V3.Etapas.res&&V3.Etapas.res.hay}; });
});
