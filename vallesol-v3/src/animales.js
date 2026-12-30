/* Vallesol v3 — animales vivos (granjas): caminan y pastan dentro de su corral. Usan los modelos CC0 de gente.js (V3.Gente.animal),
   el mismo sistema que los peatones. Se mueven solo los que están a menos de 250 m de la cámara. */
(function () {
  const V3 = window.V3, R = Math.random; let t0 = 0;
  const VEL = { Pastor: 0.9, Cow: 0.5, Sheep: 0.7, Pig: 0.6, Horse: 1.0, Pug: 1.3, Dog: 1.4, Cat: 0.9 };
  function paso(a, c, dt) {
    const P = (u, v) => [c[0][0] + (c[1][0] - c[0][0]) * u + (c[3][0] - c[0][0]) * v, c[0][1] + (c[1][1] - c[0][1]) * u + (c[3][1] - c[0][1]) * v];
    const p = P(a.u, a.v); a.x = p[0]; a.z = p[1];
    a.esp -= dt;
    if (a.esp > 0) { a.mv += (0 - a.mv) * Math.min(1, dt * 5); a.pit += ((a.pasta ? 0.35 : 0) - a.pit) * Math.min(1, dt * 3); return; }
    const q = P(a.tu, a.tv), dx = q[0] - a.x, dz = q[1] - a.z, d = Math.hypot(dx, dz);
    if (!a.va || d < 0.6) { /* llegó: se queda un rato (a veces pastando) y elige otro punto del corral */ a.va = d >= 0.6; if (!a.va) { a.esp = 2 + R() * 7; a.pasta = R() < 0.6; a.tu = 0.1 + R() * 0.8; a.tv = 0.1 + R() * 0.8; a.va = true; a.llego = 1; return; } }
    const v = (VEL[a.e] || (a.tipo ? 1.0 : 0.6)) * (a.esc || 1), du = (a.tu - a.u), dv = (a.tv - a.v), L = Math.hypot(du, dv) || 1, w = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) || 1, h = Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]) || 1;
    a.u += du / L * v * dt / w; a.v += dv / L * v * dt / h; a.mv += (1 - a.mv) * Math.min(1, dt * 5); a.pit += (0 - a.pit) * Math.min(1, dt * 4); a.pasta = false;
    const hl = d || 1; a.hx += (dx / hl - a.hx) * Math.min(1, dt * 4); a.hz += (dz / hl - a.hz) * Math.min(1, dt * 4); a.ph += dt * v * 4.2;
    if (L < 0.02) a.va = false;
  }
  function gente(G, cam) {
    const J = window.vallesol, ed = J && J.edificios; if (!ed || !ed.lotes) return; const now = performance.now(), dt = Math.min(0.1, t0 ? (now - t0) / 1000 : 0.016); t0 = now;
    for (const l of ed.lotes.values()) {
      const E = l.estado === 'listo' && l.E; if (!E || !E.animales) continue; const c = E.corral; if (!c || (c[0][0] - cam.x) ** 2 + (c[0][1] - cam.z) ** 2 > 62500) continue;
      /* el pastor (una persona de las de siempre) recorre el corral y su perro lo sigue de cerca */
      if (!E.pastor && E.animales.some((q) => q.e === 'Dog')) { const g = V3.Gente.nuevo(false, 'adulto'); Object.assign(g, { u: 0.5, v: 0.5, tu: 0.5, tv: 0.5, hx: 1, hz: 0, x: 0, y: E.animales[0].y, z: 0, esp: 0, va: false, esc: 1, st: 'w' }); E.pastor = g; }
      const pa = E.pastor; if (pa) { paso(pa, c, dt); pa.mv = pa.mv > 0.3 ? 1 : 0; V3.Gente.avanza(pa, dt, 1.2); G.fig(pa); }
      for (const a of E.animales) { if (pa && a.e === 'Dog') { if (!a.va || Math.random() < dt * 0.4) { a.tu = Math.max(0.05, Math.min(0.95, pa.u + (Math.random() - 0.5) * 0.1)); a.tv = Math.max(0.05, Math.min(0.95, pa.v + (Math.random() - 0.5) * 0.1)); a.va = true; a.esp = 0; } } paso(a, c, dt); V3.Gente.animal(a); }
    }
  }
  V3.Animales = { gente };
})();
