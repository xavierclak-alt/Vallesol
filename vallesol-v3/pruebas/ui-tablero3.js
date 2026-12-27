const fs=require('fs');
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(60000);
 await p.exposeFunction('leer',()=>fs.readFileSync('/mnt/project-files/vallesol-v3/ciudades/harrisburg.json','utf8'));
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u');
 await p.click('#salud'); await p.waitForTimeout(1500); await p.screenshot({path:'/tmp/t/tb-res.png'});
 await p.click('#tbTabs button[data-t=eco]'); await p.waitForTimeout(1500); await p.screenshot({path:'/tmp/t/tb-eco.png'});
 await p.evaluate(()=>{document.getElementById('tablero').scrollTop=0});
 console.log(await p.evaluate(()=>[...document.querySelectorAll('#panelEco,#tablero')].map(e=>e.id+':'+(e.classList.contains('oculto')?'oc':'ver')).join(' ')));
 await p.keyboard.press('Escape'); await p.waitForTimeout(300);
 await p.evaluate(()=>vallesol.panelEco()); await p.waitForTimeout(800);
 console.log(await p.evaluate(()=>[...document.querySelectorAll('#panelEco,#tablero')].map(e=>e.id+':'+(e.classList.contains('oculto')?'oc':'ver')+':'+e.parentNode.id).join(' ')));
 await p.screenshot({path:'/tmp/t/tb-eco2.png'});
},{w:1280,h:800});
