// Plaza de la Cultura 1:1 en Santo Domingo. Uso: node plazareal.js <html>
require('./h.js')(process.argv[2], async({p,shot,fs})=>{
 const R=async(n,f,a)=>{ let r; try{ r=await p.evaluate(f,a);}catch(e){r='EXC '+e.message.slice(0,700);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('cargar',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'C',nueva:true}); j.vel=0; j.sim.ilimitado=true; document.getElementById('hud').classList.remove('oculto'); j.horaCongelada=true; j.hora=12; return 1; });
 const P={x:640,z:640}; const RT=-0.2436;
 await R('colocar',()=>{ const j=window.vallesol,S=j.servicios; const n0=j.edificios.lotes.size; const it=S.colocarEn('plazaCultura',640,640,-0.2436,true); return {ok:!!it,antes:n0,despues:j.edificios.lotes.size,aviso:(document.getElementById('aviso')||{}).textContent}; });
 const c=(a)=>({x:P.x,z:P.z,...a});
 await shot('/tmp/t/pr1.jpg',c({d:520,p:1.0,y:-0.2436})); await shot('/tmp/t/pr2.jpg',c({d:300,p:0.7,y:Math.PI-0.2436})); await shot('/tmp/t/pr3.jpg',c({d:200,p:0.55,y:0.6}));
 await R('cob',()=>{ const j=window.vallesol; j.servicios.calcular([...j.edificios.lotes.values()]); return j.servicios.res.cob; });
});
