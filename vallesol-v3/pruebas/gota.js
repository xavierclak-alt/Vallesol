require('./h.js')(process.argv[2], async({p,shot})=>{
 const r = await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0;
  for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); }
  const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}), o={}, av=()=>document.getElementById('aviso')&&document.getElementById('aviso').textContent;
  document.getElementById('cjGota').click(); o.tool=j.tool.k;
  j._toolApply(H(600,400),true); o.via=[j.tool.k,j.tool.tipo,av()];
  j.setTool({k:'lote',m:'hilera',zona:2}); j._loteClick(H(420,428)); j.hoverPt=H(600,428); j._loteClick(H(600,428));
  document.getElementById('cjGota').click(); const q=j.manz.parcelas.find(p=>p.zona); j._toolApply(H(q.cx,q.cz),true); o.lote=[j.tool.k,j.tool.m,document.getElementById('rzZona').value,av()];
  document.getElementById('cjGota').click(); j._toolApply(H(500,460),true); o.nada=av();
  o.dem=!!document.getElementById('cjDem'); const r=document.getElementById('cjDem').getBoundingClientRect(); o.demRect=[r.x|0,r.y|0,r.width|0,r.height|0]; return o;});
 console.log(JSON.stringify(r)); await shot('/tmp/t/gota.jpg',{x:600,z:460,d:300,p:1.0,y:0});
});
