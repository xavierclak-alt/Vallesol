const H=require('/mnt/project-files/vallesol-v3/pruebas/h.js'),fs=require('fs');const [,,html,cd]=process.argv;
H(html,async({p})=>{const d=JSON.parse(fs.readFileSync(cd));await p.evaluate(d=>vallesol.cargarCiudad(d),d);
console.log(html,cd,await p.evaluate(()=>{const j=vallesol,S=j.servicios,T=j.transporte;j.vel=0;S.calcular&&S.calcular();const L=[...j.edificios.lotes.values()];for(const l of L)S._compDe(l.cx,l.cz,l);
 const out=[];let ms=0,n=0,mxm=0;for(let q=0;q<4;q++){let g=0;do{const t=performance.now();T.flujo_(L,S.presupuesto);const m=performance.now()-t;ms+=m;mxm=Math.max(mxm,m);n++;}while(T._fj&&g++<400);
 const X=j.calles.chains.filter(c=>c._rat!=null&&c.tp.carriles>0),v=X.map(c=>c._rat).sort((a,b)=>a-b),P=(f)=>+v[Math.floor((v.length-1)*f)].toFixed(3);const cl={};for(const c of X){const o=cl[c.tipo]||(cl[c.tipo]=[0,0,0]);o[0]++;o[1]=Math.max(o[1],+c._rat.toFixed(2));if(c._rat>.9)o[2]++;}out.push([P(.5),P(.9),P(.99),+T.flujo.max.toFixed(3),T.flujo.n,JSON.stringify(cl)].join(' '));}
 return JSON.stringify({lotes:L.length,pasos:n,msPaso:+(ms/n).toFixed(1),msMax:Math.round(mxm)})+'\n'+out.join('\n')}));});
