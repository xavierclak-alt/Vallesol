/* Vallesol v3 — accesos al metro desde la calle: siete formas de bajar, con medidas tomadas de estaciones reales, y el pozo de verdad (escalones, mecánicas y pasillo) visible bajo el suelo.
     escalera     escalera angosta en la acera, 1,2–1,6 m (Nueva York 72 St, París)          mixta   escalera + mecánica bajo marquesina, 14 × 5 m
     ascensor     cabina de vidrio de 2,4 m (todo acceso moderno lleva una)                  pabellon  casa de estación de 15 × 11 m (72 St, 1904)
     rotonda      media rotonda con dos escaleras laterales y mecánica (Sèvres-Babylone)     plaza   plaza hundida de 26 × 21 m con escalinata de 6 m
     marquesina   gran cubierta de vidrio de 17 × 28 m con cinco mecánicas (Canary Wharf, Bilbao)
   El hueco se ve con la plantilla (stencil): 1) la boca marca los píxeles, 2) se borra ahí la profundidad del terreno, 3) se dibuja el pozo. La gente se dibuja después, así que baja de verdad. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, rnd = Math.random, E0 = V3.Estaciones._k, { Cajas, geo, parte, hexOf } = E0;
  const TIPOS = {
    escalera: { n: 'Escalera angosta', ic: '🪜', d: 'Escalera estrecha en la acera (Nueva York, París)' },
    ascensor: { n: 'Ascensor de vidrio', ic: '🛗', d: 'Cabina de vidrio en la acera' },
    mixta: { n: 'Escalera y mecánica', ic: '↘️', d: 'Escalera y escalera mecánica bajo una marquesina, 14 × 5 m', w: 15, p: 5.4 },
    rotonda: { n: 'Media rotonda', ic: '🌗', d: 'Dos escaleras laterales y una mecánica central (idea: Sèvres-Babylone, París), 17 × 15 m', w: 17, p: 15 },
    pabellon: { n: 'Casa de estación', ic: '🏠', d: 'Edificio de 15 × 11 m (72 St, Nueva York)', w: 17, p: 13 },
    plaza: { n: 'Plaza hundida', ic: '🏟️', d: 'Plaza de 26 × 21 m con escalinata, mecánicas y ascensor', w: 26, p: 21 },
    marquesina: { n: 'Gran cubierta de vidrio', ic: '🫧', d: 'Cubierta de 17 × 28 m con cinco mecánicas (idea: Canary Wharf, Londres)', w: 18, p: 29 }
  };
  const ORDEN = ['marquesina', 'mixta', 'plaza', 'pabellon', 'rotonda', 'escalera'];
  /* ---------- materiales del pozo ---------- */
  const sten = { stencilWrite: true, stencilRef: 1, stencilFunc: 514 };
  const mP = new T.MeshLambertMaterial(Object.assign({ vertexColors: true, emissive: V3.PAL.c_2a2824, side: T.DoubleSide }, sten)), mPL = new T.MeshBasicMaterial(Object.assign({ vertexColors: true }, sten));
  const mBoca = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, stencilWrite: true, stencilRef: 1, stencilFunc: 519, stencilZPass: 7681 });
  const mFondo = new T.ShaderMaterial(Object.assign({ vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.02, 0.022, 0.026, 1.0); }', side: T.DoubleSide, depthFunc: 1 }, sten));
  const mSol = new T.MeshLambertMaterial({ vertexColors: true });
  const malla = (lst, m, ord) => { const o = new T.Mesh(geo(lst), m); o.renderOrder = ord || 0; return o; };
  /* ---------- paleta de cada estilo (los mismos seis de las salas) ---------- */
  const EST = {
    clasico: { p: V3.PAL.c_4a525a, b: V3.PAL.c_9aa0a6, m: V3.PAL.c_b9b6ad, s: V3.PAL.c_a8a59c, t: V3.PAL.c_5b646d, l: V3.PAL.c_fff1c8, z: V3.PAL.c_c3bfb4, q: V3.PAL.c_b8b2a4 },
    hierro: { p: V3.PAL.c_2f5a3a, b: V3.PAL.c_3d7350, m: V3.PAL.c_efeee6, s: V3.PAL.c_b5b0a2, t: V3.PAL.c_2f5a3a, l: V3.PAL.c_ffb850, z: V3.PAL.c_cac3b2, q: V3.PAL.c_d9cdb2, vid: 1 },
    moderno: { p: V3.PAL.c_b4bbc1, b: V3.PAL.c_d3d8dc, m: V3.PAL.c_dfe3e6, s: V3.PAL.c_b6babd, t: V3.PAL.c_c6ccd1, l: V3.PAL.c_f4f8ff, z: V3.PAL.c_c9cbca, q: V3.PAL.c_e2e6e8, vid: 1 },
    isla: { p: V3.PAL.c_23282d, b: V3.PAL.c_2f363c, m: V3.PAL.c_f0eee4, s: V3.PAL.c_98958c, t: V3.PAL.c_2c3a33, l: V3.PAL.c_7bd96d, z: V3.PAL.c_b5b2a9, q: V3.PAL.c_a8553f },
    palacio: { p: V3.PAL.c_d8cfb8, b: V3.PAL.c_d9b44a, m: V3.PAL.c_e4d9bf, s: V3.PAL.c_cabfa2, t: V3.PAL.c_cfc3a3, l: V3.PAL.c_ffd890, z: V3.PAL.c_d2c8ae, q: V3.PAL.c_e2d7ba },
    roca: { p: V3.PAL.c_786d5e, b: V3.PAL.c_8a7e6e, m: V3.PAL.c_5a5249, s: V3.PAL.c_9a9083, t: V3.PAL.c_6b6053, l: V3.PAL.c_ffe0a0, z: V3.PAL.c_aaa190, q: V3.PAL.c_8a7e6e, az: V3.PAL.c_2a5fb0 }
  };
  /* ---------- obra: cajas en un eje propio (u = hacia donde se baja, v = a lo ancho) puestas en el marco de la calle ---------- */
  class Obra {
    constructor(lc) { this.C = new Cajas(); this.P = new Cajas(); this.bocas = []; this.mec = []; this.vias = []; this.lc = lc; this.eje('z', 0, 0); }
    eje(e, a, b, dir) { this.e = e; this.a = a; this.b = b; this.dir = dir || 1; return this; }
    xz(u, v) { return this.e === 'z' ? [this.a + v, this.b + u * this.dir] : [this.a + u * this.dir, this.b + v]; }
    /* dy = cuánto sube la caja a lo largo de u (rampa); dv = a lo largo de v (faldón, bóveda) */
    en(u0, u1, y0, y1, v0, v1, c, dy, dv) {
      const p = this.xz(u0, v0), q = this.xz(u1, v1); let ax = null, d = 0, y = 0; if (dy) { ax = this.e; d = dy; if (this.dir < 0) { y = dy; d = -dy; } } else if (dv) { ax = this.e === 'z' ? 'x' : 'z'; d = dv; }
      return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), y0 + y, y1 + y, Math.min(p[1], q[1]), Math.max(p[1], q[1]), c, ax, d];
    }
    s(...a) { this.C.s.push(this.en(...a)); return this; } g(...a) { this.C.v.push(this.en(...a)); return this; } l(...a) { this.C.l.push(this.en(...a)); return this; }
    ps(...a) { this.P.s.push(this.en(...a)); return this; } pl(...a) { this.P.l.push(this.en(...a)); return this; }
  }
  const PEND = 0.577; /* 30°, la pendiente de toda escalera mecánica */
  /* pozo con escaleras: boca de L × (v1−v0) desde u0; carriles = [{t:'esc'|'mec', v0, v1, s}] ; s: 1 baja, −1 sube, 0 las dos */
  function pozo(o, S, u0, v0, v1, H, carr, desde) {
    const run = H / PEND, L = run + 1.7, uf = u0 + L, ub = u0 + 0.5, ue = ub + run, tu = 6;
    o.bocas.push(o.en(u0, uf, 0, 0, v0, v1));
    o.ps(u0, uf, -H - 0.3, 0.05, v0 - 0.2, v0 + 0.05, S.m); o.ps(u0, uf, -H - 0.3, 0.05, v1 - 0.05, v1 + 0.2, S.m); o.ps(u0 - 0.2, u0 + 0.05, -H, 0.05, v0, v1, S.m);
    o.ps(uf - 0.05, uf + 0.3, -H + 2.9, 0.05, v0, v1, S.m); o.pl(uf - 0.12, uf - 0.05, -H + 2.95, -H + 3.35, v0 + 0.1, v1 - 0.1, o.lc); /* dintel del pasillo con la cenefa de la línea */
    for (const v of [v0, v1]) o.ps(u0, uf, -1.0, -0.8, v - 0.08, v + 0.08, o.lc);
    /* pasillo al fondo */
    o.ps(ub, uf + tu, -H - 0.3, -H, v0, v1, S.s); o.ps(uf, uf + tu, -H, -H + 3, v0 - 0.2, v0, S.m); o.ps(uf, uf + tu, -H, -H + 3, v1, v1 + 0.2, S.m); o.ps(uf, uf + tu, -H + 2.9, -H + 3.1, v0, v1, S.t); o.ps(uf + tu, uf + tu + 0.2, -H, -H + 3, v0, v1, V3.PAL.c_22262a);
    for (let u = uf + 0.8; u < uf + tu; u += 2) o.pl(u, u + 1, -H + 2.84, -H + 2.9, (v0 + v1) / 2 - 0.12, (v0 + v1) / 2 + 0.12, V3.PAL.c_fff6dc);
    for (const c of carr) {
      const m = (c.v0 + c.v1) / 2;
      if (c.t === 'esc') {
        const n = Math.round(H / 0.172), dh = H / n, du = run / n;
        for (let i = 0; i < n; i++) { const y = -(i + 1) * dh; if (i === n - 1) break; o.ps(ub + i * du, ub + (i + 1) * du + 0.01, y - 0.5, y, c.v0, c.v1, i % 2 ? S.s : V3.Accesos.osc(S.s, 0.88)); }
        o.ps(ub - 0.5, ub, -0.4, -0.01, c.v0, c.v1, S.s); o.ps(ub - 0.35, ub - 0.05, -0.01, 0.0, c.v0, c.v1, V3.PAL.c_e0c030);
        for (const v of c.v1 - c.v0 > 4 ? [c.v0 + 0.1, m, c.v1 - 0.1] : [c.v0 + 0.1, c.v1 - 0.1]) { o.ps(ub, ue, 0.86, 0.93, v - 0.035, v + 0.035, S.b, -H); for (let u = ub; u <= ue; u += 1.6) { const y = -(u - ub) * PEND; o.ps(u - 0.03, u + 0.03, y - 0.1, y + 0.88, v - 0.025, v + 0.025, S.b); } }
      } else {
        o.ps(ub - 0.5, ub + 0.1, -0.4, -0.01, c.v0, c.v1, V3.PAL.c_8f969c); o.ps(ub, ue, -0.75, -0.22, c.v0 + 0.05, c.v1 - 0.05, V3.PAL.c_3a3f45, -H);
        for (const v of [c.v0 + 0.08, c.v1 - 0.08]) { o.ps(ub - 0.3, ue + 0.3, -0.35, 0.62, v - 0.06, v + 0.06, V3.PAL.c_aab2b8, -H * (run + 0.6) / run); o.ps(ub - 0.4, ue + 0.4, 0.66, 0.76, v - 0.09, v + 0.09, V3.PAL.c_15181b, -H * (run + 0.8) / run); }
        o.mec.push({ u0: ub, v0: c.v0 + 0.15, v1: c.v1 - 0.15, H, run, s: c.s || 1, e: [o.e, o.a, o.b, o.dir] });
      }
      const pv = c.v1 - c.v0 > 3 ? [m - 1.6, m, m + 1.6] : c.t === 'esc' && c.v1 - c.v0 > 1.5 ? [m - 0.4, m + 0.4] : [m];
      for (const v of pv) { const A = o.xz(ub - 0.2, v), B = o.xz(ue, v), F = o.xz(uf + tu - 0.4, v), pre = desde.map((f) => f(v)); o.vias.push({ s: c.s || 0, p: [...pre.map((q) => [q[0], 0, q[1]]), [A[0], 0, A[1]], [B[0], -H, B[1]], [F[0], -H, F[1]]], m: pre.length, v: c.t === 'mec' ? 0.75 : 0.62, q: c.t === 'mec' }); }
    }
    return { L, uf, ue, ub };
  }
  /* baranda de tubo en tres lados de la boca */
  function baranda(o, S, u0, u1, v0, v1, abre) {
    const h = 1.05; o.s(u0, u1, 0, 0.16, v0 - 0.22, v0, S.z).s(u0, u1, 0, 0.16, v1, v1 + 0.22, S.z).s(u1, u1 + 0.22, 0, 0.16, v0 - 0.22, v1 + 0.22, S.z);
    for (const v of [v0 - 0.11, v1 + 0.11]) { for (const y of [0.42, 0.7]) o.s(u0, u1 + 0.1, y, y + 0.03, v - 0.015, v + 0.015, S.p); o.s(u0, u1 + 0.15, h, h + 0.07, v - 0.04, v + 0.04, S.b); for (let u = u0; u <= u1 + 0.05; u += Math.max(0.9, (u1 - u0) / Math.round((u1 - u0) / 1.2))) o.s(u - 0.03, u + 0.03, 0.1, h, v - 0.03, v + 0.03, S.p); }
    if (!abre) { const u = u1 + 0.11; for (const y of [0.42, 0.7]) o.s(u - 0.015, u + 0.015, y, y + 0.03, v0, v1, S.p); o.s(u - 0.04, u + 0.04, h, h + 0.07, v0 - 0.15, v1 + 0.15, S.b); for (let v = v0; v <= v1 + 0.01; v += Math.max(0.6, (v1 - v0) / Math.max(1, Math.round((v1 - v0) / 1.2)))) o.s(u - 0.03, u + 0.03, 0.1, h, v - 0.03, v + 0.03, S.p); }
  }
  /* «M» sobre una cara: u0..u1 = grosor; w a lo ancho */
  function eme(o, v, y, w, h, u0, u1) { const a = w * 0.19, B = V3.PAL.c_f8f8f4, d = h * 0.34; o.l(u0, u1, y, y + h, v - w / 2, v - w / 2 + a, B).l(u0, u1, y, y + h, v + w / 2 - a, v + w / 2, B).l(u0, u1, y + h * 0.7, y + h, v - w / 2 + a, v, B, 0, -d).l(u0, u1, y + h * 0.36, y + h * 0.66, v, v + w / 2 - a, B, 0, d); }
  /* tótem: poste con cubo azul y la «M» en las cuatro caras */
  function totem(o, S, u, v, h, t) {
    const r = t / 2; o.s(u - 0.09, u + 0.09, 0, h, v - 0.09, v + 0.09, S.p); o.l(u - r, u + r, h, h + t, v - r, v + r, V3.PAL.c_1d4f9a).l(u - r - 0.03, u + r + 0.03, h - 0.14, h, v - r - 0.03, v + r + 0.03, o.lc);
    eme(o, v, h + t * 0.16, t * 0.68, t * 0.66, u - r - 0.04, u - r); eme(o, v, h + t * 0.16, t * 0.68, t * 0.66, u + r, u + r + 0.04);
    const e = [o.e, o.a, o.b, o.dir], p = o.xz(u, v); o.eje(o.e === 'z' ? 'x' : 'z', p[0], p[1], 1); eme(o, 0, h + t * 0.16, t * 0.68, t * 0.66, -r - 0.04, -r); eme(o, 0, h + t * 0.16, t * 0.68, t * 0.66, r, r + 0.04); o.eje(...e);
  }
  /* cabecera de la escalera según el estilo */
  function cabecera(o, S, k, u, v0, v1) {
    const m = (v0 + v1) / 2, w = v1 - v0, A = v0 - 0.12, B = v1 + 0.12;
    if (k === 'isla') { for (const v of [A, B]) { o.s(u - 0.07, u + 0.07, 0, 2.3, v - 0.07, v + 0.07, S.p).s(u - 0.12, u + 0.12, 0, 0.3, v - 0.12, v + 0.12, S.p).l(u - 0.24, u + 0.24, 2.36, 2.84, v - 0.24, v + 0.24, S.l).l(u - 0.17, u + 0.17, 2.3, 2.92, v - 0.17, v + 0.17, S.l); } return; }
    if (k === 'hierro') {
      for (const [v, d] of [[A, -1], [B, 1]]) { o.s(u - 0.09, u + 0.09, 0, 2.6, v - 0.09, v + 0.09, S.p).s(u - 0.07, u + 0.07, 2.6, 3.3, v + d * 0.06 - 0.07, v + d * 0.06 + 0.07, S.b).s(u - 0.06, u + 0.06, 3.3, 3.75, v - d * 0.04 - 0.06, v - d * 0.04 + 0.06, S.b).s(u - 0.06, u + 0.06, 3.7, 3.82, v - 0.3, v + 0.3, S.b).l(u - 0.15, u + 0.15, 3.42, 3.7, v - d * 0.28 - 0.15, v - d * 0.28 + 0.15, S.l); }
      o.s(u - 0.05, u + 0.05, 2.35, 3.05, A, B, S.p).l(u - 0.07, u + 0.07, 2.45, 2.95, A + 0.15, B - 0.15, V3.PAL.c_e9c65a); const t = Math.min(0.42, w * 0.3); eme(o, m, 2.5, t * 1.1, 0.4, u - 0.1, u - 0.07); eme(o, m, 2.5, t * 1.1, 0.4, u + 0.07, u + 0.1); return;
    }
    const g = k === 'palacio' ? 0.3 : k === 'roca' ? 0.34 : 0.1, H = k === 'palacio' ? 3.5 : 2.9;
    for (const v of [A - g / 2, B + g / 2]) { o.s(u - g, u + g, 0, H, v - g, v + g, S.p); if (g > 0.2) o.s(u - g * 1.3, u + g * 1.3, 0, 0.4, v - g * 1.3, v + g * 1.3, S.b).s(u - g * 1.25, u + g * 1.25, H - 0.2, H, v - g * 1.25, v + g * 1.25, S.b); }
    o.s(u - g * 1.1, u + g * 1.1, H, H + 0.55, A - g * 1.5, B + g * 1.5, S.p); if (k === 'palacio') o.s(u - g * 1.3, u + g * 1.3, H + 0.55, H + 0.68, A - g * 1.8, B + g * 1.8, S.b).s(u - g, u + g, H + 0.68, H + 1.1, m - w * 0.4, m + w * 0.4, S.p);
    const x = g * 1.1; o.l(u - x - 0.03, u + x + 0.03, H + 0.06, H + 0.5, m - w * 0.42, m + w * 0.42, S.az || V3.PAL.c_1d4f9a); for (const s of [-1, 1]) eme(o, m, H + 0.1, 0.46, 0.36, s < 0 ? u - x - 0.07 : u + x + 0.03, s < 0 ? u - x - 0.03 : u + x + 0.07);
  }
  /* bóveda (vidrio o chapa) de lado a lado: alto f sobre y; escalas distintas al principio y al final (concha) */
  function boveda(o, S, u0, u1, v0, v1, y, f, vidrio, k0, k1, paso) {
    const m = (v0 + v1) / 2, R = (v1 - v0) / 2, n = 8, nb = Math.max(1, Math.round((u1 - u0) / (paso || 2))); if (k0 == null) k0 = 1; if (k1 == null) k1 = 1;
    for (let b = 0; b < nb; b++) { const a = u0 + (u1 - u0) * b / nb, c = u0 + (u1 - u0) * (b + 1) / nb, t = (b + 0.5) / nb, k = k0 + (k1 - k0) * t * t; for (let i = 0; i < n; i++) { const A = Math.PI * i / n, B = Math.PI * (i + 1) / n, va = m - Math.cos(A) * R * k, vb = m - Math.cos(B) * R * k, ya = y * k + Math.sin(A) * f * k, yb = y * k + Math.sin(B) * f * k; o[vidrio ? 'g' : 's'](a, c, ya, ya + 0.07, va, vb, vidrio ? V3.PAL.c_bfe4f0 : S.t, 0, yb - ya); o.s(a - 0.07, a + 0.07, ya - 0.03, ya + 0.14, va, vb, S.p, 0, yb - ya); if (b === nb - 1) o.s(c - 0.07, c + 0.07, ya - 0.03, ya + 0.14, va, vb, S.p, 0, yb - ya); if (i) o.s(a, c, ya + 0.02, ya + 0.12, va - 0.04, va + 0.04, S.p); }
      if (y > 0) for (const v of [m - R * k, m + R * k]) { o.s(a - 0.09, a + 0.09, 0, y * k + 0.05, v - 0.09, v + 0.09, S.p); if (vidrio) o.g(a, c, 0.1, y * k, v - 0.03, v + 0.03, V3.PAL.c_bfe4f0); } }
  }
  const banco = (o, u, v, l) => o.s(u - 0.25, u + 0.25, 0.42, 0.5, v - l / 2, v + l / 2, V3.PAL.c_8a6240).s(u - 0.2, u + 0.2, 0, 0.42, v - l / 2 + 0.2, v - l / 2 + 0.35, V3.PAL.c_3a4048).s(u - 0.2, u + 0.2, 0, 0.42, v + l / 2 - 0.35, v + l / 2 - 0.2, V3.PAL.c_3a4048);
  const jardinera = (o, S, u0, u1, v0, v1) => { o.s(u0, u1, 0, 0.55, v0, v1, S.z).s(u0 + 0.15, u1 - 0.15, 0.5, 0.62, v0 + 0.15, v1 - 0.15, V3.PAL.c_4f7a3a); for (let u = u0 + 0.6; u < u1 - 0.3; u += 0.9) for (let v = v0 + 0.55; v < v1 - 0.3; v += 0.9) { const h = 0.35 + ((u * 7 + v * 13) % 1 + 1) % 1 * 0.45; o.s(u - 0.36, u + 0.36, 0.6, 0.6 + h, v - 0.36, v + 0.36, h > 0.55 ? V3.PAL.c_3f6b30 : V3.PAL.c_5b8a41); } };
  /* ascensor: torre de vidrio y cabina que baja por su propio hueco */
  function ascensor(o, S, u, v, H, llega) {
    const r = 1.05, h = 3.3; o.bocas.push(o.en(u - r + 0.1, u + r - 0.1, 0, 0, v - r + 0.1, v + r - 0.1)); o.ps(u - r, u + r, -H - 0.2, -H, v - r, v + r, S.s); for (const s of [-1, 1]) o.ps(u - r, u + r, -H, 0.03, v + s * r - 0.05, v + s * r + 0.05, S.m).ps(u + s * r - 0.05, u + s * r + 0.05, -H, 0.03, v - r, v + r, S.m);
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.s(u + a * r - 0.07, u + a * r + 0.07, 0, h, v + b * r - 0.07, v + b * r + 0.07, S.p);
    o.s(u - r - 0.15, u + r + 0.15, h, h + 0.25, v - r - 0.15, v + r + 0.15, S.t).l(u - r - 0.17, u + r + 0.17, h + 0.03, h + 0.15, v - r - 0.17, v + r + 0.17, o.lc).g(u + r - 0.03, u + r + 0.03, 0.05, h, v - r, v + r, V3.PAL.c_bfe4f0); for (const s of [-1, 1]) o.g(u - r, u + r, 0.05, h, v + s * r - 0.03, v + s * r + 0.03, V3.PAL.c_bfe4f0);
    o.g(u - r - 0.03, u - r + 0.03, 0.05, h, v - r, v - 0.5, V3.PAL.c_bfe4f0).g(u - r - 0.03, u - r + 0.03, 0.05, h, v + 0.5, v + r, V3.PAL.c_bfe4f0).s(u - r - 0.05, u - r + 0.05, 2.3, 2.45, v - 0.6, v + 0.6, S.p); eme(o, v, 2.55, 0.7, 0.55, u - r - 0.06, u - r - 0.02);
    const c = o.xz(u, v), a = o.xz(u - r - 0.8, v); { const dn = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1; o.asc = { x: c[0], z: c[1], H, nx: (a[0] - c[0]) / dn, nz: (a[1] - c[1]) / dn }; } o.vias.push({ asc: 1, s: 0, p: [...llega.map((q) => [q[0], 0, q[1]]), [a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], -H, c[1]]], m: llega.length + 1, v: 1.0, q: 1 });
  }
  /* ---------- los siete accesos. G = { in: borde interior de la acera, sw: ancho de acera, hw: borde exterior, x: centro a lo largo de la calle } ---------- */
  const HAZ = {
    escalera(o, S, k, G) {
      const w = Math.min(1.7, Math.max(1.2, G.sw - 1.3)), H = 4.3, zc = G.in + G.sw - 0.3 - w / 2, dir = G.dir || 1; o.eje('x', G.x - dir * 4.6, zc, dir);
      const r = pozo(o, S, 0, -w / 2, w / 2, H, [{ t: 'esc', v0: -w / 2, v1: w / 2 }], [(v) => o.xz(-9 - rnd() * 4, v * 0.5 - 0.3), (v) => o.xz(-1.2, v)]); baranda(o, S, 0, r.uf, -w / 2, w / 2); cabecera(o, S, k, 0, -w / 2, w / 2); totem(o, S, -0.7, w / 2 + 0.05, 4.2, 1.15);
    },
    ascensor(o, S, k, G) { const zc = G.in + G.sw - 1.25; o.eje('x', G.x, zc, G.dir || 1); ascensor(o, S, 0, 0, 4.3, [o.xz(-9, -0.4)]); totem(o, S, 1.9, 0.8, 4.4, 1.15); },
    mixta(o, S, k, G) {
      const zc = G.hw + 2.75, dir = G.dir || 1; o.eje('x', G.x - dir * 5.3, zc, dir); const r = pozo(o, S, 0, -1.75, 1.75, 4.6, [{ t: 'esc', v0: -1.7, v1: 0.35, s: 0 }, { t: 'mec', v0: 0.45, v1: 1.7, s: -1 }], [(v) => o.xz(-9 - rnd() * 4, -G.sw / 2 - 2.75), (v) => o.xz(-1.6, v)]);
      baranda(o, S, 0, r.uf, -1.75, 1.75); if (S.vid) boveda(o, S, -1.2, r.uf + 0.4, -2.2, 2.2, 2.5, 1.35, true); else { for (let u = -1; u <= r.uf + 0.3; u += (r.uf + 1.2) / 3) for (const v of [-2.1, 2.1]) o.s(u - 0.1, u + 0.1, 0, 3.3, v - 0.1, v + 0.1, S.p); o.s(-1.6, r.uf + 0.8, 3.3, 3.6, -2.5, 2.5, S.t).l(-1.62, r.uf + 0.82, 3.34, 3.44, -2.52, 2.52, o.lc).s(-1.4, r.uf + 0.6, 3.6, 3.7, -2.3, 2.3, S.b).l(-0.8, r.uf, 3.24, 3.3, -0.15, 0.15, V3.PAL.c_fff4d8); }
      o.l(-1.75, -1.62, 2.75, 3.25, -1.6, 1.6, V3.PAL.c_1d4f9a); eme(o, 0, 2.8, 0.55, 0.4, -1.8, -1.75); totem(o, S, -2.6, 2.1, 4.8, 1.3);
    },
    rotonda(o, S, k, G) {
      const z = G.hw + 0.6; o.eje('z', G.x, z); const H = 4.8, sale = (v) => [G.x + (v < 0 ? -1 : 1) * (9 + rnd() * 5), G.in + G.sw / 2], r = pozo(o, S, 3.2, -4.6, 4.6, H, [{ t: 'esc', v0: -4.5, v1: -1.5, s: 1 }, { t: 'mec', v0: -0.7, v1: 0.7, s: -1 }, { t: 'esc', v0: 1.5, v1: 4.5, s: 0 }], [sale, (v) => o.xz(1.2, v)]); baranda(o, S, 3.2, r.uf, -4.6, 4.6);
      for (const v of [-1.1, 1.1]) o.ps(3.2, r.uf, -H, 0.0, v - 0.3, v + 0.3, S.m);
      /* tambor de columnas en media luna y cubierta escalonada */ const uc = 3.4, R = 6.6; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, u = uc + Math.sin(a) * (r.uf - uc + 0.7), v = -Math.cos(a) * R; o.s(u - 0.2, u + 0.2, 0, 4.2, v - 0.2, v + 0.2, S.p).s(u - 0.28, u + 0.28, 0, 0.3, v - 0.28, v + 0.28, S.b); }
      for (let t = 0; t < 3; t++) { const n = 14, R2 = R + 0.6 - t * 1.6, Lu = r.uf - uc + 1.2 - t * 2; for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = a + 2 / n, m = (a + b) / 2, w = Math.sqrt(Math.max(0, 1 - m * m)); o.s(uc - 0.9 + t * 0.9, uc + Lu * w, 4.2 + t * 0.4, 4.6 + t * 0.4, a * R2, b * R2, t === 1 ? S.b : S.t); } }
      o.l(uc - 1.0, uc - 0.9, 4.24, 4.56, -R - 0.4, R + 0.4, o.lc).l(uc - 1.02, uc - 0.9, 4.75, 5.75, -2.6, 2.6, V3.PAL.c_1d4f9a); eme(o, 0, 4.85, 1.1, 0.8, uc - 1.08, uc - 1.02); for (let i = -2; i <= 2; i++) o.l(uc + 1, uc + 6, 4.12, 4.2, i * 2 - 0.08, i * 2 + 0.08, V3.PAL.c_fff4d8); totem(o, S, 0.6, 7.3, 5, 1.4);
    },
    pabellon(o, S, k, G) {
      const z = G.hw + 1.4; o.eje('z', G.x, z); const W = 7.5, D = 11, h = 4.6, q = S.q, col = k === 'palacio';
      o.s(0, D, 0, 0.5, -W - 0.1, W + 0.1, S.z).s(D - 0.3, D, 0.5, h, -W, W, q); for (const s of [-1, 1]) { o.s(0, D, 0.5, 1.2, s * W - 0.15, s * W + 0.15, q).s(0, D, 3.7, h, s * W - 0.15, s * W + 0.15, q); for (let u = 0; u < D; u += 2.15) o.s(u, u + 0.6, 1.2, 3.7, s * W - 0.15, s * W + 0.15, q).g(u + 0.6, Math.min(D, u + 2.15), 1.2, 3.7, s * W - 0.04, s * W + 0.04, V3.PAL.c_bfe4f0).s(u + 1.33, u + 1.41, 1.2, 3.7, s * W - 0.06, s * W + 0.06, S.p); }
      /* frente con tres vanos de 2,6 m */ for (const [a, b] of [[-W, -5.6], [-3.0, -1.3], [1.3, 3.0], [5.6, W]]) o.s(0, 0.35, 0, h, a, b, q); o.s(0, 0.35, 3.1, h, -W, W, q); for (const v of [-4.3, 0, 4.3]) o.s(0.1, 0.25, 2.75, 2.85, v - 1.3, v + 1.3, S.p).g(0.14, 0.2, 2.85, 3.1, v - 1.3, v + 1.3, V3.PAL.c_bfe4f0).l(-0.04, 0, 3.2, 3.32, v - 1.4, v + 1.4, o.lc);
      /* interior visible por los vanos: suelo, torniquetes, escaleras al fondo */ o.s(0.3, D - 0.3, 0.02, 0.06, -W + 0.2, W - 0.2, S.s); for (let v = -5; v <= 5.1; v += 1.25) o.s(3.6, 4.8, 0.05, 1.05, v - 0.12, v + 0.12, V3.PAL.c_9aa0a6).l(3.56, 3.6, 0.85, 1.0, v - 0.1, v + 0.1, V3.PAL.c_55f08a); o.l(D - 0.36, D - 0.3, 2.2, 3.6, -5, 5, V3.PAL.c_f4ead0).l(1, D - 1, h - 0.12, h - 0.05, -0.2, 0.2, V3.PAL.c_fff4d8);
      o.s(-0.35, D + 0.35, h, h + 0.35, -W - 0.4, W + 0.4, S.b); if (col) for (const v of [-6.4, -2.15, 2.15, 6.4]) o.s(-1.0, -0.5, 0, h, v - 0.25, v + 0.25, S.p).s(-1.1, -0.4, 0, 0.35, v - 0.35, v + 0.35, S.b); if (col) o.s(-1.3, 0.1, h, h + 0.5, -W, W, S.p);
      /* tejado a dos aguas con lucernario (como la casa de 72 St) */ const y = h + 0.35, a = 2.3; for (let i = 0; i < 2; i++) o.s(-0.5, D + 0.5, y - 0.05, y + 0.2, i ? 0 : -W - 0.6, i ? W + 0.6 : 0, S.t, 0, i ? -a : a); { const e = o.C.s[o.C.s.length - 1]; e[2] += a; e[3] += a; }
      for (let i = 0; i < 8; i++) { const w = W * (1 - (i + 0.5) / 8); for (const u of [0.05, D - 0.25]) o.s(u, u + 0.2, y + i * a / 8, y + (i + 1) * a / 8, -w, w, q); } o.g(1.5, D - 1.5, y + a - 0.2, y + a + 0.7, -1.1, 1.1, V3.PAL.c_bfe4f0).s(1.4, D - 1.4, y + a + 0.7, y + a + 0.82, -1.25, 1.25, S.p);
      o.l(-0.02, 0.05, y + 0.35, y + 1.55, -1.1, 1.1, V3.PAL.c_1d4f9a); eme(o, 0, y + 0.5, 1.2, 0.9, -0.08, -0.02); totem(o, S, -0.4, W + 0.9, 5, 1.4);
      for (const v of [-4.3, 0, 4.3]) o.vias.push({ s: 0, p: [[G.x + (v || rnd() - 0.5 > 0 ? 1 : -1) * (Math.sign(v) || 1) * 12, 0, G.in + G.sw / 2], [G.x + v, 0, G.hw + 0.3], [G.x + v, 0, z + 3.0], [G.x + v, 0, z + 8.5], [G.x + v, -0.02, z + 9.6]], m: 3, v: 1.1 });
    },
    plaza(o, S, k, G) {
      const z = G.hw; o.eje('z', G.x, z); const H = 5, sale = (v) => [G.x + (v < 0 ? -1 : 1) * (12 + rnd() * 5), G.in + G.sw / 2], r = pozo(o, S, 4.5, -6.2, 6.2, H, [{ t: 'mec', v0: -5.9, v1: -4.6, s: 1 }, { t: 'esc', v0: -3.1, v1: 3.1, s: 0 }, { t: 'mec', v0: 4.6, v1: 5.9, s: -1 }], [sale, (v) => [G.x + v, z + 2]]); baranda(o, S, 4.5, r.uf, -6.2, 6.2);
      for (const s of [-1, 1]) { const a = 3.3 * s, b = 4.4 * s; for (let i = 0; i < 6; i++) { const u = r.ub + i * (r.ue - r.ub) / 6, y = -(i + 0.6) * H / 6; o.ps(u, u + (r.ue - r.ub) / 6, -H, y, Math.min(a, b), Math.max(a, b), S.m).ps(u + 0.2, u + (r.ue - r.ub) / 6 - 0.2, y, y + 0.45, Math.min(a, b) + 0.15, Math.max(a, b) - 0.15, V3.PAL.c_4f7a3a); } }
      for (const s of [-1, 1]) { jardinera(o, S, 6.5, 13, s * 9.6 - 1.4, s * 9.6 + 1.4); banco(o, 3.2, s * 9.6, 2.6); banco(o, 14.2, s * 9.6, 2.6); } jardinera(o, S, 18.2, 20.2, -11, 5.5); for (let v = -12; v <= 12; v += 3) if (Math.abs(v) > 7) o.s(0.5, 0.75, 0, 0.8, v - 0.12, v + 0.12, S.p);
      ascensor(o, S, 18.9, 8.8, H, [[G.x + 12.4, G.in + G.sw / 2], [G.x + 12.2, z + 15.5], [G.x + 8.8, z + 16.6]]); for (const v of [-11.8, 11.8]) o.s(16.2, 16.4, 0, 5, v - 0.1, v + 0.1, S.p).l(15.9, 16.7, 5, 5.2, v - 0.4, v + 0.4, S.l); cabecera(o, S, k, 4.5, -6.2, 6.2); totem(o, S, 1.6, -7.6, 6.2, 1.8);
    },
    marquesina(o, S, k, G) {
      const z = G.hw; o.eje('z', G.x, z); const H = 6.5, sale = (v) => [G.x + (v < 0 ? -1 : 1) * (9 + rnd() * 5), G.in + G.sw / 2], c = []; for (let i = 0; i < 5; i++) c.push({ t: 'mec', v0: -5.9 + i * 1.75, v1: -4.55 + i * 1.75, s: i < 2 ? 1 : i > 2 ? -1 : 1 }); c.push({ t: 'esc', v0: 3.1, v1: 5.9, s: 0 });
      const r = pozo(o, S, 6.5, -6.1, 6.1, H, c, [sale, (v) => [G.x + v * 0.9, z + 2.5]]); baranda(o, S, 6.5, r.uf, -6.1, 6.1);
      boveda(o, S, 1.5, 28, -8.2, 8.2, 0.9, 6.4, true, 1, 0.42, 2.2); for (const v of [-6.6, -3.3, 0, 3.3, 6.6]) o.s(1.45, 1.6, 0, 0.9 + Math.sqrt(Math.max(0, 1 - (v / 8.2) ** 2)) * 6.4, v - 0.07, v + 0.07, S.p); o.s(1.4, 1.65, 3.1, 3.4, -7.6, 7.6, S.p).l(1.3, 1.4, 3.45, 4.75, -2.4, 2.4, V3.PAL.c_1d4f9a); eme(o, 0, 3.6, 1.4, 1.0, 1.24, 1.3); o.l(1.36, 1.4, 3.1, 3.2, -7.6, 7.6, o.lc); totem(o, S, 0.8, 8.4, 6.2, 1.8);
    }
  };
  /* ---------- sitio: los accesos grandes van en un solar libre junto a la acera; se prueba a lo largo de la calle ---------- */
  function lados(p, q) { const n = [-p.tz, p.tx]; return ((q.x - p.x) * n[0] + (q.z - p.z) * n[1]) >= 0 ? 1 : -1; }
  function punto(j, q, off) { const c = j.calles.cercano(q.x, q.z, 40, (ch) => ch.cls === 'via'); if (!c || !off) return c; const P = c.ch.pts; let i = c.i, r = Math.abs(off); const d = Math.sign(off); while (r > 0 && P[i + d]) { r -= Math.hypot(P[i + d].x - P[i].x, P[i + d].z - P[i].z); i += d; } if (r > 1) return null; return { ch: c.ch, i, p: P[i] }; }
  const caja = (c, s, t) => { const p = c.p, D = TIPOS[t], n = [-p.tz * s, p.tx * s], k = c.ch.tp.hw + D.p / 2; return { x: p.x + n[0] * k, z: p.z + n[1] * k, w: D.w, d: D.p, rot: Math.atan2(p.tz, p.tx), metro: 1 }; };
  function libre(j, c, s, t) {
    const B = caja(c, s, t), m = j.mundo, y = c.p.y != null ? c.p.y : m.heightAt(c.p.x, c.p.z); if (c.p.bridge || c.p.tunel || (c.ch.nivel | 0)) return false;
    const P = c.ch.pts; for (const d of [-1, 1]) { let i = c.i, r = B.w / 2; while (r > 0 && P[i + d]) { r -= Math.hypot(P[i + d].x - P[i].x, P[i + d].z - P[i].z); i += d; } if (r > 1) return false; const a = P[i]; if (Math.abs(a.y - c.p.y) > 0.7 || Math.abs((a.x - c.p.x) * -c.p.tz + (a.z - c.p.z) * c.p.tx) > 0.5) return false; } /* tramo recto y llano */
    const C = Math.cos(B.rot), S = Math.sin(B.rot);
    for (let a = -1; a <= 1.01; a += 0.25) for (let b = -1; b <= 1.01; b += 0.25) { const u = a * B.w / 2, v = b * B.d / 2, x = B.x + C * u - S * v, z = B.z + S * u + C * v; if (!m.inside(x, z, 6) || !m.propia(x, z)) return false; const h = m.heightAt(x, z); if (h < V3.CFG.WL + 0.5 || Math.abs(h - y) > 4) return false; const o = j.calles.cercano(x, z, 30, (ch) => ch !== c.ch); if (o && o.borde < 0.5) return false; if (j.servicios.en(x, z, 1)) return false; const pa = j.manz.parcelaEn(x, z); if (pa && pa.zona) return false; }
    if (V3.Sitio.choca(j, B, 0.5)) return false;
    return true;
  }
  /* busca dónde cabe: devuelve { t, o: metros a lo largo de la calle, s: lado } o null */
  function sitio(j, q, t) {
    const c0 = punto(j, q, 0); if (!c0) return null; const s0 = lados(c0.p, q); if (!TIPOS[t].w) return { t, o: 0, s: s0 };
    for (const o of [0, 9, -9, 18, -18, 27, -27, 38, -38, 50, -50]) { const c = punto(j, q, o); if (!c) continue; for (const s of [s0, -s0]) if (libre(j, c, s, t)) return { t, o, s }; } return null;
  }
  /* «Variado»: cada estación recibe un tamaño distinto del anterior, el primero que quepa */
  let ult = ''; const usos = {};
  /* dónde pone viasdibujo.js las farolas de una calle (misma cuenta: cada 34 m, un lado y otro) */
  function farolas(ch) { const L = [], tp = ch.tp, hc = tp.hwCalz || ch.hw, aw = tp.hw - hc; if (ch.cls !== 'via' || aw < 0.8) return L; let sd = 1, next = 12; for (const p of ch.pts) { if (p.s < next) continue; next = p.s + 34; sd = -sd; if (p.bridge || p.tunel || p.s < ch.cutA + 4 || p.s > ch.len - ch.cutB - 4) continue; const o = sd * (hc + aw / 2); L.push([p.x - p.tz * o, p.z + p.tx * o]); } return L; }
  /* corre un acceso de acera para que ninguna farola quede dentro del hueco */
  function hueco(c, s, t) { const p = c.p, r = t === 'escalera' ? 7.6 : 2.2, L = farolas(c.ch).map(([x, z]) => [(x - p.x) * p.tx + (z - p.z) * p.tz, ((x - p.x) * -p.tz + (z - p.z) * p.tx) * s]).filter((q) => q[1] > 0 && Math.abs(q[0]) < 30); for (const o of [0, 2, -2, 4, -4, 6, -6, 8, -8]) if (L.every((q) => Math.abs(q[0] - o) > r)) return o * s; return 0; }
  function elegir(j, q, t) { if (t && t !== 'auto') return sitio(j, q, t); const L = ORDEN.slice().sort((a, b) => (a === ult) - (b === ult) || (usos[a] || 0) - (usos[b] || 0)); for (const k of L) { const r = sitio(j, q, k); if (r) { usos[k] = (usos[k] || 0) + 1; ult = k; return r; } } return null; }
  /* ---------- construcción ---------- */
  function una(j, q, col, dis, c, s, t, off, dir) {
    const p = c.p, tp = c.ch.tp, S = EST[dis] || EST.clasico, n = [-p.tz * s, p.tx * s], ac = (tp.franjas || []).filter((f) => (f.t === 'acera' || f.t === 'paseo') && Math.sign(f.c) === s).sort((a, b) => Math.abs(b.c) - Math.abs(a.c))[0];
    const G = { in: ac ? Math.min(Math.abs(ac.o1), Math.abs(ac.o2)) : tp.hw, sw: ac ? Math.min(ac.w, 5) : 2.6, hw: tp.hw, x: off || 0, dir }, o = new Obra(hexOf(col)), D = TIPOS[t];
    if (D.w) o.eje('z', G.x, G.hw).s(-0.05, D.p, -1.2, 0.012, -D.w / 2, D.w / 2, S.z); HAZ[t](o, S, dis, G);
    const y = (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z)) + (ac ? 0.28 : 0.12), P = parte('ent', p.x, y, p.z, n[0], n[1], o.C, { k: 1, vias: o.vias, tipoAcc: t });
    P.g.traverse((m) => { if (m.isMesh) m.userData.acc = 1; });
    if (o.bocas.length) { const SX = P.tx * p.tx + P.tz * p.tz > 0 ? 1 : -1;
      const I = [], V = []; const alt = (u) => { if (D.w) return 0.03; let m = null, md = 1e9; for (const a of c.ch.pts) { const e = Math.abs((a.x - p.x) * p.tx + (a.z - p.z) * p.tz - u) + Math.abs((a.x - p.x) * -p.tz + (a.z - p.z) * p.tx); if (e < md) { md = e; m = a; } } return 0.03 + Math.max(0, m && m.y != null && p.y != null ? m.y - p.y : 0); }; /* la boca sigue la pendiente de la acera */ o.bocas.forEach((b, i) => { const ya = alt(b[0] * SX), yb = alt(b[1] * SX); V.push(b[0], ya, b[4], b[1], yb, b[4], b[1], yb, b[5], b[0], ya, b[5]); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.Float32BufferAttribute(V, 3)); gb.setIndex(I);
      const a = new T.Mesh(gb, mBoca), b = new T.Mesh(gb, mFondo); a.renderOrder = 1; b.renderOrder = 2; P.g.add(a, b, malla(o.P.s, mP, 3)); if (o.P.l.length) P.g.add(malla(o.P.l, mPL, 3));
    }
    P.mec = o.mec.map((m) => { const e = o.eje(...m.e), n2 = Math.round(m.run / 0.4), du = m.run / n2, dh = m.H / n2, L = []; for (let i = 0; i < n2; i++) { L.push(e.en(m.u0 + i * du, m.u0 + (i + 1) * du - 0.03, -(i + 1) * dh - 0.3, -(i + 1) * dh + 0.02, m.v0, m.v1, V3.PAL.c_6d747b)); L.push(e.en(m.u0 + (i + 1) * du - 0.06, m.u0 + (i + 1) * du - 0.02, -(i + 1) * dh, -(i + 1) * dh + 0.025, m.v0, m.v1, V3.PAL.c_e0c030)); } const g = malla(L, mP, 3); P.g.add(g); const A = e.xz(0, 0), B = e.xz(1, 0); return { g, s: m.s, dx: (B[0] - A[0]) * du, dz: (B[1] - A[1]) * du, dy: -dh, v: 0.75 / Math.hypot(du, dh), f: 0 }; });
    if (o.asc) { const r = 0.88, L = [[-r, r, -0.12, 0, -r, r, V3.PAL.c_9aa0a6], [-r, r, 2.35, 2.45, -r, r, V3.PAL.c_d3d8dc]]; for (const a of [-1, 1]) for (const b of [-1, 1]) L.push([a * r - 0.04, a * r + 0.04, 0, 2.35, b * r - 0.04, b * r + 0.04, V3.PAL.c_d3d8dc]); const A = malla(L, mSol, 0), B = malla(L, mP, 3); for (const m of [A, B]) { m.position.set(o.asc.x, 0, o.asc.z); P.g.add(m); } P.cab = { A, B, y: 0, H: o.asc.H };
      /* puertas corredizas de la cabina: se abren cuando llega a la calle (sentir.js las anima) */
      if (V3.Sentir && V3.Sentir.anim && o.asc.nx != null) { const rr = 0.88, dg = new T.Group(), mt = new T.MeshLambertMaterial({ color: V3.PAL.c_aeb6bc }), hs = []; dg.position.set(o.asc.x, 0, o.asc.z); dg.rotation.y = Math.atan2(o.asc.nx, o.asc.nz); for (const sd of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(0.5, 2.2, 0.04), mt); m.position.set(sd * 0.25, 1.15, rr + 0.05); m.userData.sd = sd; dg.add(m); hs.push(m); } P.g.add(dg); let st = 0; V3.Sentir.anim(dg, (t, dt) => { const c = P.cab, k = c.y > -0.2 ? 1 : 0; st += (k - st) * Math.min(1, dt * 4); const e = st * st * (3 - 2 * st); dg.position.y = c.y; dg.visible = c.A.visible; for (const m of hs) { const sc = 1 - 0.7 * e; m.scale.x = sc; m.position.x = m.userData.sd * (0.5 - 0.25 * sc); } }); } }
    return P;
  }
  function construir(j, q, c, col, est) {
    let A = q.acc; if (!A || !TIPOS[A.t]) A = { t: (Math.abs(Math.round(q.x * 3 + q.z * 7)) % 4) === 0 ? 'ascensor' : 'escalera', o: 0, s: lados(c.p, q) };
    const D = TIPOS[A.t], c1 = (A.o && punto(j, q, A.o)) || c, lista = [];
    if (D.w) { const B = est.ob = caja(c1, A.s, A.t), y = (c1.p.y != null ? c1.p.y : 0); V3.Sitio.nivelar(j, B, y + 0.05, { mas: 0, margen: 5 }); V3.Sitio.ocupar(j, B); V3.Sitio.talar(j, B, 1.5, 0); }
    lista.push(una(j, q, col, q.dis || 'clasico', c1, A.s, A.t, D.w ? 0 : hueco(c1, A.s, A.t), 1));
    /* del otro lado de la calle, un acceso menor: así nadie tiene que cruzar; si el principal es una escalera sola, ahí va el ascensor */
    const tp = c.ch.tp, otra = (tp.franjas || []).some((f) => (f.t === 'acera' || f.t === 'paseo') && Math.sign(f.c) === -A.s); if (otra) { const t2 = A.t === 'escalera' ? 'ascensor' : 'escalera'; lista.push(una(j, q, col, q.dis || 'clasico', c, -A.s, t2, hueco(c, -A.s, t2), -1)); }
    if (j.arboles) { for (const P of lista) if (!TIPOS[P.tipoAcc].w) j.arboles.removeIf((x, z) => { const dx = x - P.ox, dz = z - P.oz, u = dx * P.tx + dz * P.tz, v = dx * P.nx + dz * P.nz; return Math.abs(u) < 14 && v > c.ch.tp.hw - 3.4 && v < c.ch.tp.hw + 0.6; }); j.arboles.dirty = true; }
    return lista;
  }
  /* ---------- gente y máquinas ---------- */
  /* entra (1) o sale (−1) alguien por una de las vías del acceso */
  function pasa(P, s) {
    const L = P.vias.filter((v) => (!v.s || v.s === s) && !(v.asc && P.w.some((w) => w.via && w.via.asc))); if (!L.length) return; const via = L[(rnd() * L.length) | 0], p = via.p.map((q) => [...q]); const b = (rnd() - 0.5) * 1.6; p[0][0] += (rnd() - 0.5) * 5; p[0][2] += b * 0.5;
    if (s < 0) p.reverse(); const f = Object.assign(V3.Gente.nuevo(false), { hx: 1, hz: 0, mv: 1 }), w = { p: f, via, ruta: p, s, i: 0, d: 0, v: 1.15 + rnd() * 0.4, t: 0 }; P.w.push(w); poner(P, w, 0); return w;
  }
  function poner(P, w, dt) {
    const R = w.ruta, n = R.length; let a = R[w.i], b = R[w.i + 1], k = w.s > 0 ? w.i : n - 2 - w.i; const lento = w.via.p.length - 1 - k <= n - 1 - w.via.m && k === w.via.m, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.01;
    w.d += (lento ? w.via.v : w.v) * dt; const t = Math.min(1, w.d / L), x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, f = w.p; f.x = P.ox + P.tx * x + P.nx * z; f.z = P.oz + P.tz * x + P.nz * z; f.y = P.oy + a[1] + (b[1] - a[1]) * t;
    const quieto = lento && w.via.q; f.mv = quieto ? 0 : 1; f.ph += dt * (quieto ? 0.3 : (lento ? 1.0 : w.v) * 2.6); const dx = b[0] - a[0], dz = b[2] - a[2], M = Math.hypot(dx, dz); if (M > 0.05) { f.hx = (P.tx * dx + P.nx * dz) / M; f.hz = (P.tz * dx + P.nz * dz) / M; }
    w.vert = lento && w.via.asc ? a[1] + (b[1] - a[1]) * t : null; if (t >= 1) { w.i++; w.d = 0; if (w.i >= n - 1) w.hecho = 1; }
  }
  function maquinas(P, dt) {
    for (const m of P.mec || []) { m.f = (m.f + m.v * dt) % 1; const f = m.s > 0 ? m.f : 1 - m.f; m.g.position.set(m.dx * f, m.dy * f, m.dz * f); }
    if (P.cab) { const c = P.cab, w = P.w.find((q) => q.vert != null), sube = P.w.find((q) => q.via && q.via.asc && q.s < 0 && q.i === 0); c.y = w ? w.vert : sube ? -c.H : Math.min(0, c.y + dt * 1.4); c.A.position.y = c.B.position.y = c.y; c.A.visible = c.y > -2.45; }
  }
  const osc = (c, k) => { const r = (c >> 16 & 255) * k | 0, g = (c >> 8 & 255) * k | 0, b = (c & 255) * k | 0; return r << 16 | g << 8 | b; };
  V3.Accesos = { TIPOS, EST, def: 'auto', construir, elegir, sitio, libre, pasa, poner, maquinas, osc };
})();
