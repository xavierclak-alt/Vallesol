/* Vallesol v3 — vehículos: carrocerías con forma (faldón, capó, cabina inclinada, vidrios con marcos, ruedas con aro), dos niveles de detalle,
   y sus efectos: faros con haz en el suelo, luces traseras, freno, intermitentes, sirenas con destellos y chorro de agua de los bomberos.
   Ejes del modelo: X = adelante, Y = arriba, Z = derecha; el origen está en el suelo, en el centro. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  /* color de vértice + cuánto toma la pintura de la instancia (0-1) + brillo (reflejo del cielo) */
  const C = (h, br, pi) => { const c = new T.Color(h); return [c.r, c.g, c.b, pi || 0, br || 0]; };
  const PIN = [1, 1, 1, 1, 0.55], PIN2 = [0.82, 0.82, 0.82, 1, 0.45], VID = C(0x1c2830, 1), VIDC = C(0x2c3d48, 1), NEG = C(0x1a1b1d, 0.12), GOMA = C(0x17181a), ARO = C(0xb4b9be, 0.5), BLA = C(0xf4f4f0, 0.35), CROMO = C(0xc4c9ce, 0.8), FARO = C(0xe4edf4, 0.9), ROJ = C(0xb8201a, 0.4), AMB = C(0xf09020, 0.3), PLACA = C(0xe8e6da);
  const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  class Mod {
    constructor() { this.t = []; }
    /* cara orientada hacia fuera respecto a un punto interior */
    q(a, b, c, d, k, ref) {
      const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n); if (l < 1e-7) return; n = n.map((v) => v / l);
      const m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4 - ref[i]); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { [b, d] = [d, b]; n = n.map((v) => -v); }
      for (const f of [[a, b, c], [a, c, d]]) { const [p, q, r] = f, e = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) * Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]); if (e > 1e-9) this.t.push({ v: f, n, k }); }
    }
    caja(x0, x1, y0, y1, z0, z1, k, sinBase) { const r = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], P = (a, b, c) => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0]; const f = [[P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)], [P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1)], [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)], [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], [P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)]]; if (!sinBase) f.push([P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)]); for (const g of f) this.q(...g, k, r); }
    /* par de cajas simétricas a los dos lados */
    par(x0, x1, y0, y1, z0, z1, k) { this.caja(x0, x1, y0, y1, z0, z1, k, 1); this.caja(x0, x1, y0, y1, -z1, -z0, k, 1); }
    /* cara dividida en celdas: marcos y vidrios sin superponer planos */
    reja(a, b, c, d, us, vs, fn, ref) { const P = (u, v) => [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v); for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const kk = fn(i, j); if (kk) this.q(P(us[i], vs[j]), P(us[i + 1], vs[j]), P(us[i + 1], vs[j + 1]), P(us[i], vs[j + 1]), kk, ref); } }
    /* carrocería: secciones {x, w, b (bajo), t (alto), cr (bombeo)} de atrás hacia adelante */
    casco(st, hi, col) {
      const R = st.map((s) => { const d = s.t - s.b, w = s.w, cr = s.cr == null ? 0.03 : s.cr, m = hi ? [[w * 0.9, s.b], [w, s.b + d * 0.3], [w * 0.985, s.b + d * 0.74], [w * 0.9, s.t], [w * 0.45, s.t + cr], [0, s.t + cr]] : [[w * 0.97, s.b], [w * 0.98, s.b + d * 0.7], [w * 0.9, s.t], [0, s.t + cr]]; return m.map(([z, y]) => [s.x, y, z]); });
      const n = R[0].length; for (let i = 0; i + 1 < st.length; i++) { const ref = [(st[i].x + st[i + 1].x) / 2, (st[i].b + st[i].t) / 2, 0]; for (let k = 0; k + 1 < n; k++) for (const s of [1, -1]) { const m = (p) => [p[0], p[1], p[2] * s]; this.q(m(R[i][k]), m(R[i + 1][k]), m(R[i + 1][k + 1]), m(R[i][k + 1]), col ? col(i, k) : PIN, ref); } }
      for (const e of [0, st.length - 1]) { const r = R[e], ref = [st[e ? e - 1 : 1].x, (st[e].b + st[e].t) / 2, 0]; for (let k = 0; k + 1 < n; k++) this.q(r[k], [r[k][0], r[k][1], -r[k][2]], [r[k + 1][0], r[k + 1][1], -r[k + 1][2]], r[k + 1], col ? col(e ? 98 : 99, k) : PIN, ref); }
    }
    /* cabina: A-B parabrisas, B-C techo, C-D luneta. pil = divisiones de la ventana lateral */
    cabina(o, hi) {
      const { A, B, C: Cc, D, ya, yd, yr, w, wr, pil } = o, ref = [(A + D) / 2, (ya + yr) / 2 - 0.1, 0], g = o.vid || VID, p = o.k || PIN, v = hi ? [0, 0.08, 0.88, 1] : [0, 1], u = hi ? [0, 0.06, 0.94, 1] : [0, 1], f = (i, j) => (!hi || (i === 1 && j === 1) ? g : p);
      this.reja([A, ya, w], [A, ya, -w], [B, yr, -wr], [B, yr, wr], u, v, f, ref); if (o.atras !== 0) this.reja([D, yd, w], [D, yd, -w], [Cc, yr, -wr], [Cc, yr, wr], u, v, f, ref); else this.q([D, yd, w], [D, yd, -w], [Cc, yr, -wr], [Cc, yr, wr], p, ref);
      const us = hi ? pil : o.solo ? [0, 1 - o.solo, 1] : [0, 1]; for (const s of [1, -1]) this.reja([D, yd, w * s], [A, ya, w * s], [B, yr, wr * s], [Cc, yr, wr * s], us, hi ? [0, 0.07, 0.87, 1] : [0, 1], (i, j) => (hi ? (i % 2 === 1 && j === 1 ? g : o.pn && i % 2 === 0 && i > 0 && i < us.length - 2 && j === 1 ? NEG : p) : o.solo && i === 0 ? p : g), ref);
      const c = o.cr == null ? 0.04 : o.cr; for (const s of [1, -1]) this.q([B, yr, wr * s], [Cc, yr, wr * s], [Cc + 0.1, yr + c, 0], [B - 0.1, yr + c, 0], o.techo || p, ref); this.q([B, yr, wr], [B, yr, -wr], [B - 0.1, yr + c, 0], [B - 0.1, yr + c, 0], p, ref); this.q([Cc, yr, wr], [Cc, yr, -wr], [Cc + 0.1, yr + c, 0], [Cc + 0.1, yr + c, 0], p, ref);
    }
    /* caja con bordes achaflanados (buses, furgones, camiones); lado/fr/tr = {us, vs, f} */
    bloque(x0, x1, y0, y1, w, o) {
      const ch = o.ch == null ? 0.14 : o.ch, nz = o.nariz || 0, y = y1 - ch, ref = [(x0 + x1) / 2, (y0 + y1) / 2, 0], k = o.k || PIN, uno = { us: [0, 1], vs: [0, 1], f: () => k }, L = o.lado || uno, Fr = o.fr || uno, Tr = o.tr || uno;
      for (const s of [1, -1]) { this.reja([x0, y0, w * s], [x1, y0, w * s], [x1 - nz, y, w * s], [x0, y, w * s], L.us, L.vs, (i, j) => L.f(i, j, s), ref); this.q([x0, y, w * s], [x1 - nz, y, w * s], [x1 - nz - ch, y1, (w - ch) * s], [x0 + ch, y1, (w - ch) * s], o.techo || k, ref); }
      this.reja([x1, y0, w], [x1, y0, -w], [x1 - nz, y, -w], [x1 - nz, y, w], Fr.us, Fr.vs, Fr.f, ref); this.reja([x0, y0, w], [x0, y0, -w], [x0, y, -w], [x0, y, w], Tr.us, Tr.vs, Tr.f, ref);
      const t = o.techo || k; this.q([x1 - nz, y, w], [x1 - nz, y, -w], [x1 - nz - ch, y1, -(w - ch)], [x1 - nz - ch, y1, w - ch], t, ref); this.q([x0, y, w], [x0, y, -w], [x0 + ch, y1, -(w - ch)], [x0 + ch, y1, w - ch], t, ref); this.q([x0 + ch, y1, w - ch], [x1 - nz - ch, y1, w - ch], [x1 - nz - ch, y1, -(w - ch)], [x0 + ch, y1, -(w - ch)], t, ref);
    }
    rueda(x, w, r, hi, doble) {
      const n = hi ? 12 : 6; for (const s of [1, -1]) {
        const z = (w + 0.012) * s, disc = (R, zz, k, y0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; this.q([x, r, zz], [x + Math.cos(a) * R, Math.max(y0 || 0, r + Math.sin(a) * R), zz], [x + Math.cos((a + b) / 2) * R, Math.max(y0 || 0, r + Math.sin((a + b) / 2) * R), zz], [x + Math.cos(b) * R, Math.max(y0 || 0, r + Math.sin(b) * R), zz], k, [x, r, 0]); } };
        if (hi) disc(r + 0.075, z - 0.006 * s, NEG, r * 0.75); disc(r, z + 0.004 * s, GOMA); if (hi) { disc(r * 0.64, z + 0.014 * s, ARO); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, p = (g, R) => [x + Math.cos(g) * R, r + Math.sin(g) * R, z + 0.02 * s]; this.q(p(a - 0.24, r * 0.3), p(a + 0.24, r * 0.3), p(a + 0.17, r * 0.54), p(a - 0.17, r * 0.54), NEG, [x, r, 0]); } disc(r * 0.16, z + 0.022 * s, NEG); }
        const zi = (w - (doble ? 0.5 : 0.24)) * s; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; if (Math.sin((a + b) / 2) > 0.3) continue; this.q([x + Math.cos(a) * r, r + Math.sin(a) * r, z], [x + Math.cos(b) * r, r + Math.sin(b) * r, z], [x + Math.cos(b) * r, r + Math.sin(b) * r, zi], [x + Math.cos(a) * r, r + Math.sin(a) * r, zi], GOMA, [x, r, (z + zi) / 2]); }
      }
    }
    /* rueda completa: llanta con cinco rayos, neumático con hombro y ancho real; z = cara exterior */
    llanta(x, z0, r, hi, an) {
      const n = hi ? 10 : 6, c = (a, R, z) => [x + Math.cos(a) * R, r + Math.sin(a) * R, z], T2 = 6.28319 / n;
      for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = i * T2 + 0.157, b = a + T2, z = z0 * s, ref = [x, r, 0], ex = (R0, R1, z1, z2, k) => this.q(c(a, R0, z1), c(b, R0, z1), c(b, R1, z2), c(a, R1, z2), k, ref); ex(r, r, z - an * s, z - 0.02 * s, GOMA); if (hi) { ex(r * 0.66, r * 0.98, z, z - 0.015 * s, GOMA); ex(r * 0.2, r * 0.66, z - 0.03 * s, z - 0.004 * s, i % 2 ? ARO : NEG); ex(0, r * 0.2, z - 0.02 * s, z - 0.024 * s, ARO); } else { ex(r * 0.6, r, z, z, GOMA); ex(0, r * 0.6, z, z, ARO); } }
    }
    /* espejos con brazo */
    casco2(x, y, w) { this.par(x - 0.07, x + 0.04, y + 0.03, y + 0.15, w * 0.99, w * 1.14, PIN2); this.par(x - 0.03, x + 0.02, y, y + 0.05, w * 0.88, w * 1.0, NEG); }
    /* normales suaves en las curvas y vivas en las aristas; pint = color fijo para los vehículos sueltos */
    geo(pint, espejo) { /* espejo: puesto de mando a la derecha */
      if (espejo) { const e = (v) => [v[0], v[1], -v[2]]; for (const f of this.t) { f.v = [e(f.v[0]), e(f.v[2]), e(f.v[1])]; f.n = e(f.n); } }
      const M = new Map(), key = (v) => ((v[0] * 200) | 0) + ',' + ((v[1] * 200) | 0) + ',' + ((v[2] * 200 + 4000) | 0); for (const f of this.t) for (const v of f.v) { const k = key(v); let a = M.get(k); if (!a) M.set(k, (a = [])); a.push(f.n); }
      const P = [], N = [], K = [], G = [], c = pint == null ? null : new T.Color(pint); for (const f of this.t) for (const v of f.v) { let x = 0, y = 0, z = 0; for (const m of M.get(key(v))) if (m[0] * f.n[0] + m[1] * f.n[1] + m[2] * f.n[2] > 0.72) { x += m[0]; y += m[1]; z += m[2]; } const l = Math.hypot(x, y, z) || 1; P.push(...v); N.push(x / l, y / l, z / l); const k = f.k, p = c ? k[3] : 0; K.push(k[0] * (1 - p + (c ? c.r * p : 0)), k[1] * (1 - p + (c ? c.g * p : 0)), k[2] * (1 - p + (c ? c.b * p : 0))); G.push(c ? 0 : k[3], k[4]); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setAttribute('acab', new T.Float32BufferAttribute(G, 2)); return g;
    }
  }

  /* ---------- modelos ---------- */
  /* piezas comunes de los autos: faros, calaveras, parrilla, placa, defensas y espejos */
  function frente(m, h, w, yb, yt, hi, o) {
    o = o || {}; const a = yb + (yt - yb) * 0.62, b = yt - 0.03; m.par(h - 0.2, h + 0.004, a + 0.02, b - 0.02, w * 0.5, w * 0.79, FARO); m.par(h - 0.16, h - 0.004, a - 0.06, a + 0.01, w * 0.52, w * 0.78, AMB); m.par(-h - 0.006, -h + 0.16, a, b + 0.02, w * 0.46, w * 0.84, ROJ); if (!hi) return;
    m.caja(h - 0.1, h + 0.012, a - 0.02, b - 0.01, -w * 0.42, w * 0.42, NEG, 1); m.caja(h - 0.1, h + 0.02, a + 0.05, a + 0.08, -w * 0.4, w * 0.4, CROMO, 1); m.caja(h - 0.2, h + 0.03, yb - 0.02, yb + 0.1, -w * 0.74, w * 0.74, NEG, 1); m.caja(-h - 0.03, -h + 0.2, yb - 0.02, yb + 0.12, -w * 0.78, w * 0.78, NEG, 1);
    m.caja(h, h + 0.035, yb + 0.12, yb + 0.23, -0.2, 0.2, PLACA, 1); m.caja(-h - 0.03, -h, a - 0.08, a + 0.05, -0.2, 0.2, PLACA, 1); if (o.espejo) m.par(o.espejo - 0.09, o.espejo + 0.05, o.ye, o.ye + 0.14, w * 0.96, w * 1.12, o.kEsp || PIN2);
  }
  /* juntas de puertas y manijas */
  function puertas(m, w, xs, y0, y1, man) { for (const x of xs) for (const s of [1, -1]) m.q([x - 0.012, y0, (w + 0.006) * s], [x + 0.012, y0, (w + 0.006) * s], [x + 0.012, y1, (w * 0.985 + 0.006) * s], [x - 0.012, y1, (w * 0.985 + 0.006) * s], NEG, [x, y0, 0]); for (const x of man || []) m.par(x, x + 0.16, y1 - 0.05, y1 - 0.015, w * 0.985, w * 0.985 + 0.02, CROMO); }
  const estaciones = (L, w, e) => e.map(([x, k, b, t, cr]) => ({ x: x * L / 2, w: w * k, b, t, cr }));

  /* ---------- autos de calle: una sola carrocería paramétrica ----------
     Costado con pasos de rueda recortados y ruedas metidas debajo, faros y calaveras a ras que doblan la esquina, parrilla, defensas y pilares negros.
     o: L largo, w medio ancho, r radio de rueda, ej [eje delantero, trasero], b despeje, p perfil [[x relativa, ancho, alto, bombeo]…] de atrás hacia adelante,
        cab cabina, bajo = plástico negro abajo, col(i, fila) = otro color por zonas, tr/de = alto de la nariz y la cola */
  function auto(hi, o) {
    const m = new Mod(), h = o.L / 2, w = o.w, R = o.r + 0.065, P = o.p, uso = (X, i) => { let a = 0; while (a < P.length - 2 && P[a + 1][0] * h < X) a++; const A = P[a], B = P[a + 1], t = Math.max(0, Math.min(1, (X / h - A[0]) / (B[0] - A[0] || 1))); return A[i] + (B[i] - A[i]) * t; };
    let X = P.map((q) => [q[0] * h, 0]); if (hi) for (const e of o.ej) { X = X.filter((q) => Math.abs(q[0] - e) > R + 0.03 || Math.abs(Math.abs(q[0]) - h) < 0.01); for (const a of [0, 40, 90, 140, 180]) X.push([e - Math.cos(a / 57.2958) * R, Math.max(0.001, Math.sin(a / 57.2958) * R)]); } X.sort((a, b) => a[0] - b[0]);
    const n = X.length, fr = o.b + 0.14, E = X.map(([x, arco], i) => { const an = uso(x, 1) * w, t = uso(x, 2), cr = uso(x, 3), pu = i === 0 || i === n - 1, b = pu ? fr : Math.min(fr, o.b + 0.3 * Math.max(0, Math.abs(x) - h + 0.4)), ar = arco ? o.r + arco : 0, y = (f, k) => Math.max(b + (t - b) * f, ar ? ar + k : 0); return hi ? [[an * 0.95, y(0, 0)], [an * 0.99, y(0.3, 0.012)], [an, y(0.7, 0.024)], [an * 0.955, t], [an * 0.6, t + cr * 0.8], [0, t + cr]].map(([z, q]) => [x, q, z]) : [[an * 0.96, b], [an, b + (t - b) * 0.3], [an, b + (t - b) * 0.7], [an * 0.955, t], [0, t + cr]].map(([z, q]) => [x, q, z]); });
    const nf = E[0].length, K = (i, k) => { if (o.col) { const c = o.col(E[Math.min(n - 1, i)][0], k); if (c) return c; } return k === 0 && o.bajo ? NEG : PIN; }, lado = (p, s) => [p[0], p[1], p[2] * s];
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k + 1 < nf; k++) for (const s of [1, -1]) { let c = K(i, k); if (k === 1 && i === n - 2) c = FARO; else if (k === 1 && i === 0) c = ROJ; else if (k === 0 && (i === 0 || i === n - 2) && hi) c = NEG; const x = (E[i][0][0] + E[i + 1][0][0]) / 2; m.q(lado(E[i][k], s), lado(E[i + 1][k], s), lado(E[i + 1][k + 1], s), lado(E[i][k + 1], s), c, [x, k > 2 ? o.b : (E[i][k][1] + E[i][k + 1][1]) / 2, 0]); }
    /* frente y cola: tres bandas (defensa, luces con parrilla, borde) */
    for (const [i, sx, luz, u] of [[n - 1, 1, FARO, 0.2], [0, -1, ROJ, 0.24]]) for (let k = 0; k < 3; k++) { const a = E[i][k], b = E[i][k + 1], us = k === 1 ? [0, u, 1 - u, 1] : [0, 1]; m.reja(a, lado(a, -1), lado(b, -1), b, us, [0, 1], (q) => (k === 1 ? (q !== 1 ? luz : sx > 0 ? NEG : K(i, 1)) : k === 0 ? NEG : K(i, k)), [0, a[1], 0]); }
    { const a = E[n - 1], c = E[0]; for (const [q] of [[a], [c]]) for (let k = 3; k + 1 < nf; k++) m.q(q[k], lado(q[k], -1), lado(q[k + 1], -1), q[k + 1], K(0, 3), [0, q[k][1], 0]); }
    if (hi) { const a = E[n - 1], c = E[0], ym = (a[1][1] + a[2][1]) / 2; m.caja(h, h + 0.012, ym - 0.012, ym + 0.012, -w * 0.46, w * 0.46, CROMO, 1); m.caja(h, h + 0.02, a[0][1] + 0.02, a[0][1] + 0.12, -0.2, 0.2, PLACA, 1); const y2 = (c[1][1] + c[2][1]) / 2; m.caja(-h - 0.015, -h, y2 - 0.055, y2 + 0.055, -0.2, 0.2, PLACA, 1);
      /* fondo negro de los pasos de rueda y panza */ const zi = w - 0.27, yt = o.r * 2 + 0.09; for (const e of o.ej) for (const s of [1, -1]) { m.q([e - R, 0.16, zi * s], [e + R, 0.16, zi * s], [e + R, yt, zi * s], [e - R, yt, zi * s], NEG, [e, 0.4, 0]); for (const [a0, a1] of [[0, 40], [40, 90], [90, 140], [140, 180]]) { const p = (g, z) => [e - Math.cos(g / 57.2958) * R, o.r + Math.sin(g / 57.2958) * R, z * s]; m.q(p(a0, zi), p(a1, zi), p(a1, w * 0.95), p(a0, w * 0.95), NEG, [e, o.r + 3, w * s]); } } }
    for (const e of o.ej) m.llanta(e, w - 0.035, o.r, hi, o.an || 0.2);
    m.cabina({ ...o.cab, w: w * 0.915, pn: 1 }, hi); if (hi && o.jun) { const y1 = o.b + 0.16, z = (y) => w + 0.004; for (const x of o.jun) { const t = uso(x, 2), ym = o.b + (t - o.b) * 0.7; for (const s of [1, -1]) { m.q([x - 0.009, y1, z() * 0.985 * s], [x + 0.009, y1, z() * 0.985 * s], [x + 0.009, ym, z() * s], [x - 0.009, ym, z() * s], NEG, [x, y1, 0]); m.q([x - 0.009, ym, z() * s], [x + 0.009, ym, z() * s], [x + 0.009, t, z() * 0.957 * s], [x - 0.009, t, z() * 0.957 * s], NEG, [x, y1, 0]); } } for (const x of o.man || []) { const y = o.b + (uso(x, 2) - o.b) * 0.74; m.par(x, x + 0.17, y - 0.02, y + 0.018, w * 0.99, w + 0.018, o.kMan || PIN2); } }
    if (hi) { const x = o.cab.A - 0.28, y = o.cab.ya + 0.02; m.casco2(x, y, w); } return m;
  }
  const VEN = [0, 0.09, 0.49, 0.53, 0.91, 1];
  function sedan(hi, o) {
    o = o || {}; return auto(hi, { L: 4.6, w: 0.92, r: 0.33, ej: [1.4, -1.36], b: 0.2, p: [[-1, 0.86, 0.86, 0.02], [-0.95, 0.95, 0.95, 0.02], [-0.62, 1, 0.98, 0.03], [0, 1, 0.94, 0.03], [0.4, 1, 0.92, 0.05], [0.78, 0.99, 0.86, 0.06], [0.93, 0.95, 0.79, 0.05], [1, 0.84, 0.71, 0.02]], cab: { A: 1.02, B: 0.24, C: -0.92, D: -1.66, ya: 0.925, yd: 0.98, yr: 1.44, wr: 0.71, pil: VEN, k: o.kCab, techo: o.techo }, jun: [0.86, -0.12, -0.96], man: [-0.02, -0.88], col: o.col });
  }
  function compacto(hi) {
    return auto(hi, { L: 3.95, w: 0.88, r: 0.32, ej: [1.24, -1.26], b: 0.2, p: [[-1, 0.9, 0.92, 0.02], [-0.95, 0.97, 0.98, 0.02], [-0.5, 1, 0.98, 0.03], [0, 1, 0.95, 0.03], [0.5, 1, 0.94, 0.05], [0.8, 0.98, 0.88, 0.06], [0.94, 0.94, 0.81, 0.05], [1, 0.84, 0.73, 0.02]], cab: { A: 1.12, B: 0.4, C: -1.42, D: -1.86, ya: 0.945, yd: 0.98, yr: 1.5, wr: 0.71, pil: [0, 0.16, 0.5, 0.54, 0.91, 1] }, jun: [0.9, -0.14, -0.86], man: [-0.04, -0.8] });
  }
  function suv(hi) {
    const m = auto(hi, { L: 4.75, w: 0.97, r: 0.38, ej: [1.46, -1.42], b: 0.27, bajo: 1, an: 0.23, p: [[-1, 0.92, 1.0, 0.02], [-0.95, 0.98, 1.07, 0.02], [-0.5, 1, 1.09, 0.03], [0, 1, 1.07, 0.03], [0.46, 1, 1.05, 0.05], [0.8, 0.99, 1.03, 0.06], [0.94, 0.96, 0.97, 0.04], [1, 0.88, 0.89, 0.02]], cab: { A: 1.2, B: 0.5, C: -1.86, D: -2.24, ya: 1.05, yd: 1.08, yr: 1.7, wr: 0.76, pil: [0, 0.05, 0.27, 0.3, 0.58, 0.615, 0.92, 1] }, jun: [0.94, -0.1, -1.02], man: [0, -0.94] }); if (hi) m.par(-1.7, 0.3, 1.74, 1.785, 0.6, 0.64, NEG); return m;
  }
  function pickup(hi) {
    const m = auto(hi, { L: 5.4, w: 0.99, r: 0.4, ej: [1.68, -1.6], b: 0.33, bajo: 1, an: 0.25, p: [[-1, 0.94, 1.02, 0], [-0.97, 0.99, 1.1, 0], [-0.3, 1, 1.1, 0], [0.1, 1, 1.1, 0.02], [0.44, 1, 1.1, 0.05], [0.84, 0.99, 1.08, 0.05], [0.96, 0.97, 1.04, 0.03], [1, 0.92, 0.98, 0.02]], cab: { A: 1.26, B: 0.56, C: -0.76, D: -0.94, ya: 1.1, yd: 1.09, yr: 1.8, wr: 0.76, pil: [0, 0.06, 0.44, 0.48, 0.92, 1] }, jun: [0.98, 0.02, -0.88], man: [0.1, -0.78] });
    m.caja(-2.54, -1.04, 1.1, 1.112, -0.76, 0.76, NEG, 1); if (hi) { m.par(-2.62, -0.98, 1.09, 1.17, 0.79, 0.9, PIN2); m.caja(-2.66, -2.56, 1.09, 1.17, -0.9, 0.9, PIN2, 1); m.par(-1.14, -1.06, 1.1, 1.78, 0.66, 0.72, NEG); m.caja(-1.14, -1.06, 1.7, 1.78, -0.7, 0.7, NEG, 1); } return m;
  }
  function deportivo(hi) {
    const m = auto(hi, { L: 4.35, w: 0.95, r: 0.34, ej: [1.32, -1.28], b: 0.15, an: 0.24, p: [[-1, 0.86, 0.8, 0.02], [-0.94, 0.97, 0.9, 0.02], [-0.6, 1.02, 0.92, 0.03], [-0.1, 0.97, 0.85, 0.03], [0.35, 0.99, 0.81, 0.05], [0.64, 1, 0.78, 0.04], [0.92, 0.93, 0.62, 0.05], [1, 0.8, 0.52, 0.02]], cab: { A: 0.94, B: 0, C: -0.58, D: -1.74, ya: 0.83, yd: 0.91, yr: 1.23, wr: 0.62, pil: [0, 0.32, 0.92, 1] }, jun: [0.66, -0.5], man: [-0.42] }); if (hi) { m.caja(-2.1, -1.92, 1.0, 1.03, -0.76, 0.76, NEG, 1); m.par(-2.04, -1.98, 0.9, 1.0, 0.5, 0.54, NEG); } return m;
  }
  function furgon(hi, o) { /* furgoneta de reparto; con otros colores, la ambulancia */
    o = o || {}; const L = o.L || 5.4, h = L / 2, w = 1.02, H = o.H || 2.2, m = new Mod(), k = o.k || PIN, a = h - 1.0; m.casco([{ x: h - 1.15, w, b: 0.34, t: 1.14, cr: 0.03 }, { x: h - 0.4, w, b: 0.34, t: 1.08, cr: 0.05 }, { x: h - 0.08, w: w * 0.95, b: 0.36, t: 0.98, cr: 0.03 }, { x: h, w: w * 0.86, b: 0.44, t: 0.86 }], hi, () => k);
    m.bloque(-h, a, 0.34, H, w, { k, techo: o.techo, ch: 0.16, nariz: 0.62, lado: o.lado || { us: hi ? [0, 0.66, 0.7, 0.93, 1] : [0, 0.7, 1], vs: [0, 0.46, 0.92, 1], f: (i, j) => (j === 1 && i === (hi ? 2 : 1) ? VID : k) }, fr: { us: [0, 0.05, 0.95, 1], vs: [0, 0.46, 0.94, 1], f: (i, j) => (i === 1 && j === 1 ? VID : k) }, tr: { us: [0, 0.08, 0.46, 0.54, 0.92, 1], vs: [0, 0.55, 0.9, 1], f: (i, j) => (i % 2 && j === 1 ? VID : k) } });
    m.rueda(h - 1.05, w, 0.37, hi); m.rueda(-h + 1.1, w, 0.37, hi); frente(m, h, w, 0.4, 0.96, hi, { espejo: h - 1.25, ye: 1.2, kEsp: NEG }); if (hi) puertas(m, w, [h - 1.25, h - 2.15], 0.42, 1.15, [h - 2.05]); return m;
  }
  function avioneta(hi, o) { /* avioneta de ala alta y hélice, 10,5 m; eje +X = morro. Solo se coloca (aeródromos), no circula */
    o = o || {}; const h = 5.25, m = new Mod(), k = o.k || PIN, w = 0.9;
    m.casco([{ x: -h, w: 0.1, b: 1.95, t: 2.25, cr: 0.02 }, { x: -h + 1.6, w: 0.34, b: 1.55, t: 2.55, cr: 0.04 }, { x: -1.6, w: 0.8, b: 1.0, t: 3.0, cr: 0.05 }, { x: 1.6, w, b: 0.95, t: 3.05, cr: 0.05 }, { x: 3.7, w: 0.72, b: 1.0, t: 2.75, cr: 0.04 }, { x: h - 0.25, w: 0.5, b: 1.2, t: 2.35, cr: 0.03 }, { x: h, w: 0.3, b: 1.4, t: 2.1 }], hi, () => k);
    m.par(-1.7, 2.8, 2.0, 2.62, w * 0.78, w * 0.86, VID); m.par(2.8, 3.6, 2.2, 2.62, 0.6, 0.66, VID); /* ventanillas y parabrisas */
    m.caja(-0.9, 1.5, 3.05, 3.2, -8.0, 8.0, BLA); m.caja(-0.9, 1.5, 3.05, 3.26, -8.0, -7.2, k); m.caja(-0.9, 1.5, 3.05, 3.26, 7.2, 8.0, k); /* ala con puntas de color */
    m.caja(-h + 0.2, -h + 1.4, 2.3, 4.6, -0.09, 0.09, k); m.caja(-h + 0.1, -h + 1.1, 2.35, 2.5, -2.6, 2.6, BLA); /* deriva y estabilizador */
    m.par(0.2, 0.35, 1.4, 3.05, 1.5, 1.58, BLA); m.par(0.1, 0.9, 0.5, 0.62, 1.4, 1.9, NEG); /* montantes y patas */
    m.rueda(0.7, 1.75, 0.36, hi); m.rueda(3.3, 0.3, 0.3, hi); /* tren principal y de morro */
    m.caja(h - 0.05, h + 0.12, 0.7, 3.6, -0.14, 0.14, NEG, 1); m.caja(h - 0.05, h + 0.12, 2.0, 2.2, -1.5, 1.5, NEG, 1); m.caja(h - 0.4, h + 0.04, 1.95, 2.45, -0.3, 0.3, PIN2); /* hélice y buje */
    return m;
  }
  const ventanas = (n, a, b, k, kv, franja) => ({ us: [0, ...Array.from({ length: n * 2 }, (_, i) => a + (b - a) * ((i >> 1) + (i & 1 ? 0.92 : 0)) / n), 1], vs: [0, 0.3, 0.38, 0.47, 0.86, 1], f: (i, j) => (j === 3 && i % 2 === 1 ? kv : j === 1 ? franja || k : k) });
  function autobus(hi, o) {
    o = o || {}; const L = o.L || 11, w = o.w || 1.27, H = o.H || 3.05, h = L / 2, k = o.k || PIN, m = new Mod(), fr = o.franja || PIN2; m.bloque(-h, h, 0.34, H, w, { k, ch: 0.2, nariz: 0.12, techo: o.techo || BLA, lado: hi ? ventanas(o.n || 7, 0.04, 0.95, k, VIDC, fr) : { us: [0, 0.04, 0.95, 1], vs: [0, 0.47, 0.86, 1], f: (i, j) => (i === 1 && j === 1 ? VIDC : k) }, fr: { us: o.cab && hi ? [0, 0.05, 0.48, 0.52, 0.95, 1] : [0, 0.05, 0.95, 1], vs: [0, 0.36, 0.84, 0.97, 1], f: (i, j) => (o.cab && hi ? (j === 1 && (i === 1 || i === 3) ? null : j === 1 && i === 2 ? NEG : j === 2 && i >= 1 && i <= 3 ? NEG : k) : i === 1 && j === 1 ? VID : i === 1 && j === 2 ? NEG : k) }, tr: { us: o.cab && hi ? [0, 0.05, 0.48, 0.52, 0.95, 1] : [0, 0.12, 0.88, 1], vs: [0, 0.5, 0.82, 1], f: (i, j) => (o.cab && hi ? (j === 1 && (i === 1 || i === 3) ? null : j === 1 && i === 2 ? NEG : k) : i === 1 && j === 1 ? VID : k) } });
    m.rueda(o.re ? o.re[0] : h - 2.3, w, 0.46, hi); m.rueda(o.re ? o.re[1] : -h + 2.7, w, 0.46, hi, 1); m.par(h - 0.1, h + 0.02, 0.62, 0.84, w * 0.62, w * 0.9, FARO); m.par(-h - 0.02, -h + 0.1, 0.7, 1.0, w * 0.72, w * 0.92, ROJ);
    if (hi) { m.caja(-h * 0.55, -h * 0.1, H - 0.02, H + 0.22, -0.75, 0.75, BLA, 1); m.caja(h * 0.2, h * 0.38, H - 0.02, H + 0.14, -0.5, 0.5, BLA, 1); m.par(h - 0.1, h + 0.16, 1.75, 2.15, w + 0.02, w + 0.16, NEG); m.caja(h - 0.1, h + 0.04, 0.34, 0.5, -w * 0.9, w * 0.9, NEG, 1); if (!o.esc) for (const x of [h - 1.15, 0.1]) { const r = [x, 1, 0]; m.reja([x - 0.5, 0.4, w + 0.012], [x + 0.5, 0.4, w + 0.012], [x + 0.5, 2.5, w + 0.012], [x - 0.5, 2.5, w + 0.012], [0, 0.06, 0.47, 0.53, 0.94, 1], [0, 0.05, 0.95, 1], (i, j) => (i % 2 && j === 1 ? VIDC : NEG), r); } }
    return m;
  }
  function escolar(hi) { /* autobús escolar con cofre */
    const A = C(0xe8a312, 0.4), m = autobus(hi, { L: 7.4, H: 2.85, w: 1.16, n: 6, k: A, techo: C(0xf2ece0, 0.2), franja: NEG, esc: 1, re: [3.55, -1.9] }), n = new Mod(); n.t = m.t.map((f) => ({ ...f, v: f.v.map((v) => [v[0] - 0.5, v[1], v[2]]) })); n.casco([{ x: 3.1, w: 1.0, b: 0.4, t: 1.42, cr: 0.03 }, { x: 3.9, w: 0.95, b: 0.4, t: 1.32, cr: 0.04 }, { x: 4.12, w: 0.86, b: 0.44, t: 1.18 }], hi, () => A); n.caja(4.05, 4.15, 0.6, 1.0, -0.42, 0.42, NEG, 1); n.par(4.04, 4.15, 0.8, 1.0, 0.52, 0.8, FARO); n.caja(4.0, 4.22, 0.36, 0.52, -0.98, 0.98, NEG, 1); if (hi) { n.par(2.7, 2.84, 2.6, 2.78, 0.6, 0.8, ROJ); n.par(-4.24, -4.18, 2.45, 2.65, 0.6, 0.85, ROJ); } return n;
  }
  function camion(hi, o) { /* cabina adelantada + caja: reparto, basura, bomberos */
    o = o || {}; const L = o.L || 7.2, h = L / 2, w = o.w || 1.15, k = o.k || PIN, hc = o.hc || 2.45, lc = o.lc || 1.75, m = new Mod();
    m.bloque(h - lc, h, 0.48, hc, w, { k, ch: 0.16, nariz: 0.2, lado: { us: [0, 0.18, 0.8, 1], vs: [0, 0.5, 0.88, 1], f: (i, j) => (i === 1 && j === 1 ? VID : k) }, fr: { us: [0, 0.05, 0.95, 1], vs: [0, 0.22, 0.3, 0.5, 0.92, 1], f: (i, j) => (i === 1 && j === 3 ? VID : i === 1 && j === 1 ? NEG : k) } });
    m.caja(-h + 0.1, h - 0.4, 0.42, 0.66, -w * 0.72, w * 0.72, NEG, 1); m.rueda(h - 1.0, w, 0.46, hi); m.rueda(-h + (o.eje || 1.5), w, 0.46, hi, 1); m.par(h - 0.1, h + 0.02, 0.72, 0.92, w * 0.6, w * 0.88, FARO); m.par(-h - 0.02, -h + 0.08, 0.62, 0.8, w * 0.66, w * 0.92, ROJ); m.caja(h - 0.12, h + 0.06, 0.42, 0.62, -w * 0.96, w * 0.96, o.def || NEG, 1); if (hi) m.par(h - 0.32, h - 0.12, 1.5, 2.0, w + 0.03, w + 0.18, NEG);
    if (o.caja) o.caja(m, h, w, h - lc - 0.08); else m.bloque(-h, h - lc - 0.1, 0.66, 2.95, w + 0.05, { k: BLA, ch: 0.05, lado: hi ? { us: [0, 0.03, 0.97, 1], vs: [0, 0.05, 0.3, 0.42, 0.95, 1], f: (i, j) => (i !== 1 || j === 0 || j === 4 ? CROMO : j === 2 ? PIN : BLA) } : { us: [0, 1], vs: [0, 0.3, 0.42, 1], f: (i, j) => (j === 1 ? PIN : BLA) }, tr: { us: [0, 0.49, 0.51, 1], vs: [0, 1], f: (i) => (i === 1 ? NEG : BLA) } });
    return m;
  }
  function basura(hi) {
    const V = C(0x2f7d46, 0.3), V2 = C(0x28693b, 0.2); return camion(hi, { L: 7.6, k: BLA, eje: 1.9, caja(m, h, w, x1) { m.bloque(-h + 1.2, x1, 0.66, 2.9, w + 0.04, { k: V, ch: 0.28, lado: hi ? { us: [0, 0.04, 0.24, 0.28, 0.48, 0.52, 0.72, 0.76, 0.96, 1], vs: [0, 1], f: (i) => (i % 2 ? V : V2) } : null }); const z = w + 0.02, r = [-h + 0.6, 1.6, 0]; for (const s of [1, -1]) m.q([-h + 1.2, 0.6, z * s], [-h + 1.2, 2.75, z * s], [-h + 0.5, 2.6, z * s], [-h, 0.9, z * s], V2, r); m.q([-h + 1.2, 2.75, z], [-h + 1.2, 2.75, -z], [-h + 0.5, 2.6, -z], [-h + 0.5, 2.6, z], V, r); m.q([-h + 0.5, 2.6, z], [-h + 0.5, 2.6, -z], [-h, 0.9, -z], [-h, 0.9, z], NEG, r); m.caja(-h - 0.02, -h + 0.5, 0.62, 0.9, -z, z, C(0xf0b020, 0.2), 1); } });
  }
  function bomberos(hi) {
    const R = C(0xc4201a, 0.5), R2 = C(0x9c1814, 0.35), AL = C(0xc8ccd0, 0.6); return camion(hi, { L: 8.2, lc: 2.5, k: R, hc: 2.6, eje: 1.9, def: BLA, caja(m, h, w, x1) {
      m.bloque(-h, x1, 0.6, 2.5, w + 0.04, { k: R, ch: 0.08, lado: { us: hi ? [0, 0.04, 0.3, 0.34, 0.62, 0.66, 0.95, 1] : [0, 0.04, 0.95, 1], vs: [0, 0.12, 0.22, 0.32, 0.84, 1], f: (i, j) => (j === 1 ? BLA : j === 3 && i % 2 ? AL : R) }, tr: { us: [0, 0.2, 0.8, 1], vs: [0, 0.3, 0.8, 1], f: (i, j) => (i === 1 && j === 1 ? AL : i === 1 ? R2 : BLA) } });
      /* escalera sobre el techo */ m.par(-h - 0.1, h - 1.2, 2.72, 2.84, 0.3, 0.38, AL); if (hi) for (let x = -h + 0.1; x < h - 1.2; x += 0.55) m.caja(x, x + 0.06, 2.74, 2.8, -0.34, 0.34, AL, 1); m.caja(-h + 0.3, -h + 0.7, 2.44, 2.74, -0.5, 0.5, NEG, 1); } });
  }
  function chasis(hi) { /* camión con la caja vacía (solo bastidor): obras le monta encima volquete, tambor o plataforma */
    return camion(hi, { L: 7.2, eje: 1.5, caja(m, h, w, x1) { m.caja(-h, x1, 0.66, 1.15, -w * 0.95, w * 0.95, NEG, 1); } });
  }
  function patrulla(hi) {
    const A = C(0x1d3a78, 0.55), m = sedan(hi, { col: (x, k) => (x > -0.98 && x < 0.86 && k < 3 ? A : BLA), kCab: BLA }); m.caja(-0.38, -0.12, 1.45, 1.5, -0.6, 0.6, NEG, 1); m.caja(-0.38, -0.12, 1.5, 1.61, 0.1, 0.6, C(0x2a50d0, 0.6), 1); m.caja(-0.38, -0.12, 1.5, 1.61, -0.6, -0.1, C(0xc82020, 0.6), 1); if (hi) m.par(-0.85, 0.75, 0.56, 0.64, 0.915, 0.93, C(0xf0c840, 0.2)); return m;
  }
  function ambulancia(hi) {
    const R = C(0xd0281e, 0.4), m = furgon(hi, { L: 5.9, H: 2.5, k: BLA, lado: { us: hi ? [0, 0.68, 0.72, 0.93, 1] : [0, 0.72, 1], vs: [0, 0.26, 0.38, 0.5, 0.88, 1], f: (i, j) => (j === 1 ? R : j === 3 && i === (hi ? 2 : 1) ? VID : BLA) } }); m.caja(0.7, 0.95, 2.5, 2.66, -0.75, 0.75, R, 1); m.caja(-2.8, -2.6, 2.5, 2.64, -0.7, 0.7, R, 1);
    for (const s of [1, -1]) { const z = 1.035 * s; for (const [a, b, c, d] of [[-1.55, -0.65, 1.66, 1.9], [-1.22, -0.98, 1.33, 2.23]]) m.q([a, c, z], [b, c, z], [b, d, z], [a, d, z], R, [0, 1.7, 0]); } return m;
  }
  function funebre(hi) { /* carro fúnebre: furgón bajo y negro con ventanas largas y techo de vinilo */
    const N = C(0x17181b, 0.75), m = furgon(hi, { L: 5.7, H: 1.78, k: N, techo: C(0x26282c, 0.3), lado: { us: hi ? [0, 0.06, 0.36, 0.42, 0.68, 0.72, 0.93, 1] : [0, 0.06, 0.68, 0.72, 1], vs: [0, 0.5, 0.9, 1], f: (i, j) => (j === 1 && i % 2 === 1 ? VID : N) } }); for (const s of [-1, 1]) m.caja(-2.6, 0.9, 1.78, 1.84, s * 0.8 - 0.04, s * 0.8 + 0.04, CROMO, 1); return m;
  }
  function taxi(hi) { const m = sedan(hi); m.caja(-0.42, -0.18, 1.45, 1.6, -0.32, 0.32, BLA, 1); if (hi) for (let i = 0; i < 10; i++) m.par(-0.95 + i * 0.18, -0.86 + i * 0.18, i % 2 ? 0.62 : 0.7, i % 2 ? 0.7 : 0.78, 0.914, 0.928, NEG); return m; }
  /* puesto de conductor visible tras el parabrisas: habitáculo con paredes interiores, consola, asiento y conductor.
     s = +1 (extremo delantero) o -1 (trasero); xf = posición del frente; todo se espeja con s. */
  function puesto(m, s, xf, w, o) {
    const X = (a) => s * (xf - a), yp = o.yp, yt = o.yt, d = o.d, wi = w - 0.07, PAR = C(0xd6d8d9, 0.1), SUE = C(0x4a4d50, 0.05), CON = C(0x2b2f34, 0.15), PAN = C(0x4d6378, 0.4), PAN2 = C(0x9fd8f2, 0.8), ASI = C(0x3c5a78, 0.1), UNI = o.uni || C(0x20355c, 0.1), PIEL = C(0xd9a47c, 0.1), GOR = C(0x141c30, 0.1), MET = C(0x9aa0a5, 0.5);
    const fuera = [X(d / 2), yp - 5, 0]; /* cajas con las caras hacia dentro: el punto de referencia queda fuera de la caja */
    const interior = (x0, x1, y0, y1, z0, z1, k) => { const r = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], P = (a, b, c) => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0]; const f = [[P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1)], [P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)], [P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)], [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)]]; for (const g of f) m.q(...g, k, [r[0] + (g === f[0] ? -50 : g === f[1] ? 50 : 0), r[1] + (g === f[4] ? -50 : g === f[5] ? 50 : 0), r[2] + (g === f[2] ? -50 : g === f[3] ? 50 : 0)]); };
    /* paredes: cada cara mira al interior (la referencia queda del lado opuesto) */
    const x0 = X(0.03), x1 = X(d);
    m.q([x0, yp, wi], [x1, yp, wi], [x1, yt, wi], [x0, yt, wi], PAR, [x0, (yp + yt) / 2, 50]); m.q([x0, yp, -wi], [x1, yp, -wi], [x1, yt, -wi], [x0, yt, -wi], PAR, [x0, (yp + yt) / 2, -50]);
    m.q([x0, yp, wi], [x1, yp, wi], [x1, yp, -wi], [x0, yp, -wi], SUE, [x0, -50, 0]); m.q([x0, yt, wi], [x1, yt, wi], [x1, yt, -wi], [x0, yt, -wi], PAR, [x0, 50, 0]);
    m.q([x1, yp, wi], [x1, yt, wi], [x1, yt, -wi], [x1, yp, -wi], PAR, [x1 + s * -50, (yp + yt) / 2, 0]); /* tabique del fondo, con puerta de paso */
    m.q([x1 + s * 0.01, yp, 0.2], [x1 + s * 0.01, yt - 0.35, 0.2], [x1 + s * 0.01, yt - 0.35, wi - 0.12], [x1 + s * 0.01, yp, wi - 0.12], C(0x8a9096, 0.2), [x1 - s * 50, yt / 2, 0]);
    /* consola de mando bajo el parabrisas */
    m.caja(X(0.12), X(0.95), yp, yp + 0.42, -wi, wi, CON, 1); m.caja(X(0.2), X(0.8), yp + 0.42, yp + 0.5, -wi * 0.96, wi * 0.96, PAN, 1);
    m.caja(X(0.42), X(0.68), yp + 0.5, yp + 0.68, -0.58, -0.18, CON, 1); m.caja(X(0.5), X(0.66), yp + 0.62, yp + 0.7, -0.5, -0.26, PAN2, 1); m.caja(X(0.45), X(0.62), yp + 0.5, yp + 0.62, 0.15, 0.55, PAN2, 1);
    m.caja(X(0.8), X(0.88), yp + 0.5, yp + 0.74, -0.04, 0.0, MET, 1); m.caja(X(0.42), X(0.5), yp + 0.5, yp + 0.8, -0.2, -0.16, MET, 1);
    /* asiento y conductor (a la izquierda del eje) */
    const zc = -0.38, xa = d * 0.62; m.caja(X(xa - 0.34), X(xa + 0.14), yp, yp + 0.34, zc - 0.3, zc + 0.3, ASI, 1); m.caja(X(xa + 0.1), X(xa + 0.2), yp + 0.3, yp + 1.15, zc - 0.28, zc + 0.28, ASI, 1);
    m.caja(X(xa - 0.2), X(xa + 0.1), yp + 0.34, yp + 1.0, zc - 0.25, zc + 0.25, UNI, 1); m.caja(X(xa - 0.22), X(xa + 0.08), yp + 1.0, yp + 1.28, zc - 0.13, zc + 0.13, PIEL, 1); m.caja(X(xa - 0.25), X(xa + 0.11), yp + 1.26, yp + 1.37, zc - 0.15, zc + 0.15, GOR, 1);
    m.caja(X(xa - 0.2), X(xa - 0.62), yp + 0.66, yp + 0.82, zc - 0.25, zc - 0.17, UNI, 1); m.caja(X(xa - 0.2), X(xa - 0.62), yp + 0.66, yp + 0.82, zc + 0.17, zc + 0.25, UNI, 1); m.caja(X(xa - 0.2), X(xa - 0.4), yp + 0.34, yp + 0.62, zc - 0.22, zc - 0.05, UNI, 1); m.caja(X(xa - 0.2), X(xa - 0.4), yp + 0.34, yp + 0.62, zc + 0.05, zc + 0.22, UNI, 1);
    /* exterior: marco del parabrisas, visera y luz de cabina */
    if (o.marco === 0) return;
    const F = (a, b, c, e, f, g) => m.caja(s * (xf + a), s * (xf + b), c, e, f, g, NEG, 1);
    F(0.0, 0.09, o.yh1 - 0.07, o.yh1, -w * 0.9, w * 0.9, 1); F(0.0, 0.09, o.yh2, o.yh2 + 0.07, -w * 0.9, w * 0.9, 1); F(0.0, 0.08, o.yh1, o.yh2, -0.025, 0.025, 1); F(0.0, 0.08, o.yh1, o.yh2, -w * 0.9 - 0.04, -w * 0.9 + 0.04, 1); F(0.0, 0.08, o.yh1, o.yh2, w * 0.9 - 0.04, w * 0.9 + 0.04, 1);
    F(0.0, 0.28, o.yh2 + 0.08, o.yh2 + 0.16, -w * 0.88, w * 0.88, 1);
    /* limpiaparabrisas */ for (const z of [-0.5, 0.5]) F(0.04, 0.08, o.yh1 + 0.02, o.yh1 + 0.5, z - 0.02, z + 0.02, 1);
  }
  function tranvia(hi) { /* tranvía articulado de piso bajo: dos fuelles, pantógrafo y faldones */
    const m = autobus(hi, { L: 26, w: 1.05, H: 3.3, n: 13, esc: 1, re: [8, -8], cab: 1 }); if (hi) for (const s of [1, -1]) puesto(m, s, 13, 1.05, { yp: 0.95, yt: 2.9, d: 2.2, yh1: 1.33, yh2: 2.66, uni: C(0x234a2a, 0.1) }); for (const x of [-4.4, 4.4]) m.caja(x - 0.35, x + 0.35, 0.5, 3.1, -1.06, 1.06, NEG, 1); m.caja(-0.9, 0.9, 3.28, 3.34, -0.5, 0.5, NEG, 1); m.caja(-12.6, 12.6, 0.2, 0.95, -1.075, 1.075, NEG, 1); m.caja(-12.8, 12.8, 0.9, 1.0, -1.08, 1.08, C(0xdddddd, 0.4), 1);
    if (hi) { m.caja(-0.05, 0.05, 3.34, 3.75, -0.04, 0.04, NEG, 1); m.caja(-0.5, 0.5, 3.72, 3.78, -0.5, 0.5, NEG, 1); m.caja(-12, 12, 0.34, 0.6, -1.0, 1.0, NEG, 1); } return m;
  }
  function locomotora(hi) { /* locomotora eléctrica con cabina en ambos extremos: franja amarilla, faros, radiadores y pantógrafo */
    const L = 20, h = L / 2, w = 1.5, k = PIN, m = new Mod();
    m.bloque(-h, h, 0.55, 3.9, w, { k, ch: 0.3, nariz: 0.5, techo: BLA, lado: { us: [0, 0.07, 0.2, 0.28, 0.72, 0.8, 0.93, 1], vs: [0, 0.4, 0.62, 0.86, 1], f: (i, j) => ((i === 2 || i === 4) && j === 2 ? VIDC : (i === 3 && j === 1 ? BLA : k)) }, fr: { us: hi ? [0, 0.06, 0.48, 0.52, 0.94, 1] : [0, 0.06, 0.94, 1], vs: [0, 0.38, 0.78, 0.97, 1], f: (i, j) => (hi ? (j === 1 && (i === 1 || i === 3) ? null : j === 1 && i === 2 ? NEG : j === 2 && i >= 1 && i <= 3 ? NEG : k) : i === 1 && j === 2 ? VID : i === 1 && j === 1 ? NEG : k) }, tr: { us: hi ? [0, 0.06, 0.48, 0.52, 0.94, 1] : [0, 0.06, 0.94, 1], vs: [0, 0.38, 0.78, 0.97, 1], f: (i, j) => (hi ? (j === 1 && (i === 1 || i === 3) ? null : j === 1 && i === 2 ? NEG : j === 2 && i >= 1 && i <= 3 ? NEG : k) : i === 1 && j === 2 ? VID : i === 1 && j === 1 ? NEG : k) } });
    if (hi) for (const s of [1, -1]) puesto(m, s, h - 0.22, w, { yp: 1.2, yt: 3.45, d: 2.6, yh1: 1.71, yh2: 2.93, marco: 0, uni: C(0x8a2a1c, 0.1) });
    m.caja(-h - 0.02, -h + 0.5, 0.55, 1.2, -w * 0.97, w * 0.97, C(0xf2c230, 0.5), 1); m.caja(h - 0.5, h + 0.02, 0.55, 1.2, -w * 0.97, w * 0.97, C(0xf2c230, 0.5), 1);
    m.caja(-h + 0.2, h - 0.2, 0.15, 0.95, -1.53, 1.53, NEG, 1); m.par(h - 0.1, h + 0.04, 0.9, 1.2, w * 0.5, w * 0.85, FARO); m.par(-h - 0.04, -h + 0.1, 0.9, 1.2, w * 0.5, w * 0.85, FARO);
    m.caja(-3.5, 3.5, 3.88, 4.2, -0.9, 0.9, BLA, 1); m.caja(-6.5, -4, 3.88, 4.1, -0.7, 0.7, NEG, 1); m.caja(4, 6.5, 3.88, 4.1, -0.7, 0.7, NEG, 1);
    if (hi) { m.caja(-0.05, 0.05, 4.2, 4.8, -0.05, 0.05, NEG, 1); m.caja(-0.9, 0.9, 4.75, 4.82, -0.7, 0.7, NEG, 1); for (let x = -8.5; x < 8.6; x += 1.2) m.caja(x, x + 0.5, 3.0, 3.8, -1.51, 1.51, NEG, 1); } return m;
  }
  function vagon(hi) { /* coche de tren: faldones sobre las ruedas, pantógrafo y aire acondicionado en el techo */
    const m = autobus(hi, { L: 26, w: 1.5, H: 3.7, n: 14, esc: 1, re: [8.5, -8.5] }); m.caja(-6, 6, 3.66, 3.95, -0.8, 0.8, BLA, 1); m.caja(-12.8, 12.8, 0.15, 0.95, -1.53, 1.53, NEG, 1); m.caja(-12.9, 12.9, 0.95, 1.05, -1.54, 1.54, C(0xdddddd, 0.4), 1); m.caja(-9, -5, 3.66, 3.9, -0.6, 0.6, BLA, 1); m.caja(5, 9, 3.66, 3.9, -0.6, 0.6, BLA, 1); if (hi) { m.caja(-0.05, 0.05, 3.95, 4.5, -0.05, 0.05, NEG, 1); m.caja(-0.8, 0.8, 4.45, 4.52, -0.6, 0.6, NEG, 1); } return m; }

  /* vagones de carga: plataforma con dos contenedores y furgón cerrado (la pintura de la línea va en los contenedores / el furgón) */
  function vagonPlataforma(hi) {
    const m = new Mod(), L = 26, h = L / 2; m.caja(-h + 0.1, h - 0.1, 0.85, 1.25, -1.5, 1.5, C(0x3a3e44, 0.5), 1); m.caja(-h, h, 0.2, 0.85, -1.4, 1.4, NEG, 1); m.caja(-h + 0.3, -h + 1.3, 1.25, 1.5, -1.6, 1.6, NEG, 1); m.caja(h - 1.3, h - 0.3, 1.25, 1.5, -1.6, 1.6, NEG, 1);
    for (const [x0, x1, k] of [[-h + 0.6, -0.4, PIN], [0.4, h - 0.6, C(0xdcdad2, 0.4)]]) { m.caja(x0, x1, 1.25, 3.6, -1.24, 1.24, k, 1); if (hi) for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.7) m.caja(x, x + 0.12, 1.3, 3.55, -1.27, 1.27, C(0x000000, 0.12), 1); }
    m.rueda(h - 3.5, 1.2, 0.46, hi); m.rueda(-h + 3.5, 1.2, 0.46, hi, 1); return m;
  }
  function furgonCarga(hi) {
    const m = new Mod(), L = 26, h = L / 2; m.caja(-h, h, 0.2, 0.95, -1.4, 1.4, NEG, 1); m.caja(-h + 0.4, h - 0.4, 0.95, 4.0, -1.5, 1.5, PIN, 1); m.caja(-h + 0.3, h - 0.3, 4.0, 4.2, -1.55, 1.55, C(0x5a5f66, 0.5), 1); m.par(-h + 0.4, h - 0.4, 3.9, 4.0, 1.5, 1.56, NEG);
    if (hi) { m.caja(-1.6, 1.6, 1.2, 3.6, 1.5, 1.58, C(0x000000, 0.18), 1); m.caja(-1.6, 1.6, 1.2, 3.6, -1.58, -1.5, C(0x000000, 0.18), 1); m.caja(-0.05, 0.05, 1.2, 3.6, 1.5, 1.6, NEG, 1); }
    m.rueda(h - 3.5, 1.2, 0.46, hi); m.rueda(-h + 3.5, 1.2, 0.46, hi, 1); return m;
  }

  /* id, nombre, medidas, velocidad relativa, frecuencia en la calle, faros (alto, separación), calaveras (alto, separación) */
  /* motor con conductor y, a veces, pasajero: la camisa toma la pintura de la instancia */
  function motor(hi) {
    const m = new Mod(), n = hi ? 12 : 6, ROJO = C(0x8a1a16, 0.5), PIEL = C(0x7a4a30), JEAN = C(0x2b3a55), CASCO = C(0x1b1c1f, 0.7);
    for (const x of [0.64, -0.62]) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, R = 0.3, r = [x, R, 0], p = (t, z, k) => [x + Math.cos(t) * R * k, R + Math.sin(t) * R * k, z];
      m.q(p(a, 0.05, 1), p(b, 0.05, 1), p(b, -0.05, 1), p(a, -0.05, 1), GOMA, r); for (const z of [0.05, -0.05]) m.q(p(a, z, 1), p(b, z, 1), p(b, z, 0.72), p(a, z, 0.72), GOMA, [x, R, 0]); }
    m.caja(-0.3, 0.32, 0.3, 0.56, -0.12, 0.12, NEG, 1); m.casco([{ x: -0.2, w: 0.1, b: 0.56, t: 0.78 }, { x: 0.1, w: 0.15, b: 0.56, t: 0.92 }, { x: 0.42, w: 0.1, b: 0.62, t: 0.9 }], 0, () => ROJO); m.casco([{ x: -0.86, w: 0.09, b: 0.74, t: 0.84 }, { x: -0.5, w: 0.13, b: 0.7, t: 0.82 }, { x: -0.1, w: 0.12, b: 0.68, t: 0.8 }], 0, () => NEG);
    m.par(0.55, 0.63, 0.3, 0.98, 0.06, 0.09, CROMO); m.par(0.36, 0.44, 1.02, 1.07, 0.02, 0.36, NEG); m.caja(0.52, 0.66, 0.84, 1.0, -0.09, 0.09, FARO, 1); m.caja(-0.92, -0.86, 0.72, 0.8, -0.08, 0.08, ROJ, 1); if (hi) m.caja(-0.6, 0.05, 0.3, 0.38, 0.13, 0.2, CROMO, 1);
    const persona = (x, y) => { m.casco([{ x: x - 0.13, w: 0.17, b: y, t: y + 0.54 }, { x: x + 0.1, w: 0.17, b: y + 0.02, t: y + 0.52 }], 0); m.par(x - 0.06, x + 0.4, y - 0.04, y + 0.12, 0.1, 0.24, JEAN); m.par(x + 0.26, x + 0.4, 0.36, y, 0.14, 0.25, JEAN); m.par(x + 0.22, x + 0.46, 0.28, 0.36, 0.14, 0.25, NEG); m.casco([{ x: x - 0.13, w: 0.11, b: y + 0.62, t: y + 0.84 }, { x: x + 0.02, w: 0.14, b: y + 0.58, t: y + 0.9 }, { x: x + 0.15, w: 0.1, b: y + 0.62, t: y + 0.82 }], 0, () => CASCO); if (hi) m.caja(x - 0.04, x + 0.06, y + 0.52, y + 0.62, -0.06, 0.06, PIEL, 1); };
    persona(-0.12, 0.82); for (const s of [1, -1]) m.q([-0.02, 1.26, 0.2 * s], [-0.02, 1.16, 0.2 * s], [0.4, 1.0, 0.3 * s], [0.4, 1.08, 0.3 * s], PIEL, [0.2, 1.1, 0]); return m;
  }
  /* guagua pequeña de ruta (voladora): furgoneta con ventanas y techo claro */
  function guagua(hi) { return furgon(hi, { L: 5.6, H: 2.35, techo: BLA, lado: { us: hi ? [0, 0.05, 0.27, 0.31, 0.52, 0.56, 0.76, 0.8, 0.96, 1] : [0, 0.05, 0.96, 1], vs: [0, 0.22, 0.34, 0.48, 0.9, 1], f: (i, j) => (j === 3 && i % 2 === 1 ? VID : j === 1 ? BLA : PIN) } }); }
  /* autorickshaw: tres ruedas, cabina abierta a los lados, capota y conductor delante */
  function triciclo(hi) {
    const m = new Mod(), n = hi ? 12 : 6, CAP = C(0xe2b21e, 0.15), ROPA = C(0x8a8468), PIEL = C(0x7a4a30), PEL = C(0x1a1614), ASI = C(0x3a2a24);
    const rueda = (x, z0) => { const R = 0.24, r = [x, R, z0]; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, z, k) => [x + Math.cos(t) * R * k, R + Math.sin(t) * R * k, z0 + z]; m.q(p(a, 0.05, 1), p(b, 0.05, 1), p(b, -0.05, 1), p(a, -0.05, 1), GOMA, r); for (const z of [0.05, -0.05]) m.q(p(a, z, 1), p(b, z, 1), p(b, z, 0), p(a, z, 0), i % 2 ? GOMA : ARO, r); } };
    rueda(1.0, 0); rueda(-0.78, 0.56); rueda(-0.78, -0.56);
    m.caja(-1.22, 0.75, 0.26, 0.36, -0.62, 0.62, NEG, 1); m.casco([{ x: 0.72, w: 0.6, b: 0.32, t: 1.02 }, { x: 1.0, w: 0.46, b: 0.36, t: 1.0 }, { x: 1.24, w: 0.26, b: 0.44, t: 0.86 }], hi); m.caja(-1.26, -0.98, 0.34, 1.0, -0.64, 0.64, PIN);
    m.par(-1.0, -0.2, 0.34, 0.72, 0.58, 0.64, PIN); m.caja(-0.98, -0.42, 0.36, 0.68, -0.56, 0.56, ASI, 1); m.caja(-1.0, -0.88, 0.68, 1.16, -0.56, 0.56, ASI, 1);
    m.q([1.0, 1.0, 0.5], [1.0, 1.0, -0.5], [0.66, 1.62, -0.52], [0.66, 1.62, 0.52], VID, [0, 1.2, 0]); m.par(0.62, 0.68, 1.0, 1.62, 0.5, 0.56, NEG); m.par(-0.34, -0.28, 0.7, 1.62, 0.58, 0.63, NEG);
    m.casco([{ x: -1.26, w: 0.62, b: 1.02, t: 1.5 }, { x: -0.95, w: 0.65, b: 1.3, t: 1.7 }, { x: 0.2, w: 0.64, b: 1.56, t: 1.74 }, { x: 0.78, w: 0.55, b: 1.56, t: 1.66 }], hi, () => CAP);
    m.casco([{ x: 0.02, w: 0.18, b: 0.66, t: 1.2 }, { x: 0.24, w: 0.18, b: 0.68, t: 1.18 }], 0, () => ROPA); m.casco([{ x: 0.02, w: 0.09, b: 1.24, t: 1.44 }, { x: 0.2, w: 0.09, b: 1.22, t: 1.44 }], 0, (i, k) => (k > 1 ? PEL : PIEL)); m.caja(1.22, 1.3, 0.58, 0.76, -0.1, 0.1, FARO, 1); m.par(-1.29, -1.25, 0.6, 0.72, 0.46, 0.58, ROJ); return m;
  }

  /* ---------- aeronaves y buque: misma carrocería (Mod), pintura y materiales que los autos ---------- */
  /* losa de ala o estabilizador: cuadrilátero [x, z] con espesor, a los dos lados */
  function losa(m, P, y0, y1, k) {
    for (const s of [1, -1]) { const A = P.map(([x, z]) => [x, z * s]), cx = A.reduce((a, q) => a + q[0], 0) / 4, cz = A.reduce((a, q) => a + q[1], 0) / 4, ref = [cx, (y0 + y1) / 2, cz], V = (q, y) => [q[0], y, q[1]];
      m.q(V(A[0], y1), V(A[1], y1), V(A[2], y1), V(A[3], y1), k, ref); m.q(V(A[0], y0), V(A[1], y0), V(A[2], y0), V(A[3], y0), k, ref);
      for (let i = 0; i < 4; i++) { const a = A[i], b = A[(i + 1) % 4]; m.q(V(a, y0), V(b, y0), V(b, y1), V(a, y1), k, ref); } }
  }
  function jet(hi) { /* reactor de pasajeros de 40 m: fuselaje blanco con franja de la aerolínea, alas en flecha, motores y deriva */
    const m = new Mod(), B = () => BLA;
    m.casco([{ x: -20, w: 0.35, b: 3.3, t: 4.4 }, { x: -15, w: 1.1, b: 2.4, t: 4.9 }, { x: -2, w: 1.8, b: 1.9, t: 5.5 }, { x: 10, w: 1.8, b: 1.9, t: 5.4 }, { x: 15, w: 1.3, b: 2.3, t: 5.0 }, { x: 19, w: 0.5, b: 2.9, t: 4.3 }, { x: 20.2, w: 0.2, b: 3.2, t: 3.9 }], hi, B);
    m.par(-14, 15, 2.55, 2.9, 1.78, 1.84, PIN); m.par(-12, 12, 4.15, 4.5, 1.78, 1.84, VID); m.par(14.8, 17.2, 4.1, 4.7, 0.9, 1.1, VID); /* franja, ventanillas, cabina */
    losa(m, [[2, 1.7], [-4, 1.7], [-12, 17.5], [-9, 17.5]], 2.6, 3.0, CROMO); losa(m, [[-17, 1.1], [-20, 1.1], [-24, 6.4], [-22, 6.4]], 4.3, 4.6, CROMO);
    m.par(-11.8, -8.6, 3.0, 4.4, 17.3, 17.5, PIN);
    m.par(-2.5, 4.5, 1.3, 3.0, 5.2, 6.9, CROMO); m.par(4.5, 4.9, 1.45, 2.85, 5.3, 6.8, NEG); /* motores bajo las alas */
    m.caja(-23, -15.5, 4.4, 9.6, -0.22, 0.22, PIN, 1); m.caja(-20, -17, 9.6, 12, -0.2, 0.2, PIN, 1);
    m.rueda(13.5, 0.35, 0.55, hi); m.caja(13.4, 13.6, 0.6, 2.5, -0.07, 0.07, NEG, 1); for (const x of [-1.5, -3.2]) { m.rueda(x, 1.5, 0.85, hi); m.par(x - 0.1, x + 0.1, 0.9, 2.4, 1.45, 1.55, NEG); } /* tren de aterrizaje */
    return m;
  }
  function helicoptero(hi) { /* helicóptero de 11 m: cabina de burbuja, cola con rotor y patines (el rotor principal es otro modelo) */
    const m = new Mod();
    m.casco([{ x: -1.6, w: 0.9, b: 0.9, t: 2.4 }, { x: 1.2, w: 1.1, b: 0.85, t: 2.5 }, { x: 3.2, w: 0.85, b: 0.95, t: 2.0 }, { x: 3.9, w: 0.4, b: 1.1, t: 1.6 }], hi, () => BLA);
    m.par(0.5, 3.4, 1.15, 2.2, 0.95, 1.12, VID); m.caja(-6.6, -1.5, 1.7, 2.05, -0.2, 0.2, BLA, 1); m.par(-6.6, -1.5, 1.5, 1.75, 0.1, 0.22, PIN); m.caja(-7.2, -6.3, 1.7, 3.2, -0.08, 0.08, PIN, 1);
    for (const z of [1.1, -1.1]) { m.caja(-1.4, 3.2, 0.1, 0.22, z - 0.07, z + 0.07, NEG, 1); for (const x of [-0.6, 2.2]) m.caja(x - 0.05, x + 0.05, 0.22, 0.95, z - 0.05, z + 0.05, NEG, 1); }
    m.caja(-0.2, 0.2, 2.5, 2.9, -0.2, 0.2, CROMO, 1);
    return m;
  }
  function rotor(hi) { /* rotor principal: dos palas largas en el plano X-Z, centrado en el origen: gira sobre el eje Y */
    const m = new Mod(); m.caja(-5.2, 5.2, -0.04, 0.04, -0.17, 0.17, NEG, 1); m.caja(-0.17, 0.17, -0.04, 0.04, -5.2, 5.2, NEG, 1); m.caja(-0.25, 0.25, -0.12, 0.12, -0.25, 0.25, CROMO, 1); return m;
  }
  function buque(hi) { /* buque portacontenedores de 130 m: casco con proa, puente a popa, chimenea y mástil */
    const m = new Mod(), R = C(0xb03a30, 0.3), K = (i, k) => (k < 2 ? R : C(0x2a3a46, 0.2));
    m.casco([{ x: -62, w: 6.6, b: 0.4, t: 6.2, cr: 0 }, { x: -50, w: 8.2, b: -1.4, t: 6.8, cr: 0 }, { x: 40, w: 8.2, b: -1.4, t: 6.8, cr: 0 }, { x: 56, w: 6.2, b: -0.8, t: 6.8, cr: 0 }, { x: 64, w: 2.0, b: 1.2, t: 6.8, cr: 0 }], hi, (i, k) => (k < 2 ? R : C(0x24303a, 0.2)));
    m.caja(-58, -38, 6.8, 18, -7, 7, BLA); m.par(-56, -39, 9, 9.9, 7.01, 7.04, VID); m.par(-56, -39, 12, 12.9, 7.01, 7.04, VID); m.par(-56, -39, 15, 15.9, 7.01, 7.04, VID); m.caja(-52, -43, 18, 21, -7.6, 7.6, BLA); m.caja(-52, -43, 18.8, 20, -7.64, 7.64, VID);
    m.caja(-46, -42, 21, 27, -2, 2, R); m.caja(-46, -42, 27, 28, -2.1, 2.1, NEG); m.caja(-62, -61.8, 7.2, 16, -0.1, 0.1, CROMO);
    return m;
  }
  const L = [
    { id: 'sedan', n: 'Sedán', ic: '🚗', f: sedan, L: 4.6, W: 1.84, H: 1.46, v: 1, p: 30, fa: [0.525, 0.64], ca: [0.6, 0.62] },
    { id: 'suv', n: 'Todoterreno', ic: '🚙', f: suv, L: 4.75, W: 1.96, H: 1.74, v: 0.95, p: 22, fa: [0.65, 0.7], ca: [0.7, 0.7] },
    { id: 'bus', n: 'Autobús', ic: '🚌', f: autobus, L: 11, W: 2.54, H: 3.05, v: 0.8, p: 0, fa: [0.73, 0.96], ca: [0.85, 1.04] },
    { id: 'compacto', n: 'Compacto', ic: '🚗', f: compacto, L: 3.95, W: 1.76, H: 1.52, v: 0.97, p: 20, fa: [0.535, 0.62], ca: [0.63, 0.62] },
    { id: 'pickup', n: 'Camioneta', ic: '🛻', f: pickup, L: 5.4, W: 2, H: 1.82, v: 0.93, p: 9, fa: [0.725, 0.76], ca: [0.745, 0.74] },
    { id: 'deportivo', n: 'Deportivo', ic: '🏎️', f: deportivo, L: 4.35, W: 1.88, H: 1.28, v: 1.12, p: 4, fa: [0.405, 0.62], ca: [0.545, 0.64] },
    { id: 'furgon', n: 'Furgoneta', ic: '🚐', f: furgon, L: 5.4, W: 2.04, H: 2.2, v: 0.9, p: 8, fa: [0.84, 0.7], ca: [0.86, 0.72] },
    { id: 'taxi', n: 'Taxi', ic: '🚕', f: taxi, L: 4.6, W: 1.84, H: 1.46, v: 1, p: 6, col: 0xe8b41c, fa: [0.525, 0.64], ca: [0.6, 0.62] },
    { id: 'camion', n: 'Camión de reparto', ic: '🚚', f: camion, L: 7.2, W: 2.4, H: 2.95, v: 0.82, p: 4, fa: [0.82, 0.85], ca: [0.71, 0.92] },
    { id: 'patrulla', n: 'Patrulla', f: patrulla, L: 4.6, H: 1.6, fa: [0.525, 0.64], ca: [0.6, 0.62], sir: [-0.25, 1.62, 0.35] },
    { id: 'ambulancia', n: 'Ambulancia', f: ambulancia, L: 5.9, H: 2.6, fa: [0.84, 0.7], ca: [0.86, 0.72], sir: [0.82, 2.68, 0.55] },
    { id: 'funebre', n: 'Carro fúnebre', f: funebre, L: 5.7, H: 1.84, fa: [0.7, 0.7], ca: [0.72, 0.72] },
    { id: 'bomberos', n: 'Camión de bomberos', f: bomberos, L: 8.2, H: 2.85, fa: [0.82, 0.85], ca: [0.71, 0.92], sir: [3.0, 2.72, 0.75], barra: 1 },
    { id: 'basura', n: 'Camión de basura', f: basura, L: 7.6, H: 2.9, fa: [0.82, 0.85], ca: [0.71, 0.92] },
    { id: 'chasis', n: 'Camión de obra', f: chasis, L: 7.2, H: 1.5, fa: [0.82, 0.85], ca: [0.71, 0.92] },
    { id: 'jet', n: 'Avión de pasajeros', f: jet, L: 40, H: 12, fa: [0.6, 0.5], ca: [0.6, 0.5] },
    { id: 'helicoptero', n: 'Helicóptero', f: helicoptero, L: 11, H: 3.2, fa: [0.6, 0.5], ca: [0.6, 0.5] },
    { id: 'rotor', n: 'Rotor', f: rotor, L: 10.4, H: 0.3, fa: [0.5, 0.5], ca: [0.5, 0.5] },
    { id: 'buque', n: 'Buque de carga', f: buque, L: 130, H: 28, fa: [0.6, 0.5], ca: [0.6, 0.5] },
    { id: 'escolar', n: 'Autobús escolar', f: escolar, L: 8.3, H: 2.85, fa: [0.9, 0.66], ca: [0.85, 0.94] },
    { id: 'locomotora', n: 'Locomotora', f: locomotora, L: 20, H: 4.2, fa: [0.9, 0.6], ca: [0.9, 0.6] },
    { id: 'vagon', n: 'Tren', f: vagon, L: 26, H: 3.95, fa: [0.73, 1.1], ca: [0.85, 1.2] },
    { id: 'vagonPlat', n: 'Vagón de contenedores', f: vagonPlataforma, L: 26, H: 3.6, fa: [0.73, 1.1], ca: [0.85, 1.2] },
    { id: 'furgonCarga', n: 'Furgón de carga', f: furgonCarga, L: 26, H: 4.2, fa: [0.73, 1.1], ca: [0.85, 1.2] },
    { id: 'tranvia', n: 'Tranvía', f: tranvia, L: 26, H: 3.8, fa: [0.6, 0.85], ca: [0.85, 0.9] },
    { id: 'moto', n: 'Motor', ic: '🏍️', f: motor, L: 2.0, W: 0.75, H: 1.75, v: 1.1, p: 3, hf: 0.69, hb: 0.94, fa: [0.92, 0.05], ca: [0.76, 0.05] },
    { id: 'guagua', n: 'Guagua de ruta', ic: '🚐', f: guagua, L: 5.6, W: 2.04, H: 2.35, v: 0.92, p: 2, fa: [0.84, 0.7], ca: [0.86, 0.72] },
    { id: 'triciclo', n: 'Autorickshaw', ic: '🛺', f: triciclo, L: 2.6, W: 1.3, H: 1.75, v: 0.82, p: 0, hf: 1.32, hb: 1.31, fa: [0.67, 0.05], ca: [0.66, 0.52] },
    { id: 'avioneta', n: 'Avioneta', ic: '🛩️', f: avioneta, L: 10.5, W: 16, H: 4.6, p: 0, fa: [0.9, 0.5], ca: [0.1, 0.5] },
  ];
  /* puertas de cada modelo (ver cortarPuertas): rectángulos del costado en el sistema del modelo; tipo 'corre' = se desliza hacia atrás */
  const PU = (a, b, c, y0, y1) => [{ x0: a, x1: b, y0, y1 }, { x0: c, x1: a - 0.01, y0, y1 }];
  const PUERTAS = {
    sedan: PU(-0.12, 0.86, -0.93, 0.3, 1.4), taxi: PU(-0.12, 0.86, -0.93, 0.3, 1.4), patrulla: PU(-0.12, 0.86, -0.93, 0.3, 1.4), compacto: PU(-0.14, 0.9, -0.86, 0.3, 1.44), suv: PU(-0.1, 0.94, -0.94, 0.36, 1.62), pickup: PU(0.02, 0.98, -0.88, 0.4, 1.72),
    deportivo: [{ x0: -0.5, x1: 0.66, y0: 0.26, y1: 1.15 }], furgon: [{ x0: 0.55, x1: 1.25, y0: 0.42, y1: 1.6 }], ambulancia: [{ x0: 0.8, x1: 1.5, y0: 0.42, y1: 1.7 }], guagua: [{ x0: 0.65, x1: 1.35, y0: 0.42, y1: 1.6 }],
    tranvia: [10, 0.5, -10].map((c) => ({ x0: c - 0.75, x1: c + 0.75, y0: 0.5, y1: 2.4, tipo: 'corre' })), vagon: [7.8, 0, -7.8].map((c) => ({ x0: c - 0.65, x1: c + 0.65, y0: 1.0, y1: 2.95, tipo: 'corre' })),
    camion: [{ x0: 2.2, x1: 3.1, y0: 1.0, y1: 2.3 }], chasis: [{ x0: 2.2, x1: 3.1, y0: 1.0, y1: 2.3 }], basura: [{ x0: 2.4, x1: 3.3, y0: 1.0, y1: 2.3 }], bomberos: [{ x0: 1.95, x1: 3.6, y0: 1.0, y1: 2.45 }],
    escolar: [{ x0: 1.75, x1: 2.55, y0: 0.45, y1: 2.3 }], funebre: [{ x0: 0.7, x1: 1.45, y0: 0.4, y1: 1.4 }, { x0: -0.1, x1: 0.65, y0: 0.4, y1: 1.4 }], locomotora: [{ x0: 7.0, x1: 8.2, y0: 1.0, y1: 3.5 }, { x0: -8.2, x1: -7.0, y0: 1.0, y1: 3.5, bis: 't' }],
    bus: [{ x0: 3.85, x1: 4.85, y0: 0.4, y1: 2.5, lado: 1, tipo: 'corre' }, { x0: -0.4, x1: 0.6, y0: 0.4, y1: 2.5, lado: 1, tipo: 'corre' }],
  };
  for (const m of L) if (PUERTAS[m.id]) m.pu = PUERTAS[m.id];
  const X = {}; for (const m of L) X[m.id] = m;
  /* ---------- puertas de verdad ----------
     Cada modelo con puertas declara `pu: [{x0, x1, y0, y1, lado, tipo, bis}]` (en el sistema del modelo: X adelante, Z derecha). Para dibujar una puerta abierta se parte la
     carrocería por ese rectángulo: lo de dentro (costado, vidrio, manija, espejo…) pasa a ser la hoja, que gira sobre su bisagra o se desliza, y en la carrocería queda un
     hueco con el interior oscuro. Los autos que no abren puertas siguen usando el modelo entero. */
  const INT = C(0x2b2d31, 0.08), INT2 = C(0x1a1b1d, 0.05);
  function parte(P, ax, val, ge) { const din = [], fue = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], sg = ge ? 1 : -1, da = (a[ax] - val) * sg, db = (b[ax] - val) * sg, ia = da >= 0, ib = db >= 0; (ia ? din : fue).push(a); if (ia !== ib) { const t = da / (da - db), I = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; din.push(I); fue.push(I); } } return [din, fue]; }
  function abanico(P, f, sal) { for (let i = 1; i + 1 < P.length; i++) { const a = P[0], b = P[i], c = P[i + 1], e = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) * Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]); if (e > 1e-9) sal.push({ v: [a, b, c], n: f.n, k: f.k }); } }
  function cortarPuertas(mod, specs) {
    const hojas = []; let rest = mod.t; const cav = new Mod();
    specs.forEach((sp, j) => { for (const s of sp.lado ? [sp.lado] : [1, -1]) {
      const next = [], leaf = []; let az = 0, zs = 0;
      for (const f of rest) {
        if (!(f.n[2] * s > 0.4 && f.v.every((p) => p[2] * s > 0.2))) { next.push(f); continue; }
        let inner = f.v; const fuera = []; for (const [ax, val, ge] of [[0, sp.x0, true], [0, sp.x1, false], [1, sp.y0, true], [1, sp.y1, false]]) { const [i, o] = parte(inner, ax, val, ge); if (o.length >= 3) fuera.push(o); inner = i; if (inner.length < 3) { inner = null; break; } }
        for (const o of fuera) abanico(o, f, next); if (inner) { abanico(inner, f, leaf); if (f.n[2] * s > 0.9) { const a = Math.abs((inner[1][0] - inner[0][0]) * (inner[2][1] - inner[0][1]) - (inner[2][0] - inner[0][0]) * (inner[1][1] - inner[0][1])); for (const p of inner) { zs += Math.abs(p[2]) * a; az += a; } } }
      }
      rest = next; if (!leaf.length) continue; const zi = az ? zs / az : 0.9, bis = sp.bis === 't' ? sp.x0 : sp.x1, ls = new Mod(), cz = zi + 0.0;
      for (const f of leaf) { const v = f.v.map((p) => [p[0] - bis, p[1], p[2] - s * zi]); ls.t.push({ v, n: f.n, k: f.k }); ls.t.push({ v: [[v[0][0], v[0][1], v[0][2] - s * 0.07], [v[2][0], v[2][1], v[2][2] - s * 0.07], [v[1][0], v[1][1], v[1][2] - s * 0.07]], n: f.n.map((q) => -q), k: INT }); }
      /* interior del hueco: fondo, umbral, dintel y jambas */
      const zin = s * (zi - 0.42), zo = s * zi, C0 = [(sp.x0 + sp.x1) / 2, (sp.y0 + sp.y1) / 2, (zin + zo) / 2], fa = (a, b, c, d, k) => { const m = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4]; cav.q(a, b, c, d, k, [m[0] + (m[0] - C0[0]), m[1] + (m[1] - C0[1]), m[2] + (m[2] - C0[2])]); };
      fa([sp.x0, sp.y0, zin], [sp.x1, sp.y0, zin], [sp.x1, sp.y1, zin], [sp.x0, sp.y1, zin], INT2); fa([sp.x0, sp.y0, zin], [sp.x1, sp.y0, zin], [sp.x1, sp.y0, zo], [sp.x0, sp.y0, zo], INT); fa([sp.x0, sp.y1, zin], [sp.x1, sp.y1, zin], [sp.x1, sp.y1, zo], [sp.x0, sp.y1, zo], INT2); fa([sp.x0, sp.y0, zin], [sp.x0, sp.y1, zin], [sp.x0, sp.y1, zo], [sp.x0, sp.y0, zo], INT2); fa([sp.x1, sp.y0, zin], [sp.x1, sp.y1, zin], [sp.x1, sp.y1, zo], [sp.x1, sp.y0, zo], INT2);
      hojas.push({ m: ls, j, s, xh: bis, zs: s * zi, tipo: sp.tipo || 'giro', hinge: sp.bis === 't' ? -1 : 1, dx: sp.x1 - sp.x0, xc: (sp.x0 + sp.x1) / 2 });
    } });
    const cuerpo = new Mod(); cuerpo.t = rest.concat(cav.t); return { cuerpo, hojas };
  }
  const cacheP = {};
  /* geometrías con puertas de un modelo: carrocería con huecos + una hoja por puerta y lado */
  function geoP(id) {
    const k = id + (V3.mano < 0 ? 'i' : ''); if (cacheP[k]) return cacheP[k]; const X0 = X[id], esp = V3.mano < 0, P = cortarPuertas(X0.f(true), X0.pu);
    return (cacheP[k] = { cuerpo: P.cuerpo.geo(null, esp), hojas: P.hojas.map((h) => ({ g: h.m.geo(null, esp), j: h.j, s: esp ? -h.s : h.s, xh: h.xh, zs: esp ? -h.zs : h.zs, tipo: h.tipo, hinge: h.hinge, dx: h.dx, xc: h.xc })) });
  }

  /* más blancos, negros y grises que colores vivos, como en una calle real */
  const PINTURA = [0xf0f0ec, 0xf0f0ec, 0xf0f0ec, 0x1d1f22, 0x1d1f22, 0x1d1f22, 0x5c6268, 0x5c6268, 0x868c92, 0xb9bec2, 0xb9bec2, 0x274b86, 0x1c2f52, 0x9c211c, 0x9c211c, 0xb8892e, 0x35523f, 0x6b4a33, 0x5a1f2c, 0x4a7fa0].map((h) => new T.Color(h));

  /* ---------- material: la pintura cambia por instancia, el vidrio y las ruedas no; reflejo del cielo según el ángulo ---------- */
  const uD = { value: 1 }, mat = new T.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDia = uD; sh.vertexShader = 'attribute vec2 acab; varying float vBri;\n' + sh.vertexShader.replace('#include <color_vertex>', 'vBri = acab.y; vColor = vec4( color, 1.0 );\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb *= mix( vec3( 1.0 ), instanceColor.rgb, acab.x );\n#endif');
    sh.fragmentShader = 'varying float vBri; uniform float uDia;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', ' { vec3 nn = normalize( vNormal ), vv = normalize( vViewPosition ); float fr = pow( 1.0 - clamp( dot( nn, vv ), 0.0, 1.0 ), 3.0 ); vec3 up = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ); float ci = clamp( dot( reflect( -vv, nn ), up ) * 0.6 + 0.4, 0.0, 1.0 ); outgoingLight += vBri * uDia * ci * ( 0.07 + 0.55 * fr ) * vec3( 0.62, 0.76, 0.92 ); }\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'carro'; V3.mat.carro = mat;
  { const s = V3.setNight; V3.setNight = function (n) { uD.value = 1 - 0.93 * n; return s.call(this, n); }; }

  const cache = {}, geo = (id, hi, pint) => { const k = id + (hi ? 1 : 0) + (pint == null ? '' : pint); const z = V3.mano < 0 ? k + 'i' : k; return cache[z] || (cache[z] = X[id].f(hi).geo(pint, V3.mano < 0)); };
  /* vehículo suelto (servicios, líneas): objeto que mira hacia +Z, como los demás móviles */
  function suelto(id, col, flota) {
    if (flota) { const g = new T.Group(); g.rotation.order = 'YXZ'; g.userData.veh = X[id]; g.userData.col = new T.Color(col == null ? 0xffffff : col); return g; } /* los que circulan se dibujan por lotes en Efectos.sueltos */
    const g = new T.Group(), a = new T.Mesh(geo(id, true, col == null ? 0xffffff : col), mat); a.rotation.y = -Math.PI / 2; a.castShadow = true; g.add(a); return g;
  }

  /* ---------- luces y efectos ---------- */
  function textura(w, h, dibujar) { const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  const K = { bl: new T.Color(0xfff2cc), ro: new T.Color(0x9a0f0a), fr: new T.Color(0xff2a18), am: new T.Color(0xffa018), az: new T.Color(0x2a60ff), rs: new T.Color(0xff1c1c), of: new T.Color(0x30060a), gr: new T.Color(0xffffff) };
  class Efectos {
    constructor(j) {
      this.j = j; this.flota = {}; const sc = j.scene, inst = (g, m, n) => { const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.setColorAt(0, K.bl); sc.add(o); return o; };
      this.led = inst(new T.BoxGeometry(0.07, 0.15, 0.32), new T.MeshBasicMaterial(), 2600);
      const plano = (w, d, x) => { const g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, 0.07, 0); return g; }, add = (tx) => new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      this.haz = inst(plano(13, 6, 6.6), add(textura(128, 64, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = Math.abs(y / h - 0.5) * 2, an = 0.22 + u * 0.75, f = Math.max(0, 1 - (v / an) ** 2) * Math.min(1, u * 9) * (1 - u) ** 1.5, i = (y * w + x) * 4, b = 255 * f * 0.7; im.data[i] = b; im.data[i + 1] = b * 0.92; im.data[i + 2] = b * 0.74; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); })), 400);
      const disco = textura(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = '#000'; c.fillRect(0, 0, 64, 64); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }); this.halo = inst(plano(26, 26, 0), add(disco), 60);
      this.spr = Array.from({ length: 24 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: disco, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.visible = false; sc.add(s); return s; });
      this.pvs = {};
      this.agua = inst(new T.SphereGeometry(0.28, 5, 4), new T.MeshBasicMaterial({ color: 0xcfe8f6, transparent: true, opacity: 0.55, depthWrite: false }), 440);
    }
    ini() { for (const r of Object.values(this.pvs)) r.n = 0; this.n = 0; this.nh = 0; this.nz = 0; this.ns = 0; this.na = 0; this.no = V3.nightK || 0; this.t = performance.now() / 1000; }
    _p(o, i, M, x, y, z, c, s) { const a = o.instanceMatrix.array, k = i * 16; for (let q = 0; q < 12; q++) a[k + q] = M[q] * (q % 4 === 3 ? 0 : s || 1); a[k + 12] = M[12] + M[0] * x + M[4] * y + M[8] * z; a[k + 13] = M[13] + M[1] * x + M[5] * y + M[9] * z; a[k + 14] = M[14] + M[2] * x + M[6] * y + M[10] * z; a[k + 15] = 1; o.setColorAt(i, c); }
    l(M, x, y, z, c, s) { if (this.n < 2600) this._p(this.led, this.n++, M, x, y, z, c, s); }
    /* M = matriz (16) con X adelante; m = modelo; giro: 1 derecha, -1 izquierda, 2 ambas */
    coche(M, m, freno, giro, sirena) {
      const h = m.hf || m.L / 2 + 0.03, hb = m.hb || h, noche = this.no > 0.25, bk = (this.t * 1.5) % 1 < 0.5;
      if (noche) { for (const s of [-1, 1]) this.l(M, h, m.fa[0], m.fa[1] * s, K.bl); if (this.nz < 400) this._p(this.haz, this.nz++, M, h, 0, 0, K.gr); } if (freno || noche) for (const s of [-1, 1]) this.l(M, -hb, m.ca[0], m.ca[1] * s, freno ? K.fr : K.ro, freno ? 1.15 : 1);
      if (giro && bk) for (const s of [-1, 1]) if (giro === 2 || giro === s) { this.l(M, h, m.fa[0] - 0.12, m.fa[1] * s * 1.18, K.am); this.l(M, -hb, m.ca[0] - 0.16, m.ca[1] * s * 1.08, K.am); }
      if (sirena && m.sir) { /* destello doble alternando lados: rojo a un lado, azul al otro (bomberos: rojo y blanco) */
        const f = (this.t * 2.2 + (sirena.ph || 0)) % 1, lado = f < 0.5 ? 1 : -1, g = (f % 0.5) * 2, on = g < 0.22 || (g > 0.34 && g < 0.6), [x, y, z] = m.sir, c = lado > 0 ? (m.barra ? K.gr : K.az) : K.rs;
        for (const s of [-1, 1]) for (const dx of [0, 0.12]) this.l(M, x + dx, y, z * s, s === lado && on ? (s > 0 ? (m.barra ? K.gr : K.az) : K.rs) : K.of, 1.5); if (m.L > 5) for (const s of [-1, 1]) this.l(M, -h, m.H - 0.35, m.ca[1] * s, s === -lado && on ? K.rs : K.of, 1.3);
        if (on) { const e = 0.25 + 0.75 * this.no; if (this.nh < 60) { K.t1 = (K.t1 || new T.Color()).copy(c).multiplyScalar(e * 0.55); this._p(this.halo, this.nh++, M, x, 0.05, 0, K.t1); } const q = this.spr[this.ns++]; if (q) { q.visible = true; q.material.color.copy(c); q.material.opacity = 0.55 + 0.45 * this.no; const w = [0, 1, 2].map((i) => M[12 + i] + M[i] * x + M[4 + i] * (y + 0.05) + M[8 + i] * z * lado); q.position.set(w[0], w[1], w[2]); const r = 3.4 + 2.4 * this.no; q.scale.set(r, r, 1); } }
      }
    }
    /* auto con las puertas partidas del modelo: carrocería con huecos + una hoja por puerta; abre = [[lado, puerta, u 0-1], …] (lado +1 = derecha) */
    puertas(M, id, col, abre) {
      const P = geoP(id); let r = this.pvs[id];
      if (!r) { const mk = (g) => { const o = new T.InstancedMesh(g, mat, 24); o.frustumCulled = false; o.count = 0; o.castShadow = true; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.setColorAt(0, K.gr); this.j.scene.add(o); return o; }; r = this.pvs[id] = { c: mk(P.cuerpo), h: P.hojas.map((h) => mk(h.g)), n: 0 }; }
      if (r.n >= 24) return; const i = r.n++; r.c.instanceMatrix.array.set(M, i * 16); r.c.setColorAt(i, col);
      P.hojas.forEach((h, q) => {
        let u = 0; for (const a of abre) if (a[0] === h.s && a[1] === h.j) u = a[2]; const a = r.h[q].instanceMatrix.array, k = i * 16; let c = 1, sn = 0, tx = 0, tz = 0;
        if (h.tipo === 'corre') { tx = -(h.dx - 0.08) * Math.max(0, (u - 0.2) / 0.8); tz = h.s * 0.13 * Math.min(1, u * 5); } else { const ph = Math.min(1.15, u * 1.2) * h.s * h.hinge; c = Math.cos(ph); sn = Math.sin(ph); }
        a[k] = c * M[0] - sn * M[8]; a[k + 1] = c * M[1] - sn * M[9]; a[k + 2] = c * M[2] - sn * M[10]; a[k + 3] = 0; a[k + 4] = M[4]; a[k + 5] = M[5]; a[k + 6] = M[6]; a[k + 7] = 0; a[k + 8] = sn * M[0] + c * M[8]; a[k + 9] = sn * M[1] + c * M[9]; a[k + 10] = sn * M[2] + c * M[10]; a[k + 11] = 0;
        const x = h.xh + tx, z = h.zs + tz; a[k + 12] = M[12] + M[0] * x + M[8] * z; a[k + 13] = M[13] + M[1] * x + M[9] * z; a[k + 14] = M[14] + M[2] * x + M[10] * z; a[k + 15] = 1; r.h[q].setColorAt(i, col);
      });
    }
    /* chorro de agua desde (x,y,z) hasta el fuego */
    chorro(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), h = Math.max(3, d * 0.25), M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (let i = 0; i < 110 && this.na < 440; i++) { const u = (i / 110 + this.t * 0.9) % 1, r = Math.sin(i * 7.3) * u * 0.9; this._p(this.agua, this.na++, M, a.x + (b.x - a.x) * u + r, a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * h, a.z + (b.z - a.z) * u + Math.cos(i * 5.1) * u * 0.9, K.gr, 0.45 + u * 1.2); } }
    fin() { for (const r of Object.values(this.pvs)) { V3.sube(r.c, r.n); for (const o of r.h) V3.sube(o, r.n); } for (const [o, n] of [[this.led, this.n], [this.haz, this.nz], [this.halo, this.nh], [this.agua, this.na]]) V3.sube(o, n); this.haz.material.opacity = Math.min(1, this.no * 0.8); for (let i = this.ns; i < this.spr.length; i++) this.spr[i].visible = false; }
    /* vehículos sueltos: servicios en ronda o en emergencia y líneas de bus y tren */
    sueltos() {
      const j = this.j, ct = j.cam.position, uno = (g, freno, sir) => { const m = g.userData.veh; if (!m || !g.visible || !V3.Vista.ve(g.position.x, g.position.y, g.position.z, 40)) return; const lj = (g.position.x - ct.x) ** 2 + (g.position.y - ct.y) ** 2 + (g.position.z - ct.z) ** 2 > 60000 ? 1 : 0, k = m.id + lj + (V3.mano < 0 ? 'i' : ''); let f = this.flota[k]; if (!f) { const o = new T.InstancedMesh(geo(m.id, !lj), mat, 64); o.frustumCulled = false; o.castShadow = true; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.setColorAt(0, K.gr); j.scene.add(o); f = this.flota[k] = { o, n: 0 }; } if (f.n >= 64) return;
        g.updateMatrixWorld(); const w = g.matrixWorld.elements, e = this._e || (this._e = new Float32Array(16)); for (let i = 0; i < 4; i++) { e[i] = w[8 + i]; e[4 + i] = w[4 + i]; e[8 + i] = -w[i]; e[12 + i] = w[12 + i]; } /* el modelo mira a +X y el objeto a +Z */ const ab = g.userData.abre; if (ab && ab.u > 0.02 && m.pu && !lj) { /* puertas que se abren en la parada */ const esp = V3.mano < 0 ? -1 : 1, ls = []; m.pu.forEach((p, j) => { if (!p.lado || p.lado * esp === ab.s) ls.push([ab.s, j, ab.u]); }); if (ls.length) { this.puertas(e, m.id, g.userData.col, ls); if (!g.userData.sinLuz) this.coche(e, m, freno, g.userData.giro || 0, sir); return; } }
        f.o.instanceMatrix.array.set(e, f.n * 16); f.o.setColorAt(f.n++, g.userData.col); if (!g.userData.sinLuz) this.coche(e, m, freno, g.userData.giro || 0, sir); };
      for (const f of Object.values(this.flota)) f.n = 0;
      if (j.vida) { for (const m of j.vida.movs) uno(m.mesh, m.wait > 0 || m.mesh.userData.freno, m.sirena && (m.dir > 0 || m.wait > 0) ? m : null); for (const l of j.vida.fuegos) { const f = l.fuego, m = f && f.cam; if (f && f.llego && m && !m.dead && f.mesh) { const p = m.mesh.position; if (Math.hypot(p.x - l.cx, p.z - l.cz) < 90) this.chorro({ x: p.x, y: p.y + 2.8, z: p.z }, f.mesh.position); } } }
      if (j.transporte) for (const l of j.transporte.lineas) for (const b of l.buses || []) for (const me of b.cars || [b.mesh]) uno(me, b.wait > 0 || me.userData.freno, null);
      if (j.trenPaso) for (const l of j.trenPaso.lineas) for (const b of l.buses) for (const me of b.cars) if (me.visible) uno(me, b.wait > 0, null);
      for (const q of V3.VehExtra || []) { uno(q.mesh, q.freno, q.sir); if (q.chorro) this.chorro(q.chorro[0], q.chorro[1]); } /* el que maneja el jugador y el de la persona que se sigue */
      for (const f of Object.values(this.flota)) V3.sube(f.o, f.n);
    }
  }
  /* vehículos fijos que un edificio o servicio pide con E.info.veh = [{id, x, y, z, r, col?, esc?}]; r = ángulo hacia donde mira (atan2(dx, dz)) */
  function colocar(grupo, lista) { const r = []; for (const v of lista || []) { const m = suelto(v.id, v.col); m.position.set(v.x, v.y, v.z); m.rotation.y = v.r || 0; if (v.esc) m.scale.setScalar(v.esc); grupo.add(m); r.push(m); } return r; }
  V3.Veh = { colocar, L, X, PINTURA, geo, geoP, suelto, Efectos, Mod, mat };
})();
