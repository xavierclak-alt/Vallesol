// Tema v4 + propuesta B: riel lateral, panel con imágenes, ficha de herramienta
require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(15000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'}); await p.keyboard.press('u'); await p.evaluate(()=>{window.__draw=true;});
 const cat=async(i,s)=>{ await p.evaluate(([i,s])=>{ const U=V3.UI; U.cerrar(); U.clicCat(U.menu[i]); if(s) U.clicSub(U.cat.subs[s], document.querySelectorAll('#nivel2 .pest')[s]); },[i,s||0]); await p.waitForTimeout(2500); };
 await cat(3,0); await p.screenshot({path:'/tmp/t/b-calles.png',timeout:20000});
 await p.evaluate(()=>{ const t=document.querySelectorAll('#nivel3 .tile')[3]; t.click(); }); await p.hover('#nivel3 .tile:nth-child(4)'); await p.waitForTimeout(500); await p.screenshot({path:'/tmp/t/b-herr.png',timeout:20000});
 await cat(5,0); await p.waitForTimeout(2500); await p.screenshot({path:'/tmp/t/b-servicios.png',timeout:20000});
 await p.evaluate(()=>{ const i=document.getElementById('flyBus'); i.value='esc'; i.dispatchEvent(new Event('input')); }); await p.waitForTimeout(2500); await p.screenshot({path:'/tmp/t/b-busca.png',timeout:20000});
},{});
