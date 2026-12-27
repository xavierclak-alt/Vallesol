// playa + malecón + sombrillas: node costa.js <html> <carpeta de capturas>
const D=process.argv[3]||'/tmp/t/';
require('./h.js')(process.argv[2], async({p,shot})=>{
 const r=await p.evaluate(async()=>{ const j=vallesol; let best=null, B, M, WL, o={}; for(const [seed,mundo,sx,sy] of [[11,'costa',3,3],[7,'costa',4,4],[11,'isla',2,3],[5,'archipielago',4,4],[21,'isla',5,3]]) { const reg={seed,agua:0,mundo,estilo:'caribe',dinero:'inf'}; await j.cargarCiudad({nueva:1,reg,sx,sy,nombre:'x'}); j.vel=0; document.getElementById('avisoGL')?.remove(); M=j.mundo; WL=M.WL;
  /* tramo de costa de 200 m, corrido y sin calles */
  const bnd=(z,x0,x1)=>{ for(let x=x0;x<x1;x+=2) if(M.heightAt(x,z)<WL&&M.heightAt(x+2,z)>=WL) return x; return null; };
  for(let z0=60;z0<1080;z0+=10) for(let xs=60;xs<1100;xs+=12){ const b=[]; let x=bnd(z0,xs,xs+12); if(x==null) continue; let ok=1, st=0; for(let q=0;q<=8;q++){ const z=z0+q*20, n=q?bnd(z,x-24,x+24):x; if(n==null||j.calles.holgura(n+14,z)<22){ok=0;break;} x=n; b.push({x,z}); st+=M.heightAt(x+24,z)-WL; } if(ok&&(!best||st<best.st)) best={b,st}; }
  if(best){o.mapa=[seed,mundo]; break;} } if(!best) return 'sin costa'; B=best.b; o.alt24=+(best.st/9).toFixed(1);
  j.setTool({k:'terreno',m:'playa'}); j._pincelIni(); for(let r=0;r<10;r++) for(const q of B) j._toolApply({x:q.x+8,z:q.z},false); j._pincelFin();
  const H0=M.H.slice(); const P=B.filter((_,i)=>i%3===0).map(q=>({x:q.x+34,z:q.z}));
  const estado=()=>{ const cs=j.calles.chains.filter(c=>c.tipo==='malecon'); return cs.map(c=>{ let e=0,mar=0; for(let i=0;i<c.pts.length-1;i++){ if(j.calles._escalera(c,c.pts[i],c.pts[i+1])) e++; } const q=c.pts[c.pts.length>>1]; for(const s of [1,-1]) for(let k=6;k<120;k+=2) if(M.heightAt(q.x-q.tz*s*k,q.z+q.tx*s*k)<WL){ mar+=s*(200-k); break; } return {len:Math.round(c.len),esc:e,muroAlMar:mar>0,puente:c.pts.filter(v=>v.bridge).length,y:c.pts.map(v=>+v.y.toFixed(2)).filter((_,i)=>i%12===0)}; }); };
  j.setTool({k:'via',tipo:'malecon'}); o.ida=[j._trazarMulti(P),estado()]; j.deshacer(); let dh=0; for(let i=0;i<H0.length;i++) dh=Math.max(dh,Math.abs(M.H[i]-H0[i])); o.deshacer={dh,quedan:estado().length};
  o.vuelta=[j._trazarMulti(P.slice().reverse()),estado()];
  j.setTool({k:'flora',m:'sombrilla'}); for(let r=0;r<14;r++) for(const q of B) j._toolApply({x:q.x+9,z:q.z+(r%4)*5},false);
  const ns=()=>j.arboles.k.filter(k=>k>=7).length; o.somb=ns();
  const g=JSON.parse(JSON.stringify(j.serializar())); await j.cargarCiudad(g); j.vel=0; const M2=j.mundo; o.recarga=[ns(), j.calles.chains.filter(c=>c.tipo==='malecon').map(c=>({y:c.pts.map(v=>+v.y.toFixed(2)).filter((_,i)=>i%12===0)}))];
  o.recMar=j.calles.chains.filter(c=>c.tipo==='malecon').map(c=>j.calles._ladoMar(c.pts.map(q=>[q.x,q.z]))>0);
  /* cruce con una calle */ const m=P[1]; j.setTool({k:'via',tipo:'calle'}); o.cruce=j._trazarMulti([{x:m.x,z:m.z},{x:m.x+90,z:m.z}]); window.__B=B; window.__P=P; return o; });
 console.log(JSON.stringify(r)); const {B,P}=await p.evaluate(()=>({B:window.__B,P:window.__P})); if(!P) return;
 await p.evaluate(()=>{const j=vallesol; j.setTool(null); j.horaCongelada=true; j.hora=14; });
 const c=B[4]; for(const [n,cam] of [['costa-1',{x:c.x+15,z:c.z,d:150,p:0.75,y:-1.2}],['costa-2',{x:c.x+28,z:c.z,d:50,p:0.45,y:-1.0}],['costa-3',{x:P[1].x,z:P[1].z,d:75,p:0.8,y:0.6}],['costa-4',{x:P[2].x,z:P[2].z,d:55,p:0.6,y:-0.6}]]) await shot(D+n+'.jpg',cam);
});
