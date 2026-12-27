// vista previa del edificio al dibujar lotes
require('./h.js')(process.argv[2], async({p,shot})=>{
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto');
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); }
   const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'lote',m:'hilera',zona:1}); j._loteClick(H(420,428)); j.hoverPt=H(600,428); j._cursor(); });
 await shot('/tmp/t/pl4.jpg',{x:510,z:445,d:90,p:1.1,y:0});
});
