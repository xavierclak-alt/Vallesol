// Avisos: mismo hueco que las opciones; se transforman una en otra
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(15000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); window.__draw=true; });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u');
 await p.evaluate(()=>{ const j=vallesol; j.sim.pop=800; j.servicios.problemas=[{ic:'⚡',t:'Falta energía en 3 edificios',x:600,z:600,g:2},{ic:'🗑️',t:'La basura supera la capacidad',g:1}]; const U=V3.UI; U.clicCat(U.menu[3]); });
 await p.waitForTimeout(1200); await p.evaluate(()=>{ document.querySelectorAll('#nivel3 .tile')[3].click(); }); await p.waitForTimeout(1500);
 await p.screenshot({path:'/tmp/t/av-opciones.png',timeout:20000});
 await p.click('#consBtn'); await p.waitForTimeout(1200);
 await p.screenshot({path:'/tmp/t/av-avisos.png',timeout:20000});
 console.log(await p.evaluate(()=>[document.getElementById('consBtn').dataset.n, getComputedStyle(document.getElementById('nivelVia')).display]));
 await p.click('#consBtn'); await p.waitForTimeout(600); console.log(await p.evaluate(()=>getComputedStyle(document.getElementById('nivelVia')).display));
},{w:1280,h:800});
