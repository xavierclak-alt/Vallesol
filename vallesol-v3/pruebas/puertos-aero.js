require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f,a)=>{ let r; try{ r=await p.evaluate(f,a);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.hora=12; j.horaCongelada=true; j.arboles.removeIf(()=>true); j.arboles.dirty=true; document.getElementById('hud').classList.remove('oculto');
  for(const [a,b] of [[[300,400],[1100,400]],[[300,900],[1100,900]]]){ j.tool={k:'via',tipo:'avenida'}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); } return 1; });
 await R('metro',()=>{ const j=vallesol,t=j.transporte; t.clic(500,402,'metro'); t.clic(800,402,'metro'); t.terminar(); return t.lineas.length; });
 await R('aero',()=>{ const j=vallesol,S=j.servicios; for(const z of [900]) for(let x=330;x<900;x+=10){ const n=S.items.length; S.colocar(x+140,z-100,'aeropuerto'); if(S.items.length>n) return [x,z,S.items[S.items.length-1].y0]; } return 'no'; });
 await R('menu',()=>{ const U=V3.UI; U.modo='alcalde'; U.construir(); const c=U.menu.find(m=>m.id==='transporte'); return c.subs.map(s=>s.nombre+':'+s.items.length); });
 const m=await p.evaluate(()=>{const e=vallesol.transporte.lineas[0].paradas[0].est.partes[0]; return [e.ox,e.oz];});
 await shot('/tmp/t/metro1.jpg',{x:m[0],z:m[1],d:45,p:0.6,y:0.6});
 await shot('/tmp/t/metro2.jpg',{x:650,z:402,d:260,p:0.9,y:0.4});
 const a=await p.evaluate(()=>{const i=vallesol.servicios.items.find(i=>i.id==='aeropuerto');return i&&[i.x,i.z,i.rot];});
 if(a){ await shot('/tmp/t/aero1.jpg',{x:a[0],z:a[1],d:330,p:0.8,y:a[2]+1.57}); await shot('/tmp/t/aero2.jpg',{x:a[0],z:a[1],d:120,p:0.5,y:a[2]+1.2}); }
});
