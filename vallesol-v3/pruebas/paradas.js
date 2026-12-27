require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,500);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.mundo.comp=null; j.hora=12; j.horaCongelada=true; j.arboles.removeIf(()=>true); j.arboles.dirty=true; document.getElementById('hud').classList.remove('oculto');
  const C=j.calles; for(const [a,b,c,d,t] of [[300,400,1100,400,'avenida'],[300,700,1100,700,Object.values(V3.PERFILES).find(q=>q.franjas&&q.franjas.some(f=>f.t==='tranvia')).id],[300,1000,1100,1000,'rail']]){ const pl=C.plan(a,b,c,d,t); if(!pl.ok) return t+':'+pl.razon; C.aplicar(pl);} C.rebuild();
  const T=j.transporte; T.clic(500,404,'bus'); T.clic(700,404,'bus'); T.terminar(); T.clic(500,700,'tranvia'); T.clic(700,700,'tranvia'); T.terminar(); T.clic(500,1003,'tren'); T.clic(750,1003,'tren'); T.terminar(); return T.lineas.map(l=>l.tipo+l.paradas.length); });
 const g=await p.evaluate(()=>vallesol.transporte.lineas.map(l=>{const e=l.paradas[0].est.partes[0];return [e.ox,e.oz,e.nx,e.nz];}));
 const nm=['bus','tram','tren']; for(let i=0;i<g.length;i++){ const [x,z,nx,nz]=g[i]; await shot('/tmp/t/par-'+nm[i]+'.jpg',{x,z,d:i==2?110:34,p:0.5,y:Math.atan2(nx,nz)+0.5}); }
});
