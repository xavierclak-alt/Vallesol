require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,900);} console.log('·',n,JSON.stringify(r)); return r; };
 const ru=await R('ciudad',async()=>{ const j=window.vallesol; window.__draw=1; j.cargando=false; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; j.hora=11;
  j.tool={k:'via',tipo:'calle'}; j._trazarMulti([{x:100,z:400},{x:1200,z:400}]); j.setTool(null); j.arboles.removeIf((x,z)=>z>330&&z<900);j.arboles.dirty=true;
  const S=j.servicios; const hall=[]; for(const xx of [300,350,400,450,500,550,600,650]){ const c=S.colocacion(xx,490,S.def('uasd')); hall.push(xx+':'+c.razon); if(!c.razon){ window.__u=xx; break; } } console.log(hall.join(' '));
  const r=window.__u?S.colocar(window.__u,490,'uasd'):false; return [r,window.__u]; });
 const rc=null;
 const ux=ru&&ru[1]; if(ux){ await shot('/tmp/u1.jpg',{x:ux,z:490,d:300,y:Math.PI,p:0.8}); await shot('/tmp/u2.jpg',{x:ux,z:470,d:120,y:Math.PI*0.85,p:0.45}); }
 if(Array.isArray(rc)){ await shot('/tmp/k1.jpg',{x:rc[5],z:rc[6],d:200,y:Math.PI,p:0.8}); await shot('/tmp/k2.jpg',{x:rc[5],z:rc[6]-20,d:90,y:Math.PI*1.1,p:0.5}); }
});
