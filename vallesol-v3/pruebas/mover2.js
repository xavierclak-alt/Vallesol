require('./h.js')(process.argv[2], async({p,shot})=>{
 const r = await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0;
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); }
   const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}), av=()=>document.getElementById('aviso')&&document.getElementById('aviso').textContent, o={};
   j.setTool({k:'bus',tipo:'bus'}); o.c1=j.transporte.clic(450,480,'bus'); o.c2=j.transporte.clic(600,480,'bus'); j.transporte.terminar(); o.lineas=j.transporte.lineas.length; const st=j.transporte.lineas[0].paradas.map(q=>[q.x|0,q.z|0]); o.st=st;
   const S0=j.servicios; S0.fromSave([{i:'parqueLibre',x:520,z:440,r:0,y:j.mundo.heightAt(520,440)+0.2,w:40,d:30,pk:{paths:[],props:[]}}]); o.parque=S0.items.map(i=>i.id);
   j.setTool({k:'mover',m:'mover'}); const pk=S0.items[0]; j._toolApply(H(pk.x,pk.z),true); o.pick=V3.Mover.mv&&V3.Mover.mv.t; j.hoverPt=H(800,450); j._cursor(); V3.Mover._accion('der'); j._toolApply(H(800,450),true); o.park=S0.items.map(i=>[i.id,i.x|0,i.z|0,+i.rot.toFixed(2)]); o.av=av();
   j.setTool({k:'mover',m:'girar'}); j._toolApply(H(800,450),true); o.parkg=+S0.items[0].rot.toFixed(2); o.av1=av();
   const q=j.transporte.lineas[0].paradas[0]; j.setTool({k:'mover',m:'mover'}); j._toolApply(H(q.x,q.z),true); o.pickP=V3.Mover.mv&&V3.Mover.mv.t; j._toolApply(H(480,500),true); o.st2=j.transporte.lineas[0].paradas.map(q=>[q.x|0,q.z|0]); o.av2=av(); o.ruta=!!j.transporte.lineas[0].rm;
   j.setTool({k:'mover',m:'girar'}); const q2=j.transporte.lineas[0].paradas[0]; const a=[q2.x|0,q2.z|0]; j._toolApply(H(q2.x,q2.z),true); o.giro=[a,[j.transporte.lineas[0].paradas[0].x|0,j.transporte.lineas[0].paradas[0].z|0],av()];
   return o; });
 console.log(JSON.stringify(r));
 await shot('/tmp/t/mv2.jpg',{x:560,z:470,d:200,p:1.0,y:0});
});
