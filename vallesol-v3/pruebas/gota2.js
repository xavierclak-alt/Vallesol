require('./h.js')(process.argv[2], async({p})=>{
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; window.__draw=true; document.getElementById('hud').style.setProperty('display','block','important');document.body.className='';var a=document.getElementById('avisoGL');if(a)a.remove(); document.getElementById('cjGota').click(); });
 await p.waitForTimeout(1500);
 console.log(JSON.stringify(await p.evaluate(()=>{const c=document.getElementById('caja'),r=c.getBoundingClientRect(); return {cs:getComputedStyle(c).display,vis:getComputedStyle(c).visibility,rect:[r.x|0,r.y|0,r.width|0,r.height|0],hud:getComputedStyle(document.getElementById('hud')).display,btns:[...c.children].map(b=>b.id+':'+(b.getBoundingClientRect().height|0)+':'+getComputedStyle(b).display)}})));
 await p.screenshot({path:'/tmp/t/ui.png'});
});
