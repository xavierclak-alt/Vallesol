require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(30000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'});
 await p.click('#hitBtn'); await p.waitForTimeout(1500);
 console.log(await p.evaluate(()=>[document.getElementById('tablero').dataset.tab,document.getElementById('panelHitos').parentNode.id,document.getElementById('panelHitos').className].join(' ')));
 await p.screenshot({path:'/tmp/t/hitos.png'});
 await p.click('#tbTabs button[data-t=res]'); await p.waitForTimeout(400);
 console.log(await p.evaluate(()=>getComputedStyle(document.getElementById('panelHitos')).display));
},{w:1280,h:800});
