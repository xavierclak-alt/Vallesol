/* Vallesol v3 — horizonte: la región completa alrededor del mapa abierto, en baja calidad. Sale de los mismos datos con los que se genera el juego
   (V3.Region.height, reg.arterias, reg.pueblos, V3.Region.bosque): relieve y agua, autopistas, trenes y carreteras empalmadas con las del mapa,
   bosques y pueblos. No se simula ni se construye ahí. También dibuja el límite de lo construible y avisa al tocar fuera. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, ST = 20, COLV = { autopista: V3.PAL.c_3d3d40, rail: V3.PAL.c_8a7f70, carretera: V3.PAL.c_47474a, rampa: V3.PAL.c_47474a, avenida: V3.PAL.c_444447, calle: V3.PAL.c_66676a };
  const HW = { autopista: 13, rail: 5.2, carretera: 5.6, rampa: 3.4, avenida: 9, calle: 3.6 }, TONO = [V3.PAL.c_ffffff, V3.PAL.c_e6efd2, V3.PAL.c_d2e4c0, V3.PAL.c_f2e8c4].map((c) => new T.Color(c));
  const MURO = [V3.PAL.c_e8dfcf, V3.PAL.c_d9c7a8, V3.PAL.c_c9b9a6, V3.PAL.c_e3d3b8, V3.PAL.c_bfc4c4, V3.PAL.c_d8b59a].map((c) => new T.Color(c));
  let cache = null, matVia = null, matLim = null, S = null; /* S = lo que está dibujado ahora */
  const movil = () => matchMedia('(pointer:coarse)').matches;
  const soltar = (ge) => { for (const a of Object.values(ge.attributes)) a.onUpload(function () { this.array = null; }); };
  const malla = (pos, col, ix, mat, g) => { const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (col) ge.setAttribute('color', new T.Float32BufferAttribute(col, 3)); ge.setIndex(ix); ge.computeVertexNormals(); const m = new T.Mesh(ge, mat); m.frustumCulled = false; g.add(m); return m; };
  /* altura por interpolación en una rejilla de toda la región */
  const lee = (H, n, x, z) => { const u = V3.clamp(x / ST, 0, n - 1e-3), v = V3.clamp(z / ST, 0, n - 1e-3), a = u | 0, b = v | 0, fu = u - a, fv = v - b, o = b * (n + 1) + a; return (H[o] * (1 - fu) + H[o + 1] * fu) * (1 - fv) + (H[o + n + 1] * (1 - fu) + H[o + n + 2] * fu) * fv; };

  /* ---------- trazado de cada vía: puntos cada 20 m con su altura ---------- */
  /* corta la polilínea donde cruza el borde del mapa abierto, para que el empalme caiga justo en la orilla */
  function densa(P, r) {
    const R = [], dentro = (x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) continue; const m = Math.max(1, Math.ceil(L / ST)), ts = [];
      for (let k = 0; k < m; k++) ts.push([k / m, 0]);
      for (const [v, d, o, w0, w1, oo, dd] of [[r.x0, dx, a[0], r.z0, r.z1, a[1], dz], [r.x1, dx, a[0], r.z0, r.z1, a[1], dz], [r.z0, dz, a[1], r.x0, r.x1, a[0], dx], [r.z1, dz, a[1], r.x0, r.x1, a[0], dx]]) { if (!d) continue; const t = (v - o) / d, w = oo + dd * t; if (t > 0 && t < 1 && w >= w0 && w <= w1) ts.push([t, 1]); }
      ts.sort((p, q) => p[0] - q[0]); for (const [t, bd] of ts) R.push({ x: a[0] + dx * t, z: a[1] + dz * t, bd });
    }
    const u = P[P.length - 1]; R.push({ x: u[0], z: u[1], bd: 0 }); for (const q of R) q.in = !q.bd && dentro(q.x, q.z); return R;
  }
  function alturas(j, R, H, n, WL, o) {
    const N = R.length, d = [0]; for (let i = 1; i < N; i++) d[i] = d[i - 1] + Math.hypot(R[i].x - R[i - 1].x, R[i].z - R[i - 1].z); const L = d[N - 1] || 1;
    let y = R.map((q) => { const h = lee(H, n, q.x, q.z); return h < WL + 1.2 ? WL + 6 : h + 0.4; }); const agua = R.map((q) => lee(H, n, q.x, q.z) < WL + 0.3);
    for (let v = 0; v < 5; v++) { y = y.map((q, i) => { let s = 0, c = 0; for (let k = -3; k <= 3; k++) { const e = y[i + k]; if (e != null) { s += e; c++; } } return s / c; }); y = y.map((q, i) => (agua[i] ? Math.max(q, WL + 5) : Math.max(q, WL + 1.5))); }
    if (o.nivel) { const al = Math.max(6.5, o.alt || 0), ra = Math.max(60, Math.min(170, L * 0.42)); y = y.map((q, i) => q + al * V3.smoothstep(0, ra, Math.min(d[i], L - d[i]))); }
    if (o.ya != null) y = y.map((q, i) => o.ya + (o.yb - o.ya) * d[i] / L);
    /* en la orilla del mapa abierto toma la altura de la vía real y se acomoda en 180 m */
    for (let i = 0; i < N; i++) if (R[i].bd) { const dy = yBorde(j, R[i].x - S.ox, R[i].z - S.oz) - y[i]; R[i].dy = dy; }
    const yy = y.slice(); for (let i = 0; i < N; i++) if (R[i].bd) for (let k = 0; k < N; k++) { if (R[k].in) continue; const w = 1 - Math.abs(d[k] - d[i]) / 180; if (w > 0 && (k === i || !R[k].bd)) yy[k] += R[i].dy * V3.smoothstep(0, 1, w); }
    R.forEach((q, i) => { q.y = yy[i]; q.d = d[i]; });
  }
  function yBorde(j, x, z) {
    let m = null, dm = 30; for (const c of j.calles.chains) if (c.pts && c.pts.length > 1) for (const q of [c.pts[0], c.pts[c.pts.length - 1]]) { const d = Math.hypot(q.x - x, q.z - z); if (d < dm && Number.isFinite(q.y)) { dm = d; m = q.y + (V3.VIA.LIFT[c.tipo] || 0.12); } }
    return m != null ? m : j.mundo.heightAt(V3.clamp(x, 0, V3.CFG.SZ), V3.clamp(z, 0, V3.CFG.SZ)) + 0.3;
  }
  /* cinta con índice por parcela, para poder quitar la parte que cae en una ciudad guardada */
  function nuevaCinta() { return { pos: [], col: [], ix: new Map() }; }
  const parc = (x, z) => { const P = V3.CFG.PSZ, RN = V3.CFG.RN; return V3.clamp(z / P | 0, 0, RN - 1) * RN + V3.clamp(x / P | 0, 0, RN - 1); };
  const mete = (C, k, ...v) => { let l = C.ix.get(k); if (!l) C.ix.set(k, (l = [])); l.push(...v); };
  const cT = new T.Color();
  function franja(C, R, w0, w1, dy, color, ver) {
    cT.set(color); let an = -1;
    for (let i = 0; i < R.length; i++) {
      const q = R[i]; if (q.in || (ver && !ver(q))) { an = -1; continue; }
      const A = R[Math.max(0, i - 1)], B = R[Math.min(R.length - 1, i + 1)], L = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / L, nz = (B.x - A.x) / L, o = C.pos.length / 3;
      C.pos.push(q.x + nx * w0, q.y + dy, q.z + nz * w0, q.x + nx * w1, q.y + dy, q.z + nz * w1); C.col.push(cT.r, cT.g, cT.b, cT.r, cT.g, cT.b);
      if (an >= 0 && !(R[i - 1].bd && q.bd)) mete(C, parc((R[i - 1].x + q.x) / 2, (R[i - 1].z + q.z) / 2), an, an + 1, o, o, an + 1, o + 1); an = o;
    }
  }
  function via(C, R, tipo, H, n, alt) {
    const hs = alt || ((x, z) => lee(H, n, x, z)), w = HW[tipo] || 5.6, cerca = (q) => S.anillo(q.x, q.z) <= 2; franja(C, R, -w, w, 0, COLV[tipo] || COLV.carretera);
    if (tipo === 'autopista') { franja(C, R, -1.2, 1.2, 0.35, V3.PAL.c_9d978a); const raya = (q) => S.anillo(q.x, q.z) <= 1 && q.d % 40 < 21; for (const l of [-6.3, 6.3]) franja(C, R, l - 0.12, l + 0.12, 0.3, V3.PAL.c_cfcfcf, raya); franja(C, R, -10.4, -9.6, 0.3, V3.PAL.c_dcdcdc, cerca); franja(C, R, 9.6, 10.4, 0.3, V3.PAL.c_dcdcdc, cerca); }
    else if (tipo === 'carretera' || tipo === 'avenida') franja(C, R, -0.35, 0.35, 0.3, V3.PAL.c_d6b64c, cerca); else if (tipo === 'rail') { for (const l of [-3.32, -1.88, 1.88, 3.32]) franja(C, R, l - 0.16, l + 0.16, 0.3, V3.PAL.c_9a9ea3, cerca); }
    /* canto del puente y pilares donde la vía va en alto */
    const cl = new T.Color(V3.PAL.c_9a988f); let ult = -99;
    for (let i = 1; i < R.length; i++) {
      const a = R[i - 1], b = R[i]; if (a.in || b.in || (a.bd && b.bd)) continue; const ha = hs(a.x, a.z), hb = hs(b.x, b.z); if (a.y - ha < 2.2 && b.y - hb < 2.2) continue;
      const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / L * w, nz = (b.x - a.x) / L * w, k = parc((a.x + b.x) / 2, (a.z + b.z) / 2);
      for (const s of [-1, 1]) { const o = C.pos.length / 3; C.pos.push(a.x + nx * s, a.y + 0.7, a.z + nz * s, a.x + nx * s, a.y - 1.7, a.z + nz * s, b.x + nx * s, b.y + 0.7, b.z + nz * s, b.x + nx * s, b.y - 1.7, b.z + nz * s); for (let q = 0; q < 4; q++) C.col.push(cl.r, cl.g, cl.b); mete(C, k, o, o + 1, o + 2, o + 2, o + 1, o + 3); }
      if (b.d - ult > 38 && b.y - hb > 3.5 && S.anillo(b.x, b.z) <= 3) { ult = b.d; const p = 1.1, W = w * 0.62, tx = (b.x - a.x) / L * p, tz = (b.z - a.z) / L * p, ux = nx / w * W, uz = nz / w * W, o = C.pos.length / 3, E = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [e, f] of E) for (const y of [b.y - 1, hb - 3]) { C.pos.push(b.x + tx * e + ux * f, y, b.z + tz * e + uz * f); C.col.push(cl.r * 0.9, cl.g * 0.9, cl.b * 0.9); } for (let q = 0; q < 4; q++) { const s = o + q * 2, t = o + ((q + 1) % 4) * 2; mete(C, k, s, s + 1, t, t, s + 1, t + 1); } }
    }
  }
  /* el terreno lejano se acomoda a la vía: corta lomas y rellena poco; si la vía va más alta, es puente */
  function acomoda(R, w, H, n) {
    const r = w + ST * 1.6;
    for (const q of R) { if (q.in || q.y - lee(S.H0, n, q.x, q.z) > 5) continue; const a0 = Math.max(0, Math.ceil((q.x - r) / ST)), a1 = Math.min(n, Math.floor((q.x + r) / ST)), b0 = Math.max(0, Math.ceil((q.z - r) / ST)), b1 = Math.min(n, Math.floor((q.z + r) / ST));
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const d = Math.hypot(a * ST - q.x, b * ST - q.z), k = 1 - V3.smoothstep(w + 6, r, d); if (k <= 0) continue; const i = b * (n + 1) + a; if (k > S.Kv[i]) { S.Kv[i] = k; H[i] = S.H0[i] + (q.y - 0.7 - S.H0[i]) * k; } } }
  }

  /* ---------- todo el horizonte ---------- */
  function crear(j) {
    quitarTodo(j); const reg = j.reg, RN = V3.CFG.RN, P = V3.CFG.PSZ, RS = RN * P, WL = V3.CFG.WL, n = RS / ST, nv = n + 1, mv = movil(), key = [reg.seed, reg.agua, reg.mundo, JSON.stringify(reg.gen)].join('|');
    if (!cache || cache.key !== key) { const H = new Float32Array(nv * nv); for (let b = 0; b < nv; b++) for (let a = 0; a < nv; a++) H[b * nv + a] = V3.Region.height(reg, a * ST, b * ST); cache = { key, H }; }
    const g = new T.Group(); g.name = 'horizonte'; const ox = j.sx * P, oz = j.sy * P, K = j.k || 1, X1 = ox + K * P, Z1 = oz + K * P; g.position.set(-ox, 0, -oz);
    S = { j, g, ox, oz, X1, Z1, n, H0: cache.H.slice(), Kv: new Float32Array(nv * nv), quitadas: new Set(), suelo: new Map(), bosque: new Map(), casas: new Map(), fuera: [], agua2: null, vias: null, pts: [], agua: null, enl: null, enlK: '', limite: null,
      dentro: (x, z, m) => x >= ox - m && x <= X1 + m && z >= oz - m && z <= Z1 + m, anillo: (x, z) => Math.max(0, Math.ceil(Math.max((ox - x) / P, (x - X1) / P, (oz - z) / P, (z - Z1) / P))) };
    /* junto al mapa abierto, el relieve lejano toma la altura del terreno de verdad (que ya puede estar editado) y se funde en 140 m */
    { const H = S.H0, M = 7, a0 = ox / ST, a1 = X1 / ST, b0 = oz / ST, b1 = Z1 / ST; for (let b = Math.max(0, b0 - M); b <= Math.min(n, b1 + M); b++) for (let a = Math.max(0, a0 - M); a <= Math.min(n, a1 + M); a++) { const ca = V3.clamp(a, a0, a1), cb = V3.clamp(b, b0, b1), d = Math.max(Math.abs(a - ca), Math.abs(b - cb)); if (a > a0 && a < a1 && b > b0 && b < b1) continue; const w = 1 - V3.smoothstep(0, M, d), e = cb * nv + ca, i = b * nv + a; H[i] += (j.mundo.heightAt(Math.min(ca * ST - ox, K * P - 0.01), Math.min(cb * ST - oz, K * P - 0.01)) - cache.H[e]) * w; } }
    const H = S.H = S.H0.slice(), rec = { x0: ox + 2, x1: X1 - 2, z0: oz + 2, z1: Z1 - 2 };
    /* vías de la región */
    const V = [], C = nuevaCinta(); for (const a of reg.arterias) { if (a.tipo === 'rampa') continue; const R = densa(V3.Region.sample(a), rec); alturas(j, R, S.H0, n, WL, a); V.push([R, a.tipo]); for (const q of R) S.pts.push([q.x, q.z, q.y, a.tipo]); }
    for (const a of reg.arterias) { if (a.tipo !== 'rampa') continue; const s = V3.Region.sample(a), R = densa(s, rec), cer = (p) => { let m = null, dm = 40; for (const q of S.pts) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < dm) { dm = d; m = q[2]; } } return m == null ? lee(S.H0, n, p[0], p[1]) + 0.5 : m; }; alturas(j, R, S.H0, n, WL, { ya: cer(s[0]) - 0.05, yb: cer(s[s.length - 1]) - 0.05 }); V.push([R, 'rampa']); }
    /* pueblos: los que ya puso el generador; en regiones antiguas, sobre las carreteras */
    const pu = pueblos(reg, S), calles = []; for (const p of pu) calles.push(...callesPueblo(p, H, n, WL));
    for (const [R, t] of V) acomoda(R, HW[t] || 5.6, H, n); for (const [R, t] of V) via(C, R, t, H, n); for (const R of calles) { for (const q of R) q.y = lee(H, n, q.x, q.z) + 0.35; via(C, R, 'calle', H, n); }
    const E = (S.E = mundoExterior(reg, H, n, WL)), vx = viasExterior(reg, C, E, WL, V); S.red = V.map((v) => v[0]).concat(vx); S.sal = new Map();
    matVia = matVia || new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    S.cinta = C; if (C.pos.length) { S.vias = malla(C.pos, C.col, juntaIx(), matVia, g); }
    /* casillas de 20 m ocupadas por vías: ahí no van árboles ni casas */
    const oc = (S.oc = new Set()), marca = (R, w) => { const r = Math.ceil((w + 5) / ST); for (const q of R) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) * ST < w + 14) oc.add(((q.z / ST | 0) + b) * nv + (q.x / ST | 0) + a); }; for (const [R, t] of V) marca(R, HW[t] || 5.6);
    relieve(j, reg, H, n, WL, RN, P); relieveExterior(j, reg, E, WL); agua(j, H, nv, RS, WL, E); arbolesExterior(reg, E, WL, mv, vx); const vis = poblar(reg, pu, H, n, WL, RN, P); arboles(reg, H, n, WL, RN, P, mv, vis);
    /* se dibuja después de la ciudad: lo que queda tapado por ella no se pinta */
    for (const m of S.suelo.values()) m.renderOrder = 3; for (const m of S.fuera) m.renderOrder = m.isInstancedMesh ? 2 : 4; for (const M of [S.bosque, S.casas]) for (const m of M.values()) m.renderOrder = 2;
    S.arb = []; for (const m of [...S.bosque.values(), ...S.fuera.filter((q) => q.isInstancedMesh)]) { mezcla(m); S.arb.push({ m, n: m.count, c: m.boundingSphere.center, r: m.boundingSphere.radius, fina: m.geometry }); }
    j.scene.add(g); g.updateMatrixWorld(true); g.traverse((o) => { o.matrixAutoUpdate = false; }); return g;
  }
  /* baraja los árboles de una malla: así, dibujar solo una parte los ralea parejo */
  function mezcla(m) { const M = m.instanceMatrix.array, C = m.instanceColor.array, R = V3.rng(m.count + 9); for (let i = m.count - 1; i > 0; i--) { const k = R() * (i + 1) | 0; if (k === i) continue; for (let a = 0; a < 16; a++) { const t = M[i * 16 + a]; M[i * 16 + a] = M[k * 16 + a]; M[k * 16 + a] = t; } for (let a = 0; a < 3; a++) { const t = C[i * 3 + a]; C[i * 3 + a] = C[k * 3 + a]; C[k * 3 + a] = t; } } }
  /* árboles según la distancia a la cámara: cerca todos y redondeados; lejos menos y de 10 triángulos */
  function detalleArboles(j) { const x = j.cam.position.x + S.ox, y = j.cam.position.y, z = j.cam.position.z + S.oz, q = V3.RegionVista.recursos(); for (const a of S.arb) { const d = Math.max(0, Math.hypot(a.c.x - x, a.c.y - y, a.c.z - z) - a.r); const c = a.fina === gCopa && d < 700; a.m.geometry = c ? gCopa : q.copa; a.m.material = c ? matCerca(q.matCopa) : q.matCopa; a.m.count = Math.ceil(a.n * (d < 1800 ? 1 : d < 4000 ? 0.7 : 0.45)); } }
  function juntaIx() { const r = []; for (const [k, l] of S.cinta.ix) if (!S.quitadas.has(k)) for (const v of l) r.push(v); return r; }
  /* ---------- mundo exterior: como en Cities: Skylines, el mapa generado es mucho más grande que el construible ----------
     Rejilla de 80 m junto a la región que se abre hasta 400 m al fondo. Junto al borde continúa el relieve de la región (promedio cada vez más ancho,
     para que no salgan rayas) y luego manda un relieve propio: tierra donde había tierra, mar donde había mar y montañas al fondo que tapan el final. */
  const DM = 11000;
  function mundoExterior(reg, H, n, WL) {
    const nv = n + 1, RS = n * ST, eje = [], m = 4 * n, per = new Float32Array(m), sH = new Float64Array(3 * m + 1), sL = new Float64Array(3 * m + 1), sd = (reg.seed | 0) + 41;
    { const af = []; let d = 0, p = 80; while (d < DM) { d = Math.min(DM, d + p); af.push(d); if (d >= 640) p = Math.min(400, p * 1.16); } for (let i = af.length - 1; i >= 0; i--) eje.push(-af[i]); for (let x = 0; x <= RS; x += 80) eje.push(x); for (const a of af) eje.push(RS + a); }
    for (let q = 0; q < n; q++) { per[q] = H[q]; per[n + q] = H[q * nv + n]; per[2 * n + q] = H[n * nv + n - q]; per[3 * n + q] = H[(n - q) * nv]; }
    for (let i = 0; i < 3 * m; i++) { const h = per[i % m]; sH[i + 1] = sH[i] + h; sL[i + 1] = sL[i] + (h > WL ? 1 : 0); }
    const media = (S1, c, w) => { const a = m + c - w, b = m + c + w + 1; return (S1[b] - S1[a]) / (b - a); };
    const alt = (x, z) => {
      const cx = V3.clamp(x, 0, RS), cz = V3.clamp(z, 0, RS), d = Math.hypot(x - cx, z - cz), a = Math.round(cx / ST), b = Math.round(cz / ST), i = (b === 0 ? a : a === n ? n + b : b === n ? 2 * n + n - a : 3 * n + n - b) % m, hs = media(sH, i, Math.min(m >> 2, Math.round(d * 0.75 / ST))), ti = media(sL, i, Math.min(m >> 2, 60 + Math.round(d * 0.35 / ST)));
      if (d < 1) return hs; const f1 = V3.fbm(x / 3400 + 7, z / 3400 + 3, sd, 4), f2 = V3.fbm(x / 850 + 1, z / 850 + 5, sd + 3, 3), cr = 1 - Math.abs(V3.fbm(x / 2100 + 2, z / 2100 + 9, sd + 7, 4) * 2 - 1), t2 = ti * ti;
      const F = WL + (ti - 0.42) * 34 + (f1 - 0.5) * 64 + (f2 - 0.5) * 20 * (0.3 + ti) + t2 * V3.smoothstep(3800, 9000, d) * (30 + cr * cr * 260) - (1 - ti) * V3.smoothstep(5500, 8000, d) * 60; /* mar abierto al fondo */ return Math.max(WL - 18, hs + (F - hs) * V3.smoothstep(0, 1900, d));
    };
    const N = eje.length, G = new Float32Array(N * N); for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = eje[a], z = eje[b]; if (x > 0 && x < RS && z > 0 && z < RS) continue; G[b * N + a] = alt(x, z); }
    const busca = (v) => { let a = 0, b = N - 2; while (a < b) { const c = (a + b + 1) >> 1; if (eje[c] <= v) a = c; else b = c - 1; } return a; };
    const lee2 = (x, z) => { const a = busca(x), b = busca(z), u = V3.clamp((x - eje[a]) / (eje[a + 1] - eje[a]), 0, 1), v = V3.clamp((z - eje[b]) / (eje[b + 1] - eje[b]), 0, 1), o = b * N + a; return (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + N] * (1 - u) + G[o + N + 1] * u) * v; };
    return { eje, N, G, lee: lee2, RS };
  }
  const bosqueFuera = (reg, x, z, h, WL) => V3.smoothstep(0.4, 0.58, V3.fbm(x / 620 + 5, z / 620 + 2, reg.seed + 3, 3)) * (1 - V3.smoothstep(WL + 70, WL + 130, h));
  function relieveExterior(j, reg, E, WL) {
    const { eje, N, G, RS } = E, c = new T.Color(), ver = new T.Color(V3.PAL.c_3f5c2c), i0 = eje.indexOf(0), i1 = eje.indexOf(RS), cor = [0, i0, i1, N - 1];
    for (let t = 0; t < 3; t++) for (let s = 0; s < 3; s++) { if (s === 1 && t === 1) continue; const a0 = cor[s], a1 = cor[s + 1], b0 = cor[t], b1 = cor[t + 1], w = a1 - a0 + 1, ps = [], cl = [], nr = [], ix = [];
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const x = eje[a], z = eje[b], h = G[b * N + a], al = Math.max(0, a - 1), ar = Math.min(N - 1, a + 1), bu = Math.max(0, b - 1), bd = Math.min(N - 1, b + 1), v = (p, q) => { const X = eje[p], Z = eje[q]; return X > 0 && X < RS && Z > 0 && Z < RS ? h : G[q * N + p]; }, hx = (v(ar, b) - v(al, b)) / (eje[ar] - eje[al]), hz = (v(a, bd) - v(a, bu)) / (eje[bd] - eje[bu]), L = Math.hypot(hx, 1, hz);
        V3.sueloColor(h, 1 / L, V3.fbm(x / 90, z / 90, reg.seed + 5, 3), WL, c); if (h > WL + 1.5) c.lerp(ver, 0.55 * bosqueFuera(reg, x, z, h, WL) * V3.smoothstep(600, 3000, Math.max(-x, x - RS, -z, z - RS))); ps.push(x, h, z); cl.push(c.r, c.g, c.b); nr.push(-hx / L, 1 / L, -hz / L); }
      for (let b = 0; b < b1 - b0; b++) for (let a = 0; a < a1 - a0; a++) { const k = b * w + a; ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); ge.setIndex(ix); ge.computeBoundingSphere(); soltar(ge); const me = new T.Mesh(ge, V3.mat.terrenoLejos); S.g.add(me); S.fuera.push(me); }
  }
  /* las vías que llegan al borde de la región siguen por el mundo exterior con curvas suaves; si dan al mar, terminan en la orilla */
  function viasExterior(reg, C, E, WL, V) {
    const RS = E.RS, res = []; for (const [R, tipo] of V) { if (tipo === 'rampa' || R.length < 6) continue; for (const [q, p] of [[R[0], R[4]], [R[R.length - 1], R[R.length - 5]]]) {
      if (Math.min(q.x, q.z, RS - q.x, RS - q.z) > 45 || q.in) continue; const nx = q.x < 45 ? -1 : q.x > RS - 45 ? 1 : 0, nz = nx ? 0 : q.z < 45 ? -1 : 1; let an = Math.atan2(q.z - p.z, q.x - p.x), x = q.x, z = q.z, d = 0, mar = 0; const an0 = Math.atan2(nz, nx), P = [{ x, z, y: q.y, d: 0 }], f = V3.azar2(q.x, q.z) * 9;
      while (d < DM * 0.93) { const ob = an0 + Math.sin(d / 1500 + f) * 0.5, df = Math.atan2(Math.sin(ob - an), Math.cos(ob - an)); an += V3.clamp(df, -0.11, 0.11); x += Math.cos(an) * 45; z += Math.sin(an) * 45; d += 45; if (x > 0 && x < RS && z > 0 && z < RS) continue; const h = E.lee(x, z); mar = h < WL + 0.5 ? mar + 45 : 0; P.push({ x, z, y: h < WL + 1 ? WL + 6 : h + 1.6, d }); if (mar > 900) { P.length -= Math.min(P.length, 20); break; } }
      if (P.length < 8) continue; for (let v = 0; v < 6; v++) for (let i = 1; i < P.length - 1; i++) { const h = E.lee(P[i].x, P[i].z); P[i].y = Math.max((P[i - 1].y + P[i].y * 2 + P[i + 1].y) / 4, h < WL ? WL + 5 : h + 1.2); } via(C, P, tipo, null, 0, E.lee); res.push(P); } }
    return res;
  }
  function arbolesExterior(reg, E, WL, mv, vx) {
    if (mv && V3.Calidad.nivel < 1) return; const RS = E.RS, R = V3.rng((reg.seed | 0) + 71), q = V3.RegionVista.recursos(), F = 3400, pa = mv ? 130 : 84, L = [[], [], [], []], oc = new Set(); for (const P of vx) for (const p of P) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) oc.add(Math.round(p.x / 40 + a) + ',' + Math.round(p.z / 40 + b));
    for (let z = -F; z < RS + F; z += pa) for (let x = -F; x < RS + F; x += pa) { const X = x + R() * pa, Z = z + R() * pa, d = Math.max(-X, X - RS, -Z, Z - RS); if (d < 6 || R() < d / F * 0.7) continue; const h = E.lee(X, Z); if (h < WL + 2 || R() > 0.05 + bosqueFuera(reg, X, Z, h, WL) * 0.95 || oc.has(Math.round(X / 40) + ',' + Math.round(Z / 40))) continue; const w = 17 + R() * 13; L[Z < 0 ? 0 : Z > RS ? 1 : X < 0 ? 2 : 3].push([X, h - 1.5, Z, w, TONO[R() * 4 | 0]]); }
    L.forEach((l) => { if (!l.length) return; const m = new T.InstancedMesh(q.copa, q.matCopa, l.length), M = m.instanceMatrix.array, C = new Float32Array(l.length * 3); l.forEach(([x, y, z, w, c], i) => { const o = i * 16; M[o] = M[o + 10] = w; M[o + 5] = w * 0.8; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }); m.instanceColor = new T.InstancedBufferAttribute(C, 3); m.computeBoundingSphere(); S.g.add(m); S.fuera.push(m); });
  }
  /* una malla por parcela (fina junto al mapa, gruesa lejos) con faldón, y una franja exterior que sigue el borde hasta perderse en la niebla */
  function relieve(j, reg, H, n, WL, RN, P) {
    const nv = n + 1, c = new T.Color(), urb = new T.Color(V3.PAL.c_9c938a), IX = {}, G = P / ST;
    const color = (a, b, h) => { const hx = H[b * nv + Math.min(n, a + 1)] - H[b * nv + Math.max(0, a - 1)], hz = H[Math.min(n, b + 1) * nv + a] - H[Math.max(0, b - 1) * nv + a], x = a * ST, z = b * ST; V3.sueloColor(h, 2 * ST / Math.hypot(hx, 2 * ST, hz), V3.fbm(x / 90, z / 90, reg.seed + 5, 3), WL, c); if (reg.real && h >= WL) { const u = V3.Region.urbano(reg, x, z); if (u > 0.04) c.lerp(urb, Math.min(0.62, u * 1.3) * (0.8 + 0.4 * V3.vnoise(x * 0.0175, z * 0.0175, 7))); } return [hx, hz]; };
    const indice = (m) => { if (IX[m]) return IX[m]; const w = m + 1, r = [], f = (a, b, o) => r.push(a, b, o, b, o + 1, o, a, o, b, b, o, o + 1); for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) { const k = b * w + a; r.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } let o = w * w; const lado = (F) => { for (let q = 0; q < m; q++) f(F(q), F(q + 1), o + q); o += w; }; lado((q) => q); lado((q) => m * w + q); lado((q) => q * w); lado((q) => q * w + m); return (IX[m] = new T.BufferAttribute(new Uint16Array(r), 1)); };
    for (let t = 0; t < RN; t++) for (let s = 0; s < RN; s++) {
      const cx = (s + 0.5) * P, cz = (t + 0.5) * P; if (S.dentro(cx, cz, 0)) continue; const e = S.anillo(cx, cz) <= 1 ? 1 : 2, m = G / e, w = m + 1, tot = w * w + 4 * w, ps = new Float32Array(tot * 3), nr = new Float32Array(tot * 3), cl = new Float32Array(tot * 3);
      for (let q = 0; q < w; q++) for (let p = 0; p < w; p++) { const a = s * G + p * e, b = t * G + q * e, i = (q * w + p) * 3, h = H[b * nv + a], [hx, hz] = color(a, b, h), L = Math.hypot(hx, 2 * ST, hz); ps[i] = a * ST; ps[i + 1] = h; ps[i + 2] = b * ST; nr[i] = -hx / L; nr[i + 1] = 2 * ST / L; nr[i + 2] = -hz / L; cl[i] = c.r; cl[i + 1] = c.g; cl[i + 2] = c.b; }
      let o = w * w; const falda = (F) => { for (let q = 0; q < w; q++, o++) { const i = F(q) * 3; for (let k = 0; k < 3; k++) { ps[o * 3 + k] = ps[i + k] - (k === 1 ? 9 : 0); nr[o * 3 + k] = nr[i + k]; cl[o * 3 + k] = cl[i + k]; } } }; falda((q) => q); falda((q) => m * w + q); falda((q) => q * w); falda((q) => q * w + m);
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(ps, 3)); ge.setAttribute('normal', new T.BufferAttribute(nr, 3)); ge.setAttribute('color', new T.BufferAttribute(cl, 3)); ge.setIndex(indice(m)); ge.computeBoundingSphere(); soltar(ge); const me = new T.Mesh(ge, V3.mat.terrenoLejos); S.g.add(me); S.suelo.set(t * RN + s, me);
    }
  }
  /* dos láminas de agua, una para la región y otra para el mundo exterior; cada una se recorta donde manda la de dentro */
  function lamina(j, z, x0, z0, hx, hz, hw, hd) {
    const w = V3.Agua.crearLejos(z, x0 - S.ox, z0 - S.oz, j.mundo.water), m = w.material, f0 = m.onBeforeCompile, a = { value: new T.Vector2(hx - S.ox, hz - S.oz) }, b = { value: new T.Vector2(hx + hw - S.ox, hz + hd - S.oz) }; w.position.set(x0, 0, z0); w.frustumCulled = false; w.renderOrder = 1;
    m.onBeforeCompile = (sh) => { f0(sh); sh.uniforms.uHa = a; sh.uniforms.uHb = b; sh.fragmentShader = 'uniform vec2 uHa, uHb;\n' + sh.fragmentShader.replace('void main(){', 'void main(){ if (vW.x > uHa.x && vW.x < uHb.x && vW.z > uHa.y && vW.z < uHb.y) discard;'); }; m.customProgramCacheKey = () => 'agua-horizonte'; S.g.add(w); return w;
  }
  function agua(j, H, nv, RS, WL, E) {
    if (!j.mundo.water) return; if (H.some((h) => h < WL)) { S.aguaZ = { SZ: RS, N: nv, WL, H: H.slice() }; S.agua = lamina(j, S.aguaZ, 0, 0, S.ox, S.oz, S.X1 - S.ox, S.Z1 - S.oz); }
    const SZ = RS + 2 * DM, N = 336, h = new Float32Array(N * N); let hay = false; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = a / (N - 1) * SZ - DM, z = b / (N - 1) * SZ - DM, v = x > 0 && x < RS && z > 0 && z < RS ? lee(H, nv - 1, x, z) : E.lee(x, z); h[b * N + a] = v; if (v < WL) hay = true; } if (hay) S.agua2 = lamina(j, { SZ, N, WL, H: h }, -DM, -DM, 3, 3, RS - 6, RS - 6); /* se montan 3 m para que no quede una junta */
  }
  /* ---------- pueblos ---------- */
  function pueblos(reg, S) {
    const L = (S.pu = []); if (reg.real) return L; const pon = (x, z, s) => { if (S.dentro(x, z, 120)) return; let m = null, dm = 260; for (const q of S.pts) if (q[3] === 'carretera') { const d = Math.hypot(q[0] - x, q[1] - z); if (d < dm) { dm = d; m = q; } } let an = 0; if (m) { const i = S.pts.indexOf(m), o = S.pts[i + 1] && Math.hypot(S.pts[i + 1][0] - m[0], S.pts[i + 1][1] - m[1]) < 30 ? S.pts[i + 1] : S.pts[i - 1] || m; an = Math.atan2(o[1] - m[1], o[0] - m[0]); } L.push({ x: m ? m[0] : x, z: m ? m[1] : z, an, s }); };
    if (reg.pueblos && reg.pueblos.length) { for (const p of reg.pueblos) pon(p.x, p.z, p.s || 2); return L; }
    const R = V3.rng((reg.seed | 0) + 311); for (const q of S.pts) if (q[3] === 'carretera' && lee(S.H0, S.n, q[0], q[1]) > V3.CFG.WL + 2 && L.length < 14 && L.every((p) => Math.hypot(p.x - q[0], p.z - q[1]) > 1700)) pon(q[0], q[1], 1.8 + R());
    return L;
  }
  function callesPueblo(p, H, n, WL) {
    const r = (p.r = 90 + p.s * 65), c = Math.cos(p.an), s = Math.sin(p.an), res = []; p.c = c; p.sn = s;
    for (const eje of [0, 1]) for (let v = -Math.floor(r / 80) * 80; v <= r; v += 80) { if (!eje && !v) continue; /* esa es la carretera */ const m = Math.sqrt(Math.max(0, r * r - v * v)) * 0.92; let cur = []; const cierra = () => { if (cur.length > 2) res.push(cur); cur = []; };
      for (let u = -m; u <= m; u += ST) { const a = eje ? v : u, b = eje ? u : v, x = p.x + a * c - b * s, z = p.z + a * s + b * c; if (x < 5 || z < 5 || x > n * ST - 5 || z > n * ST - 5 || S.dentro(x, z, 6) || lee(H, n, x, z) < WL + 1.5) { cierra(); continue; } cur.push({ x, z, d: u + m }); } cierra(); }
    return res;
  }
  /* casas y edificios bajos como cajas con ventanas (las mismas que usan las ciudades guardadas): una malla por parcela */
  function poblar(reg, pu, H, n, WL, RN, P) {
    const nv = n + 1, R = V3.rng((reg.seed | 0) + 97), par = new Map(), vis = new Set(), pon = (x, z, w, f, h, an) => { const y = lee(H, n, x, z); if (y < WL + 1.5 || x < 8 || z < 8 || x > n * ST - 8 || z > n * ST - 8 || S.dentro(x, z, 14) || S.oc.has((z / ST | 0) * nv + (x / ST | 0))) return; const k = parc(x, z); let l = par.get(k); if (!l) par.set(k, (l = [])); l.push([x, y - 1, z, w, h + 1, f, an, MURO[R() * MURO.length | 0]]); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) vis.add(((z / ST | 0) + b) * nv + (x / ST | 0) + a); };
    for (const p of pu) for (let v = -p.r; v <= p.r; v += 20) for (let u = -p.r; u <= p.r; u += 18) { const d = Math.hypot(u, v) / p.r, mv = ((v % 80) + 80) % 80, mu = ((u % 80) + 80) % 80; if (d > 1 || mv < 11 || mv > 69 || mu < 10 || mu > 70 || R() < 0.12 + d * d * 0.55) continue; const al = d < 0.3 ? 7 + R() * R() * 18 : 4.5 + R() * 3.5; pon(p.x + u * p.c - v * p.sn + R() * 3, p.z + u * p.sn + v * p.c + R() * 3, 9 + R() * 5, 9 + R() * 4, al, p.an); }
    if (reg.real) { let c = 0; for (let z = 15; z < RN * P && c < 16000; z += 34) for (let x = 15; x < RN * P; x += 34) { const u = V3.Region.urbano(reg, x, z); if (u < 0.12 || R() > u * 0.8 || S.anillo(x, z) > 3) continue; c++; pon(x + R() * 10, z + R() * 10, 12 + R() * 10, 12 + R() * 8, 5 + R() * 5 + (u > 0.6 ? R() * R() * 30 : 0), 0); } }
    const q = V3.RegionVista.recursos(); for (const [k, L] of par) { const m = new T.InstancedMesh(q.caja, q.matCaja, L.length), M = m.instanceMatrix.array, C = new Float32Array(L.length * 3); L.forEach(([x, y, z, w, h, f, an, cl], i) => { const o = i * 16, c = Math.cos(an), s = Math.sin(an); M.set([c * w, 0, s * w, 0, 0, h, 0, 0, -s * f, 0, c * f, 0, x, y, z, 1], o); C[i * 3] = cl.r; C[i * 3 + 1] = cl.g; C[i * 3 + 2] = cl.b; }); m.instanceColor = new T.InstancedBufferAttribute(C, 3); m.computeBoundingSphere(); S.g.add(m); S.casas.set(k, m); }
    return vis;
  }
  /* copa redondeada con tronco insinuado (40 triángulos) para los bosques cercanos; más lejos basta la de 10 */
  /* árbol sencillo para los que quedan cerca del borde: tronco y copa separada del suelo (el color del tronco va en los vértices) */
  let gCopa = null, mCerca = null; function geoCopa() {
    if (gCopa) return gCopa; const p = [], c = [], ix = [];
    const tubo = (A, N, col) => { const o = p.length / 3; A.forEach(([r, y], k) => { for (let i = 0; i < N; i++) { const t = (i + k * 0.5) / N * 6.2832; p.push(Math.cos(t) * r, y, Math.sin(t) * r); c.push(...col); } }); for (let k = 0; k < A.length - 1; k++) for (let i = 0; i < N; i++) { const a = o + k * N + i, b = o + k * N + (i + 1) % N; ix.push(a, a + N, b, b, a + N, b + N); } };
    tubo([[0.055, 0], [0.04, 0.4]], 4, [1.5, 0.75, 0.9]); tubo([[0.08, 0.3], [0.4, 0.44], [0.46, 0.66], [0.27, 0.91], [0.01, 1]], 6, [1, 1, 1]);
    gCopa = new T.BufferGeometry(); gCopa.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gCopa.setAttribute('color', new T.Float32BufferAttribute(c, 3)); gCopa.setIndex(ix); gCopa.computeVertexNormals(); return gCopa;
  }
  function matCerca(m) { if (!mCerca) { mCerca = m.clone(); mCerca.onBeforeCompile = m.onBeforeCompile; mCerca.customProgramCacheKey = () => 'arbolCerca'; mCerca.vertexColors = true; } return mCerca; }
  /* bosques con la misma regla que siembra los árboles del mapa; lejos hay menos y más grandes */
  function arboles(reg, H, n, WL, RN, P, mv, vis) {
    const nv = n + 1, R = V3.rng((reg.seed | 0) + 53), q = V3.RegionVista.recursos(), fino = mv || V3.Calidad.nivel < 1 ? 31 : V3.Calidad.nivel < 2 ? 27 : 23, copa = geoCopa();
    for (let t = 0; t < RN; t++) for (let s = 0; s < RN; s++) {
      const e = S.anillo((s + 0.5) * P, (t + 0.5) * P); if (!e || (mv && e > 3)) continue; const pa = fino * (e <= 1 ? 1 : e === 2 ? 1.25 : 1.6), L = [];
      for (let z = t * P; z < (t + 1) * P; z += pa) for (let x = s * P; x < (s + 1) * P; x += pa) { const X = x + R() * pa, Z = z + R() * pa, c = (Z / ST | 0) * nv + (X / ST | 0); if (X >= (s + 1) * P || Z >= (t + 1) * P || S.oc.has(c) || vis.has(c)) continue; const y = lee(H, n, X, Z); if (y < WL + 1.6) continue; let b = V3.Region.bosque(reg, X, Z); if (b < 0) b = V3.smoothstep(0.32, 0.5, V3.fbm(X / 120, Z / 120, reg.seed + 3, 3)) * 0.8; if (R() > 0.02 + b * 0.95) continue; const w = (e <= 1 ? 9 : e === 2 ? 12 : 16) * (0.75 + R() * 0.55); L.push(X, y - 0.8, Z, w, TONO[R() * 4 | 0]); }
      const N = L.length / 5; if (!N) continue; const m = new T.InstancedMesh(e <= 2 ? copa : q.copa, q.matCopa, N), M = m.instanceMatrix.array, C = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const o = i * 16, a = i * 5, w = L[a + 3], c = L[a + 4]; M[o] = M[o + 10] = w; M[o + 5] = w * 1.15; M[o + 12] = L[a]; M[o + 13] = L[a + 1]; M[o + 14] = L[a + 2]; M[o + 15] = 1; C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
      m.instanceColor = new T.InstancedBufferAttribute(C, 3); m.computeBoundingSphere(); S.g.add(m); S.bosque.set(t * RN + s, m);
    }
  }
  /* ---------- salidas construidas por el jugador: la vía sigue fuera y se une a la red de la región ---------- */
  function enlaces(j, con) {
    if (!S || S.j !== j) return; const SZ = V3.CFG.SZ, DIR = { N: [0, -1], S: [0, 1], E: [1, 0], O: [-1, 0] }, L = con.filter((c) => (c.cls !== 'via' || c.carriles >= 4 || con.length <= 10 || con.every((q) => q.l !== c.l || q === c || (q.cls === 'via' && q.carriles < 4 && con.indexOf(q) > con.indexOf(c)))) && !S.pts.some((q) => Math.hypot(q[0] - S.ox - c.x, q[1] - S.oz - c.z) < 45)); const key = L.map((c) => [c.l, c.cls, Math.round(c.x), Math.round(c.z)].join()).join('|') + '#' + S.quitadas.size; if (key === S.enlK) return; S.enlK = key; S.enlR = []; S.sal = new Map(); S.ver = (S.ver || 0) + 1;
    if (S.enl) { S.g.remove(S.enl); S.enl.geometry.dispose(); S.enl = null; } if (!L.length) return; const C = nuevaCinta(), H = S.H, n = S.n, WL = V3.CFG.WL;
    for (const c of L) {
      const [dx, dz] = DIR[c.l], x = c.x + S.ox, z = c.z + S.oz, tipo = c.cls === 'rail' ? 'rail' : c.cls === 'auto' ? 'autopista' : c.carriles >= 4 ? 'avenida' : 'carretera'; let m = null, dm = 5200;
      for (const q of S.pts) { if ((q[3] === 'rail') !== (tipo === 'rail')) continue; const ax = q[0] - x, az = q[1] - z, d = Math.hypot(ax, az), fr = ax * dx + az * dz; if (fr < 160 || S.dentro(q[0], q[1], 60)) continue; const v = d * (1.6 - fr / d * 0.6) * (tipo === 'autopista' && q[3] !== 'autopista' ? 1.5 : 1); if (v < dm) { dm = v; m = q; } }
      const ex = m ? m[0] : x + dx * 2600, ez = m ? m[1] : z + dz * 2600, D = Math.hypot(ex - x, ez - z) * 0.45, P = []; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t, a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, f = t * t * t; P.push([a * x + b * (x + dx * D) + e * (ex - dx * D * 0.5) + f * ex, a * z + b * (z + dz * D) + e * (ez - dz * D * 0.5) + f * ez]); }
      const R = densa(P, { x0: 0, x1: 0, z0: 0, z1: 0 }).filter((q) => q.x > 0 && q.z > 0 && q.x < n * ST && q.z < n * ST); if (R.length < 3) continue; alturas(j, R, H, n, WL, {}); const w = HW[tipo], y0 = c.y != null ? c.y + 0.12 : R[0].y, y1 = m ? m[2] : null;
      for (let i = 0; i < R.length; i++) { const q = R[i], a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * w, nz = (b.x - a.x) / l * w; q.y = Math.max(q.y, lee(H, n, q.x + nx, q.z + nz) + 0.6, lee(H, n, q.x - nx, q.z - nz) + 0.6, lee(H, n, q.x, q.z) + 0.6); q.y += (y0 - q.y) * (1 - V3.smoothstep(0, 60, q.d)); if (y1 != null) q.y += (y1 - q.y) * V3.smoothstep(R[R.length - 1].d - 80, R[R.length - 1].d, q.d); }
      S.enlR.push(R); via(C, R, tipo, H, n); for (const [k, ms] of S.bosque) { if (S.quitadas.has(k)) continue; let t = false; const M = ms.instanceMatrix.array; for (let i = 0; i < M.length / 16; i++) { const o = i * 16; if (!M[o]) continue; for (const q of R) if (Math.abs(q.x - M[o + 12]) < w + 9 && Math.abs(q.z - M[o + 14]) < w + 9) { M[o] = M[o + 5] = M[o + 10] = 0; t = true; break; } } if (t) ms.instanceMatrix.needsUpdate = true; }
    }
    const ix = []; for (const [k, l] of C.ix) if (!S.quitadas.has(k)) for (const v of l) ix.push(v); if (ix.length) S.enl = malla(C.pos, C.col, ix, matVia, S.g);
  }
  /* camino que sigue fuera del mapa desde un final de vía en el borde (coordenadas del mapa abierto): por él se van y llegan los autos */
  function salida(x, z) {
    if (!S || !S.red) return null; const k = Math.round(x) + ',' + Math.round(z); if (S.sal.has(k)) return S.sal.get(k); const X = x + S.ox, Z = z + S.oz, MAX = 2600, cerca = (q, r) => Math.hypot(q.x - X, q.z - Z) < r; let L = null;
    for (const R of S.enlR || []) if (cerca(R[0], 6)) { L = R.slice(); break; }
    if (!L) for (const R of S.red) { const i = R.findIndex((q) => q.bd && cerca(q, 30)); if (i < 0) continue; const e = R[i + 1] && !R[i + 1].in && !R[i + 1].bd ? 1 : R[i - 1] && !R[i - 1].in && !R[i - 1].bd ? -1 : 0; if (!e) continue; L = []; for (let a = i; R[a] && !R[a].in && (a === i || !R[a].bd); a += e) L.push(R[a]); break; }
    let P = null; if (L && L.length > 2) {
      if (!cerca(L[0], 3)) { const y = L[0].y; while (L.length > 3 && cerca(L[0], 45)) L.shift(); L.unshift({ x: X, z: Z, y }); } /* el camino nace justo en la punta de la vía */
      const largo = (A) => { let d = 0; for (let i = 1; i < A.length; i++) d += Math.hypot(A[i].x - A[i - 1].x, A[i].z - A[i - 1].z); return d; }, usados = new Set();
      for (let v = 0; v < 4 && largo(L) < MAX; v++) { const u = L[L.length - 1], p = L[Math.max(0, L.length - 3)], hx = u.x - p.x, hz = u.z - p.z; let m = null; for (const R of S.red) { if (usados.has(R)) continue; let i = -1, dm = 26; for (let a = 0; a < R.length; a++) { const d = Math.hypot(R[a].x - u.x, R[a].z - u.z); if (d < dm && !R[a].in) { dm = d; i = a; } } if (i < 0) continue; for (const e of [1, -1]) { const q = R[i + 3 * e]; if (!q || q.in) continue; const g = ((q.x - u.x) * hx + (q.z - u.z) * hz) / (Math.hypot(q.x - u.x, q.z - u.z) * Math.hypot(hx, hz) || 1); if (g > 0.1 && (!m || g > m.g)) m = { R, i, e, g }; } } if (!m) break; usados.add(m.R); for (let a = m.i + m.e; m.R[a] && !m.R[a].in; a += m.e) L.push(m.R[a]); }
      const N = V3.CFG.RN, Q = V3.CFG.PSZ; P = { p: [], L: 0 }; for (const q of L) { if (S.quitadas.has(parc(q.x, q.z)) && q.x > 0 && q.z > 0 && q.x < N * Q && q.z < N * Q) break; const o = P.p[P.p.length - 1], d = o ? Math.hypot(q.x - S.ox - o.x, q.z - S.oz - o.z) : 0; if (o && d < 0.5) continue; P.L += d; P.p.push({ x: q.x - S.ox, y: q.y, z: q.z - S.oz, s: P.L }); if (P.L > MAX) break; } if (P.p.length < 3 || P.L < 120) P = null; }
    S.sal.set(k, P); return P;
  }
  /* donde hay una ciudad guardada, ella se dibuja a sí misma: se quita lo del horizonte (coordenadas del mapa abierto) */
  function quitar(x0, z0, SZ) {
    if (!S) return; const P = V3.CFG.PSZ, RN = V3.CFG.RN, a0 = Math.round((x0 + S.ox) / P), b0 = Math.round((z0 + S.oz) / P), k = Math.round(SZ / P);
    S.sal = new Map(); S.ver = (S.ver || 0) + 1; for (let b = b0; b < b0 + k; b++) for (let a = a0; a < a0 + k; a++) { const i = b * RN + a; S.quitadas.add(i); for (const M of [S.suelo, S.bosque, S.casas]) { const m = M.get(i); if (m) { S.arb = S.arb.filter((a) => a.m !== m); S.g.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); M.delete(i); } } }
    if (S.vias) S.vias.geometry.setIndex(juntaIx());
    if (S.agua) { const H = S.aguaZ.H, N = S.aguaZ.N, G = P / ST; for (let b = b0 * G; b <= (b0 + k) * G; b++) for (let a = a0 * G; a <= (a0 + k) * G; a++) H[b * N + a] = V3.CFG.WL + 9; V3.Agua.llenar(S.agua); }
  }
  /* ---------- límite de lo construible ---------- */
  function limite(j) {
    if (j._limMesh) { j.scene.remove(j._limMesh); j._limMesh.geometry.dispose(); j._limMesh = null; } if (!j.comp || !j.comp.size) return; const P = V3.CFG.PSZ, WL = V3.CFG.WL, SZ = V3.CFG.SZ, ps = [], ix = [], h = (x, z) => Math.max(WL, j.mundo.heightAt(V3.clamp(x, 0, SZ - 0.01), V3.clamp(z, 0, SZ - 0.01))) + 1.1;
    const lado = (x0, z0, dx, dz) => { for (let d = 0; d < P; d += 32) { for (let e = 0; e < 18; e += 6) { const o = ps.length / 3; for (const [t, w] of [[d + e, -1.7], [d + e, 1.7], [d + e + 6, -1.7], [d + e + 6, 1.7]]) { const x = x0 + dx * t + dz * w, z = z0 + dz * t + dx * w; ps.push(x, h(x, z), z); } ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } };
    for (const c of j.comp) { const [a, b] = c.split(',').map(Number), ve = (p, q) => j.comp.has((a + p) + ',' + (b + q)) || hecha(j.sx + a + p, j.sy + b + q); if (!ve(0, -1)) lado(a * P, b * P, 1, 0); if (!ve(0, 1)) lado(a * P, (b + 1) * P, 1, 0); if (!ve(-1, 0)) lado(a * P, b * P, 0, 1); if (!ve(1, 0)) lado((a + 1) * P, b * P, 0, 1); }
    matLim = matLim || new T.MeshBasicMaterial({ color: V3.PAL.c_ffc83a, transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); ge.setIndex(ix); j._limMesh = new T.Mesh(ge, matLim); j._limMesh.renderOrder = 5; j._limMesh.frustumCulled = false; j.scene.add(j._limMesh);
  }
  /* toque fuera de lo comprado: dice qué es y deja comprar la parcela */
  const el = () => { let e = document.getElementById('hzPill'); if (!e) { e = document.createElement('div'); e.id = 'hzPill'; e.innerHTML = '<span></span><button class="btn p"></button>'; document.body.appendChild(e); } return e; };
  let reloj = 0; const cierra = () => { const e = document.getElementById('hzPill'); if (e) e.classList.remove('on'); clearTimeout(reloj); };
  function tocar(p) {
    cierra(); if (!S || S.j.cargando) return false; const j = S.j, P = V3.CFG.PSZ, RN = V3.CFG.RN; j.mouse.set((p.x / innerWidth) * 2 - 1, -(p.y / innerHeight) * 2 + 1); j.ray.setFromCamera(j.mouse, j.cam); const o = j.ray.ray.origin, d = j.ray.ray.direction; let hit = null;
    for (let t = 20; t < 16000; t += Math.max(6, t * 0.006)) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, X = x + S.ox, Z = z + S.oz; if (X < 0 || Z < 0 || X > RN * P || Z > RN * P) { if (y <= Math.max(V3.CFG.WL, S.E.lee(X, Z))) { hit = [X, Z]; break; } continue; } if (y <= Math.max(V3.CFG.WL, S.dentro(X, Z, 0) ? j.mundo.heightAt(x, z) : lee(S.H, S.n, X, Z))) { hit = [X, Z]; break; } }
    if (!hit) return false; const gi = Math.floor(hit[0] / P), gj = Math.floor(hit[1] / P); if (j.comp.has((gi - j.sx) + ',' + (gj - j.sy))) return false;
    const pl = j.planCompra(gi, gj), e = el(), b = e.querySelector('button'); e.querySelector('span').textContent = pl.ok ? 'Aquí no puedes construir todavía' : 'Aquí no puedes construir · ' + pl.razon; b.style.display = pl.ok ? '' : 'none'; b.textContent = 'Comprar · ' + V3.fmtNum(pl.precio) + ' Ⓥ'; b.onclick = () => { cierra(); j.comprarParcela(gi, gj); }; e.classList.add('on'); reloj = setTimeout(cierra, 7000); return true;
  }
  function quitarTodo(j) {
    cierra(); if (!S) return; const s = S; S = null; for (const m of [...s.bosque.values(), ...s.casas.values()]) m.dispose(); for (const m of s.suelo.values()) m.geometry.dispose(); for (const m of s.fuera) { if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); } for (const m of [s.vias, s.enl]) if (m) m.geometry.dispose(); for (const w of [s.agua, s.agua2]) if (w) { w.userData.agua.tex.dispose(); w.material.dispose(); w.geometry.dispose(); } if (s.g.parent) s.g.parent.remove(s.g);
  }
  /* el final del mundo nunca se ve: la niebla se cierra antes de llegar a él, al alejarse la cámara no puede mirar tan de lado y no pasa del borde */
  const pitchMin = (d) => 0.25 + 0.33 * V3.smoothstep(1200, 6000, d);
  function update(j) {
    const ve = !document.getElementById('hud').classList.contains('oculto') && !(V3.Foto && V3.Foto.on); if (j._limMesh) j._limMesh.visible = ve; if (!S || j.subsuelo) return;
    if (!((S.tick = (S.tick | 0) + 1) % 12) || S.tick === 1) detalleArboles(j); const d = j.camDist, f = j.scene.fog; if (f && f.near < 1e5) { f.far = DM * 0.9 + d * 0.9; f.near = Math.min(f.far * 0.62, Math.max(3800, d * 1.4)); } if (!(V3.Foto && V3.Foto.on)) { const p = pitchMin(d); if (j.camPitch < p) j.camPitch = p; }
  }
  /* ¿ya hay ciudad dibujada en esa parcela de la región? (coordenadas globales de parcela) */
  function hecha(gx, gy) { const RN = V3.CFG.RN; return !!S && gx >= 0 && gy >= 0 && gx < RN && gy < RN && S.quitadas.has(gy * RN + gx); }
  V3.Horizonte = { hecha, crear, quitar, quitarTodo, enlaces, salida, limite, tocar, update, get estado() { return S; } };
})();
