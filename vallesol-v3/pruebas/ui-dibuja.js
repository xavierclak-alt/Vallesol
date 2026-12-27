require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(30000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'});
 await p.evaluate(()=>vallesol.setTool({k:'via',tipo:Object.values(V3.PERFILES).find(t=>!t.derivado).id})); await p.waitForTimeout(1200);
 const est=()=>p.evaluate(()=>[document.body.classList.contains('dibujando'),getComputedStyle(document.getElementById('nivelVia')).opacity,getComputedStyle(document.getElementById('riel')).opacity].join(' '));
 console.log('reposo',await est());
 await p.mouse.move(600,350); await p.mouse.down(); await p.mouse.move(700,380,{steps:5}); await p.waitForTimeout(500);
 console.log('arrastrando',await est()); await p.screenshot({path:'/tmp/t/dib1.png'});
 await p.mouse.up(); await p.waitForTimeout(500);
 console.log('tras soltar',await est());
 await p.mouse.click(300,300); await p.waitForTimeout(500); console.log('1er clic (viaPts)',await est());
 await p.keyboard.press('Escape'); await p.waitForTimeout(500); console.log('tras Esc',await est());
},{w:1280,h:800});
