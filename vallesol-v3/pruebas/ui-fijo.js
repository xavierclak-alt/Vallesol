require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(30000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'});
 await p.mouse.move(640,400); await p.waitForTimeout(6000);
 console.log(await p.evaluate(()=>[...document.querySelectorAll('.uiOculta')].map(e=>e.id)).then(a=>'ocultos:'+a.length+' '+a));
 await p.keyboard.press('u'); await p.waitForTimeout(500);
 await p.screenshot({path:'/tmp/t/fijo.png'});
},{w:1280,h:800});
