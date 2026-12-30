/* prueba: coloca estaciones, paradas, campus y plazas para comprobar que los props comunes se dibujan sin errores */
export default async({ev,foto,z})=>{ await ev(`(()=>{const j=vallesol;window.__l=j.loop.bind(j);j.loop=()=>{};return 1})()`);
console.log(await ev(`(async()=>{const j=vallesol;await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'europa',dinero:'inf',gen:{relieve:'plano',rn:9}},sx:4,sy:4,nombre:'p',nueva:true});
j.arboles.removeIf((x,z)=>x>285&&x<705&&z>285&&z<560);
const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};j._trazarMulti([{x:a,z:b},{x:c,z:d}])};tr(300,300,700,300,'calle');tr(300,374,700,374,'avenida');
const lista=['parada','estacion','metro','universidad','campus','plaza','parque','estacion_tren','tren'];const res=[];let x=330;
for(const id of [].concat(...['sa','ed','se','tr','cu','in','fu','ag','el','pa','go','ci','tu','ju','mu','de','ve','ex','co'].map(c=>{try{return V3.Servicios.items(c).map(i=>i.id)}catch(e){return []}})).filter(k=>/(estacion|parada|metro|tren|bus|tranv|universidad|plaza|campus|teleferico|monorriel)/i.test(k))){try{j.servicios.colocar(x,430,id);res.push(id+':ok')}catch(e){res.push(id+':ERR '+e.message)}x+=14;if(x>690)x=330}
for(const tipo of ['bus','tranvia','metro','tren','carga','ferry','monorriel','teleferico']){try{const l={tipo,c:0x2a6fb0,paradas:[]},q={x:400+res.length*3,z:374,y:j.mundo.heightAt(400,374)+0.2,nombre:'t'};const g=V3.Estaciones.construir(j,l,q);res.push('est-'+tipo+':'+(g===undefined?'ok':'ok'))}catch(e){res.push('est-'+tipo+':ERR '+e.message)}}
return res.join(' ')})()`));
await z(500); };
