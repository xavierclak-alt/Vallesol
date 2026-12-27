// aro + vista previa al trazar una calle con ratón real en la segunda ciudad, con captura
require('./h.js')(process.argv[2], async({p,shot})=>{
 for(const s of [12345,777]){ await p.evaluate(async(s)=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:s,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); document.querySelectorAll('.capaCarga').forEach(e=>e.remove()); j.setTool({k:'via',tipo:'calle'}); j.setModoVia('recta'); },s);
  await p.mouse.move(480,330); await p.mouse.click(480,330); await p.mouse.move(700,400,{steps:4}); await p.waitForTimeout(300);
  console.log(s,JSON.stringify(await p.evaluate(()=>{ const j=vallesol,en=o=>{while(o){if(o===j.scene)return true;o=o.parent;}return false;}; return {pts:j.viaPts.length,aro:en(j.cur)&&j.cur.visible,previa:!!j.ghost&&en(j.ghost)&&j.ghost.geometry.attributes.position?.count,anillos:en(j.anillos)}; }))); }
 await shot(process.argv[3]);
});
