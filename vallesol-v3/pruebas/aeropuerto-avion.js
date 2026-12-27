require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.mundo.comp=null; j.hora=12; j.horaCongelada=true; j.arboles.removeIf(()=>true); j.arboles.dirty=true; document.getElementById('hud').classList.remove('oculto');
  const C=j.calles; const pl=C.plan(300,900,1100,900,'avenida'); C.aplicar(pl); C.rebuild(); const S=j.servicios; for(let x=330;x<900;x+=10){ const n=S.items.length; S.colocar(x+140,800,'aeropuerto'); if(S.items.length>n) break; } });
 const a=await p.evaluate(()=>{const i=vallesol.servicios.items[0];return i&&[i.x,i.z,i.rot];}); console.log(a);
 for(const [k,dt] of [['a',9],['b',8],['c',16]]){ await p.evaluate((dt)=>{ for(let i=0;i<dt*10;i++) V3.Anim.update(vallesol,0.1); },dt); await shot('/tmp/t/av'+k+'.jpg',{x:a[0],z:a[1],d:300,p:0.7,y:a[2]+1.57}); }
});
