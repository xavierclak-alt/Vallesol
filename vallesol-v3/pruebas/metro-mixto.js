require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,700);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.mundo.comp=null; j.hora=12; j.horaCongelada=true; j.arboles.removeIf(()=>true); j.arboles.dirty=true; document.getElementById('hud').classList.remove('oculto');
  const m=j.mundo; m.levelObb({x:640,z:640,rot:0,w:1200,d:1200},8,10);
  const C=j.calles; const pl=C.plan(300,400,1100,400,'avenida'); C.aplicar(pl); C.rebuild();
  const T=j.transporte; j.tool={k:'bus',tipo:'metro'}; T.clic(400,404,'metro'); T.clic(560,404,'metro'); j.tool={k:'bus',tipo:'metro',sup:true}; T.clic(900,500,'metro'); T.clic(1050,500,'metro'); T.terminar(); const l=T.lineas[0]; return [T.lineas.length,l&&l.paradas.map(q=>!!q.sup),l&&l.pts.length,l&&l.pts.filter(q=>q.prof<0.5).length,l&&l.portales.length,l&&l._cv&&l._cv.length/3]; });
 await R('tick',()=>{ const T=vallesol.transporte; for(let i=0;i<300;i++) T.update(0.1); const b=T.lineas[0].buses[0]; return [b.s,b.mesh.position.y]; });
 await shot('/tmp/t/metro-sup.jpg',{x:975,z:500,d:200,p:0.6,y:0.7});
 await shot('/tmp/t/metro-rampa.jpg',{x:700,z:450,d:140,p:0.55,y:0.5});
 await p.evaluate(()=>{ vallesol.transporte.setVista('subte'); });
 await shot('/tmp/t/metro-subte.jpg',{x:480,z:404,d:70,p:0.8,y:0.5});
});
