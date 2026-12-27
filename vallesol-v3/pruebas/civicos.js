// edificios culturales y cívicos: colocar todos, cobertura, menú, guardar/cargar. Uso: node civicos.js <html>
require('./h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'C',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto');
   for(const [a,b,t] of [[[300,400],[1100,400],'avenida'],[[300,700],[1100,700],'avenida']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); } return 1; });
 await R('menu',()=>{ const U=V3.UI; U.modo='alcalde'; U.construir(); const c=U.menu.find(m=>m.id==='ciudad'); return c.subs.map(s=>s.nombre+':'+s.items.length); });
 await R('colocar',()=>{ const j=window.vallesol,S=j.servicios,out=[]; j.sim.ilimitado=true; const ids=V3.Civicos.LISTA.map(d=>d.id); let x=320;
   for(const id of ids){ const def=S.def(id); let ok=false; for(let xx=x;xx<1080&&!ok;xx+=8) outer: for(const zz of [400,700]) for(const sg of [1,-1]){ const zc=zz+sg*(def.d/2+14); const n0=S.items.length; try{S.colocar(xx+def.w/2,zc,id);}catch(e){out.push(id+' EXC '+e.message);} if(S.items.length>n0){ ok=true; x=xx+def.w+6; out.push(id); break outer; } } if(!ok) out.push(id+' ✗'); }
   return out; });
 await R('calcular',()=>{ const j=window.vallesol; j.servicios.recalc&&j.servicios.recalc(); const r=j.servicios.calcular? j.servicios.calcular(j.edificios?[...j.edificios.lotes.values()]:[]):null; return {cob:j.servicios.res&&j.servicios.res.cob, n:j.servicios.items.length}; });
 await p.evaluate(()=>{const j=window.vallesol;j.horaCongelada=true;j.hora=12;});
 const its=await p.evaluate(()=>window.vallesol.servicios.items.map(i=>({id:i.def.id,x:i.x,z:i.z,r:i.rot})));
 let k=0; for(const it of its){ k++; await shot('/tmp/t/cv_'+it.id+'.jpg',{x:it.x,z:it.z,d:85,p:0.6,y:Math.atan2(Math.sin(it.r),-Math.cos(it.r))}); }
 await R('inspeccionar',()=>{ const j=window.vallesol; const i=j.servicios.items.find(i=>i.def.id==='museo'); if(!i) return 'sin'; j._inspeccionar(i.x,i.z); return document.getElementById('inspector').innerText.slice(0,400); });
 await R('vista',()=>{ const j=window.vallesol,S=j.servicios; const v=[]; for(let i=0;i<16;i++){ v.push(S.vistaSiguiente()); } return v; });
 await R('guardar-cargar',async()=>{ const j=window.vallesol; const d=JSON.parse(JSON.stringify(j.serializar())); const n=d.servicios.length; await j.cargarCiudad(d); return {n,despues:j.servicios.items.length}; });
 await R('ficha',()=>{ const G=V3.Ficha; G.mostrar&&G.mostrar('juzgado'); const e=document.getElementById('ficha'); return e?e.innerText.slice(0,300):'sin ficha'; });
});
