// captura del panel de lote
require('./h.js')(process.argv[2], async({p})=>{
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); j.setTool({k:'lote',m:'hilera',zona:1}); document.getElementById('pantallas').style.display='none'; });
 await p.screenshot({path:process.argv[3]||'/tmp/t/pl6.png'});
});
