/* Vallesol v3 — gente: figuras humanas articuladas (cabeza, pelo, torso, dos piernas y dos brazos que se mueven) con varios tipos de peatón,
   y las escenas con bicicleta, perro, cochecito, bolsas, mochila y casco. Todo va en InstancedMesh (una malla por pieza), así que cuesta casi nada.
   La usan el tráfico (peatones y ciclistas, autos.js) y las obras (obreros, obras.js). También entra y sale de los edificios por sus puertas.
   API: V3.Gente.nuevo(rnd) -> campos para el peatón · avanza(p, dt, v) · ini() / fig(f) / fin() · vida(tráfico, p, dt) · dentro(tráfico, dt). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, rnd = Math.random;
  const C = (h) => new T.Color(h);
  const PIEL = [V3.PAL.c_f1c9a5, V3.PAL.c_e0ac86, V3.PAL.c_c68a62, V3.PAL.c_b07a52, V3.PAL.c_9a6440, V3.PAL.c_8a5636].map(C);
  const PELO = [V3.PAL.c_15110e, V3.PAL.c_2a1c12, V3.PAL.c_4a2e1a, V3.PAL.c_8a5a2b, V3.PAL.c_c9a060, V3.PAL.c_a8421f, V3.PAL.c_8a8a88, V3.PAL.c_e8e6e0].map(C);
  const CAMISA = [V3.PAL.c_c9302c, V3.PAL.c_2c5fa8, V3.PAL.c_e8e8e8, V3.PAL.c_3d7a4a, V3.PAL.c_d9b13b, V3.PAL.c_7a4a8a, V3.PAL.c_2a2d31, V3.PAL.c_e07a30, V3.PAL.c_4fa3b8, V3.PAL.c_d96a8a, V3.PAL.c_8fb04a, V3.PAL.c_5a6a7a].map(C);
  const PANT = [V3.PAL.c_2f4a78, V3.PAL.c_1f2226, V3.PAL.c_8a7a5a, V3.PAL.c_6a6a6e, V3.PAL.c_4a3a2c, V3.PAL.c_3a4a3a, V3.PAL.c_7a8aa8].map(C);
  const ABRIGO = [V3.PAL.c_3a3a40, V3.PAL.c_5a6a7a, V3.PAL.c_6a4a3a, V3.PAL.c_2a2d31, V3.PAL.c_8a7a5a].map(C);
  const TRAJE = [V3.PAL.c_23262c, V3.PAL.c_2e3a52, V3.PAL.c_4a4a4e, V3.PAL.c_3a2e2a].map(C);
  const BICI = [V3.PAL.c_c9302c, V3.PAL.c_2c5fa8, V3.PAL.c_2a2d31, V3.PAL.c_3d7a4a, V3.PAL.c_e07a30, V3.PAL.c_e8e8e8].map(C);
  const PERRO = [V3.PAL.c_6e4a2a, V3.PAL.c_1c1a18, V3.PAL.c_e6dccb, V3.PAL.c_b88a4a, V3.PAL.c_8a8480, V3.PAL.c_9a5a2a].map(C);
  const ZAPATO = [V3.PAL.c_1c1a18, V3.PAL.c_2a2420, V3.PAL.c_4a3a2c, V3.PAL.c_e8e8e8, V3.PAL.c_2c3a5a, V3.PAL.c_7a2a2a, V3.PAL.c_3a3a3e].map(C);
  const AMARILLO = C(V3.PAL.c_f2c230), NARANJA = C(V3.PAL.c_f07a1a), BLANCO = C(V3.PAL.c_f2f2ee), GRIS = C(V3.PAL.c_8a8a8a), NEGRO = C(V3.PAL.c_202226), CARRO = [V3.PAL.c_4a6aa8, V3.PAL.c_c0505a, V3.PAL.c_4a9a6a].map(C);
  const pick = (a) => a[(rnd() * a.length) | 0];

  /* ---------- geometría: cajas con color por vértice (blanco = el color de instancia manda) ---------- */
  function cajas(parts) {
    const P = [], N = [], Cc = [], I = []; let n = 0;
    for (const [x0, x1, y0, y1, z0, z1, c] of parts) {
      const col = c || [1, 1, 1];
      const F = [[[1, 0, 0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[-1, 0, 0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], [[0, 1, 0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]],
        [[0, -1, 0], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]], [[0, 0, 1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]], [[0, 0, -1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]]];
      for (const f of F) { for (let k = 1; k < 5; k++) { P.push(...f[k]); N.push(...f[0]); Cc.push(col[0], col[1], col[2]); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I);
    return g;
  }
  /* rueda: anillo plano en el plano XY (eje lateral = Z) con grosor */
  function anillo(re, ri, hz, n) {
    const P = [], N = [], Cc = [], I = []; let k = 0; const v = (x, y, z, nx, ny, nz) => { P.push(x, y, z); N.push(nx, ny, nz); Cc.push(0.15, 0.15, 0.15); return k++; };
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      let q = [v(re * c0, re * s0, -hz, c0, s0, 0), v(re * c1, re * s1, -hz, c1, s1, 0), v(re * c1, re * s1, hz, c1, s1, 0), v(re * c0, re * s0, hz, c0, s0, 0)]; I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      q = [v(re * c0, re * s0, hz, 0, 0, 1), v(re * c1, re * s1, hz, 0, 0, 1), v(ri * c1, ri * s1, hz, 0, 0, 1), v(ri * c0, ri * s0, hz, 0, 0, 1)]; I.push(q[0], q[3], q[2], q[0], q[2], q[1]);
      q = [v(re * c0, re * s0, -hz, 0, 0, -1), v(re * c1, re * s1, -hz, 0, 0, -1), v(ri * c1, ri * s1, -hz, 0, 0, -1), v(ri * c0, ri * s0, -hz, 0, 0, -1)]; I.push(q[0], q[2], q[3], q[0], q[1], q[2]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); return g;
  }

  /* piezas redondeadas: elipsoides y troncos de cono unidos en una sola geometría con color por vértice */
  const _m4 = new T.Matrix4();
  function unir(list) {
    const P = [], N = [], Cc = [], I = []; let n = 0;
    for (const [g0, sx, sy, sz, cx, cy, cz, c] of list) {
      const g = g0.clone(); g.applyMatrix4(_m4.makeScale(sx, sy, sz).setPosition(cx, cy, cz)); const p = g.attributes.position.array, nn = g.attributes.normal.array, ix = g.index.array, col = c || [1, 1, 1];
      for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(nn[i], nn[i + 1], nn[i + 2]); Cc.push(col[0], col[1], col[2]); }
      for (let i = 0; i < ix.length; i++) I.push(ix[i] + n); n += p.length / 3; g.dispose();
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); return g;
  }
  const ESF = new T.SphereGeometry(1, 12, 9), CAPA = new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), CIL = (a, b, h, seg) => { const g = new T.CylinderGeometry(a, b, h, seg || 10); return g; };
  const esf = (rx, ry, rz, x, y, z, c) => [ESF, rx, ry, rz, x, y, z, c];
  /* tronco de cono que cuelga desde su origen hacia abajo (miembros) */
  const cuelga = (r0, r1, len, x, z, c) => { const g = CIL(r0, r1, len, 9); g.translate(0, -len / 2, 0); return [g, 1, 1, 1, x || 0, 0, z || 0, c]; };
  const OJO = [0.06, 0.05, 0.045];
  const ZAP = [0.22, 0.22, 0.24];
  const GEO = {
    cab: unir([esf(0.094, 0.115, 0.087, 0, 0.118, 0), esf(0.075, 0.07, 0.074, 0.012, 0.05, 0), esf(0.017, 0.026, 0.018, 0.09, 0.092, 0), esf(0.014, 0.02, 0.02, 0.083, 0.07, 0), esf(0.019, 0.032, 0.014, -0.004, 0.115, -0.088), esf(0.019, 0.032, 0.014, -0.004, 0.115, 0.088),
      esf(0.011, 0.006, 0.03, 0.084, 0.153, -0.037, [0.14, 0.1, 0.08]), esf(0.011, 0.006, 0.03, 0.084, 0.153, 0.037, [0.14, 0.1, 0.08]), esf(0.009, 0.005, 0.03, 0.082, 0.047, 0, [0.5, 0.2, 0.2])]),
    ojos: unir([esf(0.009, 0.0105, 0.0125, 0.084, 0.123, -0.037), esf(0.009, 0.0105, 0.0125, 0.084, 0.123, 0.037), esf(0.0085, 0.0085, 0.0085, 0.0905, 0.123, -0.037, [0.12, 0.08, 0.05]), esf(0.0085, 0.0085, 0.0085, 0.0905, 0.123, 0.037, [0.12, 0.08, 0.05])]),
    barba: unir([esf(0.078, 0.07, 0.08, 0.008, 0.045, 0), esf(0.014, 0.018, 0.04, 0.083, 0.07, 0)]),
    rizo: unir([esf(0.125, 0.12, 0.12, -0.02, 0.15, 0)]),
    mono: unir([esf(0.045, 0.045, 0.045, -0.1, 0.19, 0)]),
    col: unir([[(() => { const g = CIL(0.058, 0.066, 0.035, 10); g.translate(0, 0.0, 0); return g; })(), 1, 1, 1, 0, 0, 0]]),
    cint: unir([[(() => { const g = CIL(1, 1, 0.035, 14); return g; })(), 0.098, 1, 0.168, 0, 0, 0]]),
    pel: unir([[CAPA, 0.1, 0.11, 0.094, -0.012, 0.148, 0], esf(0.075, 0.095, 0.088, -0.04, 0.105, 0)]),
    pelL: unir([esf(0.06, 0.21, 0.1, -0.08, -0.04, 0)]),
    tor: unir([[(() => { const g = CIL(1, 0.86, 0.54, 16); g.translate(0, 0.27, 0); return g; })(), 0.104, 1, 0.178, 0, 0, 0], esf(0.098, 0.05, 0.195, 0, 0.535, 0), esf(0.1, 0.075, 0.158, 0, 0.03, 0)]),
    pie: cajas([[-0.09, 0.09, -0.74, 0, -0.085, 0.085], [-0.09, 0.17, -0.85, -0.74, -0.085, 0.085, ZAP]]),
    bra: cajas([[-0.06, 0.06, -0.58, 0.03, -0.06, 0.06]]),
    muslo: unir([cuelga(0.1, 0.075, 0.42), esf(0.1, 0.1, 0.1, 0, 0, 0), esf(0.076, 0.076, 0.076, 0, -0.42, 0)]),
    pant: unir([cuelga(0.07, 0.05, 0.36), esf(0.07, 0.07, 0.07, 0, 0, 0)]),
    zap: unir([esf(0.14, 0.042, 0.072, 0.065, -0.042, 0, [0.22, 0.22, 0.24]), esf(0.06, 0.05, 0.062, -0.02, -0.05, 0, [0.16, 0.16, 0.18])]),
    brazoA: unir([cuelga(0.056, 0.046, 0.3), esf(0.062, 0.062, 0.062, 0, 0, 0)]),
    ante: unir([cuelga(0.046, 0.036, 0.27), esf(0.047, 0.047, 0.047, 0, 0, 0)]),
    mano: unir([esf(0.036, 0.052, 0.03, 0, -0.045, 0)]),
    cuello: unir([[(() => { const g = CIL(0.04, 0.046, 0.1, 8); g.translate(0, 0.04, 0); return g; })(), 1, 1, 1, 0, 0, 0]]),
    fal: unir([[(() => { const g = CIL(0.16, 0.27, 0.34, 14); g.translate(0, -0.17, 0); return g; })(), 1, 1, 0.85, 0, 0, 0]]),
    abr: unir([[(() => { const g = CIL(0.16, 0.215, 0.88, 14); g.translate(0, 0.1, 0); return g; })(), 0.75, 1, 1.2, 0, 0, 0]]),
    gorra: unir([esf(0.105, 0.075, 0.098, -0.005, 0.2, 0), esf(0.09, 0.012, 0.08, 0.12, 0.192, 0)]),
    casco: unir([esf(0.115, 0.09, 0.115, 0, 0.2, 0), [(() => { const g = CIL(0.15, 0.15, 0.015, 14); g.translate(0.02, 0.18, 0); return g; })(), 1, 1, 1, 0, 0, 0]]),
    para: unir([[(() => { const g = CIL(0.012, 0.012, 0.95, 6); g.translate(0, -0.03, 0); return g; })(), 1, 1, 1, 0, 0, 0, [0.12, 0.12, 0.12]], [(() => { const g = CIL(0.02, 0.62, 0.2, 14); g.translate(0, 0.46, 0); return g; })(), 1, 1, 1, 0, 0, 0]]),
    gafas: unir([esf(0.012, 0.022, 0.032, 0.093, 0.123, -0.037, [0.05, 0.05, 0.07]), esf(0.012, 0.022, 0.032, 0.093, 0.123, 0.037, [0.05, 0.05, 0.07]), esf(0.01, 0.006, 0.04, 0.092, 0.13, 0, [0.05, 0.05, 0.07])]),
    bufa: unir([[CIL(0.072, 0.08, 0.075, 12), 1, 1, 1, 0, 0, 0]]),
    moch: cajas([[-0.2, -0.12, 0.04, 0.5, -0.14, 0.14]]),
    mochG: cajas([[-0.26, -0.12, 0.0, 0.62, -0.19, 0.19]]),
    malet: cajas([[-0.1, 0.1, -0.3, -0.02, -0.03, 0.03]]),
    bolsa: cajas([[-0.07, 0.07, -0.3, -0.04, -0.07, 0.07]]),
    cuadro: cajas([[-0.45, 0.45, 0.36, 0.4, -0.02, 0.02], [-0.24, -0.2, 0.36, 0.86, -0.02, 0.02], [0.36, 0.4, 0.36, 0.96, -0.02, 0.02], [0.33, 0.45, 0.94, 0.98, -0.21, 0.21, [0.2, 0.2, 0.2]], [-0.32, -0.1, 0.86, 0.9, -0.05, 0.05, [0.2, 0.2, 0.2]], [-0.08, 0.08, 0.3, 0.34, -0.12, 0.12, [0.25, 0.25, 0.25]]]),
    rueda: anillo(0.34, 0.3, 0.03, 16),
    rad: cajas([[-0.33, 0.33, -0.008, 0.008, -0.004, 0.004]]),
    corr: cajas([[0, 1, -0.006, 0.006, -0.006, 0.006]]),
    coche: cajas([[-0.3, 0.35, 0.3, 0.42, -0.2, 0.2], [-0.3, -0.26, 0.42, 0.82, -0.2, 0.2], [-0.3, 0.2, 0.7, 0.82, -0.2, 0.2], [-0.35, -0.3, 0.42, 0.95, -0.17, 0.17, [0.2, 0.2, 0.2]], [-0.28, -0.2, 0.08, 0.32, -0.23, -0.2, [0.15, 0.15, 0.15]], [-0.28, -0.2, 0.08, 0.32, 0.2, 0.23, [0.15, 0.15, 0.15]], [0.27, 0.34, 0.08, 0.3, -0.23, -0.2, [0.15, 0.15, 0.15]], [0.27, 0.34, 0.08, 0.3, 0.2, 0.23, [0.15, 0.15, 0.15]]]),
  };
  /* normales suaves (vértices iguales comparten normal) y oclusión ambiental horneada en el color: sin más polígonos ni llamadas de dibujo */
  function suaviza(ge, reg) {
    const P = ge.attributes.position.array, n = P.length / 9, N = new Float32Array(P.length), acc = new Map(), FN = new Float32Array(n * 3), key = (i) => Math.round(P[i] * 400) + ',' + Math.round(P[i + 1] * 400) + ',' + Math.round(P[i + 2] * 400), CR = 0.55; /* ángulo de pliegue ~57°: suaviza el cuerpo pero conserva nariz, mentón y pliegues de la ropa */
    for (let t = 0; t < n; t++) {
      const o = t * 9, ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], vx = P[o + 6] - P[o], vy = P[o + 7] - P[o + 1], vz = P[o + 8] - P[o + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; FN[t * 3] = nx; FN[t * 3 + 1] = ny; FN[t * 3 + 2] = nz; /* sin normalizar: pesa por área */
      for (let v = 0; v < 3; v++) { const k = key(o + v * 3); let a = acc.get(k); if (!a) acc.set(k, a = []); a.push(t); }
    }
    const col = new Float32Array(P.length);
    for (let t = 0; t < n; t++) {
      const fl = Math.hypot(FN[t * 3], FN[t * 3 + 1], FN[t * 3 + 2]) || 1, fx0 = FN[t * 3] / fl, fy0 = FN[t * 3 + 1] / fl, fz0 = FN[t * 3 + 2] / fl;
      for (let v = 0; v < 3; v++) {
        const i = t * 9 + v * 3; let sx = 0, sy = 0, sz = 0;
        for (const u of acc.get(key(i))) { const ul = Math.hypot(FN[u * 3], FN[u * 3 + 1], FN[u * 3 + 2]) || 1; if ((FN[u * 3] * fx0 + FN[u * 3 + 1] * fy0 + FN[u * 3 + 2] * fz0) / ul > CR) { sx += FN[u * 3]; sy += FN[u * 3 + 1]; sz += FN[u * 3 + 2]; } }
        const l = Math.hypot(sx, sy, sz) || 1; N[i] = sx / l; N[i + 1] = sy / l; N[i + 2] = sz / l;
        /* AO: más oscuro hacia abajo y hacia dentro del cuerpo (axilas, entrepierna, bajo el mentón) */
        const y = P[i + 1], lado = Math.abs(P[i + 2]), ao = 1 - 0.2 * Math.max(0, -N[i + 1]) - (y < 0 && lado < 0.09 ? 0.14 * Math.min(1, (0.09 - lado) / 0.09) : 0) - (reg === 'pelo' ? 0.06 : 0) - (y < -0.78 ? 0.06 : 0);
        const g = Math.max(0.55, ao); col[i] = col[i + 1] = col[i + 2] = g;
      }
    }
    ge.setAttribute('normal', new T.BufferAttribute(N, 3)); ge.setAttribute('color', new T.BufferAttribute(col, 3));
  }
  const CAP = { para: 1, gafas: 1, bufa: 1, cab: 1, ojos: 1, barba: 1, rizo: 1, mono: 1, col: 1, cint: 1, pel: 1, pelL: 1, tor: 1, pie: 2, bra: 2, muslo: 2, pant: 2, zap: 2, brazoA: 2, ante: 2, mano: 2, cuello: 1, fal: 1, abr: 1, gorra: 1, casco: 1, moch: 1, mochG: 1, malet: 1, bolsa: 2, cuadro: 1, rueda: 2, rad: 4,   corr: 1, coche: 1 };
  const MAXF = V3.Perfil.ligero ? 300 : 800; /* APK: menos gente a la vez */

  /* ---------- tipos de persona ----------
     s = escala, vel = factor de velocidad, cad = pasos por metro (cadencia), w = frecuencia al aparecer */
  /* modelo real (CC0): una pieza por sexo × pose × región de color */
  const RMOD = ['cam', 'ant', 'pan', 'piel', 'pelo', 'zap'];
  if (V3.GenteDatos) for (const sx of ['m', 'f']) for (let po = 0; po < 5; po++) for (const r of RMOD) {
    const bin = atob(V3.GenteDatos[sx][r][po]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const q = new Int16Array(u.buffer), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] * 0.4167 / 5000;
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(p, 3)); suaviza(ge, r); GEO['h' + sx + po + r] = ge; CAP['h' + sx + po + r] = 1;
  }
  /* pose sentada (5): se deriva de la pose parada doblando las piernas por la cadera (muslo hacia adelante) y la rodilla (pierna hacia abajo) */
  if (V3.GenteDatos) for (const sx of ['m', 'f']) for (const r of RMOD) {
    const src = GEO['h' + sx + '0' + r], ge = src.clone(), a = ge.attributes.position.array, K = -0.42;
    if (r === 'pan' || r === 'zap') for (let i = 0; i < a.length; i += 3) {
      const x = a[i], y = a[i + 1]; if (y >= 0) continue;
      if (y > K) { a[i] = -y; a[i + 1] = x - 0.09; } else { a[i] = -K + x; a[i + 1] = -0.09 + (y - K); }
    }
    ge.attributes.position.needsUpdate = true; suaviza(ge, r); GEO['h' + sx + '5' + r] = ge; CAP['h' + sx + '5' + r] = 1;
  }
  /* animales (CC0 Quaternius): cuerpo + 4 patas con pivote en la cadera/hombro; las patas se balancean al caminar */
  const ANI = {};
  if (V3.AnimalesDatos) for (const nom in V3.AnimalesDatos) {
    const A = V3.AnimalesDatos[nom], rec = { H: A.H, patas: [] };
    for (const k in A.parts) {
      const P = A.parts[k], bin = atob(P.p), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const q = new Int16Array(u.buffer), pos = new Float32Array(q.length), col = new Float32Array(q.length), ci = atob(P.c);
      for (let i = 0; i < q.length; i++) pos[i] = q[i] / 1000;
      for (let t = 0; t < ci.length; t++) { const c = P.pal[ci.charCodeAt(t)]; for (let v = 0; v < 3; v++) { const o = t * 9 + v * 3; col[o] = Math.pow(c[0], 0.45); col[o + 1] = Math.pow(c[1], 0.45); col[o + 2] = Math.pow(c[2], 0.45); } }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(pos, 3)); ge.setAttribute('color', new T.BufferAttribute(col, 3)); ge.computeVertexNormals();
      const id = 'an' + nom + k; GEO[id] = ge; CAP[id] = k === 'b' ? 60 : 60; if (k === 'b') rec.b = id; else rec.patas.push({ id, pv: P.pv, d: +k[1] });
    }
    ANI[nom] = rec;
  }
  const PERF = {
    adulto: { w: 24, s: 1, vel: 1, cad: 4.4 }, ofi: { w: 11, s: 1, vel: 1.1, cad: 4.4 }, estu: { w: 9, s: 0.94, vel: 1.05, cad: 4.6 }, nino: { w: 7, s: 0.6, vel: 0.9, cad: 6.4 },
    anc: { w: 8, s: 0.95, vel: 0.62, cad: 5.0 }, dep: { w: 6, s: 1, vel: 2.1, cad: 2.7 }, obr: { w: 4, s: 1.02, vel: 1, cad: 4.4 }, tur: { w: 4, s: 1, vel: 0.8, cad: 4.6 },
    perro: { w: 8, s: 1, vel: 0.9, cad: 4.6 }, coche: { w: 4, s: 1, vel: 0.85, cad: 4.6 }, bolsas: { w: 4, s: 1, vel: 0.9, cad: 4.6 }, bici: { w: 0, s: 1, vel: 3.1, cad: 2.4 },
  };
  const LISTA = Object.keys(PERF).filter((k) => PERF[k].w), TOT = LISTA.reduce((a, k) => a + PERF[k].w, 0);
  const NOMBRE = { adulto: 'Peatón', ofi: 'Oficinista', estu: 'Estudiante', nino: 'Niño', anc: 'Persona mayor', dep: 'Corredor', obr: 'Obrero', tur: 'Turista', perro: 'Paseando al perro', coche: 'Con cochecito', bolsas: 'De compras', bici: 'Ciclista' };

  function nuevo(esBici, forz) {
    let t = 'adulto'; if (forz) t = forz; else if (esBici) t = 'bici'; else { const W = LISTA.map((k) => PERF[k].w * (V3.Etapas ? V3.Etapas.peso(k) : 1)); let r = rnd() * W.reduce((a, b) => a + b, 0); for (let q = 0; q < LISTA.length; q++) { const k = LISTA[q]; r -= W[q]; if (r <= 0) { t = k; break; } } }
    const P = PERF[t], gen = rnd() < 0.5 ? 1 : 0, an = t === 'anc';
    const look = { gen, piel: pick(PIEL), pelo: an ? (rnd() < 0.7 ? PELO[6 + (rnd() * 2 | 0)] : pick(PELO)) : pick(PELO), cam: pick(CAMISA), pan: pick(PANT), fal: gen && rnd() < 0.4 && t !== 'dep', mang: rnd() < 0.55, largo: gen && rnd() < 0.55, tel: rnd() < 0.32, zap: pick(ZAPATO), corto: rnd() < 0.18, sd: rnd() * 100, paso: 0.9 + rnd() * 0.2, k: 0.94 + rnd() * 0.12, acc: pick(CAMISA), bici: pick(BICI), perro: pick(PERRO), coche: pick(CARRO) };
    look.pein = gen ? pick(['l', 'l', 'c', 'm', 'r']) : pick(['c', 'c', 'c', 'k', 'r']); if (t === 'anc' && !gen && rnd() < 0.4) look.pein = 'k'; look.largo = look.pein === 'l' || look.pein === 'm';
    look.barba = !gen && look.pein !== 'k' && (t === 'adulto' || t === 'tur' || t === 'anc' || t === 'obr') && rnd() < 0.28; look.amb = 0.7 + rnd() * 0.6; look.inc = (rnd() - 0.4) * 0.07; look.cb = (rnd() - 0.5) * 0.16;
    look.gorra = (t === 'adulto' || t === 'estu' || t === 'dep' || t === 'tur') && rnd() < 0.13 ? pick(CAMISA) : null;
    look.abr = (t === 'anc' && rnd() < 0.4) || (t === 'ofi' && rnd() < 0.28) || (t === 'adulto' && rnd() < 0.07) ? pick(ABRIGO) : null;
    if (t === 'ofi') { look.cam = pick(TRAJE); look.pan = look.cam; look.mang = true; }
    if (t === 'dep') { look.cam = pick(CAMISA); look.pan = pick([NEGRO, PANT[0], PANT[3]]); look.mang = false; look.fal = false; }
    if (t === 'obr') { look.cam = NARANJA; look.pan = pick([PANT[0], PANT[3], PANT[1]]); look.mang = true; look.gen = 0; look.largo = false; look.fal = false; }
    if (t === 'nino') { look.largo = rnd() < 0.4 && gen; look.fal = gen && rnd() < 0.5; }
    if (t === 'bici') { look.cam = pick(CAMISA); look.mang = rnd() < 0.5; look.fal = false; }
    return { tipo: t, look, v: (1.15 + rnd() * 0.45) * P.vel, esc: 0.95 + rnd() * 0.2, mv: 0, ph: rnd() * 6, bici: t === 'bici', col: look.cam, chk: rnd() };
  }
  /* avanza la fase del paso según lo que se recorre: pasos sincronizados con la velocidad */
  function avanza(p, dt, v) {
    const P = PERF[p.tipo] || PERF.adulto, mueve = p.st === 'w' || p.st === 'c' || p.st === 'x' || p.st === 'i' || p.st === 'o' || p.st === 'bq';
    p.mv += ((mueve ? 1 : 0) - p.mv) * Math.min(1, dt * 7); if (mueve) p.ph += dt * v * P.cad;
  }

  /* ---------- dibujo: una InstancedMesh por pieza ---------- */
  const lam = new T.MeshLambertMaterial({ vertexColors: true });
  /* materiales del cuerpo: ropa mate, piel con brillo sutil, zapatos con más reflejo (mismas mallas, ningún dibujo extra) */
  const MATR = { cam: [0.95, 0], ant: [0.95, 0], pan: [0.9, 0], pelo: [0.6, 0.05], piel: [0.62, 0], zap: [0.38, 0.08] }, MATS = {};
  const matDe = (k) => { const m = /^h[mf]\d(cam|ant|pan|piel|pelo|zap)$/.exec(k); if (!m) return lam; return MATS[m[1]] || (MATS[m[1]] = new T.MeshStandardMaterial({ vertexColors: true, roughness: MATR[m[1]][0], metalness: MATR[m[1]][1], envMapIntensity: 0.5 })); };
  let S = null;
  const SAO = {}; const sinAO = (k) => { const g = GEO[k]; if (!/^h[mf]\d/.test(k)) return g; if (!SAO[k]) { SAO[k] = g.clone(); SAO[k].setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.array.length).fill(1), 3)); } return SAO[k]; }; /* el horneado necesita colores-máscara puros, sin oclusión */
  function crear(scene, maxf, plano) {
    const R = {}, mf = maxf || MAXF; for (const k in GEO) { const m = new T.InstancedMesh(plano ? sinAO(k) : GEO[k], plano ? lam : matDe(k), CAP[k] * mf); m.frustumCulled = false; m.count = 0; m.castShadow = k !== 'corr' && k !== 'rad'; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, BLANCO); m.userData.gente = 1; m.renderOrder = 4; scene.add(m); R[k] = { m, n: 0, cap: CAP[k] * mf, a: m.instanceMatrix.array }; }
    return R;
  }
  let fx = 1, fz = 0, bx = 0, by = 0, bz = 0, bk = 1, pase = 0, nCerca = 0;
  const MT = new T.Color(1, 0, 0), MP = new T.Color(0, 1, 0), MS = new T.Color(0, 0, 1), NEGRO0 = new T.Color(0, 0, 0), WHT = new T.Color(1, 1, 1), HEL = new T.Color(0.9, 0.72, 0.35); /* colores-máscara del horneado: camisa, pantalón y piel */
  /* escribe una pieza: desplazamiento local (ox adelante, oy arriba, oz derecha), giro a sobre el eje lateral, escalas, color */
  function put(k, ox, oy, oz, a, col, sx, sy, sz) {
    const s = S[k]; if (!s || s.n >= s.cap) return; const i = s.n++, c = Math.cos(a), si = Math.sin(a), A = s.a, o = i * 16; sx = (sx || 1) * bk; sy = (sy || 1) * bk; sz = (sz || 1) * bk;
    A[o] = c * fx * sx; A[o + 1] = si * sx; A[o + 2] = c * fz * sx; A[o + 3] = 0; A[o + 4] = -si * fx * sy; A[o + 5] = c * sy; A[o + 6] = -si * fz * sy; A[o + 7] = 0; A[o + 8] = -fz * sz; A[o + 9] = 0; A[o + 10] = fx * sz; A[o + 11] = 0;
    A[o + 12] = bx + bk * (ox * fx - oz * fz); A[o + 13] = by + bk * oy; A[o + 14] = bz + bk * (ox * fz + oz * fx); A[o + 15] = 1;
    if (col) { if (pase) col = pase === 1 ? (col === MT || col === MP || col === MS ? col : NEGRO0) : (col === MT || col === MP || col === MS ? WHT : col); s.m.setColorAt(i, col); }
  }
  const rx = (x, y, a) => x * Math.cos(a) - y * Math.sin(a), ry = (x, y, a) => x * Math.sin(a) + y * Math.cos(a);
  function ini(scene) {
    if (!S || !S.cab.m.parent) { if (S) for (const k in S) S[k].m.removeFromParent(); S = crear(scene); } for (const k in S) S[k].n = 0;
    nCerca = 0; if (!SPR) sprInit(); if (SPR.m && !SPR.m.parent) scene.add(SPR.m); if (!SPR.listo) hornea(SPR.lig ? 40 : 70); SPR.n = 0;
  }
  function fin() { for (const k in S) { const s = S[k]; V3.sube(s.m, s.n); } sprFin(); }

  /* f = { x, y, z, hx, hz, ph, mv, tipo, look, pose } ; pose: undefined | 'martillar' | 'cargar' | 'pintar' | 'mirar' */
  /* sistema de ejes: giro del cuerpo alrededor de la vertical (torsión de cadera y hombros, cabeza que mira) */
  let f0x = 1, f0z = 0; const yaw = (a) => { const c = Math.cos(a), s2 = Math.sin(a); fx = f0x * c - f0z * s2; fz = f0x * s2 + f0z * c; };
  const MUSLO = 0.46, LPANT = 0.4, ZPIE = 0.07, BRA = 0.3, ANTE = 0.27;
  function fig(f, lejos) {
    const A = V3.Agenda.aspecto(f.look), L0 = f.look, L = A.abrigo && !L0.abr && f.tipo !== 'dep' && f.tipo !== 'obr' && !f.bake ? (L0._fr || (L0._fr = Object.assign({}, L0, { abr: ABRIGO[(L0.sd * 97 | 0) % ABRIGO.length], corto: false }))) : L0, P = PERF[f.tipo] || PERF.adulto, hl = Math.hypot(f.hx, f.hz) || 1; f0x = f.hx / hl; f0z = f.hz / hl; fx = f0x; fz = f0z; bx = f.x; by = f.y; bz = f.z; bk = f.bake ? 1 : P.s * L.k;
    const mv = f.mv, run = f.tipo === 'dep', nino = f.tipo === 'nino', anc = f.tipo === 'anc', ph = f.ph, hs = nino ? 1.3 : 0.92, ancho = L.gen ? 0.82 : 0.94, ps = f.pose;
    if (f.tipo === 'bici') return bici(f, L, ph, mv, ancho);
    if (lejos && !f.bake && sprite(f, P)) return; /* de media distancia a lejos: figura plana horneada desde este mismo modelo */
    if (lejos) { /* sin figura plana (perro, cochecito, ciclista…) bastan cinco piezas: dos piernas que andan, torso, cabeza y pelo */
      const g2 = Math.sin(ph) * (run ? 0.8 : 0.45) * mv; put('pie', 0, 0.85, -0.1, g2, L.pan); put('pie', 0, 0.85, 0.1, -g2, L.pan); put('tor', 0, 0.85, 0, 0, f.tipo === 'obr' ? NARANJA : L.cam, 1, 1, ancho * 1.25); put('cab', 0, 1.5, 0, 0, L.piel, hs, hs, hs); put(f.tipo === 'obr' ? 'casco' : 'pel', 0, 1.5, 0, 0, f.tipo === 'obr' ? AMARILLO : L.pelo, hs, hs, hs); return; }
    /* marcha: muslo que oscila, rodilla que se dobla al avanzar la pierna, pie que se levanta; el cuerpo sube y baja según la pierna más estirada */
    const amp = (run ? 0.95 : nino ? 0.5 : anc ? 0.3 : 0.44) * mv * L.paso, flx = (run ? 1.3 : anc ? 0.45 : 0.8) * mv, quieto = Math.sin(f.ph * 0.2 + L.sd) * 0.025 * (1 - mv);
    const pierna = (q) => { const a1 = Math.sin(q) * amp + quieto * (q > ph + 1 ? 1 : -1), a2 = -((0.1 * mv) + flx * Math.max(0, Math.cos(q))) ; return [a1, a2, MUSLO * Math.cos(a1) + LPANT * Math.cos(a1 + a2) + ZPIE]; };
    const usa = !!(V3.GenteDatos && GEO.hm0cam), LI = pierna(ph), LD = pierna(ph + Math.PI), y = usa ? 0.833 : Math.max(LI[2], LD[2]);
    let lean = anc ? -0.14 : run ? -0.2 * mv : -0.03 * mv, tw = Math.sin(ph) * (run ? 0.22 : 0.12) * mv; /* torsión del torso opuesta a la cadera */
    lean += L.inc || 0; const hl4 = lean * 0.4 + (L.cb || 0), amb = L.amb || 1;
    const tc = f.tipo === 'obr' && !f.bake ? NARANJA : L.cam, corto = L.corto && f.tipo !== 'obr' && f.tipo !== 'ofi', pc = L.pan;
    /* piernas con la cadera girada al contrario del torso */
    if (!usa) {
    yaw(-tw * 0.6);
    for (const [pl, z] of [[LI, -0.1 * ancho], [LD, 0.1 * ancho]]) {
      const [a1, a2] = pl, kx = rx(0, -MUSLO, a1), ky = ry(0, -MUSLO, a1), t2 = a1 + a2, axx = kx + rx(0, -LPANT, t2), ayy = ky + ry(0, -LPANT, t2);
      put('muslo', 0, y, z, a1, pc); put('pant', kx, y + ky, z, t2, corto ? L.piel : pc); put('zap', axx, y + ayy, z, -t2 * 0.55 + 0.05, L.zap);
    }
    if (L.fal && f.tipo !== 'obr') put('fal', 0, y + 0.03, 0, 0, L.cam);
    yaw(tw); }
    /* brazos: oscilan al contrario de la pierna del mismo lado; el codo se dobla al ir hacia adelante */
    let bD = -LD[0] * 1.15 * amb, bI = -LI[0] * 1.15 * amb, eD = 0.12 * mv + Math.max(0, bD) * 0.9, eI = 0.12 * mv + Math.max(0, bI) * 0.9;
    if (ps === 'martillar') { const g = Math.sin(ph * 1.6); bD = -1.0 + g * 0.8; eD = 1.1 - g * 0.5 + 0.2; bI = 0.5; eI = 0.7; lean = -0.14 + g * 0.05; }
    else if (ps === 'cargar') { bD = bI = 0.55; eD = eI = 1.1; lean = 0.06; }
    else if (ps === 'pintar') { const g = Math.sin(ph * 0.9); bD = 1.3 + g * 0.35; eD = 0.4; bI = 0.1; eI = 0.3; lean = -0.06; }
    else if (ps === 'protestar') { const g = Math.sin(ph * 0.55), g2 = Math.max(0, Math.sin(ph * 0.55 + 1.6)); bD = 2.8 + g * 0.1; eD = 0.2; bI = 2.1 + g2 * 1.0; eI = 0.8 - g2 * 0.35; lean = -0.03 + g * 0.02; } /* marcha: un brazo sostiene el cartel arriba y el otro empuña y sube con el grito */
    else if (ps === 'mirar') { bI = 0.15; eI = 0.2; bD = 0.4; eD = 1.5; }
    else if (mv < 0.3 && L.tel) { const k = 1 - mv / 0.3; bD = 0.45 * k + bD * (1 - k); eD = 1.55 * k + eD * (1 - k); lean = Math.max(lean, -0.06) + 0.05 * k; }
    else if (mv < 0.3) { bD = bI = Math.sin(ph * 0.3 + L.sd) * 0.04; eD = eI = 0.12; }
    if (f.tipo === 'coche') { bD = bI = 0.5; eD = eI = 0.55; }
    const cx = rx(0, 0.58, lean), cy = y + ry(0, 0.58, lean), mang = (L.mang || f.tipo === 'obr') ? tc : L.piel, hand = [];
    let hy, hxx;
    if (usa) { /* modelo real: pose según la fase del paso; cadera a 0,83 m */
      const cic = (((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2), po = f.pose === 'sentado' ? 5 : mv < 0.3 ? 0 : 1 + ((cic * 4) | 0) % 4, pre = 'h' + (L.gen ? 'f' : 'm') + po, top = L.abr && !f.bake ? L.abr : tc;
      yaw(tw * 0.5);
      put(pre + 'cam', 0, y, 0, lean, top); put(pre + 'ant', 0, y, 0, lean, (L.mang || f.tipo === 'obr' || L.abr) ? top : L.piel); put(pre + 'pan', 0, y, 0, lean, L.pan);
      put(pre + 'piel', 0, y, 0, lean, L.piel); put(pre + 'pelo', 0, y, 0, lean, L.pelo); put(pre + 'zap', 0, y, 0, lean, L.zap);
      for (const [b, z] of [[bI, -0.24], [bD, 0.24]]) { const a1 = b + lean; hand.push([0.55 * Math.sin(a1), y + 0.65 - 0.55 * Math.cos(a1), z]); }
      hy = y + ry(0, 0.8, lean) - 0.118; hxx = rx(0, 0.8, lean) + 0.01;
      if (f.tipo === 'obr') put('casco', hxx, hy, 0, hl4, f.bake ? HEL : AMARILLO); else if (L.gorra) put('gorra', hxx, hy, 0, hl4, L.gorra); if (A.gafas) put('gafas', hxx, hy, 0, hl4, WHT, hs, hs, hs); if (A.bufa) put('bufa', hxx - 0.01, hy - 0.06, 0, hl4 * 0.5, L.acc);
    } else {
    put('tor', 0, y, 0, lean, tc, 1, 1, ancho); if (L.abr) put('abr', 0, y, 0, lean, L.abr, 1, 1, ancho);
    for (const [b, e, z] of [[bI, eI, -0.26 * ancho], [bD, eD, 0.26 * ancho]]) {
      const a1 = b + lean, a2 = a1 + e, ex = cx + rx(0, -BRA, a1), ey = cy + ry(0, -BRA, a1), wx = ex + rx(0, -ANTE, a2), wy = ey + ry(0, -ANTE, a2);
      put('brazoA', cx, cy, z, a1, f.tipo === 'obr' || L.mang || true ? tc : L.piel); put('ante', ex, ey, z, a2, mang); put('mano', wx, wy, z, a2, L.piel); hand.push([wx, wy - 0.05, z]);
    }
    const hx2 = rx(0, 0.6, lean), hy2 = y + ry(0, 0.6, lean); put('cuello', hx2 - 0.01, hy2, 0, lean * 0.5, L.piel); if (!L.abr) put('col', hx2 - 0.008, hy2 + 0.005, 0, lean * 0.5, tc); if (!L.fal && !L.abr && !corto) put('cint', 0, y + 0.02, 0, lean, NEGRO, 1, 1, ancho);
    /* cabeza: acompaña el giro del torso y mira alrededor cuando está quieto */
    const mira = Math.sin(ph * 0.17 + L.sd) * 0.6 * (1 - mv) + Math.sin(ph * 0.4 + L.sd) * 0.08; yaw(tw + mira);
    hy = hy2 + 0.07; hxx = hx2 + 0.01; put('cab', hxx, hy, 0, hl4, L.piel, hs, hs, hs); put('ojos', hxx, hy, 0, hl4, f.bake ? BLANCO : BLANCO, hs, hs, hs);
    if (L.pein === 'r') put('rizo', hxx, hy, 0, hl4, L.pelo, hs, hs, hs); else if (L.pein !== 'k') put('pel', hxx, hy, 0, hl4, L.pelo, hs, hs, hs); if (L.pein === 'm') put('mono', hxx, hy, 0, hl4, L.pelo, hs, hs, hs); if (L.largo) put('pelL', hxx, hy, 0, hl4, L.pelo, hs, hs, hs); if (L.barba) put('barba', hxx, hy, 0, hl4, L.pelo, hs, hs, hs);
    if (f.tipo === 'obr') put('casco', hxx, hy, 0, hl4, f.bake ? HEL : AMARILLO); else if (L.gorra) put('gorra', hxx, hy, 0, hl4, L.gorra); if (A.gafas) put('gafas', hxx, hy, 0, hl4, WHT, hs, hs, hs); if (A.bufa) put('bufa', hxx - 0.01, hy - 0.06, 0, hl4 * 0.5, L.acc);
    }
    yaw(tw);
    if (A.para && !f.bake) put('para', hxx, hy - 0.12, 0.12, 0, L.acc);
    if (f.tipo === 'estu' || f.tipo === 'tur' || (nino && L.tel)) put(f.tipo === 'tur' ? 'mochG' : 'moch', 0, y + 0.04, 0, lean, L.acc);
    const hD = hand[1], hI = hand[0];
    if (f.tipo === 'ofi') put('malet', hD[0], hD[1] - 0.05, hD[2] + 0.04, bD + lean, NEGRO);
    if (f.tipo === 'bolsas') { put('bolsa', hD[0], hD[1] - 0.02, hD[2] + 0.05, bD + lean, L.acc); put('bolsa', hI[0], hI[1] - 0.02, hI[2] - 0.05, bI + lean, CAMISA[(CAMISA.indexOf(L.acc) + 3) % CAMISA.length]); }
    yaw(0);
    if (f.tipo === 'coche') { const rb = Math.abs(Math.sin(ph)) * 0.012 * mv; put('coche', 0.78, 0.02 + rb, 0, 0, L.coche); }
    if (f.tipo === 'perro') {
      /* el perro va al lado, un poco adelante; patas en oposición y cola que se mueve */
      const sen = f.pose === 'sentado', px = sen ? 0 : 0.55, pz = sen ? 1.6 : 0.78, ps2 = Math.sin(ph * 1.05) * 0.7 * mv, dz = Math.sin(ph * 0.5 + 1) * 0.04 * mv;
      const PG = ANI.Pug, rb = Math.abs(Math.sin(ph * 2.1)) * 0.012 * mv;
      if (PG) { if (sen) { /* echado junto a la banca: panza al suelo, patas de delante estiradas */
          const baja = -0.23; put(PG.b, px, -baja, pz, 0, WHT);
          for (const p of PG.patas) { if (p.d < 2) put(p.id, px + p.pv[0] + 0.02, p.pv[1] - baja - 0.02, pz + p.pv[2], 1.45, WHT); else put(p.id, px + p.pv[0], p.pv[1] - baja, pz + p.pv[2], 0, WHT, 1, 0.3, 1); } }
        else { put(PG.b, px, rb, pz + dz, 0, WHT); for (const p of PG.patas) put(p.id, px + p.pv[0], p.pv[1] + rb, pz + dz + p.pv[2], (p.d === 0 || p.d === 3 ? ps2 : -ps2) * 0.8, WHT); } }
      /* correa: de la mano al cuello del perro */
      const hx0 = hD[0], hy0 = hD[1], hz0 = hD[2], tx = px + 0.25, ty = sen ? 0.4 : 0.32, tz = pz + dz, dxl = tx - hx0, dyl = ty - hy0, dzl = tz - hz0;
      const len = Math.hypot(dxl, dyl, dzl), cs = S.corr; if (cs.n < cs.cap) { const i = cs.n++, A = cs.a, o = i * 16, ux = dxl / len, uy = dyl / len, uz = dzl / len;
        const wx = ux * fx - uz * fz, wz = ux * fz + uz * fx, wy = uy, lx = Math.hypot(wx, wz) || 1, sxl = len * bk; A[o] = wx * sxl; A[o + 1] = wy * sxl; A[o + 2] = wz * sxl; A[o + 3] = 0; A[o + 4] = -wy * wx / lx * bk; A[o + 5] = lx * bk; A[o + 6] = -wy * wz / lx * bk; A[o + 7] = 0; A[o + 8] = -wz / lx * bk; A[o + 9] = 0; A[o + 10] = wx / lx * bk; A[o + 11] = 0;
        A[o + 12] = bx + bk * (hx0 * fx - hz0 * fz); A[o + 13] = by + bk * hy0; A[o + 14] = bz + bk * (hx0 * fz + hz0 * fx); A[o + 15] = 1; cs.m.setColorAt(i, NEGRO); }
    }
  }
  const pick1 = (c) => c;
  /* ciclista: bici, ruedas y radios que giran, pedaleo con las dos piernas, torso inclinado y manos en el manubrio */
  function bici(f, L, ph, mv, ancho) {
    const cad = ph * 1, rodar = ph * 2.3; /* la rueda gira más rápido que los pedales */
    put('cuadro', 0, 0, 0, 0, L.bici);
    for (const wx of [0.5, -0.5]) { put('rueda', wx, 0.34, 0, rodar * (wx > 0 ? 1 : 1) * 0, NEGRO); put('rad', wx, 0.34, 0, -rodar, GRIS); put('rad', wx, 0.34, 0, -rodar + Math.PI / 2, GRIS); }
    const cx = -0.17, cy = 0.9, lean = -0.4, p1 = 0.85 + Math.sin(cad) * 0.45, p2 = 0.85 + Math.sin(cad + Math.PI) * 0.45;
    put('pie', cx, cy, -0.1 * ancho, p1, L.pan); put('pie', cx, cy, 0.1 * ancho, p2, L.pan);
    put('tor', cx, cy, 0, lean, L.cam, 1, 1, ancho);
    const sx = cx + rx(0, 0.58, lean), sy = cy + ry(0, 0.58, lean), hx = cx + rx(0, 0.62, lean), hy = cy + ry(0, 0.62, lean);
    const man = L.mang ? L.cam : L.piel; put('bra', sx, sy, -0.26 * ancho, 1.15, man); put('bra', sx, sy, 0.26 * ancho, 1.15, man);
    put('cab', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.piel); put('pel', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.pelo); if (L.largo) put('pelL', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.pelo);
    put('casco', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.acc);
  }

  /* ---------- entrar y salir de los edificios por sus puertas ---------- */
  const R = 12; let idx = null;
  function indice(t) {
    const ed = t.j.edificios; if (!ed) return null; const n = ed.lotes.size, ahora = performance.now();
    if (idx && idx.n === n && idx.ref === ed && ahora - idx.t < 8000) return idx; const g = new Map();
    for (const l of ed.lotes.values()) { if (l.estado !== 'listo' || !l.E || !l.E.puertas) continue; for (const d of l.E.puertas) { if (d.garaje) continue; const k = ((d.x / R) | 0) * 4096 + ((d.z / R) | 0); let a = g.get(k); if (!a) g.set(k, (a = [])); a.push({ x: d.x, z: d.z, nx: d.nx, nz: d.nz, y: (l.y0 || 0) + 0.05, l }); } }
    return (idx = { n, ref: ed, t: ahora, g });
  }
  function puertaCerca(t, p, rad) {
    const I = indice(t); if (!I) return null; const cx = (p.x / R) | 0, cz = (p.z / R) | 0; let best = null, bd = (rad || 6.5) * (rad || 6.5);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = I.g.get((cx + i) * 4096 + (cz + j)); if (!a) continue; for (const d of a) { const dx = p.x - d.x, dz = p.z - d.z, q = dx * dx + dz * dz; if (q < bd && dx * d.nx + dz * d.nz > 0.3) { bd = q; best = d; } } }
    return best;
  }
  /* devuelve true si el peatón lo gobierna este módulo en este paso (entrando o saliendo) */
  function vida(t, p, dt) {
    if (p.st === 'bq' || p.st === 'bs') { /* a la banca de la calle: camina, se sienta un rato y sigue */
      const b = p.banca;
      if (p.st === 'bq') { const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), st = Math.min(d, p.v * p.esc * 0.9 * dt); if (d > 0.01) { p.hx = dx / d; p.hz = dz / d; p.x += p.hx * st; p.z += p.hz * st; } if (d < 0.25) { p.st = 'bs'; p.pose = 'sentado'; p.sit = 8 + rnd() * 18; p.hx = b.fx; p.hz = b.fz; p.y = b.y - 0.78; p.x -= b.fx * 0.1; p.z -= b.fz * 0.1; } return true; }
      p.sit -= dt; p.hx = b.fx; p.hz = b.fz; p.y = b.y - 0.78; b.ocupada = t.t;
      if (p.sit <= 0) { b.ocupada = 0; p.pose = null; const v = p.vuelta; p.st = 'w'; t._pEnCadena(p, v.ch, v.dir, v.c, v.d); t._pPos(p); p.chk = 20 + rnd() * 20; }
      return true;
    }
    if (p.st === 'i' || p.st === 'o') {
      const g = p.st === 'i' ? p.puerta : { x: p.tx, z: p.tz, y: p.ty }; let tx = p.st === 'i' ? g.x + g.nx * 0.12 : g.x, tz = p.st === 'i' ? g.z + g.nz * 0.12 : g.z; /* los que bajan de un auto rodean el capó (vias) antes de ir a la puerta o de volver al auto */ while (p.vias && p.vias.length && Math.hypot(p.vias[0].x - p.x, p.vias[0].z - p.z) < 0.5) p.vias.shift(); if (p.vias && p.vias.length) { tx = p.vias[0].x; tz = p.vias[0].z; } const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = p.v * p.esc * 0.9, st = Math.min(d, v * dt);
      if (d > 0.01) { p.hx = dx / d; p.hz = dz / d; p.x += p.hx * st; p.z += p.hz * st; p.y += ((p.st === 'i' ? g.y : g.y) - p.y) * Math.min(1, st / Math.max(0.3, d)); }
      if (d < 0.3 && !(p.vias && p.vias.length)) {
        if (p.st === 'i') { p.dead = 1; if (t.dentro.length < 220) t.dentro.push({ p, t: 6 + rnd() * 28, ref: t.ref, puerta: p.puerta, vuelta: p.vuelta }); } else if (p.vis && !p.vis.m.fin) { p.dead = 1; p.vis.m.vuelven++; /* vuelve a su auto */ } else { const v2 = p.vuelta; t._pEnCadena(p, v2.ch, v2.dir, v2.c, v2.d); t._pPos(p); p.chk = 6 + rnd() * 10; }
      }
      return true;
    }
    if (p.st === 'vt' || p.st === 'ch') { /* mirando un escaparate o charlando con otra persona */
      p.tim -= dt; const q = p.par; if (p.st === 'ch') { if (!q || q.dead || q.st !== 'ch') p.tim = 0; else { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1; p.hx = dx / d; p.hz = dz / d; } }
      if (p.tim <= 0) { p.st = 'w'; p.par = null; p.chk = 3 + rnd() * 5; } return true;
    }
    if (p.st === 'w' && !p.bici && p.tipo !== 'obr') {
      p.chk -= dt; if (p.chk > 0) return false; p.chk = 0.8 + rnd() * 0.6;
      const AG = V3.Agenda, g = AG.gana(p); p.vm = AG.ritmo(p); if (p.sig) return false; /* el acompañante hace lo que el otro */
      const d = puertaCerca(t, p, g.rad);
      if (d && rnd() < g.puerta && t.dentro.length < 200) { p.puerta = d; p.vuelta = { ch: p.ch, dir: p.dir, c: p.c, d: p.d }; p.st = 'i'; const q = p.seg; if (q && q.st === 'w') { q.sig = null; p.seg = null; q.puerta = d; q.vuelta = p.vuelta; q.st = 'i'; } return false; }
      if (p.seg) return false; /* las parejas solo entran juntas a un edificio */
      if (d && rnd() < g.vitrina) { p.st = 'vt'; p.tim = 3 + rnd() * 6; p.hx = -d.nx; p.hz = -d.nz; return true; }
      if (!d && p.tipo !== 'nino' && rnd() < g.banca) { const bn = V3.Usos.bancaCerca(t, p); if (bn) { bn.ocupada = t.t; p.banca = bn; p.vuelta = { ch: p.ch, dir: p.dir, c: p.c, d: p.d }; p.st = 'bq'; return false; } }
      if (rnd() < g.charla) { for (const q of t.peds) { if (q === p || q.st !== 'w' || q.bici || q.sig || q.seg || q.tipo === 'obr' || Math.abs(q.y - p.y) > 1) continue; const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz < 6.25) { p.st = q.st = 'ch'; p.par = q; q.par = p; p.tim = q.tim = 5 + rnd() * 9; break; } } }
    }
    return false;
  }
  /* los que están dentro salen al cabo de un rato y siguen caminando por donde entraron */
  function dentro(t, dt) {
    const D = t.dentro; for (let i = D.length - 1; i >= 0; i--) {
      const r = D[i]; r.t -= dt; if (r.t > 0) continue; D.splice(i, 1); if (r.ref !== t.ref || t.peds.length > 330) continue;
      const p = r.p, v = r.vuelta; p.dead = 0; t._pEnCadena(p, v.ch, v.dir, v.c, v.d); t._pPos(p); const d = r.puerta; p.tx = p.x; p.tz = p.z; p.ty = p.y; p.vuelta = v;
      if (p.vis && !p.vis.m.fin) { p.vias = p.vis.vias ? p.vis.vias.slice().reverse() : null; p.tx = p.vis.px; p.tz = p.vis.pz; p.ty = p.vis.y; } p.x = d.x + d.nx * 0.12; p.z = d.z + d.nz * 0.12; p.y = d.y; p.st = 'o'; p.hx = d.nx; p.hz = d.nz; t.peds.push(p);
    }
  }


  /* ---------- figuras planas (media y larga distancia) ----------
     El juego las hornea él mismo al empezar, a partir del modelo detallado de arriba: por cada forma de persona (tipo × género × pelo largo), 8 direcciones y
     4 pasos + 1 parado. Se guardan en dos imágenes: una con la luz y los colores propios (zapatos, pelo) y otra con cuánto de cada pixel es camisa, pantalón
     o piel; así cada peatón se tiñe con su propia ropa y piel. No se cargan imágenes de fuera. */
  const FORMAS = ['adulto', 'ofi', 'estu', 'nino', 'anc', 'dep', 'obr', 'tur'], NF = FORMAS.length * 4, CEL = 40, SW = 1.15, SH = 2.3, SY0 = -0.15;
  let SPR = null;
  const ligero = () => !!(V3.Perfil && V3.Perfil.ligero);
  /* en el APK (táctil) o con calidad Baja: figuras más chicas, menos modelos detallados y menos figuras a la vez */
  function cfg() { const l = ligero(); return l ? { lig: 1, cw: 24, cerca2: 28 * 28, maxCerca: 45, cap: 700 } : { lig: 0, cw: 32, cerca2: 45 * 45, maxCerca: 150, cap: 1800 }; }
  function sprInit() {
    const c = cfg(), cw = c.cw, ch = cw * 2, cols = 64, total = NF * CEL, rows = Math.ceil(total / cols);
    SPR = Object.assign(c, { ch, cols, rows, W: cols * cw, H: rows * ch, total, i: 0, listo: false, n: 0, m: null });
    const cap = c.cap, g = new T.PlaneGeometry(1, 1); g.translate(0, 0.5, 0);
    const at = (nm, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nm, a); return a; };
    SPR.A = { pos: at('iPos', 3), tam: at('iTam', 2), cel: at('iCel', 4), top: at('iTop', 3), pan: at('iPan', 3), piel: at('iPiel', 3) };
    SPR.mat = new T.ShaderMaterial({
      uniforms: { uA: { value: null }, uB: { value: null }, uCam: { value: new T.Vector3() }, uLuz: { value: new T.Color(1, 1, 1) }, uFogC: { value: new T.Color() }, uFog: { value: new T.Vector2(1e5, 2e5) } },
      vertexShader: `attribute vec3 iPos; attribute vec2 iTam; attribute vec4 iCel; attribute vec3 iTop; attribute vec3 iPan; attribute vec3 iPiel; uniform vec3 uCam;
        varying vec2 vUv; varying vec3 vTop; varying vec3 vPan; varying vec3 vPiel; varying float vZ;
        void main(){ vec3 d = vec3(iPos.x - uCam.x, 0.0, iPos.z - uCam.z); d = normalize(d + vec3(1e-5)); vec3 r = cross(d, vec3(0.0, 1.0, 0.0));
          vec3 w = iPos + r * position.x * iTam.x + vec3(0.0, position.y * iTam.y, 0.0); vec4 v = viewMatrix * vec4(w, 1.0); vZ = -v.z; gl_Position = projectionMatrix * v;
          vUv = iCel.xy + uv * iCel.zw; vTop = iTop; vPan = iPan; vPiel = iPiel; }`,
      fragmentShader: `uniform sampler2D uA; uniform sampler2D uB; uniform vec3 uLuz; uniform vec3 uFogC; uniform vec2 uFog; varying vec2 vUv; varying vec3 vTop; varying vec3 vPan; varying vec3 vPiel; varying float vZ;
        void main(){ vec4 b = texture2D(uB, vUv); if (b.a < 0.45) discard; vec3 c = b.rgb / b.a, w = clamp(texture2D(uA, vUv).rgb / b.a, 0.0, 1.0);
          float s = min(w.x + w.y + w.z, 1.0); c *= w.x * vTop + w.y * vPan + w.z * vPiel + (1.0 - s); c *= uLuz; float f = smoothstep(uFog.x, uFog.y, vZ); gl_FragColor = vec4(mix(c, uFogC, f), 1.0); }`,
    });
    const m = new T.InstancedMesh(g, SPR.mat, cap); m.frustumCulled = false; m.count = 0; m.visible = false; m.renderOrder = 4; m.userData.gente = 1; SPR.m = m;
    /* bases del horneado */
    SPR.escB = new T.Scene(); SPR.escB.add(new T.HemisphereLight(V3.PAL.c_ffffff, V3.PAL.c_9a9a9a, 0.62)); const sol = new T.DirectionalLight(V3.PAL.c_ffffff, 0.5); sol.position.set(-0.4, 1, 0.6); SPR.escB.add(sol);
    SPR.camB = new T.OrthographicCamera(-SW / 2, SW / 2, SH / 2, -SH / 2, 0.1, 30); SPR.SB = null;
    SPR.flat = new T.MeshBasicMaterial({ vertexColors: true });
  }
  /* una pasada del horneado: pase 1 = pesos de camisa/pantalón/piel (sin luz), pase 2 = luz y colores propios */
  function formaLook(t, gen, largo, ps) {
    const neutro = t === 'anc' ? new T.Color(0.45, 0.45, 0.45) : new T.Color(0.07, 0.05, 0.04), zb = new T.Color(0.5, 0.5, 0.5);
    return { gen, piel: MS, pelo: neutro, cam: MT, pan: MP, fal: false, mang: t === 'ofi' || t === 'obr' || t === 'anc' || t === 'tur', largo: !!largo, tel: false, zap: zb, corto: t === 'dep', sd: 0, paso: 1, k: 1, acc: new T.Color(0.5, 0.4, 0.3), abr: null, gorra: null, pein: largo ? 'l' : 'c', barba: false, amb: 1, inc: 0, cb: 0 };
  }
  function hornea(n) {
    const sp = SPR, J = window.vallesol, R = J && J.renderer; if (!R || lam.depthTest === false) return; if (!sp.rtA) {
      const o = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true, generateMipmaps: false }; sp.rtA = new T.WebGLRenderTarget(sp.W, sp.H, o); sp.rtB = new T.WebGLRenderTarget(sp.W, sp.H, o);
      sp.SB = crear(sp.escB, 4, 1); for (const k in sp.SB) sp.SB[k].m.castShadow = false;
    }
    const prev = { rt: R.getRenderTarget(), auto: R.autoClear, ca: R.getClearAlpha(), cc: R.getClearColor(new T.Color()), sc: R.getScissorTest() }, S0 = S, cam = sp.camB;
    R.autoClear = false; R.setClearColor(V3.PAL.c_000000, 0);
    for (let q = 0; q < n && sp.i < sp.total; q++, sp.i++) {
      const idx = sp.i, forma = (idx / CEL) | 0, r = idx % CEL, d = (r / 5) | 0, fr = r % 5, t = FORMAS[(forma / 4) | 0], gen = (forma >> 1) & 1, largo = forma & 1;
      const rel = d * Math.PI / 4, vx = Math.cos(-rel), vz = Math.sin(-rel), cx = (idx % sp.cols) * sp.cw, cy = ((idx / sp.cols) | 0) * sp.ch;
      cam.position.set(-vx * 8, SH / 2 + SY0, -vz * 8); cam.lookAt(0, SH / 2 + SY0, 0); cam.updateMatrixWorld();
      for (const ps of [1, 2]) {
        pase = ps; S = sp.SB; for (const k in S) S[k].n = 0;
        fig({ tipo: t, look: formaLook(t, gen, largo, ps), x: 0, y: 0, z: 0, hx: 1, hz: 0, mv: fr < 4 ? 1 : 0, ph: fr < 4 ? fr * Math.PI / 2 : 0, bake: 1 }, false);
        for (const k in S) { const s = S[k]; V3.sube(s.m, s.n); s.m.material = ps === 1 ? sp.flat : lam; }
        S = S0; pase = 0;
        const rt = ps === 1 ? sp.rtA : sp.rtB; rt.viewport.set(cx, cy, sp.cw, sp.ch); rt.scissor.set(cx, cy, sp.cw, sp.ch); rt.scissorTest = true;
        R.setRenderTarget(rt); R.clear(true, true, false); R.render(sp.escB, cam);
      }
    }
    R.setRenderTarget(prev.rt); R.autoClear = prev.auto; R.setClearColor(prev.cc, prev.ca); R.setScissorTest(prev.sc);
    if (sp.i >= sp.total) { /* listo: se pasan a texturas con mipmaps (para que no titilen de lejos) y se sueltan los buffers */
      const tex = (rt) => { const px = new Uint8Array(sp.W * sp.H * 4); R.readRenderTargetPixels(rt, 0, 0, sp.W, sp.H, px); const t = new T.DataTexture(px, sp.W, sp.H); t.minFilter = 1008; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
      sp.mat.uniforms.uA.value = tex(sp.rtA); sp.mat.uniforms.uB.value = tex(sp.rtB); sp.rtA.dispose(); sp.rtB.dispose(); sp.rtA = sp.rtB = null;
      for (const k in sp.SB) { sp.SB[k].m.removeFromParent(); sp.SB[k].m.dispose && sp.SB[k].m.dispose(); } sp.SB = null; sp.listo = true; R.setRenderTarget(prev.rt);
    }
  }
  /* dibuja una persona como figura plana; devuelve false si aún no está lista */
  function sprite(f, P) {
    const sp = SPR; if (!sp || !sp.listo || sp.n >= sp.cap) return false; const F = FORMAS.indexOf(f.tipo); if (F < 0) return false;
    const L = f.look, cam = window.vallesol.cam.position, form = F * 4 + (L.gen ? 2 : 0) + (L.largo ? 1 : 0), A = sp.A, i = sp.n++;
    const rel = Math.atan2(f.hz, f.hx) - Math.atan2(f.z - cam.z, f.x - cam.x), d = (((Math.round(rel / (Math.PI / 4))) % 8) + 8) % 8, pf = (((f.ph / (Math.PI * 2)) % 1) + 1) % 1, fr = f.mv > 0.4 ? Math.round(pf * 4) % 4 : 4;
    const idx = form * CEL + d * 5 + fr, col = idx % sp.cols, row = (idx / sp.cols) | 0, bk = P.s * L.k, top = f.tipo === 'obr' ? NARANJA : L.cam;
    A.pos.array[i * 3] = f.x; A.pos.array[i * 3 + 1] = f.y + SY0 * bk; A.pos.array[i * 3 + 2] = f.z; A.tam.array[i * 2] = SW * bk; A.tam.array[i * 2 + 1] = SH * bk;
    A.cel.array[i * 4] = col * sp.cw / sp.W; A.cel.array[i * 4 + 1] = row * sp.ch / sp.H; A.cel.array[i * 4 + 2] = sp.cw / sp.W; A.cel.array[i * 4 + 3] = sp.ch / sp.H;
    A.top.array[i * 3] = top.r; A.top.array[i * 3 + 1] = top.g; A.top.array[i * 3 + 2] = top.b; A.pan.array[i * 3] = L.pan.r; A.pan.array[i * 3 + 1] = L.pan.g; A.pan.array[i * 3 + 2] = L.pan.b; A.piel.array[i * 3] = L.piel.r; A.piel.array[i * 3 + 1] = L.piel.g; A.piel.array[i * 3 + 2] = L.piel.b;
    return true;
  }
  function sprFin() {
    const sp = SPR; if (!sp || !sp.m) return; const J = window.vallesol, u = sp.mat.uniforms; sp.m.count = sp.n; sp.m.visible = sp.n > 0; if (!sp.n) return;
    for (const k in sp.A) { const a = sp.A[k]; a.clearUpdateRanges && a.clearUpdateRanges(); a.addUpdateRange && a.addUpdateRange(0, sp.n * a.itemSize); a.needsUpdate = true; }
    u.uCam.value.copy(J.cam.position); const h = J.hemi, s = J.sun, f = J.scene.fog;
    u.uLuz.value.setRGB(h.color.r * h.intensity * LUZ_H + s.color.r * s.intensity * LUZ_S, h.color.g * h.intensity * LUZ_H + s.color.g * s.intensity * LUZ_S, h.color.b * h.intensity * LUZ_H + s.color.b * s.intensity * LUZ_S); if (f) { u.uFogC.value.copy(f.color); u.uFog.value.set(f.near, f.far); }
  }
  const LUZ_H = 1.8, LUZ_S = 0.75;
  /* ¿se dibuja esta persona como figura plana? (true) o con el modelo detallado (false); d2 = distancia² a la cámara */
  function lod(p, d2) {
    if (!SPR) sprInit(); if (!SPR.listo) return d2 > 14400; const sp = FORMAS.indexOf(p.tipo) >= 0;
    if (!sp) return d2 > 14400; if (d2 <= SPR.cerca2 && nCerca < SPR.maxCerca) { nCerca++; return false; } return true;
  }
  /* vista subterránea: las figuras se dibujan por encima del terreno */
  function xray(on) { if (lam.depthTest === !on) return; lam.depthTest = !on; lam.transparent = on; lam.needsUpdate = true; if (S) for (const k in S) S[k].m.renderOrder = on ? 11 : 4; if (SPR && SPR.mat) { SPR.mat.depthTest = !on; SPR.m.renderOrder = on ? 11 : 4; } }
  /* dibuja un animal: a = {e:'Cow'|'Sheep'|'Pug'|'Pig'|'Horse', x,y,z, hx,hz (rumbo), ph (fase de paso), mv (0 quieto, 1 camina), esc, cab (0..1 cabeza baja pastando)} */
  function animal(a) {
    const R = ANI[a.e]; if (!R) return; const hl = Math.hypot(a.hx, a.hz) || 1; f0x = a.hx / hl; f0z = a.hz / hl; fx = f0x; fz = f0z; bx = a.x; by = a.y; bz = a.z; bk = a.esc || 1; pase = 0;
    const sw = Math.sin(a.ph) * 0.55 * a.mv, rb = Math.abs(Math.sin(a.ph * 2)) * 0.012 * a.mv;
    put(R.b, 0, rb, 0, a.pit || 0, WHT);
    for (const p of R.patas) put(p.id, p.pv[0], p.pv[1] + rb, p.pv[2], (p.d === 0 || p.d === 3 ? sw : -sw), WHT);
  }
  V3.Gente = { animal, ANI, lod, ligero, cfg: () => SPR, xray, nuevo, avanza, ini, fin, fig, vida, dentro, PERF, NOMBRE, put: () => 0, olvidar() { idx = null; } }; /* olvidar: suelta la ciudad anterior al cambiar de mapa */
})();
