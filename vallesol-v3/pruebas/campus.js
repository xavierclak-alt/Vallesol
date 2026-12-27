require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,700);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=window.vallesol; window.__draw=1; j.cargando=false; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; j.hora=11;
  j.tool={k:'via',tipo:'calle'}; j._trazarMulti([{x:250,z:400},{x:1050,z:400}]); j.setTool(null); j.arboles.removeIf((x,z)=>z>330&&z<760);j.arboles.dirty=true;
  const S=j.servicios; let px=600,pz=470,dbg=[]; for(const zz of [455,460,465,475,490]) for(const xx of [500,600,700,800]){ const c=S.colocacion(xx,zz,S.def('universidad')); dbg.push(xx+','+zz+':'+c.razon); if(!c.razon&&px==600&&pz==470){px=xx;pz=zz;} } window.__pos=[px,pz]; console.log(dbg.slice(0,20).join(' ')); const r=S.colocar(px,pz,'universidad'); const it=S.items[S.items.length-1]; const out=[!!r, r||S.colocacion(600,470,S.def('universidad')).razon]; try{ 1; }catch(e){}; j.edificios.refrescarOverlay(); return out; });
 await shot('/tmp/c1.jpg',{x:700,z:455,d:190,y:Math.PI,p:0.8}); await shot('/tmp/c2.jpg',{x:700,z:455,d:100,y:Math.PI*0.8,p:0.5}); await shot('/tmp/c3.jpg',{x:700,z:480,d:70,y:Math.PI*1.2,p:0.35});
});
