// rehace los lotes de una ciudad guardada con las manzanas cerradas: node cierra.js html entrada.json salida.json
const H=require(process.env.H||'./h.js'),fs=require('fs');const [,,html,cd,out,rad]=process.argv;
H(html,async({p,errs})=>{const d=JSON.parse(fs.readFileSync(cd));
const r=await p.evaluate(async([d,RAD])=>{const j=vallesol;await j.cargarCiudad(d);const mz=j.manz,ed=j.edificios,ZC=4,ZW=V3.CFG.SZ/ZC,RC=2,G=V3.CFG.SZ/RC;
 const viejos=[...ed.lotes.values()],n0=viejos.length,pop0=j.sim.pop,emp0=j.sim.empleos;const t0=performance.now();
 // zona de cada celda = la del edificio más próximo dentro de su manzana (hasta RAD m); parques y vacíos grandes siguen libres
 const zon=new Uint8Array(ZW*ZW),est=new Uint32Array(ZW*ZW),dist=new Uint8Array(ZW*ZW).fill(255);let q=[];
 for(const l of viejos){let P=l.poly;for(const pa of l.parcelas)for(const PP of [pa.poly]){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const c of PP){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);z0=Math.min(z0,c[1]);z1=Math.max(z1,c[1])}
   for(let b=z0/ZC|0;b<=z1/ZC;b++)for(let a=x0/ZC|0;a<=x1/ZC;a++)if(a>=0&&b>=0&&a<ZW&&b<ZW&&V3.insidePoly(PP,(a+.5)*ZC,(b+.5)*ZC)){const k=b*ZW+a;if(dist[k]){dist[k]=0;zon[k]=l.zona<<2|l.dens;est[k]=(l.reg<<2)|l.estilo;q.push(k)}}}}
 for(const m of mz.manuales)0;
 const libre=k=>{const a=k%ZW,b=k/ZW|0,m=mz.mask[(b*2+1)*G+a*2+1];return m===0||m===4};
 for(let r=1;r<=RAD/ZC;r++){const s=[];for(const k of q){const a=k%ZW;for(const n of [a?k-1:-1,a<ZW-1?k+1:-1,k-ZW,k+ZW])if(n>=0&&n<dist.length&&dist[n]===255&&libre(n)){dist[n]=r;zon[n]=zon[k];est[n]=est[k]&0xFFFF;s.push(n)}}q=s}
 for(const l of viejos)ed.demoler?ed._x=0:0;
 // se vacía la ciudad y se vuelve a repartir
 const limpia=JSON.parse(JSON.stringify(j.serializar()));limpia.edificios=[];limpia.zonas={...limpia.zonas,man:limpia.zonas.man,cla:[]};await j.cargarCiudad(limpia);
 const M=j.manz,E=j.edificios;M.zon.set(zon);M.est.set(est);M.antigua=false;M._guardadas=null;M.parcelas=[];M._listo=false;const t1=performance.now();M.recalc();const tr=performance.now()-t1;
 let ok=0,no=0;const T={};for(const p of [...M.parcelas].sort((a,b)=>(b.manual?1:0)-(a.manual?1:0))){if(p.estado!=='vacio'||!p.zona||p.sinAcceso)continue;let lote=null;
   if((p.dens>1||p.zona===3)&&p.next){const g=[p];let c=p;for(let n=0;n<60;n++){c=c.next;if(!c||c===p)break;g.push(c)}if(c===p&&g.length>2&&g.every(x=>x.estado==='vacio'&&x.zona===p.zona&&x.dens===p.dens)&&(p.bloque*2654435761>>>0)%100<22){lote=V3.loteBloque(g);if(!V3.anilloSirve(lote))lote=null}}
   if(lote&&E.construir(lote)!==false){E.terminarYa(lote);ok++;continue}
   lote=V3.loteDe([p],V3.Manzanas,M);if(E.construir(lote)!==false){E.terminarYa(lote);ok++}else{no++;T[p.motivo]=(T[p.motivo]||0)+1}}
 j._quitarZona(0,0,0,M.parcelas.filter(p=>p.estado==='vacio'&&p.zona));
 j.sim.dinero=3000000;j.sim._totales();window.__o=j.serializar();if(d.credito)window.__o.credito=d.credito;
 return {n0,pop0,emp0,parc:M.parcelas.length,cuadras:M.dbg.cuadras,ok,no,T,pop:j.sim.pop,emp:j.sim.empleos,rep:tr|0,ms:performance.now()-t0|0}},[d,+rad||28]);
console.log(JSON.stringify(r));fs.writeFileSync(out,JSON.stringify(await p.evaluate(()=>window.__o)));});
