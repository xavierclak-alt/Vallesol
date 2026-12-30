/* prueba: un parque con zona infantil, bancas, farolas y papeleras, y una calle con farolas, vistos de cerca */
export default async({ev,foto,z})=>{ await ev(`(()=>{const j=vallesol;window.__l=j.loop.bind(j);j.loop=()=>{};return 1})()`);
console.log(await ev(`(async()=>{const j=vallesol;await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'europa',dinero:'inf',gen:{relieve:'plano',rn:9}},sx:4,sy:4,nombre:'p',nueva:true});
const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};j._trazarMulti([{x:a,z:b},{x:c,z:d}])};j.arboles.removeIf((x,z)=>x>285&&x<705&&z>285&&z<560);
tr(300,300,700,300,'calle');tr(300,374,700,374,'avenida');j.tool={k:'parque',m:'area'};j.servicios._colocarParque({x:495,z:330,rot:0,w:60,d:44});const it=j.servicios.parqueDe(495,330,3);
if(!it)return 'sin parque';for(const [e,u,v,a] of [['infantil',-6,0,0],['banca',4,-6,3.14],['banca',-8,-8,0],['farola',8,-6,0],['papelera',6,-5,0],['fuente',8,4,0],['glorieta',-12,2,0],['pergola',12,-2,0],['quiosco',16,12,0],['estatua',-14,12,0],['mesa',-8,6,0],['flores',-14,-8,0],['seto',2,10,0],['estanque',-12,-2,0],['gimnasio',-3,10,0],['banos',14,9,0]])it.pk.props.push({e,u,v,a});j.servicios._pintarParque(it);
document.getElementById('pantallas').innerHTML='';j.camTarget.set(495,j.mundo.heightAt(495,330),335);j.camDist=60;j.camPitch=0.6;j.camYaw=0.4;j._updateCam();j.renderer.render(j.scene,j.cam);return 'ok '+it.w+'x'+it.d})()`));
await z(500); await ev(`(()=>{const j=vallesol;document.getElementById('pantallas').innerHTML='';j.renderer.render(j.scene,j.cam);return 1})()`); await foto('parque');
await ev(`(()=>{const j=vallesol;j.camTarget.set(480,j.mundo.heightAt(480,374),374);j.camDist=45;j.camPitch=0.4;j._updateCam();j.renderer.render(j.scene,j.cam);return 1})()`); await z(300); await foto('calle'); };
