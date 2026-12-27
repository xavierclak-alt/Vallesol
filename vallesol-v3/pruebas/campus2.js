require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,900);} console.log('·',n,JSON.stringify(r)); return r; };
 const ru=await R('ciudad',async()=>{ const j=window.vallesol; window.__draw=1; j.cargando=false; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; j.hora=11;
  j.tool={k:'via',tipo:'calle'}; j._trazarMulti([{x:100,z:400},{x:1200,z:400}]); j.setTool(null); j.arboles.removeIf((x,z)=>z>330&&z<900);j.arboles.dirty=true;
  const S=j.servicios; const hall=[]; for(const xx of [300,350,400,450,500,550,600,650]){ const c=S.colocacion(xx,490,S.def('uasd')); hall.push(xx+':'+c.razon); if(!c.razon){ window.__u=xx; break; } } console.log(hall.join(' '));
  const r=window.__u?S.colocar(window.__u,490,'uasd'):false; return [r,window.__u]; });
 const rc=await R('campus',async()=>{ const j=window.vallesol,S=j.servicios; const x0=800; 
  j.tool={k:'parque',m:'area',campus:true}; const pts=[[x0,430],[x0+120,430],[x0+120,560]]; for(const [x,z] of pts){ S.parqueClic({x,z}); }
  const it=S.items.find(i=>i.id==='campusLibre'); if(!it) return 'sin campus: '+(j.ultimoAviso||document.body.innerText.slice(0,0));
  const out=[]; const poner=(e,u,v)=>{ j.tool={k:'parque',m:'elem',e,campus:true}; const w=(function(){const c=Math.cos(it.rot),s=Math.sin(it.rot);return {x:it.x+c*u-s*v,z:it.z+s*u+c*v};})(); S._pkRot=0; const n0=it.pk.props.length; S._pkPoner(w,e); out.push(e+':'+(it.pk.props.length>n0?'ok':'NO')); };
  j.tool={k:'parque',m:'camino',mat:'concreto',campus:true}; const cw=(u,v)=>{const c=Math.cos(it.rot),s=Math.sin(it.rot);return {x:it.x+c*u-s*v,z:it.z+s*u+c*v};}; S._pkCaminoClic(cw(0,-it.d/2),'concreto'); S._pkCaminoClic(cw(0,it.d/2),'concreto'); S._pkCaminoClic(cw(0,it.d/2),'concreto');
  poner('rectoria',0,-40); poner('facultad',-35,-10); poner('facultadAlta',35,-8); poner('bibliotecaU',0,18); poner('aulaMagna',-40,30); poner('laboratorios',38,24); poner('residencia',-35,-35); poner('cafeteria',32,-34); poner('pistaU',20,45); poner('gimnasioU',-45,50); poner('anfiteatro',0,45); poner('bicicletero',8,-30); poner('palma',10,5);poner('fuente',-8,0);
  j.edificios.refrescarOverlay(); return [out.join(' '),it.st.nivel,it.st.sc,it.w,it.d,it.x,it.z]; });
 const ux=ru&&ru[1]; if(ux){ await shot('/tmp/u1.jpg',{x:ux,z:490,d:300,y:Math.PI,p:0.8}); await shot('/tmp/u2.jpg',{x:ux,z:470,d:120,y:Math.PI*0.85,p:0.45}); }
 if(Array.isArray(rc)){ await shot('/tmp/k1.jpg',{x:rc[5],z:rc[6],d:200,y:Math.PI,p:0.8}); await shot('/tmp/k2.jpg',{x:rc[5],z:rc[6]-20,d:90,y:Math.PI*1.1,p:0.5}); }
});
