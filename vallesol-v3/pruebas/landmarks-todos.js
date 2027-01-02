// Coloca todos los landmarks en un mapa con la proyección real y fotografía la zona. Uso: node landmarks-todos.js <html>
require('./h.js')(process.argv[2], async({p,shot,fs})=>{
 fs.mkdirSync('/tmp/t',{recursive:true});
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'C',nueva:true}); j.vel=0; j.sim.ilimitado=true; document.getElementById('hud').classList.remove('oculto'); j.horaCongelada=true; j.hora=12; });
 const r=await p.evaluate(()=>{ const j=window.vallesol, L=V3.Landmarks; let i=0; const pr=()=>({x:250+(i%4)*260,z:250+Math.floor(i++/4)*260}); return L.colocarTodos(j,pr); });
 console.log('colocados',JSON.stringify(r));
 await shot('/tmp/t/todos-0.jpg',{x:1400,z:1400,d:2400,p:1.1,y:0.4});
});
