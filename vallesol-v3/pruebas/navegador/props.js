/* prueba del catálogo de props: los dibuja en fila y los fotografía de cerca */
export default async({ev,foto,z})=>{ await ev(`(()=>{const j=vallesol;window.__l=j.loop.bind(j);j.loop=()=>{};return 1})()`);
console.log(await ev(`(async()=>{const j=vallesol;await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'europa',dinero:'inf',gen:{relieve:'plano',rn:9}},sx:4,sy:4,nombre:'p',nueva:true});
const T=THREE,mb=new V3.MB(),gl=new V3.MB(),ids=V3.Props.ids();let x=495,zz=411;const y=j.mundo.heightAt(x,zz);
ids.forEach((id,i)=>V3.Props.poner(mb,id,x-ids.length*1.6+i*3.2,y,zz,0.6,{gl}));
const M=new T.MeshLambertMaterial({vertexColors:true}),m=new T.Mesh(mb.geometry(),M);j.scene.add(m);const m2=new T.Mesh(gl.geometry(),new T.MeshBasicMaterial({vertexColors:true}));j.scene.add(m2);
j.camTarget.set(x,y+1.5,zz);j.camDist=44;j.camPitch=0.45;j.camYaw=0.3;j._updateCam();j.renderer.render(j.scene,j.cam);
return JSON.stringify(ids.map(i=>i+':'+V3.Props.tris(i)))})()`));
await z(500); await ev(`(()=>{const j=vallesol;document.getElementById('pantallas').innerHTML='';document.querySelectorAll('.aviso,#avisos,#toast').forEach(e=>e.remove());j.renderer.render(j.scene,j.cam);return 1})()`); await foto('props'); };
