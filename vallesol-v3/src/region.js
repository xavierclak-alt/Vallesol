/* Vallesol v3 — región: 4×4 parcelas generadas por semilla (ruido), con autopistas, ferrocarriles,
   carreteras y puentes ya trazados que cruzan de una parcela a la vecina. Cada parcela es un mapa de 1280 m. */
(function () {
  'use strict';
  const V3 = window.V3;
  const PC = 160, CS = 8, PSZ = PC * CS, WL = 5, RN = 9, KMAX = V3.Perfil.id === 'apk' ? 5 : 9; /* parcela = 1280 m; el mapa jugable es un cuadrado K×K de parcelas (K 1..KMAX) dentro de la región, que tiene reg.rn × reg.rn (9 si no dice otra cosa) */
  V3.CFG = { CELLS: PC, CS, SZ: PSZ, WL, RN, RS: PSZ * RN, PC, PSZ, KP: 1, KMAX, on: [], setK(k) { k = Math.max(1, Math.min(KMAX, k | 0)); this.KP = k; this.CELLS = PC * k; this.SZ = PSZ * k; for (const f of this.on) f(); }, /* tamaño de la región abierta */ setRN(n) { this.RN = n; this.RS = PSZ * n; } };

  /* tipos de mundo: cambian la forma del terreno de toda la región */
  const MUNDOS = {
    continental: { nombre: 'Continental', a: 1, r: 1, off: 0, rio: 1 },
    isla: { nombre: 'Isla', a: 0.7, r: 0.9, off: 10, rio: 0.5 },
    archipielago: { nombre: 'Archipiélago', a: 0.3, r: 0.8, off: -3, rio: 0 },
    costa: { nombre: 'Costa', a: 0.85, r: 1, off: 6, rio: 0.8 },
    valle: { nombre: 'Valle fluvial', a: 0.55, r: 0.7, off: 6, rio: 2.6 },
    montana: { nombre: 'Montañoso', a: 1.7, r: 1.6, off: 12, rio: 0.6 },
    llanura: { nombre: 'Llanura', a: 0.28, r: 0.4, off: 8, rio: 1.3 },
    istmo: { nombre: 'Istmo (dos masas unidas)', a: 0.8, r: 0.9, off: 8, rio: 0.6 },
  };
  /* relieve: escala la altura y la rugosidad del terreno sin cambiar la forma del mundo */
  const RELIEVES = { auto: { nombre: 'Según el mundo', a: 1, r: 1 }, plano: { nombre: 'Plano', a: 0.22, r: 0.3 }, colinas: { nombre: 'Con colinas', a: 0.75, r: 1.35 }, montanoso: { nombre: 'Montañoso', a: 1.55, r: 1.5 } };
  const limp = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d);
  /* boceto: terreno rápido sin hidrología ni vías, para las miniaturas */
  function normGen(g) { g = g || {}; return { relieve: RELIEVES[g.relieve] ? g.relieve : 'auto', montanas: limp(g.montanas, 0.3, 2, 1), rios: limp(g.rios, 0, 3, 1), anchoRio: limp(g.anchoRio, 0.4, 2.5, 1), rn: g.real ? RN : Math.round(limp(g.rn, RN, 18, RN)), ...(g.boceto ? { boceto: 1 } : {}), ...(g.real && typeof g.real.h === 'string' ? { real: g.real } : {}) }; }
  const ESTILOS_REG = {}; /* lo llena tradiciones.js */
  const hashSemilla = (s) => { let h = (s | 0) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
  const mundoDeSemilla = (s) => { const k = ['llanura', 'valle', 'costa', 'continental', 'valle', 'llanura', 'costa', 'continental', 'valle', 'costa', 'istmo', 'isla', 'llanura', 'archipielago']; /* automático: solo mundos de poca altura; 'montana' hay que elegirlo */ return k[hashSemilla(s) % k.length]; };
  /* las rampas de la autopista nacen del lado por el que se circula allí; al acabar vuelve la mano de la ciudad abierta (la vista previa también pasa por aquí) */
  function make(seed, agua, mundo, estilo, gen) { const m = V3.mano; V3.mano = V3.manoDe(estilo); try { return crea(seed, agua, mundo, estilo, gen); } finally { V3.mano = m; } }
  function crea(seed, agua, mundo, estilo, gen) {
    const reg = { seed: seed | 0, agua: agua || 0, mundo: MUNDOS[mundo] ? mundo : 'continental', estilo: ESTILOS_REG[estilo] ? estilo : 'norte', gen: normGen(gen) };
    reg.rn = reg.gen.rn; reg.RS = PSZ * reg.rn;
    if (reg.gen.real) { reg.real = leeReal(reg.gen.real); reg.arterias = (reg.gen.real.art || []).map((a) => ({ tipo: a[0], pts: a[1] })); reg.pueblos = []; }
    else if (reg.gen.boceto) { reg.arterias = []; reg.pueblos = []; }
    else {
      const k = [V3.mano, reg.seed, reg.agua, reg.mundo, JSON.stringify(reg.gen)].join('|'); let hd = hidCache.get(k);
      if (!hd) { hd = V3.Hidro.construir(reg, (X, Z) => height1(reg, X, Z, true), reg.RS, WL); hidCache.set(k, hd); if (hidCache.size > 3) hidCache.delete(hidCache.keys().next().value); }
      reg.hid = hd; reg.pueblos = hd.pueblos; reg.arterias = hd.arterias.length ? hd.arterias : (hd.arterias = V3.Trazado.deLineas(arterias(reg), sample));
    }
    return reg;
  }
  const hidCache = new Map();
  /* región de un lugar real: relieve en rejilla (cm, int16, n×n puntos sobre toda la región) y mancha urbana (0-255, m×m celdas) que se ve de lejos */
  let realC = null;
  function leeReal(r) {
    if (realC && realC.src === r.h) return realC;
    const by = (b) => { const t = atob(b), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; };
    const q = by(r.h), n = r.n | 0; realC = { src: r.h, n, h: new Int16Array(q.buffer), m: r.m | 0, u: r.u ? by(r.u) : null }; return realC;
  }
  function urbano(reg, X, Z) { const r = reg.real, RS = reg.RS; if (!r || !r.u) return 0; const a = V3.clamp(Math.floor(X / RS * r.m), 0, r.m - 1), b = V3.clamp(Math.floor(Z / RS * r.m), 0, r.m - 1); return r.u[b * r.m + a] / 255; }
  function height(reg, X, Z) {
    if (reg.real) { const r = reg.real, RS = reg.RS, n = r.n, u = V3.clamp(X / RS, 0, 1) * (n - 1), v = V3.clamp(Z / RS, 0, 1) * (n - 1), i = Math.min(n - 2, u | 0), j = Math.min(n - 2, v | 0), f = u - i, g = v - j, k = j * n + i, h = r.h; return ((h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + n] * (1 - f) + h[k + n + 1] * f) * g) / 100; }
    if (reg.hid) { const h = reg.hid.alt(X, Z); return h + (V3.fbm(X / 140, Z / 140, reg.seed + 21, 2) - 0.5) * 2.4 * V3.smoothstep(WL - 1, WL + 1.5, h); }
    return height1(reg, X, Z, false);
  }
  /* humedad 0..1 y densidad de bosque 0..1 según altura, humedad, pendiente y manchas (solo regiones v2) */
  function humedad(reg, X, Z) { return reg.hid ? reg.hid.humedad(X, Z) : 0.5; }
  function bosque(reg, X, Z) {
    if (!reg.hid) return -1; const h = reg.hid.alt(X, Z), hu = reg.hid.humedad(X, Z), e = 60, sl = Math.hypot(reg.hid.alt(X + e, Z) - reg.hid.alt(X - e, Z), reg.hid.alt(X, Z + e) - reg.hid.alt(X, Z - e)) / (2 * e);
    const lin = 1 - V3.smoothstep(WL + 55, WL + 110, h), parche = V3.smoothstep(0.3, 0.56, V3.fbm(X / 210 + 5, Z / 210 + 2, reg.seed + 3, 3));
    return V3.clamp((hu * 1.25 - 0.2) * lin * (0.35 + 0.65 * parche) * (1 - V3.smoothstep(0.35, 0.7, sl)) + (hu > 0.7 ? 0.12 : 0), 0, 1);
  }
  function height1(reg, X, Z, sinRios) {
    const s = reg.seed, RS = reg.RS;
    if (sinRios) { /* costas con bahías y cabos: se deforma el mapa con ruido suave */ const wx = (V3.fbm(X / 900 + 6, Z / 900 + 1, s + 71, 3) - 0.5) * 520, wz = (V3.fbm(X / 900 + 2, Z / 900 + 8, s + 72, 3) - 0.5) * 520; X += wx; Z += wz; }
    const n1 = V3.fbm(X / 2300 + 3.1, Z / 2300 + 7.7, s, 4);
    const n2 = V3.fbm(X / 520, Z / 520, s + 9, 3);
    const n3 = V3.fbm(X / 140, Z / 140, s + 21, 2);
    const M = MUNDOS[reg.mundo] || MUNDOS.continental, G = reg.gen || normGen(), RL = RELIEVES[G.relieve], ux = X / RS - 0.5, uz = Z / RS - 0.5;
    const ka = RL.a * G.montanas, kr = RL.r * (0.6 + 0.4 * G.montanas);
    let h = (n1 - 0.45) * 78 * M.a * ka + (n2 - 0.5) * 16 * M.r * kr + (n3 - 0.5) * 3 + 9 + reg.agua + M.off;
    const gr = V3.fbm(X / 2700 + 31, Z / 2700 + 17, s + 8, 3) - 0.5; /* ruido amplio: contornos que no parezcan de compás */
    if (reg.mundo === 'continental') h += 6 - V3.smoothstep(0.07, 0.2, gr) * 34; /* tierra firme con grandes lagos */
    if (reg.mundo === 'istmo') { /* dos tierras que siguen más allá del mapa, con un mar a cada lado del paso */
      const an = (hashSemilla(s) % 628) / 100, c = Math.cos(an), sn = Math.sin(an), on = (V3.fbm(X / 2100 + 11, Z / 2100 + 4, s + 8, 3) - 0.5) * 0.4, a = Math.abs(ux * c + uz * sn + on * 0.5), b = Math.abs(-ux * sn + uz * c + on);
      h = h * 0.45 + Math.max(V3.smoothstep(0.1, 0.34, a + on * 0.3), 1 - V3.smoothstep(0.06, 0.15, b)) * 32 - 13;
    }
    else if (reg.mundo === 'costa') { /* el mar entra por un lado cualquiera, también en diagonal, con golfos y cabos */
      const an = (hashSemilla(s) % 628) / 100, t = ux * Math.cos(an) + uz * Math.sin(an) + (V3.fbm(X / 2600 + 21, Z / 2600 + 13, s + 8, 3) - 0.5) * 0.55; h -= V3.smoothstep(0.06, 0.36, t) * 58;
    }
    else if (reg.mundo === 'isla') { const q = (hashSemilla(s) % 628) / 100, r = Math.hypot((ux * Math.cos(q) + uz * Math.sin(q)) * 0.78, (uz * Math.cos(q) - ux * Math.sin(q)) * 1.12) + gr * 0.42; h = h * 0.4 + (1 - V3.smoothstep(0.08, 0.4, r)) * 34 - 13; }
    else if (reg.mundo === 'archipielago') h += (V3.fbm(X / 620 + 5, Z / 620 + 9, s + 50, 4) - 0.5) * 78 * Math.max(0.5, ka);
    else if (reg.mundo === 'valle') { const w = Math.abs(V3.fbm(X / 1700 + 70, Z / 1700 + 20, s + 77, 3) - 0.5); h += V3.smoothstep(0.02, 0.2, w) * 24; }
    const cae = reg.mundo === 'isla' || reg.mundo === 'archipielago'; /* bordes bajo el mar */
    if (sinRios) { if (!cae) return h; const u2 = Math.max(Math.abs(ux) * 2, Math.abs(uz) * 2, Math.hypot(ux, uz) * 1.75 + gr * 0.7); return h - V3.smoothstep(0.8, 1.02, u2) * 34; }
    const rio = (M.rio || 0.0001) * G.anchoRio, fq = 1100 / (0.45 + 0.55 * Math.max(G.rios, 0.01)); /* cantidad = frecuencia del cauce; tamaño = ancho */
    const rv = Math.abs(V3.fbm(X / fq + 40, Z / fq + 11, s + 31, 3) - 0.5);
    const rk = V3.smoothstep(0.03 * rio, 0.007 * rio, rv) * (M.rio && G.rios > 0.02 ? 1 : 0);
    if (rk > 0 && h > WL - 4) h = V3.lerp(h, WL - 4, rk * 0.97);
    if (!cae) return h; const u = Math.max(Math.abs(ux) * 2, Math.abs(uz) * 2, Math.hypot(ux, uz) * 1.75 + gr * 0.7);
    h -= V3.smoothstep(0.8, 1.02, u) * 34;
    return h;
  }
  function arterias(reg) {
    const R = V3.rng(reg.seed ^ 0x9e3779b9), RS = reg.RS, out = [];
    function line(tipo, x0, z0, x1, z1, amp, steps) {
      const pts = [], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, off = i === 0 || i === steps ? 0 : (R() - 0.5) * amp;
        pts.push([V3.lerp(x0, x1, t) + nx * off, V3.lerp(z0, z1, t) + nz * off]);
      }
      out.push({ tipo, pts });
    }
    const f = (a, b) => RS * (a + R() * (b - a));
    line('autopista', 0, f(0.22, 0.42), RS, f(0.22, 0.45), RS * 0.14, 8);
    line('autopista', f(0.5, 0.72), 0, f(0.5, 0.75), RS, RS * 0.14, 8);
    line('rail', 0, f(0.58, 0.78), RS, f(0.52, 0.8), RS * 0.12, 8);
    line('rail', f(0.12, 0.3), 0, f(0.2, 0.45), RS, RS * 0.1, 8);
    line('carretera', 0, f(0.05, 0.15), RS, f(0.82, 0.95), RS * 0.1, 8);
    line('carretera', f(0.85, 0.95), 0, f(0.05, 0.15), RS, RS * 0.1, 8);
    return out;
  }
  function clipSeg(a, b, x0, z0) { /* Liang–Barsky */
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dz = b[1] - a[1];
    const chk = (p, q) => { if (p === 0) return q >= 0; const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
    const E = 1.5;
    if (!chk(-dx, a[0] - (x0 + E)) || !chk(dx, x0 + V3.CFG.SZ - E - a[0]) || !chk(-dz, a[1] - (z0 + E)) || !chk(dz, z0 + V3.CFG.SZ - E - a[1])) return null;
    return [[a[0] + dx * t0, a[1] + dz * t0], [a[0] + dx * t1, a[1] + dz * t1], t0 > 0, t1 < 1];
  }
  /* muestrea una arteria con Catmull-Rom (un punto cada ~80 m) */
  function sample(a) {
    if (a.d) return a.pts; /* ya viene con puntos cada ~36 m */
    const P = a.pts, S = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < 8; k++) {
        const t = k / 8, t2 = t * t, t3 = t2 * t;
        S.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    S.push(P[P.length - 1].slice());
    return S;
  }
  /* trozos de polilínea de cada arteria que caen dentro de la parcela (coordenadas locales) */
  function clip(reg, sx, sy) {
    const x0 = sx * PSZ, z0 = sy * PSZ, res = [];
    for (const a of reg.arterias) {
      const S = sample(a), ini = res.length; let cur = [];
      for (let i = 0; i < S.length - 1; i++) {
        const c = clipSeg(S[i], S[i + 1], x0, z0);
        if (!c) { if (cur.length > 1) res.push({ tipo: a.tipo, pts: cur }); cur = []; continue; }
        const [p, q, outA, outB] = c;
        if (outA && cur.length > 1) { res.push({ tipo: a.tipo, pts: cur }); cur = []; }
        if (!cur.length) cur.push([p[0] - x0, p[1] - z0]);
        cur.push([q[0] - x0, q[1] - z0]);
        if (outB) { if (cur.length > 1) res.push({ tipo: a.tipo, pts: cur }); cur = []; }
      }
      if (cur.length > 1) res.push({ tipo: a.tipo, pts: cur });
      if (a.nivel || a.une) for (const r of res.slice(ini)) { r.nivel = a.nivel | 0; r.alt = a.alt || 0; r.une = a.une && r.pts[0][0] === S[0][0] - x0 && r.pts[0][1] === S[0][1] - z0 ? 1 : 0; }
    }
    return res;
  }
  V3.Region = { make, height, urbano, humedad, bosque, clip, sample, MUNDOS, RELIEVES, normGen, ESTILOS: ESTILOS_REG, mundoDeSemilla };
})();
