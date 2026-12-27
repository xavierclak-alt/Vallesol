require('./h.js')(process.argv[2], async({p})=>{
 p.setDefaultTimeout(30000);
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0.3,mundo:'costa',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 await p.addStyleTag({content:'#avisoGL,#tutoOferta{display:none!important}'});
 await p.evaluate(()=>{ const j=vallesol; j.setTool({k:'via',m:'dibujar',id:'calle2'}); });
 await p.waitForTimeout(1500);
 const vis=()=>p.evaluate(()=>{const e=document.getElementById('nivelVia');return e&&getComputedStyle(e).display+' '+!e.classList.contains('oculto')});
 console.log('antes',await vis());
 await p.evaluate(()=>V3.Consejeros._globo({id:'hacienda',t:'El consejero de seguridad pide más patrullas en el centro.',g:2}));
 await p.waitForTimeout(1200);
 console.log('con globo',await vis(), await p.evaluate(()=>!!document.getElementById('globo')));
 await p.screenshot({path:'/tmp/t/toast.png'});
},{w:1280,h:800});
