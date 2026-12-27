// Opciones de vía en estilo B (panel derecho) + panel de calles
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(15000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); window.__draw=true; });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u');
 await p.evaluate(()=>{ const U=V3.UI; U.clicCat(U.menu[3]); }); await p.waitForTimeout(1500);
 await p.evaluate(()=>{ document.querySelectorAll('#nivel3 .tile')[3].click(); }); await p.waitForTimeout(1200);
 await p.evaluate(()=>{ document.querySelector('#nivelVia button[data-n="1"]').click(); document.querySelector('#nivelVia button[data-m="curva"]').click(); }); await p.waitForTimeout(600);
 await p.screenshot({path:'/tmp/t/via-panel.png',timeout:20000});
 console.log(await p.evaluate(()=>[...document.querySelectorAll('#nivelVia button.act')].map(b=>b.dataset.m||b.dataset.n)));
},{});
