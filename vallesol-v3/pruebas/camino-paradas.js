/* Tranvía: los pasajeros llegan cruzando desde la acera hasta la isla. Metro: el que baja por la escalera de un acceso aparece en el andén.
   Uso: node camino-paradas.js /ruta/juego.html   (arnés h.js). Debe terminar en TODO OK. */
require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async ({ p, shot }) => {
  await p.evaluate(async () => { const j = vallesol; await j.cargarCiudad({ reg: { seed: 7, agua: 0, mundo: 'llanura', estilo: 'norte', dinero: 'inf' }, sx: 4, sy: 4, nombre: 't', nueva: true }); j.vel = 0; j.sim.ilimitado = true; j.mundo.comp = null; j.hora = 8; j.horaCongelada = true; j.arboles.removeIf(() => true); j.arboles.dirty = true; document.getElementById('hud').classList.remove('oculto');
    j.mundo.levelObb({ x: 640, z: 640, rot: 0, w: 1200, d: 1200 }, 8, 10); const C = j.calles; const tr = Object.values(V3.PERFILES).find((q) => q.franjas && q.franjas.some((f) => f.t === 'tranvia')).id;
    C.aplicar(C.plan(300, 700, 1100, 700, tr)); C.aplicar(C.plan(300, 400, 1100, 400, 'avenida')); C.rebuild(); const T = j.transporte;
    T.clic(500, 700, 'tranvia'); T.clic(700, 700, 'tranvia'); T.terminar(); j.tool = { k: 'bus', tipo: 'metro' }; T.clic(400, 404, 'metro'); T.clic(560, 404, 'metro'); T.terminar(); });
  let mal = 0; const ok = (n, v, x) => { if (!v) mal++; console.log(v ? 'OK' : 'FALLA', n, JSON.stringify(x)); };
  const tram = await p.evaluate(async () => { const j = vallesol, l = vallesol.transporte.lineas.find((o) => o.tipo === 'tranvia'); j.vel = 1; let max = 0, foto = null;
    for (let i = 0; i < 1200 && max < 2.5; i++) { await new Promise((k) => setTimeout(k, 50)); for (const q of l.paradas) { const P = q.est.partes[0]; for (const w of P.w) if (w.llega) { const z = Math.abs((w.p.x - P.ox) * P.nx + (w.p.z - P.oz) * P.nz); if (z > max) { max = z; foto = [P.ox, P.oz, P.nx, P.nz]; } } } } return { max, foto }; });
  ok('tranvía: llegan desde la acera (lejos de la isla)', tram.max > 2.5, tram.max);
  if (tram.foto) await shot('/tmp/camino-tranvia.jpg', { x: tram.foto[0], z: tram.foto[1], d: 40, p: 0.6, y: Math.atan2(tram.foto[2], tram.foto[3]) + 0.5 });
  const metro = await p.evaluate(async () => { const j = vallesol, T = j.transporte, l = T.lineas.find((o) => o.tipo === 'metro'); j.vel = 1; T.setVista('subte'); let bajan = 0, llegan = 0;
    for (let i = 0; i < 1500 && !(bajan >= 2 && llegan >= 1); i++) { await new Promise((k) => setTimeout(k, 50)); for (const q of l.paradas) { const e = q.est; if (!e) continue; if (e.cola) bajan = Math.max(bajan, e.cola.length); } for (const q of l.paradas) for (const P of q.est.partes) if (P.sub) for (const w of P.w) if (w.llega) llegan++; }
    return { bajan, llegan }; });
  ok('metro: bajan por acceso y aparecen en el andén', metro.bajan >= 1 && metro.llegan >= 1, metro);
  console.log(mal ? 'FALLAS ' + mal : 'TODO OK');
});
