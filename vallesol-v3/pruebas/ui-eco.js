const fs=require('fs');
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(20000);
 await p.exposeFunction('leer',()=>fs.readFileSync('/mnt/project-files/vallesol-v3/ciudades/harrisburg.json','utf8'));
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u');
 await p.evaluate(()=>vallesol.panelEco(true)); await p.waitForTimeout(1500);
 await p.screenshot({path:'/tmp/t/eco1.png'});
 await p.evaluate(()=>{const P=document.getElementById('panelEco');P.scrollTop=700}); await p.waitForTimeout(400); await p.screenshot({path:'/tmp/t/eco2.png'});
},{w:1280,h:800});
