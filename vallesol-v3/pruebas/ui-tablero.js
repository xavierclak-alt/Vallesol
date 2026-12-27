// Botón de salud + tablero
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(15000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); window.__draw=true; });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u');
 await p.evaluate(()=>{ const j=vallesol; j.sim.pop=12480; j.sim.empleos=8120; const S=j.servicios; S.res.ingreso=8900; S.res.mant=10140; S.res.en={prod:92,dem:100}; S.res.ag={prod:64,dem:100}; S.res.al={prod:38,dem:100}; S.res.ba={prod:80,dem:100}; S.problemas=[{ic:'🚰',t:'Falta alcantarillado en 3 edificios',g:2}]; });
 await p.waitForTimeout(8000);
 await p.screenshot({path:'/tmp/t/salud.png',timeout:20000});
 await p.click('#salud'); await p.waitForTimeout(1500); await p.screenshot({path:'/tmp/t/tablero.png',timeout:20000});
 await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log(await p.evaluate(()=>document.getElementById('tablero').classList.contains('oculto')));
},{w:1280,h:800});
