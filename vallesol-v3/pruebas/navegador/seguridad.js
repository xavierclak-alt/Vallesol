export default async({ev,z,foto})=>{const S=Deno.cwd()+'/',P=Deno.args[4]||'x';const G=(n,u)=>Deno.writeFileSync(S+P+'-'+n+'.jpg',Uint8Array.from(atob(u.split(',')[1]),q=>q.charCodeAt(0)));
await ev(`(()=>{const j=vallesol;j.renderer.setPixelRatio(1);j.renderer.setPixelRatio=()=>{};window.__l=j.loop.bind(j);j.loop=()=>{};return 1})()`);
console.log(await ev(`(async()=>{const j=vallesol;await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'europa',dinero:'inf',gen:{relieve:'plano',rn:9}},sx:4,sy:4,nombre:'s',nueva:true});j.vel=0;j.hora=14.5;j.horaCongelada=true;
const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};j._trazarMulti([{x:a,z:b},{x:c,z:d}])};j.arboles.removeIf(()=>true);
for(let z=100;z<1200;z+=130)tr(60,z,1220,z,(z-100)%390===0?'avenida':'calle');for(let x=100;x<1220;x+=180)tr(x,60,x,1220,'calle');j.setTool(null);
const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}),q=V3.ESTILOS_MANZANA.find(e=>e.id==='jordaan');j.setTool({k:'lote',tipo:q.t});j._estilo(q);for(let x=100;x<1100;x+=180)for(let z=100;z<1100;z+=130)for(const zz of [z+14,z+116]){j._loteClick(H(x+16,zz));j._loteClick(H(x+164,zz))}
const L=j.manz.parcelas.filter(p=>p.zona&&p.estado==='vacio');let n=0;for(const p of L){const l=V3.loteDe([p],V3.Manzanas,j.manz);if(j.edificios.construir(l)!==false&&l.info){j.edificios.terminarYa(l);n++}}j.edificios._lotes();j.setTool(null);
window.__av=[];const a=j.aviso.bind(j);j.aviso=(t)=>{window.__av.push(t);try{a(t)}catch(e){}};
window.__paso=(s)=>{for(let i=0;i<s*10;i++){if(j.trafico)j.trafico.update(0.1);j.vida.update(0.1)}};
j.sim.pop=Math.max(j.sim.pop,2000);return 'edif '+n})()`));
const st=()=>ev(`JSON.stringify({inc:V3.Seg.inc.map(n=>n.tp+':'+n.u.length+(n.falta?'!'+n.falta:'')+'@'+Math.round(n.t)+(n.lleg!=null?' ll'+Math.round(n.lleg):'')),st:V3.Seg.st,av:window.__av.splice(0)})`);
// 1 sin estaciones
console.log(await ev(`(()=>{const j=vallesol;const l=[...j.edificios.lotes.values()].find(l=>l.estado==='listo'&&l.info);window.__l1=l;j.vida.incendio(l);V3.Seg.tick(j,1);V3.Seg.tick(j,1);return 'fuego '+!!l.fuego})()`));
console.log('SIN ESTACION',await st());
// 2 con estaciones
console.log(await ev(`(()=>{const j=vallesol,V=j.servicios;const o=[];for(const [id,x,z] of [['reten',190,270],['bomberos',550,270],['policia',190,660],['caseta',910,660],['hospital',550,660]]){o.push(id+':'+V.colocar(x,z,id))}V.calcular(j.sim.pop,j.sim.pop*.4);j.vida._apagar(window.__l1);return o.join(' ')+' '+V.items.map(i=>i.id+':'+i.veh).join(',')})()`));
console.log(await ev(`(()=>{const j=vallesol;const L=[...j.edificios.lotes.values()].filter(l=>l.estado==='listo'&&l.info&&!l.fuego);window.__l2=L[3];j.vida.incendio(L[3]);window.__paso(1);return 'ok'})()`));
console.log('INCENDIO t1',await st());
await ev(`window.__paso(90)`);
console.log('INCENDIO t90',await ev(`'fuego '+!!window.__l2.fuego+' '+JSON.stringify(V3.Seg.st)`));
// crimen, choque, disturbio, desastre
console.log(await ev(`(()=>{const j=vallesol,Sg=V3.Seg;const L=[...j.edificios.lotes.values()].filter(l=>l.estado==='listo'&&l.info);for(const l of L)l.cri=0.6;V3.Crimen.res={delitos:60,indice:0.5};Sg._dl=0;Sg._delito(j);
const ch=j.calles.chains.find(c=>c.cls==='via'&&c.len>40);V3.Calzada.choque&&V3.Calzada.choque(j,ch,ch.len/2);
j.civico&&0;V3.Des.lanzar(j,'terremoto',600,600);window.__paso(1);return 'lanzado'})()`));
await ev(`window.__paso(20)`);
console.log('MULTI t20',await st());
await ev(`window.__paso(240)`);
console.log('MULTI t140',await st());
// panel
console.log(await ev(`(()=>{const j=vallesol;document.getElementById('hud').classList.remove('oculto');V3.Gob.abrir(j,'seguridad');return document.getElementById('panelGob').innerText.replace(/\\s+/g,' ').slice(0,900)})()`));
await ev(`(()=>{document.getElementById('pantallas').innerHTML='';document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Entendido')b.click()});const j=vallesol;j.camTarget.set(400,j.mundo.heightAt(400,500),500);j.camDist=500;j._updateCam();return 1})()`);await z(1500);await foto('panel');
};
