/* Vallesol v3 — hidrología de la región (generación v2): erosión, ríos que bajan por la pendiente y desembocan en el mar,
   llanuras aluviales, humedad (bosques y pantanos) y pueblos unidos por autopistas, trenes y carreteras que siguen los valles.
   Todo se calcula una vez por región en rejillas (60 m de hidrología, 24 m de terreno final) y luego se consulta rápido. */
(function () {
  'use strict';
  const V3 = window.V3;
  const GC = 192, FN = 480; /* rejilla gruesa (hidrología) y fina (terreno final) sobre toda la región */
  const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];

  class Heap { /* montículo mínimo por clave */
    constructor() { this.k = []; this.v = []; }
    get n() { return this.k.length; }
    push(key, val) { const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val); while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; }
    pop() { const k = this.k, v = this.v, rv = v[0], lk = k.pop(), lv = v.pop(); const n = k.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; } return rv; }
  }

  /* baseFn(X,Z) = relieve base sin ríos. Devuelve el objeto hidro (rejillas) que usa Region.height */
  function construir(reg, baseFn, RS, WL) {
    const G = reg.gen, seed = reg.seed, CC = RS / GC, FC = RS / FN, R = V3.rng(seed ^ 0x51ed270b);
    const H = new Float32Array(GC * GC);
    for (let j = 0; j < GC; j++) for (let i = 0; i < GC; i++) H[j * GC + i] = baseFn((i + 0.5) * CC, (j + 0.5) * CC);
    /* suavizado + erosión térmica: los taludes empinados se desmoronan hacia abajo */
    const T = new Float32Array(GC * GC);
    for (let p = 0; p < 2; p++) { for (let j = 0; j < GC; j++) for (let i = 0; i < GC; i++) { let s = H[j * GC + i] * 2, w = 2; for (const [dx, dz] of D8.slice(0, 4)) { const a = i + dx, b = j + dz; if (a >= 0 && b >= 0 && a < GC && b < GC) { s += H[b * GC + a]; w++; } } T[j * GC + i] = s / w; } H.set(T); }
    const talus = 0.55 * CC / 60 * (1 + 0.6 * (G.montanas - 1 > 0 ? G.montanas - 1 : 0));
    for (let it = 0; it < 10; it++) for (let j = 1; j < GC - 1; j++) for (let i = 1; i < GC - 1; i++) {
      const c = j * GC + i, hc = H[c]; if (hc < WL) continue;
      for (let q = 0; q < 4; q++) { const n = c + (q === 0 ? 1 : q === 1 ? -1 : q === 2 ? GC : -GC), d = hc - H[n] - talus * 1.2; if (d > 0 && H[n] > WL - 2) { const m = d * 0.22; H[c] -= m; H[n] += m; } }
    }
    /* inundación por prioridad: cada celda drena hacia el mar (o el borde); las depresiones se rellenan y así los ríos siempre llegan */
    const W = new Float32Array(GC * GC).fill(1e9), rcv = new Int32Array(GC * GC).fill(-1), orden = new Int32Array(GC * GC), done = new Uint8Array(GC * GC), hp = new Heap(); let no = 0;
    for (let j = 0; j < GC; j++) for (let i = 0; i < GC; i++) { const c = j * GC + i; if (H[c] < WL || i === 0 || j === 0 || i === GC - 1 || j === GC - 1) { W[c] = H[c]; hp.push(W[c], c); done[c] = 2; } }
    while (hp.n) {
      const c = hp.pop(); orden[no++] = c; const ci = c % GC, cj = (c / GC) | 0;
      for (const [dx, dz, ds] of D8) { const a = ci + dx, b = cj + dz; if (a < 0 || b < 0 || a >= GC || b >= GC) continue; const n = b * GC + a; if (done[n]) continue; done[n] = 1; rcv[n] = c; W[n] = Math.max(H[n], W[c] + 0.004 * ds); hp.push(W[n], n); }
    }
    const acc = new Float32Array(GC * GC).fill(1);
    for (let k = no - 1; k >= 0; k--) { const c = orden[k], r = rcv[c]; if (r >= 0) acc[r] += acc[c]; }
    const mar = (c) => H[c] < WL;
    /* ríos: el tanto por ciento de celdas de tierra con más cuenca aportante */
    const land = []; for (let c = 0; c < GC * GC; c++) if (!mar(c)) land.push(acc[c]);
    land.sort((a, b) => a - b); const frac = Math.min(0.2, 0.013 * Math.pow(Math.max(G.rios, 0.001), 0.85)), umbral = G.rios > 0.02 && land.length ? Math.max(40, land[Math.floor(land.length * (1 - frac))]) : 1e12;
    const accMax = land.length ? land[land.length - 1] : 1;
    /* sustento de la depresión: lo rellenado se ve en W-H; no se dibujan lagos (el agua del juego es plana) */
    /* sellos de río en la rejilla fina */
    const cut = new Float32Array(FN * FN), core = new Uint8Array(FN * FN), rio = new Uint8Array(GC * GC);
    const warp = (x, z) => { const a = (V3.fbm(x / 520 + 3, z / 520 + 8, seed + 61, 2) - 0.5) * 2, b = (V3.fbm(x / 520 + 9, z / 520 + 2, seed + 62, 2) - 0.5) * 2; return [x + a * 90, z + b * 90]; }; /* meandros */
    const sello = (x, z, w, dmax) => {
      const rb = w * 0.5 + dmax * 4.5, rf = rb + w * 2.2, f0 = Math.max(0, Math.floor((x - rf) / FC)), f1 = Math.min(FN - 1, Math.floor((x + rf) / FC)), g0 = Math.max(0, Math.floor((z - rf) / FC)), g1 = Math.min(FN - 1, Math.floor((z + rf) / FC));
      for (let gz = g0; gz <= g1; gz++) for (let gx = f0; gx <= f1; gx++) {
        const d = Math.hypot((gx + 0.5) * FC - x, (gz + 0.5) * FC - z), k = gz * FN + gx;
        let c = d <= w * 0.5 ? dmax : d <= rb ? dmax * (1 - V3.smoothstep(w * 0.5, rb, d)) : 0; /* orillas con pendiente suave (~1:4,5) */
        const llanura = d <= rf ? Math.min(2.4, dmax) * (1 - V3.smoothstep(w * 0.5, rf, d)) : 0; /* llanura aluvial: el valle se ensancha y baja un poco */
        if (llanura > c) c = llanura; if (c > cut[k]) cut[k] = c; if (d <= w * 0.5 && dmax >= 1) core[k] = 1;
      }
    };
    for (let c = 0; c < GC * GC; c++) {
      if (acc[c] < umbral || mar(c)) continue; const r = rcv[c]; if (r < 0) continue; rio[c] = 1;
      const ci = c % GC, cj = (c / GC) | 0, ri = r % GC, rj = (r / GC) | 0, x0 = (ci + 0.5) * CC, z0 = (cj + 0.5) * CC, x1 = (ri + 0.5) * CC, z1 = (rj + 0.5) * CC;
      const af = Math.sqrt(Math.min(1, acc[c] / Math.max(accMax * 0.5, 1)));
      const w = (16 + 90 * af) * G.anchoRio, cap = (16 + 70 * af) * (0.7 + 0.3 * G.anchoRio);
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 14));
      for (let s = 0; s < n; s++) {
        const t = s / n, [wx, wz] = warp(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), gh = H[c] + (H[r] - H[c]) * t;
        const dmax = Math.min(Math.max(0, gh - (WL - 3.2)), cap) + (mar(r) ? 0 : 0.3); sello(wx, wz, w, dmax);
      }
    }
    /* terreno fino = rejilla gruesa interpolada − cortes de ríos */
    const F = new Float32Array(FN * FN), rcg = (x, z) => { const fx = Math.min(GC - 1.001, Math.max(0, x / CC - 0.5)), fz = Math.min(GC - 1.001, Math.max(0, z / CC - 0.5)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j; return (H[j * GC + i] * (1 - u) + H[j * GC + i + 1] * u) * (1 - v) + (H[(j + 1) * GC + i] * (1 - u) + H[(j + 1) * GC + i + 1] * u) * v; };
    for (let gz = 0; gz < FN; gz++) for (let gx = 0; gx < FN; gx++) { const k = gz * FN + gx; let h = rcg((gx + 0.5) * FC, (gz + 0.5) * FC) - cut[k]; if (core[k]) { if (h > WL - 2.6) h = WL - 2.6; } else if (cut[k] > 0 && h < WL + 0.4) h = WL + 0.4; /* la orilla no inunda más allá del cauce */ F[k] = h; }
    /* humedad: cerca del agua y en tierras bajas es mayor (bosques, pantanos) */
    const dist = new Float32Array(GC * GC).fill(1e9), cola = [];
    for (let c = 0; c < GC * GC; c++) if (mar(c) || rio[c]) { dist[c] = 0; cola.push(c); }
    for (let q = 0; q < cola.length; q++) { const c = cola[q], ci = c % GC, cj = (c / GC) | 0; for (let t = 0; t < 4; t++) { const a = ci + (t === 0 ? 1 : t === 1 ? -1 : 0), b = cj + (t === 2 ? 1 : t === 3 ? -1 : 0); if (a < 0 || b < 0 || a >= GC || b >= GC) continue; const n = b * GC + a; if (dist[n] > dist[c] + 1) { dist[n] = dist[c] + 1; cola.push(n); } } }
    const hum = new Float32Array(GC * GC);
    for (let j = 0; j < GC; j++) for (let i = 0; i < GC; i++) { const c = j * GC + i, nz = V3.fbm(i / 14 + 4, j / 14 + 9, seed + 90, 3); hum[c] = V3.clamp(0.62 * Math.exp(-dist[c] * CC / 650) + 0.48 * nz - 0.22 * V3.smoothstep(WL + 10, WL + 70, H[c]) + 0.08, 0, 1); }
    const hidro = { GC, FN, CC, FC, F, H, hum, rio, acc, WL, RS, umbral };
    hidro.alt = (x, z) => { const fx = Math.min(FN - 1.001, Math.max(0, x / FC - 0.5)), fz = Math.min(FN - 1.001, Math.max(0, z / FC - 0.5)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j; return (F[j * FN + i] * (1 - u) + F[j * FN + i + 1] * u) * (1 - v) + (F[(j + 1) * FN + i] * (1 - u) + F[(j + 1) * FN + i + 1] * u) * v; };
    hidro.humedad = (x, z) => { const fx = Math.min(GC - 1.001, Math.max(0, x / CC - 0.5)), fz = Math.min(GC - 1.001, Math.max(0, z / CC - 0.5)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j; return (hum[j * GC + i] * (1 - u) + hum[j * GC + i + 1] * u) * (1 - v) + (hum[(j + 1) * GC + i] * (1 - u) + hum[(j + 1) * GC + i + 1] * u) * v; };
    hidro.pueblos = pueblos(hidro, H, hum, rio, R, WL);
    hidro.arterias = reg.gen.v >= 3 ? V3.Trazado.vias(hidro, H, rio, R, WL, RS, Heap) : carreteras(hidro, H, rio, R, WL);
    return hidro;
  }

  /* pueblos: llanos, secos y cerca de agua o costa, separados entre sí */
  function pueblos(h, H, hum, rio, R, WL) {
    const { GC, CC } = h, cand = [];
    for (let j = 6; j < GC - 6; j += 2) for (let i = 6; i < GC - 6; i += 2) {
      const c = j * GC + i, y = H[c]; if (y < WL + 1.5 || y > WL + 40) continue;
      let pend = 0, mar = 0; for (const [dx, dz] of D8) { pend += Math.abs(H[(j + dz * 2) * GC + i + dx * 2] - y); if (H[(j + dz * 5) * GC + i + dx * 5] < WL) mar = 1; }
      let rn = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (rio[(j + b) * GC + i + a]) rn = 1;
      if (pend > 14) continue;
      cand.push({ i, j, s: 1.5 - pend / 14 + (rn ? 0.5 : 0) + (mar ? 0.4 : 0) + R() * 0.5 + 0.3 * (1 - V3.smoothstep(WL + 6, WL + 40, y)) });
    }
    cand.sort((a, b) => b.s - a.s); const out = [];
    for (const c of cand) { if (out.length >= 8) break; if (out.every((o) => Math.hypot(o.i - c.i, o.j - c.j) * CC > 2300)) out.push({ i: c.i, j: c.j, x: (c.i + 0.5) * CC, z: (c.j + 0.5) * CC, s: c.s }); }
    return out;
  }

  /* A* sobre la rejilla gruesa: costo por pendiente, agua (puente) y mar prohibido */
  function ruta(h, H, rio, a, b, kp, kw, WL) {
    const { GC } = h, n = GC * GC, g = new Float32Array(n).fill(1e9), from = new Int32Array(n).fill(-1), hp = new Heap(), S = a.j * GC + a.i, E = b.j * GC + b.i;
    g[S] = 0; hp.push(0, S); const cerrado = new Uint8Array(n);
    while (hp.n) {
      const c = hp.pop(); if (cerrado[c]) continue; cerrado[c] = 1; if (c === E) break; const ci = c % GC, cj = (c / GC) | 0;
      for (const [dx, dz, ds] of D8) { const x = ci + dx, z = cj + dz; if (x < 1 || z < 1 || x >= GC - 1 || z >= GC - 1) continue; const m = z * GC + x; if (cerrado[m]) continue; if (H[m] < WL - 0.5 && !rio[m]) continue; /* no se cruza el mar */
        const pend = Math.abs(H[m] - H[c]) / (ds * h.CC); let cost = ds * (1 + kp * pend * 60) + (rio[m] || H[m] < WL + 0.3 ? kw : 0); const ng = g[c] + cost; if (ng < g[m]) { g[m] = ng; from[m] = c; hp.push(ng + Math.hypot(x - b.i, z - b.j) * 0.95, m); } }
    }
    if (g[E] >= 1e9) return null; const pts = []; for (let c = E; c >= 0; c = from[c]) { pts.push([(c % GC + 0.5) * h.CC, (((c / GC) | 0) + 0.5) * h.CC]); if (c === S) break; } return pts.reverse();
  }
  function suavizar(pts, pasadas) { for (let p = 0; p < pasadas; p++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(pts[pts.length - 1]); pts = o; } return pts; }
  function simplificar(pts, paso) { const o = [pts[0]]; let ac = 0; for (let i = 1; i < pts.length; i++) { ac += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (ac >= paso || i === pts.length - 1) { o.push(pts[i]); ac = 0; } } return o; }
  function carreteras(h, H, rio, R, WL) {
    const P = h.pueblos, out = []; if (P.length < 2) return out;
    const par = new Set(), key = (a, b) => (a < b ? a + '-' + b : b + '-' + a), dist = (a, b) => Math.hypot(P[a].x - P[b].x, P[a].z - P[b].z);
    /* árbol de expansión mínimo entre pueblos + un par de enlaces extra */
    const dentro = [0], enlaces = []; while (dentro.length < P.length) { let best = null; for (const a of dentro) for (let b = 0; b < P.length; b++) if (!dentro.includes(b)) { const d = dist(a, b); if (!best || d < best.d) best = { a, b, d }; } enlaces.push(best); dentro.push(best.b); }
    const extra = []; for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) if (!enlaces.some((e) => key(e.a, e.b) === key(a, b))) extra.push({ a, b, d: dist(a, b) }); extra.sort((x, y) => x.d - y.d);
    for (const e of extra.slice(0, 2)) enlaces.push(e);
    enlaces.sort((x, y) => y.d - x.d);
    const grandes = P.map((p, i) => i).sort((a, b) => P[b].s - P[a].s).slice(0, 4);
    const traza = (tipo, e, kp, kw) => { const r = ruta(h, H, rio, P[e.a], P[e.b], kp, kw, WL); if (!r || r.length < 3) return false; out.push({ tipo, pts: simplificar(suavizar(r, tipo === 'carretera' ? 2 : 3), tipo === 'carretera' ? 260 : 360) }); return true; };
    let aut = 0;
    for (const e of enlaces.slice().sort((x, y) => (grandes.includes(y.a) && grandes.includes(y.b) ? 1 : 0) - (grandes.includes(x.a) && grandes.includes(x.b) ? 1 : 0))) {
      if (grandes.includes(e.a) && grandes.includes(e.b) && aut < 2) { if (traza('autopista', e, 3.2, 22)) { aut++; par.add(key(e.a, e.b)); continue; } }
      traza('carretera', e, 1.6, 12);
    }
    /* ferrocarril: une los pueblos grandes, con pendientes suaves */
    for (let i = 0; i < grandes.length - 1; i++) { const a = grandes[i], b = grandes[i + 1]; if (dist(a, b) < 9000) traza('rail', { a, b }, 5, 28); }
    return out;
  }
  V3.Hidro = { construir, GC, FN };
})();
