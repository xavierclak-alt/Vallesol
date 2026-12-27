// Tema v4: pantalla de inicio, menú del juego, panel de economía
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(15000);
 await p.evaluate(()=>{ const e=document.getElementById('pantallas'); e.style.display=''; });
 await p.waitForTimeout(800); await p.screenshot({path:'/tmp/t/tema-inicio.png',timeout:20000});
 await p.evaluate(async()=>{ const j=window.vallesol; document.getElementById('pantallas').style.display='none'; await j.cargarCiudad({reg:{seed:1,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL{display:none!important}'}); await p.keyboard.press('u');
 await p.evaluate(()=>{ document.getElementById('pantallas').style.display=''; V3.Inicio.menuJuego(); }); await p.waitForTimeout(700); await p.screenshot({path:'/tmp/t/tema-menujuego.png',timeout:20000});
},{});
