// Vista cenital de un landmark para compararla con su huella real. Uso: node landmarks-planta.js <html> <id> <salida.jpg>
require('./h.js')(process.argv[2], async({p,shot})=>{
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'C',nueva:true}); j.vel=0; j.sim.ilimitado=true; document.getElementById('hud').classList.remove('oculto'); });
 const it=await p.evaluate((id)=>{ const j=window.vallesol,S=j.servicios; const it=S.colocarEn(id,900,900,0,true); j.horaCongelada=true; j.hora=12; return {x:it.x,z:it.z,w:it.w,d:it.d}; },process.argv[3]);
 await shot(process.argv[4],{x:it.x,z:it.z,d:Math.max(it.w,it.d)*1.05,p:1.5,y:0});
});
