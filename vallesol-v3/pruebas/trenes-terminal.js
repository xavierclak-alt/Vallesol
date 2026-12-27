/* trenes en el final de línea: ningún vagón debe saltar ni girar de golpe. node trenes-terminal.js <html> [carpeta] */
const D=process.argv[3];
require('./h.js')(process.argv[2], async({p,shot})=>{
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.sim.pop=20000; j.mundo.comp=null; j.hora=12; j.horaCongelada=true; j.mundo.levelObb({x:640,z:640,rot:0,w:1200,d:1200},8,10); j.arboles.removeIf(()=>true); j.arboles.dirty=true; const C=j.calles,T=j.transporte,o=[];
  C.aplicar(C.plan(130,1050,1150,1050,'avenida')); for(const z of [300,450,600,750,900]) C.aplicar(C.plan(130,z,1150,z,'rail')); C.rebuild(); const L=[['metro',1050,[250,600,1000]],['tren',300,[250,700,1050]],['carga',450,[250,700,1050]],['tren',600,[300,500]],['carga',750,[300,560]],['carga',900,[300,380]]];
  for(const [t,z,X] of L){ for(const x of X) T.clic(x,z+(t==='metro'?9:3),t); T.terminar(); if(t!=='metro'&&z<700) T.setVeh(T.lineas[T.lineas.length-1],6); } T.update(0.001);
  for(const l of T.lineas){ const b=l.buses[0]; const r={t:l.tipo,len:Math.round(l.len),coches:b.cars.length,and:l.paradas.map(q=>q.est.partes.length).join(),trenes:l.buses.length,choque:0,parado:0,salto:0,giro:0,vueltas:0,lados:''}; const dt=1/30; let dir=b.dir; const V=new Map(l.buses.map(q=>[q,[q.s,0]]));
   for(let i=0;i<30*400;i++){ const A=[]; for(const c of l.buses) for(const m of c.cars) A.push([m,m.position.x,m.position.z,m.rotation.y,!m.userData.sinLuz]); T.update(dt); for(const [m,x,z,y,loc] of A){ r.salto=Math.max(r.salto,Math.hypot(m.position.x-x,m.position.z-z)); let g=Math.abs(Math.atan2(Math.sin(m.rotation.y-y),Math.cos(m.rotation.y-y))); if(!loc) r.giro=Math.max(r.giro,g); }
    for(const q of l.buses){ const e=V.get(q); if(q.s!==e[0]){e[0]=q.s;e[1]=0;} else r.parado=Math.max(r.parado,e[1]+=dt); }
    if(b.dir!==dir){ dir=b.dir; r.vueltas++; const c=l.pts[0].z; r.lados+=b.cars.map(m=>(m.position.z-c).toFixed(1)).join('/')+' | '; } 
     if(i%15===0){ const K=l.buses.map(q=>q.cars.map((m,k)=>[m.position.x,m.position.z,q.ln?q.ln[k]/2:28])); for(let a=0;a<K.length;a++) for(let c=a+1;c<K.length;c++) if(K[a].some(u=>K[c].some(v=>Math.abs(u[1]-v[1])<3&&Math.abs(u[0]-v[0])<u[2]+v[2]-1))) r.choque++; } }
   r.salto=+r.salto.toFixed(2); r.giro=+(r.giro*57.3).toFixed(1); r.parado=Math.round(r.parado); delete r.lados; o.push(r); } return o; }),null,0).replace(/},/g,'},\n'));
 if(D){ const s=async(n,c)=>{ await shot('/tmp/t/_.jpg',c); await p.evaluate(()=>vallesol.trafico.update(0.05)); await shot(D+'/'+n+'.jpg',c); };
  await p.evaluate(()=>{ const T=vallesol.transporte,b=T.lineas[2].buses[0]; let k=0; while(!(b.dir<0&&b.wait>0)&&k++<9000) T.update(1/30); });
  await s('carga',{x:1050,z:450,d:120,p:0.75,y:0.5}); await s('cruce',{x:900,z:450,d:110,p:0.8,y:0.5}); }
},{w:1280,h:720});
