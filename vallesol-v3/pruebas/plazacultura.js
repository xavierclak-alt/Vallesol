// Plaza de la Cultura: colocar, capturas, guardar/cargar. Uso: node plazacultura.js <html>
require('./h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'C',nueva:true}); j.vel=0; j.sim.ilimitado=true; document.getElementById('hud').classList.remove('oculto');
   j.tool={k:'via',tipo:'avenida'}; j._trazarMulti([{x:200,z:500},{x:1300,z:500}]); return 1; });
 const it=await R('colocar',()=>{ const j=window.vallesol,S=j.servicios; const d=S.def('plazaCultura'); for(let x=300;x<1100;x+=10) for(const sg of [1,-1]){ const n0=S.items.length; S.colocar(x+100,500+sg*(d.d/2+14),'plazaCultura'); if(S.items.length>n0){ const i=S.items[S.items.length-1]; return {x:i.x,z:i.z,r:i.rot}; } } return null; });
 await p.evaluate(()=>{const j=window.vallesol;j.horaCongelada=true;j.hora=12;});
 const y=Math.atan2(Math.sin(it.r),-Math.cos(it.r));
 await shot('/tmp/t/pc1.jpg',{x:it.x,z:it.z,d:260,p:0.75,y}); await shot('/tmp/t/pc2.jpg',{x:it.x,z:it.z,d:150,p:0.5,y}); await shot('/tmp/t/pc3.jpg',{x:it.x,z:it.z,d:200,p:1.0,y:y+2.4});
 await R('cob',()=>{ const j=window.vallesol; j.servicios.calcular([...j.edificios.lotes.values()]); return j.servicios.res.cob; });
 await R('unico',()=>{ const S=window.vallesol.servicios,n=S.items.length; S.colocar(900,740,'plazaCultura'); return S.items.length-n; });
 await R('guardar-cargar',async()=>{ const j=window.vallesol; const d=JSON.parse(JSON.stringify(j.serializar())); await j.cargarCiudad(d); return j.servicios.items.map(i=>i.def.id); });
});
