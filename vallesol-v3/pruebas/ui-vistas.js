// Menú de vistas (👁)
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(15000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); window.__draw=true; });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u');
 await p.click('#vistaBtn'); await p.waitForTimeout(600); await p.click('#panelVistas .vc[data-k="val"]'); await p.waitForTimeout(1500);
 await p.screenshot({path:'/tmp/t/vistas.png',timeout:20000});
 console.log(await p.evaluate(()=>[vallesol.servicios.vista, document.querySelector('#panelVistas .vc.on').dataset.k]));
 await p.click('#panelVistas .vc[data-k="@subte"]'); await p.waitForTimeout(500); console.log(await p.evaluate(()=>[vallesol.servicios.vista, vallesol.transporte.vista]));
},{w:1280,h:800});
