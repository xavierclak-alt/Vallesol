// barras del panel y mini-estadísticas junto al cursor
require('./h.js')(process.argv[2], async({p})=>{
 const r=await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto');
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); }
   const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'lote',m:'hilera',zona:1}); const w=()=>['rzBarD','rzBarP','rzBarK'].map(i=>document.getElementById(i).firstChild.style.width);
   const a=w(); document.querySelector('#rzPre button[data-i="2"]').click(); await new Promise(r=>setTimeout(r,50)); const b=w();
   j._ptr=[300,300]; j._loteClick(H(420,428)); j.hoverPt=H(600,428); j._cursor(); const t=document.getElementById('rzTip'); return {a,b,tip:t&&t.innerText.replace(/\n/g,' '),disp:t&&t.style.display}; });
 console.log(JSON.stringify(r));
});
