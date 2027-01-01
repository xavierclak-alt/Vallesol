/* Los pasajeros suben y bajan por las puertas reales del vehículo detenido (bus, tranvía, tren).
   Uso: node abordaje.js /ruta/juego.html   (arnés: h.js de pruebas). Debe decir «OK» por cada tipo. */
require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async ({ p, shot }) => {
  await p.evaluate(async () => { const j = vallesol; await j.cargarCiudad({ reg: { seed: 7, agua: 0, mundo: 'llanura', estilo: 'norte', dinero: 'inf' }, sx: 4, sy: 4, nombre: 't', nueva: true }); j.vel = 0; j.sim.ilimitado = true; j.mundo.comp = null; j.hora = 8; j.horaCongelada = true; j.arboles.removeIf(() => true); j.arboles.dirty = true; document.getElementById('hud').classList.remove('oculto');
    const C = j.calles; for (const [a, b, c, d, t] of [[300, 400, 1100, 400, 'avenida'], [300, 700, 1100, 700, Object.values(V3.PERFILES).find((q) => q.franjas && q.franjas.some((f) => f.t === 'tranvia')).id], [300, 1000, 1100, 1000, 'rail']]) C.aplicar(C.plan(a, b, c, d, t)); C.rebuild();
    const T = j.transporte; T.clic(500, 404, 'bus'); T.clic(700, 404, 'bus'); T.terminar(); T.clic(500, 700, 'tranvia'); T.clic(700, 700, 'tranvia'); T.terminar(); T.clic(500, 1003, 'tren'); T.clic(750, 1003, 'tren'); T.terminar(); });
  let mal = 0;
  for (const [ti, nom] of [[0, 'bus'], [1, 'tranvia'], [2, 'tren']]) { if (process.env.SOLO && process.env.SOLO !== nom) continue;
    const r = await p.evaluate(async (ti) => {
      const j = vallesol, T = j.transporte, l = T.lineas[ti]; j.vel = 1; const r = { sube: 0, ok: 0, dmax: 0, foto: null }, vistos = new Set();
      for (let i = 0; i < 4000 && r.sube < 5; i++) { await new Promise((k) => setTimeout(k, 50));
        for (const b of l.buses || []) for (const q of l.paradas) for (const P of q.est.partes) { if (Math.min(...(b.cars || [b.mesh]).map((m) => Math.hypot(m.position.x - P.ox, m.position.z - P.oz))) > 50) continue; const pu = V3.Estaciones.puertasLocal(P, l, b);
          for (const w of P.w) { if (!w.sube) continue; if (!w._pu) w._pu = pu.slice(); if (w.p.y < -900 && !vistos.has(w)) { vistos.add(w); const lx = (w.p.x - P.ox) * P.tx + (w.p.z - P.oz) * P.tz, d = Math.min(99, ...w._pu.map((x) => Math.abs(x - lx))); r.sube++; r.dmax = Math.max(r.dmax, d); if (d < 0.6) r.ok++; if (!r.foto) r.foto = [P.ox, P.oz, P.nx, P.nz]; } } } }
      return r; }, ti);
    const bien = r.sube >= 2 && r.ok === r.sube; if (!bien) mal++; console.log(nom, bien ? 'OK' : 'FALLA', JSON.stringify(r));
  }
  console.log(mal ? 'FALLAS ' + mal : 'TODO OK');
});
