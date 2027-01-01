/* Prueba de publicidad: calles + barrio, coloca los 6 carteles, mide ingresos y fotografía. Uso: correr.js html puerto ancho alto europa "" publicidad.js */
export default async({ev,foto})=>{const S=Deno.cwd()+'/',G=(n,u)=>Deno.writeFileSync(S+'pub-'+n+'.jpg',Uint8Array.from(atob(u.split(',')[1]),q=>q.charCodeAt(0)));
await ev(`(()=>{const j=vallesol;j.renderer.setPixelRatio(1);j.renderer.setPixelRatio=()=>{};window.__l=j.loop.bind(j);j.loop=()=>{};return 1})()`);
console.log(await ev(`(async()=>{const j=vallesol;await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'europa',dinero:'inf',gen:{relieve:'plano',rn:9}},sx:4,sy:4,nombre:'s',nueva:true});j.vel=0;j.hora=14.5;j.horaCongelada=true;window.__av=[];j.aviso=(t)=>__av.push(t);j.calles.segs.clear();j.calles.nodes.clear();j.calles.rebuild();j.manz.recalc();
const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};j._trazarMulti([{x:a,z:b},{x:c,z:d}])};j.arboles.removeIf(()=>true);
for(let z=100;z<1200;z+=130)tr(60,z,1220,z,(z-100)%390===0?'avenida':'calle');for(let x=100;x<1220;x+=180)tr(x,60,x,1220,'calle');j.setTool(null);
const q=V3.ESTILOS_MANZANA.find(e=>e.id==='jordaan');const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)});j.setTool({k:'lote',tipo:q.t});j._estilo(q);
for(let x=100;x<1100;x+=180)for(let z=100;z<1100;z+=130)for(const zz of [z+14,z+116]){j._loteClick(H(x+16,zz));j._loteClick(H(x+164,zz))}
const L=j.manz.parcelas.filter(p=>p.zona&&p.estado==='vacio');let n=0;for(const p of L){const l=V3.loteDe([p],V3.Manzanas,j.manz);if(j.edificios.construir(l)!==false&&l.info){j.edificios.terminarYa(l);n++}}j.edificios._lotes();j.setTool(null);
let pop=0;for(const l of j.edificios.lotes.values())pop+=(l.info&&l.info.pop)||0;j.sim.pop=pop;j.sim.empleos=pop*.4;j.sim.ilimitado=true;
const V=j.servicios,o=['edif '+n+' pop '+pop];V.calcular(pop,pop*.4);const b0=V.res.ingreso;
const ids=['p_tot','p_parada','p_azotea','p_valla','p_led','p_plaza'];ids.forEach((id,i)=>{const x=200+(i%3)*360,z=230+390*((i/3)|0)+ (i>=3?0:0);const ok=V.colocar(x,z,id);o.push(id+':'+ok+(ok?'':' '+__av.slice(-1)))});
V.calcular(pop,pop*.4);V.calcular(pop,pop*.4);o.push('ingreso base '+Math.round(b0)+' con carteles '+Math.round(V.res.ingreso)+' pub '+JSON.stringify(V3.Pub.res)+' fel '+V.felicidad);
o.push(V.items.filter(s=>s.def.m==='pub').map(s=>s.id+' Ⓥ'+Math.round(s.pubI||0)+' F'+(s.pubF||0).toFixed(2)).join(' | '));
V3.Ord.poner(j.sim,'pubProhibida',true);V.calcular(pop,pop*.4);o.push('prohibida '+JSON.stringify(V3.Pub.res));V3.Ord.poner(j.sim,'pubProhibida',false);V.calcular(pop,pop*.4);
V3.Gob.j=j;o.push('panel '+V3.Gob._publicidad(j).length);
document.getElementById('pantallas').innerHTML='';window.__fo=(x,z,d,y,p)=>{j.camTarget.set(x,j.mundo.heightAt(x,z),z);j.camDist=d;j.camYaw=y;j.camPitch=p;j._updateCam();for(let q=0;q<4;q++)__l();return j.renderer.domElement.toDataURL('image/jpeg',.9)};
return o.join('\\n')})()`));
const f=async(t,id,d,alto,cy)=>G(t,await ev(`(()=>{const j=vallesol,s=j.servicios.items.find(i=>i.id==='${id}');const fx=Math.sin(s.rot),fz=-Math.cos(s.rot);for(let q=0;q<2;q++)__l();const y=j.mundo.heightAt(s.x,s.z)+${alto};j.cam.position.set(s.x+fx*${d},y+${cy},s.z+fz*${d});j.cam.lookAt(s.x,y,s.z);j.cam.updateMatrixWorld();j.renderer.render(j.scene,j.cam);return j.renderer.domElement.toDataURL('image/jpeg',.9)})()`));
for(const [id,d,a,c] of [['p_valla',60,11,22],['p_plaza',70,9,34],['p_plaza',-70,9,34],['p_led',46,10,22],['p_azotea',50,10,24],['p_tot',18,4,2],['p_parada',14,1.5,1]])await f(id.slice(2)+(d<0?'2':''),id,d,a,c);
await ev(`(()=>{vallesol.hora=22;return 1})()`);await f('noche','p_led',36,10,3);
};
