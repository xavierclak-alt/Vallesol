/* Vallesol v3 — objetos de parque con forma real: fuente de piedra de dos tazas con chorros, banca de listones con costados de hierro,
   farola de fundición con linterna, papelera, mesa de pícnic, juegos infantiles (columpios con cadenas, tobogán curvo con escalera,
   balancín, caballito de resorte), monumento, glorieta, pérgola con enredadera, jardín de flores, seto, estanque con rocas y juncos, quiosco.
   Solo define la FORMA de cada objeto: parques.js sigue encargándose de dónde van, cuánto cuestan y qué hace la gente con ellos.
   Todo color sale de V3.PAL (c_RRGGBB); mallas hechas con tornos (lathe) y tubos propios porque three.bundle.js no trae esas geometrías. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, PI = Math.PI;
  const col = (h) => { const v = V3.PAL['c_' + h]; if (v == null) throw new Error('color fuera de la paleta: c_' + h); return new T.Color(v); };

  /* ---------- mallas ---------- */
  function mk(pos, idx) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  /* torno: perfil [[radio, altura]…] de abajo hacia arriba por fuera (el sólido queda a la izquierda al recorrerlo); suave = comparte vértices entre tramos */
  function lathe(pf, seg, suave) {
    seg = seg || 24; const pos = [], idx = [], n = pf.length; let base = 0;
    const ring = (p) => { for (let i = 0; i <= seg; i++) { const a = i / seg * PI * 2; pos.push(p[0] * Math.sin(a), p[1], p[0] * Math.cos(a)); } };
    if (suave) { for (const p of pf) ring(p); for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const A = j * (seg + 1) + i, B = A + 1, C = A + seg + 1, D = C + 1; idx.push(A, B, C, B, D, C); } }
    else for (let j = 0; j < n - 1; j++) { ring(pf[j]); ring(pf[j + 1]); for (let i = 0; i < seg; i++) { const A = base + i, B = A + 1, C = A + seg + 1, D = C + 1; idx.push(A, B, C, B, D, C); } base += 2 * (seg + 1); }
    return mk(pos, idx);
  }
  /* tubo de sección circular a lo largo de una línea de puntos [[x,y,z]…]; r puede ser función de t (0..1) */
  function tubo(P, r, seg, cerrado) {
    seg = seg || 6; const pos = [], idx = [], n = P.length, V = (a) => new T.Vector3(a[0], a[1], a[2]); let N = null;
    for (let i = 0; i < n; i++) {
      const a = V(P[Math.max(0, i - 1)]), b = V(P[Math.min(n - 1, i + 1)]), t = b.sub(a).normalize();
      if (!N) { N = Math.abs(t.y) < 0.9 ? new T.Vector3(0, 1, 0).cross(t).normalize() : new T.Vector3(1, 0, 0).cross(t).normalize(); } else { N = N.clone().sub(t.clone().multiplyScalar(N.dot(t))).normalize(); }
      const B = t.clone().cross(N), rr = typeof r === 'function' ? r(i / (n - 1)) : r;
      for (let k = 0; k <= seg; k++) { const a2 = k / seg * PI * 2, c = Math.cos(a2) * rr, s = Math.sin(a2) * rr; pos.push(P[i][0] + N.x * c + B.x * s, P[i][1] + N.y * c + B.y * s, P[i][2] + N.z * c + B.z * s); }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const A = i * (seg + 1) + k, B = A + 1, C = A + seg + 1, D = C + 1; idx.push(A, B, C, B, D, C); }
    if (cerrado) { /* el cierre se disimula: el último anillo coincide con el primero */ }
    return mk(pos, idx);
  }
  const barra = (a, b, r, seg) => tubo([a, b], r, seg || 6);
  const arco = (cx, cy, rad, a0, a1, r, n, seg, plano) => { const P = []; for (let i = 0; i <= (n || 10); i++) { const a = a0 + (a1 - a0) * i / (n || 10), x = Math.cos(a) * rad, y = Math.sin(a) * rad; P.push(plano === 'xz' ? [cx + x, cy, y] : [cx + x, cy + y, 0]); } return tubo(P, r, seg || 5); };
  const caja = (w, h, d) => new T.BoxGeometry(w, h, d);
  const bola = (r, s) => new T.SphereGeometry(r, s || 10, 7);
  /* superficie reglada: cinta con perfil en U (tobogán): recorre pts [[u,y]] con ancho w en v */
  function canal(pts, w, alto) {
    const pos = [], idx = [], n = pts.length, hw = w / 2;
    for (const [u, y] of pts) pos.push(u, y, -hw, u, y, hw, u, y + alto, -hw, u, y + alto, hw);
    for (let i = 0; i < n - 1; i++) { const a = i * 4, b = a + 4; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 2, a, b + 2, a, b, b + 2, a + 1, a + 3, b + 1, a + 3, b + 3, b + 1); }
    const g1 = mk(pos, idx), id2 = []; for (let i = 0; i < idx.length; i += 3) id2.push(idx[i], idx[i + 2], idx[i + 1]); return [g1, mk(pos, id2)];
  }

  /* d = { E, y0, Q, th, p, rng, hw, hd, c } ; devuelve true si dibujó el elemento */
  V3.ParqueObj = {
    dibujar(e, d) {
      const { E, y0, Q, th, rng, hw, hd } = d, mb = E.mb('plain'), qy = new T.Quaternion(), qe = new T.Quaternion(), eu = new T.Euler();
      const g = (geo, u, h, v, o, c) => { o = o || {}; const q = Q(u, v); qy.setFromAxisAngle(new T.Vector3(0, 1, 0), -th); eu.set(o.rx || 0, -(o.ry || 0), o.rz || 0, 'YXZ'); qe.setFromEuler(eu); V3.addGeo(mb, geo, new T.Matrix4().compose(new T.Vector3(q[0], y0 + h, q[1]), qy.clone().multiply(qe), new T.Vector3(1, 1, 1)), c); };
      const madera = col('7a5a3a'), maderaO = col('6b4e36'), hierro = col('3b4046'), metal = col('5c636b'), blanco = col('e8eef2');
      const piedra = col('d8d6ce'), piedraO = col('b7b2a4'), piedraC = col('cfc9ba'), agua = col('4aa8c8'), chorro = col('bfe8ff'), bronce = col('5f8a72');
      const hoja = (k) => col(['2f6a36', '2f8a3a', '3a8a5a', '4f9a48'][k % 4]);
      switch (e) {
        case 'fuente': { /* pila baja de piedra con labio, pedestal torneado, taza alta y surtidor con cascada */
          g(lathe([[0, 0], [3.35, 0], [3.35, 0.62], [3.5, 0.66], [3.5, 0.82], [3.12, 0.82], [3.1, 0.68], [3.0, 0.6], [0, 0.6]], 28), 0, 0, 0, 0, piedra);
          g(lathe([[3.5, 0.66], [3.5, 0.5], [3.38, 0.5]], 28), 0, 0, 0, 0, piedraO);
          g(lathe([[0, 0.66], [3.0, 0.66]], 28), 0, 0, 0, 0, agua);
          g(lathe([[0.9, 0.6], [0.8, 0.8], [0.55, 0.95], [0.38, 1.3], [0.3, 1.6], [0.42, 1.78], [0.3, 1.9], [0.22, 2.0]], 16, true), 0, 0, 0, 0, piedraC);
          g(lathe([[0.2, 2.0], [0.7, 2.08], [1.2, 2.25], [1.55, 2.5], [1.55, 2.6], [1.38, 2.6], [1.3, 2.45], [0.9, 2.35], [0, 2.3]], 24, true), 0, 0, 0, 0, piedra);
          g(lathe([[0, 2.46], [1.3, 2.46]], 24), 0, 0, 0, 0, agua);
          g(lathe([[0.22, 2.4], [0.16, 2.8], [0.2, 3.0], [0.1, 3.2], [0, 3.3]], 12, true), 0, 0, 0, 0, piedraC);
          g(lathe([[0, 3.3], [0.12, 3.4], [0.05, 3.9], [0, 4.0]], 8, true), 0, 0, 0, 0, chorro);
          for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a), P = []; for (let i = 0; i <= 8; i++) { const t = i / 8, r = 0.2 + t * 2.6; P.push([c * r, 3.35 + 0.9 * (1 - (2 * t - 1) * (2 * t - 1)) - t * 2.75 + (t < 0.5 ? 0 : 0), s * r]); } for (const q of P) q[1] = Math.max(0.62, q[1]); g(tubo(P, 0.035, 5), 0, 0, 0, 0, chorro); }
          for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2, c = Math.cos(a), s = Math.sin(a), P = []; for (let i = 0; i <= 6; i++) { const t = i / 6, r = 1.55 + t * 1.3; P.push([c * r, 2.5 - 1.88 * t * t, s * r]); } g(tubo(P, 0.03, 5), 0, 0, 0, 0, chorro); }
          for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; g(lathe([[0.13, 0], [0.13, 0.35], [0.09, 0.5], [0, 0.55]], 8, true), Math.cos(a) * 3.3, 0.82, Math.sin(a) * 3.3, 0, piedraC); }
          return true; }
        case 'banca': { /* listones de madera en asiento y respaldo inclinado, costados de hierro con brazos curvos */
          for (let i = 0; i < 4; i++) g(caja(1.9, 0.045, 0.1), 0, 0.46, -0.21 + i * 0.145, 0, madera);
          for (let i = 0; i < 3; i++) g(caja(1.9, 0.1, 0.035), 0, 0.68 + i * 0.15, 0.27 - i * 0.04, { rx: -0.17 }, madera);
          for (const s of [-0.86, 0.86]) {
            g(barra([s, 0, -0.26], [s, 0.46, -0.2], 0.028), 0, 0, 0, 0, hierro); g(barra([s, 0, 0.26], [s, 0.46, 0.2], 0.028), 0, 0, 0, 0, hierro);
            g(barra([s, 0.46, 0.24], [s, 1.08, 0.3], 0.025), 0, 0, 0, 0, hierro);
            g(tubo([[s, 0.46, -0.24], [s, 0.64, -0.26], [s, 0.74, -0.18], [s, 0.74, 0.04], [s, 0.7, 0.2]], 0.022, 5), 0, 0, 0, 0, hierro);
            g(barra([s - 0.05, 0.46, -0.2], [s + 0.05, 0.46, -0.2], 0.02), 0, 0, 0, 0, hierro);
          }
          g(barra([-0.86, 0.3, 0], [0.86, 0.3, 0], 0.015), 0, 0, 0, 0, hierro);
          return true; }
        case 'farola': { /* poste de fundición con basa y collares, brazo curvo y linterna de cristal con tejadillo */
          g(lathe([[0.26, 0], [0.26, 0.15], [0.2, 0.25], [0.14, 0.4], [0.1, 0.9], [0.13, 0.95], [0.09, 1.02], [0.07, 3.6], [0.09, 3.7], [0.07, 3.78]], 12, true), 0, 0, 0, 0, hierro);
          g(lathe([[0.1, 0], [0.12, 0.05], [0.12, 0.1], [0.1, 0.15]], 10), 0, 3.4, 0, 0, metal);
          g(arco(0.38, 3.78, 0.38, PI, PI / 2, 0.035, 8, 5), 0, 0, 0, 0, hierro);
          g(lathe([[0, 0], [0.17, 0], [0.22, 0.05], [0.28, 0.55], [0.22, 0.6], [0, 0.6]], 6), 0.38, 3.2, 0, 0, col('fff0b0'));
          g(lathe([[0.3, 0.55], [0.3, 0.62], [0.05, 0.9], [0.02, 1.0]], 6, true), 0.38, 3.2, 0, 0, hierro);
          g(bola(0.05), 0.38, 4.2, 0, 0, metal);
          return true; }
        case 'papelera': { /* cesto de malla verde con aros, tapa con boca y capuchón */
          g(lathe([[0, 0], [0.26, 0], [0.3, 0.05], [0.34, 0.85], [0, 0.85]], 14), 0, 0, 0, 0, col('2f6a46'));
          for (const h of [0.02, 0.4, 0.8]) g(lathe([[0.265 + h * 0.05, h], [0.355 + h * 0.01, h], [0.355 + h * 0.01, h + 0.05], [0.265 + h * 0.05, h + 0.05]], 14), 0, 0, 0, 0, col('23503a'));
          g(lathe([[0.36, 0.84], [0.36, 0.9], [0.25, 1.02], [0.14, 1.06], [0.14, 0.95]], 14), 0, 0, 0, 0, col('23503a'));
          return true; }
        case 'mesa': { /* mesa de pícnic: tablones con holgura, bancos unidos y patas en A */
          for (let i = 0; i < 5; i++) g(caja(2.4, 0.045, 0.15), 0, 0.76, -0.38 + i * 0.19, 0, madera);
          for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g(caja(2.4, 0.045, 0.14), 0, 0.46, s * (0.72 + i * 0.17), 0, madera);
          for (const u of [-0.85, 0.85]) {
            g(caja(0.07, 0.95, 0.07), u, 0.4, -0.3, { rx: 0.42 }, maderaO); g(caja(0.07, 0.95, 0.07), u, 0.4, 0.3, { rx: -0.42 }, maderaO);
            g(caja(0.06, 0.06, 2.0), u, 0.46, 0, 0, maderaO); g(caja(0.06, 0.06, 1.0), u, 0.74, 0, 0, maderaO);
          }
          g(caja(1.7, 0.05, 0.05), 0, 0.3, 0, 0, maderaO);
          return true; }
        case 'infantil': { infantil(d, g, { madera, maderaO, metal }); return true; }
        case 'estatua': { /* pedestal con molduras y figura de bronce con un brazo en alto */
          g(caja(3.2, 0.3, 3.2), 0, 0, 0, 0, piedraO); g(caja(2.6, 0.3, 2.6), 0, 0.3, 0, 0, piedraC); g(caja(2.0, 1.1, 2.0), 0, 0.6, 0, 0, piedra); g(caja(2.3, 0.16, 2.3), 0, 1.7, 0, 0, piedraC); g(caja(1.9, 0.1, 1.9), 0, 1.86, 0, 0, piedraO);
          const y = 1.96; g(barra([-0.17, y, 0], [-0.17, y + 0.95, 0], 0.11), 0, 0, 0, 0, bronce); g(barra([0.17, y, 0], [0.17, y + 0.95, 0], 0.11), 0, 0, 0, 0, bronce);
          g(lathe([[0.01, y + 0.9], [0.36, y + 0.95], [0.4, y + 1.5], [0.3, y + 2.0], [0.12, y + 2.1], [0.01, y + 2.12]], 12, true), 0, 0, 0, 0, bronce);
          g(barra([0.3, y + 1.95, 0], [0.62, y + 2.55, 0.1], 0.07), 0, 0, 0, 0, bronce); g(barra([-0.3, y + 1.9, 0], [-0.42, y + 1.2, 0.2], 0.07), 0, 0, 0, 0, bronce);
          g(bola(0.19, 10), 0, y + 2.3, 0, 0, bronce); g(bola(0.07, 6), 0.62, y + 2.58, 0.1, 0, bronce);
          return true; }
        case 'glorieta': { /* quiosco hexagonal: zócalo, columnas torneadas, barandilla, techo en cono con alero y remate */
          g(lathe([[0, 0], [3.6, 0], [3.6, 0.2], [3.3, 0.2], [0, 0.2]], 6), 0, 0, 0, PI / 6, piedraC);
          for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2, b = (k + 1) / 6 * PI * 2, x0 = Math.cos(a) * 3.1, z0 = Math.sin(a) * 3.1, x1 = Math.cos(b) * 3.1, z1 = Math.sin(b) * 3.1;
            g(lathe([[0.17, 0], [0.12, 0.2], [0.1, 2.9], [0.16, 3.0]], 8, true), x0, 0.2, z0, 0, blanco);
            if (k !== 0) { g(barra([x0, 0.75, z0], [x1, 0.75, z1], 0.035), 0, 0, 0, 0, blanco); g(barra([x0, 1.2, z0], [x1, 1.2, z1], 0.04), 0, 0, 0, 0, blanco); for (let i = 1; i < 6; i++) { const t = i / 6; g(barra([x0 + (x1 - x0) * t, 0.75, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, 1.2, z0 + (z1 - z0) * t], 0.02), 0, 0, 0, 0, blanco); } }
            g(barra([x0, 3.1, z0], [x1, 3.1, z1], 0.07), 0, 0, 0, 0, blanco); }
          g(lathe([[4.5, 3.1], [4.45, 3.25], [3.2, 3.4], [2.0, 4.25], [0.8, 4.9], [0.3, 5.3], [0.1, 5.5]], 6, true), 0, 0, 0, PI / 6, col('4a8f8a'));
          g(bola(0.14), 0, 5.55, 0, 0, col('d0b040')); g(barra([0, 5.5, 0], [0, 5.9, 0], 0.025), 0, 0, 0, 0, metal);
          for (const a of [0.5, 2.6, 4.7]) g(caja(1.1, 0.07, 0.4), Math.cos(a) * 2.3, 0.5, Math.sin(a) * 2.3, { ry: -a + PI / 2 }, madera);
          return true; }
        case 'pergola': { /* postes con capitel, vigas cruzadas de canto redondeado y enredadera */
          for (const u of [-3.4, -1.1, 1.1, 3.4]) for (const v of [-1.5, 1.5]) { g(lathe([[0.2, 0], [0.2, 0.12], [0.13, 0.2], [0.13, 2.6], [0.19, 2.7], [0.19, 2.85]], 8, true), u, 0, v, 0, blanco); }
          for (const v of [-1.5, 1.5]) g(caja(7.8, 0.28, 0.2), 0, 2.85, v, 0, blanco);
          for (let u = -3.6; u <= 3.7; u += 0.6) { g(caja(0.12, 0.14, 3.9), u, 3.13, 0, 0, madera); }
          for (let i = 0; i < 26; i++) { const u = -3.5 + rng() * 7, v = (rng() - 0.5) * 3.2; g(bola(0.28 + rng() * 0.2, 6), u, 3.25 + rng() * 0.15, v, 0, hoja(i)); }
          g(caja(5.6, 0.06, 0.55), 0, 0.46, 0, 0, madera); g(caja(5.6, 0.06, 0.5), 0, 0.46, -0.65, 0, madera); for (const u of [-2.5, 2.5]) g(caja(0.1, 0.46, 1.2), u, 0, -0.3, 0, maderaO);
          return true; }
        case 'flores': { /* parterre con borde de piedra redondeado, mata verde y flores sobre tallos */
          const c = d.c, W = c.w - 0.2, D = c.d - 0.2;
          for (const [u, v, w, dd] of [[0, -D / 2, W, 0.3], [0, D / 2, W, 0.3], [-W / 2, 0, 0.3, D], [W / 2, 0, 0.3, D]]) g(caja(w + 0.1, 0.34, dd + 0.1), u, 0, v, 0, piedraO);
          g(caja(W - 0.3, 0.3, D - 0.3), 0, 0, 0, 0, col('5a4030'));
          const cols = [col('e0507a'), col('f2c94c'), col('b06ae0'), col('ff8a3c'), col('f4f0e6')];
          for (let i = 0; i < 70; i++) { const u = (rng() - 0.5) * (W - 0.6), v = (rng() - 0.5) * (D - 0.6), h = 0.28 + rng() * 0.45; g(barra([0, 0.28, 0], [0, h + 0.28, 0], 0.012, 4), u, 0, v, 0, hoja(1)); g(bola(0.09 + rng() * 0.05, 5), u, h + 0.3, v, 0, cols[(i * 7 + ((rng() * 3) | 0)) % 5]); if (i % 3 === 0) g(bola(0.2, 6), u + 0.1, 0.35, v, 0, hoja(i)); }
          return true; }
        case 'seto': { /* cadena de matas redondeadas sobre un núcleo, no un bloque */
          const L = d.c.w, ne = Math.max(2, Math.round(L / 0.8)); g(caja(L - 0.4, 0.6, d.c.d * 0.7), 0, 0.2, 0, 0, hoja(0));
          for (let i = 0; i < ne; i++) { const u = -L / 2 + 0.4 + (L - 0.8) * i / (ne - 1), r = 0.55 + rng() * 0.12; g(bola(r, 8), u, 0.65 + rng() * 0.12, (rng() - 0.5) * 0.15, 0, hoja(i)); }
          return true; }
        case 'estanque': { /* orilla de rocas, agua con nenúfares y juncos con espigas */
          const r = 6.2, o = [], a = []; for (let k = 0; k < 18; k++) { const t = k / 18 * PI * 2, rr = r * (1 + 0.1 * Math.sin(t * 3 + d.p.u)); o.push(Q(Math.cos(t) * rr, Math.sin(t) * rr)); a.push(Q(Math.cos(t) * (rr - 0.8), Math.sin(t) * (rr - 0.8))); }
          E.flat(o, y0 + 0.1, col('9d9a90')); E.flat(a, y0 + 0.13, col('3a8fb0'));
          for (let k = 0; k < 26; k++) { const t = k / 26 * PI * 2 + rng() * 0.1, rr = r * (1 + 0.1 * Math.sin(t * 3 + d.p.u)) - 0.1 + rng() * 0.5, s = 0.35 + rng() * 0.35; g(bola(1, 6), Math.cos(t) * rr, 0.15, Math.sin(t) * rr, { ry: rng() * 6 }, [piedraO, piedraC, col('9d9a90')][k % 3]); const gg = bola(1, 6); gg.scale(s * 1.3, s * 0.7, s); g(gg, Math.cos(t) * rr, 0.1 + s * 0.3, Math.sin(t) * rr, { ry: rng() * 6 }, [piedraO, piedraC, col('9d9a90')][k % 3]); }
          for (let k = 0; k < 9; k++) { const t = k * 0.85 + rng(), rr = 4.0 + rng() * 1.3, h = 1.3 + rng() * 0.7, u = Math.cos(t) * rr, v = Math.sin(t) * rr; g(barra([0, 0.1, 0], [(rng() - 0.5) * 0.2, h, (rng() - 0.5) * 0.2], 0.03, 4), u, 0, v, 0, col('6f8a3c')); if (k % 2 === 0) g(barra([0, h - 0.05, 0], [0, h + 0.3, 0], 0.07, 5), u, 0, v, 0, col('6b4e36')); }
          for (const [u, v, s] of [[1.5, 0.5, 0.5], [-1.8, -1.5, 0.42], [0.4, -2.4, 0.38]]) { const lp = lathe([[0, 0], [s, 0], [s, 0.03]], 10); g(lp, u, 0.15, v, 0, col('4f9a52')); g(bola(0.1, 5), u + 0.1, 0.2, v, 0, col('f4f0e6')); }
          return true; }
        case 'quiosco': { /* puesto con mostrador, toldo a rayas inclinado y rótulo de helado */
          const c = d.c; g(caja(c.w - 0.8, 2.7, c.d - 0.7), 0, 0, 0.15, 0, col('e9d9b0')); g(caja(c.w - 0.4, 0.2, c.d - 0.3), 0, 2.7, 0.1, 0, col('d9453a'));
          g(caja(c.w - 1.6, 1.1, 0.12), 0, 1.0, -hd + 0.46, 0, col('3a4a58')); g(caja(c.w - 1.0, 0.07, 0.5), 0, 0.98, -hd + 0.25, 0, madera); g(caja(c.w - 1.2, 1.0, 0.08), 0, 0, -hd + 0.3, 0, maderaO);
          const n = Math.max(4, Math.round((c.w - 0.4) / 0.5)); for (let i = 0; i < n; i++) { const u = -(c.w - 0.4) / 2 + (c.w - 0.4) * (i + 0.5) / n; g(caja((c.w - 0.4) / n, 0.04, 1.3), u, 2.35, -hd + 0.75, { rx: 0.45 }, i % 2 ? blanco : col('d9453a')); g(bola(0.15, 6), u, 2.05, -hd + 0.18, 0, i % 2 ? blanco : col('d9453a')); }
          g(lathe([[0.12, 0], [0.09, 0.4], [0, 0.45]], 8, true), 0, 3.0, 0.1, PI, col('e8c9a0')); g(bola(0.22, 8), 0, 3.55, 0.1, 0, col('e0507a')); g(bola(0.17, 8), 0, 3.85, 0.1, 0, col('f4f0e6'));
          return true; }
        default: return false;
      }
    },
  };

  /* zona infantil: arenero con troncos, columpios con cadenas, tobogán con escalera, balancín y caballito de resorte */
  function infantil(d, g, M) {
    const { hw, hd, E, y0, Q } = d, { madera, maderaO, metal } = M, rojo = col('d9453a'), azul = col('2a6fb0'), amar = col('f2c94c'), verde = col('2a9d5a'), rosa = col('e0507a'), negro = col('1c1c1e');
    E.flat([Q(-hw, -hd), Q(hw, -hd), Q(hw, hd), Q(-hw, hd)], y0 + 0.1, col('d9c48f'));
    for (let u = -hw + 0.5; u < hw; u += 1.0) { g(barra([-0.5, 0, 0], [0.5, 0, 0], 0.13, 7), u, 0.15, -hd + 0.1, 0, maderaO); g(barra([-0.5, 0, 0], [0.5, 0, 0], 0.13, 7), u, 0.15, hd - 0.1, 0, maderaO); }
    for (let v = -hd + 0.5; v < hd; v += 1.0) { g(barra([0, 0, -0.5], [0, 0, 0.5], 0.13, 7), -hw + 0.1, 0.15, v, 0, maderaO); g(barra([0, 0, -0.5], [0, 0, 0.5], 0.13, 7), hw - 0.1, 0.15, v, 0, maderaO); }
    /* columpios: dos A de tubo rojo con travesaño; cadenas y asientos de goma */
    const us = -2.8;
    for (const v of [-2.4, 2.4]) { for (const s of [-1, 1]) g(barra([0, 0, 0], [0.9 * s, 2.6, 0], 0.06, 7).translate(0, 0, 0), us, 0.1, v, 0, rojo); }
    g(barra([-0.0, 2.7, -2.5], [0, 2.7, 2.5], 0.07, 8), us, 0.1, 0, 0, rojo);
    /* cada pata va en el plano u-y: la barra de arriba descansa sobre las uniones */
    for (const v of [-2.4, 2.4]) g(barra([-0.92, 2.65, 0], [0.92, 2.65, 0], 0.05, 6), us, 0.1, v, 0, rojo);
    for (const v of [-0.95, 0.95]) {
      for (const s of [-0.2, 0.2]) g(barra([0, 2.65, 0], [0, 0.72, 0], 0.012, 4), us, 0.1, v + s, 0, metal);
      g(caja(0.34, 0.05, 0.5), us, 0.74, v, 0, negro); g(caja(0.3, 0.03, 0.46), us, 0.79, v, 0, azul);
    }
    /* tobogán: torre con plataforma, barandilla, escalera y rampa curva */
    const tu = 3.7, tv = 1.6;
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) g(barra([0, 0, 0], [0, 2.1, 0], 0.045, 6), tu + a, 0.1, tv + b, 0, amar);
    g(caja(1.1, 0.08, 1.1), tu, 2.1, tv, 0, madera); g(caja(1.1, 0.45, 0.06), tu, 2.18, tv - 0.55, 0, azul); g(caja(1.1, 0.45, 0.06), tu, 2.18, tv + 0.55, 0, azul);
    g(barra([0, 0.1, 0], [0, 3.0, 0], 0.04, 6), tu + 0.5, 0.1, tv - 0.5, 0, rosa); g(barra([0, 0.1, 0], [0, 3.0, 0], 0.04, 6), tu + 0.5, 0.1, tv + 0.5, 0, rosa);
    for (const s of [-0.28, 0.28]) g(barra([0, 0, 0], [-1.15, 2.0, 0], 0.03, 5), tu + 1.75, 0.1, tv + s, 0, metal);
    for (let i = 0; i < 6; i++) { const t = (i + 0.6) / 6.6; g(caja(0.04, 0.04, 0.6), tu + 1.75 - 1.15 * t, 0.1 + 2.0 * t, tv, 0, metal); }
    const rampa = []; for (let i = 0; i <= 12; i++) { const t = i / 12, u = tu - 0.55 - t * 3.0, y = 0.1 + 0.4 + 1.65 * Math.pow(1 - t, 1.9) + 0.0; rampa.push([u, y]); }
    for (const gg of canal(rampa, 0.8, 0.14)) g(gg, 0, 0, tv, 0, col('c8d0d6'));
    g(caja(0.1, 0.4, 0.8), tu - 3.55, 0.1, tv, 0, col('c8d0d6'));
    /* balancín */
    g(caja(0.3, 0.45, 0.3), 0, 0.1, -3.0, 0, metal); g(caja(0.12, 0.7, 0.1), 0, 0.1, -3.0, 0, metal);
    g(caja(3.0, 0.09, 0.3), 0, 0.55, -3.0, { rz: 0.17 }, verde);
    for (const s of [-1, 1]) { g(caja(0.3, 0.04, 0.3), s * 1.3, 0.55 + s * -0.21 + 0.25, -3.0, 0, madera); g(barra([0, 0, 0], [0, 0.28, 0], 0.015, 4), s * 1.05, 0.55 - s * 0.19 + 0.12, -3.0, 0, metal); }
    /* caballito de resorte */
    const cu = 0.2, cv = 2.7;
    g(lathe([[0.3, 0], [0.28, 0.04], [0.1, 0.06]], 10), cu, 0.1, cv, 0, rojo);
    for (let i = 0; i < 4; i++) g(arco(0, 0.18 + i * 0.1, 0.09, 0, PI * 2, 0.018, 8, 4, 'xz'), cu, 0.1, cv, 0, metal);
    g(barra([-0.35, 0.62, 0], [0.35, 0.68, 0], 0.15, 7), cu, 0.1, cv, 0, amar); g(barra([0.35, 0.68, 0], [0.55, 1.0, 0], 0.09, 7), cu, 0.1, cv, 0, amar); g(bola(0.12, 7), cu + 0.6, 1.1, cv, 0, amar);
    g(caja(0.3, 0.04, 0.3), cu - 0.05, 0.78, cv, 0, azul); g(barra([0, 0, -0.18], [0, 0, 0.18], 0.015, 4), cu + 0.45, 1.05, cv, 0, metal);
  }
})();
