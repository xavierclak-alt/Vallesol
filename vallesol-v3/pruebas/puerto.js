require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f,a)=>{ let r; try{ r=await p.evaluate(f,a);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.mundo.comp=null; j.hora=12; j.horaCongelada=true; j.arboles.removeIf(()=>true); j.arboles.dirty=true; document.getElementById('hud').classList.remove('oculto');
  const m=j.mundo; m.levelObb({x:400,z:600,rot:0,w:700,d:900},9,10); m.levelObb({x:985,z:600,rot:0,w:300,d:900},1,10);
  const C=j.calles; const pl=C.plan(780,400,780,800,'avenida'); if(!pl.ok) return pl.razon; C.aplicar(pl); C.rebuild(); return 1; });
 await R('puerto',()=>{ const j=vallesol,S=j.servicios; for(let z=500;z<700;z+=10){ const s=S.colocacion(800,z,S.def('puerto')); if(s.ok){ S.colocar(800,z,'puerto'); return [z,s.x,s.z,s.rot]; } else if(z===500) console.log(s.razon); } return 'no'; });
 await R('aviso',()=>{ return V3.fmtMoney? 1:0; });
 const a=await p.evaluate(()=>{const i=vallesol.servicios.items[0];return i&&[i.x,i.z,i.rot];});
 if(a){ await shot('/tmp/t/port1.jpg',{x:a[0],z:a[1],d:260,p:0.8,y:a[2]+1.57}); await shot('/tmp/t/port2.jpg',{x:a[0],z:a[1],d:110,p:0.45,y:a[2]+1.2}); }
});
