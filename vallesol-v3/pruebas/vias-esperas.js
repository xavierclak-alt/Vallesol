// esperas de los autos con azar fijo y la causa raíz de cada espera de 30 s: node vias-esperas.js <html> <ciudad.json> <semilla> [segundos]
const fs=require('fs');const [,,html,cd,sem,seg]=process.argv;require('./h.js')(html,async({p})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync(cd,'utf8'));
 console.log(sem,JSON.stringify(await p.evaluate(async([sem,seg])=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; j.horaCongelada=true; j.hora=13;
  let s0=sem*7919+1; Math.random=()=>{ s0=(s0+0x6D2B79F5)|0; let t=Math.imul(s0^(s0>>>15),1|s0); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; };
  const L=[...j.edificios.lotes.values()],l=L[Math.min(1500,L.length>>1)]; j.camTarget.set(l.cx,j.mundo.heightAt(l.cx,l.cz),l.cz); j.camDist=160; j._updateCam(); const T=j.trafico, quieto=new Map(), causas={}, ej={}, puntos={}; let max=0,m30=0,m60=0,sumaN=0,parN=0,viv=new Set(),fuera=0;
  const raiz=(c)=>{ const vis=new Set(); let k=0; for(;;){ T._raiz=c; if(vis.has(c)) return 'ciclo'; vis.add(c); if(++k>60) return 'cadena larga'; const nd=T.nodes.get(c.node), tn=nd?(nd.sig?'semáforo':nd.ced?'cede':nd.ctl?'alto':'paso'):'?';
    if(T._cede(c)<3) return 'peatón/'+c.st;
    if(c.st==='cn'){ let o2=null; for(const o of T.cn){ if(o===c||o.node!==c.node||o.id>c.id) continue; const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz); if(d<4.2&&(dx*c.hx+dz*c.hz)/(d||1)>.3){o2=o;break;} } if(o2){ if(vis.has(o2)) return 'ciclo dentro del cruce'; c=o2; continue; } const q=T.lanes.get(c.next.key); if(q&&q.length&&T._cola(c.next)<c.L+4){ c=q[q.length-1]; continue; } return 'dentro del cruce/'+tn; }
    if(c.v>.6) return 'cola que avanza'; const li=T.lanes.get(c.key), i=li?li.indexOf(c):-1; if(i>0&&(li[i-1].d-c.d)<14){ c=li[i-1]; continue; }
    if(!c.next) return 'sin salida'; const front=c.d1-(c.d+c.L/2); if(front>6) return 'lejos del cruce';
    if(T._cola(c.next)<c.L+3){ const q=T.lanes.get(c.next.key); if(q&&q.length){ c=q[q.length-1]; continue; } }
    if(nd&&nd.sig) return T._luz(nd,c.arm)===2?'verde y no pasa':'rojo'; return 'espera turno/'+tn+(c.hasOcc?'/con permiso':''); } };
  for(let i=0;i<seg*10;i++){ T.update(.1); for(const c of T.cars){ viv.add(c.id); const n=c.v<.1?(quieto.get(c.id)||0)+.1:0; quieto.set(c.id,n); sumaN++; if(c.v<.1) parN++; max=Math.max(max,n); if(Math.abs(n-60)<.05){ m60++; const r=raiz(c), u=T._raiz, nd=T.nodes.get(u.node), N=j.calles.nodes.get(u.node), k=(N?Math.round(N.x)+','+Math.round(N.z):'?')+' '+r+' '+(nd?nd.arms.map(a=>a.ch.tipo+Math.round(a.ch.len)+(nd.lib.has(a.key)?'L':'')+nd.grp.get(a.key)).join('/'):'')+(nd&&nd.lider?' lider':'')+(u.next?' giro'+u.next.giro:''); puntos[k]=(puntos[k]||0)+1; } if(Math.abs(n-30)<.05){ m30++; const r=raiz(c); causas[r]=(causas[r]||0)+1; (ej[r]=ej[r]||[]).length<2&&ej[r].push([Math.round(c.x),Math.round(c.z),c.ch&&c.ch.tipo,i/10|0]); } } }
  return {max:Math.round(max),mas30:m30,mas60:m60,autos:viv.size,parados:+(parN/sumaN).toFixed(3),causas,puntos:Object.entries(puntos).sort((a,b)=>b[1]-a[1]).slice(0,8),ej}; },[+sem,+(seg||360)])));
});
