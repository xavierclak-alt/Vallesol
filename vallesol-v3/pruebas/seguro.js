/* Prueba de la red de seguridad: node seguro.js <index.html> <ciudad.json>
   Carga una ciudad, y con la cámara cerca, media y lejos dibuja el mismo cuadro con los trucos de velocidad encendidos y apagados.
   Si la imagen cambia más de un 1,5 % de media, o hay errores, falla. Enseña también el tiempo de dibujo con y sin trucos. */
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const p=await b.newPage({viewport:{width:960,height:600}}),er=[];
 p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
 await p.goto('file://'+require('path').resolve(process.argv[2]));await p.waitForTimeout(4000);
 const ciudad=require('fs').readFileSync(process.argv[3],'utf8');await p.exposeFunction('leer',()=>ciudad);
 await p.evaluate(async()=>{const j=window.vallesol;await j.cargarCiudad(JSON.parse(await leer()));j.vel=0;});
 let fallo=0;
 for(const [n,d,pit] of [['cerca',160,0.6],['media',450,0.75],['lejos',1300,0.9]]){
  const r=await p.evaluate(([d,pit])=>{
   const j=window.vallesol,S=V3.Seguro,cv=j.renderer.domElement,c2=document.createElement('canvas');c2.width=cv.width;c2.height=cv.height;const x=c2.getContext('2d',{willReadFrequently:true});
   const cx=1214,cz=1313;j.camTarget.set(cx,j.mundo.heightAt(cx,cz),cz);j.camDist=d;j.camPitch=pit;j.camYaw=.6;if(j._distObj!=null)j._distObj=d;j._updateCam();
   const foto=(on)=>{for(const t of S.TRUCOS)S.f[t.id]=on;V3.Calidad._mv=null;V3.Calidad._sk=null;j.renderer.shadowMap.needsUpdate=true;const t0=performance.now();for(let i=0;i<3;i++)V3.Calidad.dibujar(j);const ms=(performance.now()-t0)/3;x.drawImage(cv,0,0);return [x.getImageData(0,0,c2.width,c2.height).data,ms];};
   foto(true);const [a,ma]=foto(true),[b,mb]=foto(false);let s=0;for(let i=0;i<a.length;i+=4)s+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
   for(const t of S.TRUCOS)S.f[t.id]=true;
   return {difPct:+(100*s/(a.length/4*3*255)).toFixed(3),msCon:+ma.toFixed(1),msSin:+mb.toFixed(1)};
  },[d,pit]);
  const mal=r.difPct>1.5;if(mal)fallo++;console.log(n,JSON.stringify(r),mal?'FALLA':'ok');
 }
 const eco=await p.evaluate(()=>{const j=window.vallesol,S=V3.Seguro,sim=j.sim,h=document.getElementById('hud');h&&h.classList.remove('oculto');const corre=(rep,lento)=>{S.f.repartido=rep;S.lento=lento;const d0=sim.dinero;sim.eco=0;for(let i=0;i<400;i++){S.lento=lento&&i%2===0;sim.update(.05,.05);}return sim.dinero-d0;};corre(false,false);/* la primera tanda arrastra cuentas pendientes de la carga: no cuenta */const a=corre(false,false),b=corre(true,true);S.f.repartido=true;S.lento=false;return {sinTruco:Math.round(a),conTruco:Math.round(b)};});
 const okE=Math.abs(eco.sinTruco-eco.conTruco)<=Math.max(50,Math.abs(eco.sinTruco)*0.15);if(!okE)fallo++;console.log('economia',JSON.stringify(eco),okE?'ok':'FALLA');
 console.log('ERRORES',er.length,er.slice(0,3));if(er.length)fallo++;
 console.log(fallo?'FALLO':'TODO BIEN');await b.close();process.exit(fallo?1:0);
})();
