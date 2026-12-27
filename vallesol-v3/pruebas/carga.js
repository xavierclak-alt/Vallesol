require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f,a)=>{ let r; try{ r=await p.evaluate(f,a);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.mundo.comp=null; j.hora=12; j.horaCongelada=true; j.arboles.removeIf(()=>true); j.arboles.dirty=true; document.getElementById('hud').classList.remove('oculto'); const C=j.calles; const pl=C.plan(200,600,1000,600,'rail'); if(!pl.ok) return pl.razon; C.aplicar(pl); C.rebuild(); return C.chains.filter(c=>c.cls==='rail').map(c=>[c.id,c.pts.length]); });
 const pts=await R('lineas',()=>{ const j=vallesol,t=j.transporte,c=j.calles.chains.filter(c=>c.cls==='rail').sort((a,b)=>b.pts.length-a.pts.length)[0]; const n=c.pts.length; const A=c.pts[Math.floor(n*0.3)],B=c.pts[Math.floor(n*0.5)],D=c.pts[Math.floor(n*0.7)];
  const o=[]; for(const q of [A,B,D]){ o.push(t.clic(q.x+3,q.z+3,'carga')); } t.terminar(); return [o,t.lineas.length,t.lineas[0]&&t.lineas[0].tipo,[A.x,A.z],[B.x,B.z],[D.x,D.z]]; });
 await R('tick',async()=>{ const j=vallesol,t=j.transporte; for(let i=0;i<200;i++) t.update(0.1); const l=t.lineas[0]; return {n:t.nVeh(l),cars:l.buses[0].cars.length,len:l.len}; });
 await R('eco',()=>{ const j=vallesol; j.servicios.recalc&&j.servicios.recalc(); const te=j.transporte.tr; return te; });
 const q=await p.evaluate(()=>{const l=vallesol.transporte.lineas[0];const e=l.paradas[0].est.partes[0];return [e.ox,e.oz,e.nx,e.nz,l.buses[0].mesh.position.x,l.buses[0].mesh.position.z];});
 await shot('/tmp/t/carga1.jpg',{x:q[0],z:q[1],d:150,p:0.7,y:Math.atan2(q[2],q[3])+3.14});
 await shot('/tmp/t/carga2.jpg',{x:q[4],z:q[5],d:70,p:0.5,y:0.8});
 await R('guardar',async()=>{ const j=vallesol; const d=JSON.parse(JSON.stringify(j.serializar())); await j.cargarCiudad(d); const l=j.transporte.lineas[0]; return [j.transporte.lineas.length,l&&l.tipo,l&&l.paradas.length]; });
});
