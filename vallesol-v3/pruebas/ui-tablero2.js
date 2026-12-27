const fs=require('fs');
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(60000);
 await p.exposeFunction('leer',()=>fs.readFileSync('/mnt/project-files/vallesol-v3/ciudades/harrisburg.json','utf8'));
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u');
 for(let k=0;k<3;k++){ await p.evaluate(()=>{ const s=vallesol.sim; for(let i=0;i<450;i++) s.update(1); }); await p.waitForTimeout(3300); }
 console.log(await p.evaluate(()=>{const s=vallesol.sim;return JSON.stringify({pop:s.pop,emp:s.empleos,E:V3.Etapas.res&&V3.Etapas.res.hay,h:s.dinero})}));
 await p.click('#salud'); await p.waitForTimeout(1500); await p.screenshot({path:'/tmp/t/tablero3.png',timeout:30000});
},{w:1280,h:800});
