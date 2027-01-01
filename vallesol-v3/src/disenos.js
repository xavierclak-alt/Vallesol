/* Valletrópolis v3 — diseños de paradas y estaciones con formas de verdad (tejados a dos aguas, bóvedas, voladizos, ondas), no solo cajas.
   Cada función recibe las Cajas del marco local de la parte (x a lo largo de la vía, z hacia afuera, y arriba) y dibuja encima.
   Referencias: marquesinas curvas y de voladizo (Metro Transit, NACTO), paradas de tranvía europeas con cubiertas onduladas y de mariposa (Architizer),
   estación «tubo» de BRT (Curitiba), estaciones de tren de torre con reloj, de gran bóveda de cristal y de apeadero de madera. */
(function () {
  'use strict';
  const V3 = window.V3;
  /* ---------- piezas ---------- */
  /* losa inclinada a lo largo de z (ax 'z') o de x (ax 'x'): y0 es la altura del borde de z0 (o x0); dy lo que sube hacia z1 (o x1) */
  const losa = (C, x0, x1, y0, e, z0, z1, c, dy, t, ax) => (t === 'v' ? C.v : t === 'l' ? C.l : C.s).push([x0, x1, y0, y0 + e, z0, z1, c, ax || 'z', dy]);
  /* tejado a dos aguas con la cumbrera a lo largo de x; h = altura de la cumbrera sobre el alero */
  function gable(C, x0, x1, y0, h, z0, z1, e, c) { const zm = (z0 + z1) / 2; losa(C, x0, x1, y0, e, z0, zm, c, h); losa(C, x0, x1, y0 + h, e, zm, z1, c, -h); C.add(x0, x1, y0 + h - 0.05, y0 + h + e + 0.12, zm - 0.12, zm + 0.12, V3.PAL.c_4a4036); }
  /* hastiales (triángulos) en x = xa y x = xb, por escalones finos */
  function hastial(C, xs, y0, h, z0, z1, c) { const n = 7, hm = (z1 - z0) / 2, zm = (z0 + z1) / 2; for (const x of xs) for (let i = 0; i < n; i++) { const w = hm * (1 - i / n); C.add(x - 0.12, x + 0.12, y0 + (i * h) / n, y0 + ((i + 1) * h) / n + 0.02, zm - w, zm + w, c); } }
  /* pirámide escalonada (aguja de torre) */
  function piramide(C, cx, cz, hx, hz, y0, h, c, n) { n = n || 8; for (let i = 0; i < n; i++) { const k = 1 - i / n; C.add(cx - hx * k, cx + hx * k, y0 + (i * h) / n, y0 + ((i + 1) * h) / n, cz - hz * k, cz + hz * k, c); } }
  /* arco de cubierta que cruza en z (plano z-y) y se extiende de x0 a x1; centro (zc, yc), radio R, ángulos a0..a1 (grados, 0 = +z, 90 = arriba); n tramos */
  function arco(C, x0, x1, zc, yc, R, a0, a1, n, e, c, t) {
    for (let i = 0; i < n; i++) { const A = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180, B = ((a0 + ((a1 - a0) * (i + 1)) / n) * Math.PI) / 180, za = zc + R * Math.cos(A), ya = yc + R * Math.sin(A), zb = zc + R * Math.cos(B), yb = yc + R * Math.sin(B);
      const lo = Math.min(za, zb), hi = Math.max(za, zb); if (hi - lo < 1e-4) { C.add(x0, x1, Math.min(ya, yb), Math.max(ya, yb), lo - e / 2, lo + e / 2, c, t); continue; } const yl = za <= zb ? ya : yb, yh = za <= zb ? yb : ya; losa(C, x0, x1, yl - (t === 'v' ? 0 : 0), t === 'v' ? 0.02 : e, lo, hi, c, yh - yl, t); }
  }
  /* costilla en arco (acero fino) en x */
  const costilla = (C, x, zc, yc, R, a0, a1, n, c) => arco(C, x - 0.05, x + 0.05, zc, yc, R + 0.06, a0, a1, n, 0.1, c);

  /* ---------- AUTOBÚS: marquesinas ---------- */
  const BUS = {
    /* cubierta curva de barrido con costillas y vidrio al fondo */
    curva(C, o) { const { zf, zb, lc } = o, zc = (zf + zb) / 2, R = (zb - zf) / 2 + 0.55;
      arco(C, -3.3, 3.3, zc, 1.55, R, 10, 170, 9, 0.1, V3.PAL.c_e8eaec); arco(C, -3.3, 3.3, zc, 1.5, R, 10, 170, 9, 0.04, lc);
      for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) costilla(C, x, zc, 1.5, R, 10, 170, 9, V3.PAL.c_4a525a);
      for (const x of [-3.0, 3.0]) C.pil(x, zb + 0.03, 0, 1.6 + R * 0.8, 0.05, V3.PAL.c_363c44);
      C.add(-3.0, 3.0, 0.3, 1.55 + R * 0.7, zb + 0.03, zb + 0.06, V3.PAL.c_bfe0ea, 'v'); C.add(-3.0, 3.0, 0.3, 0.34, zb, zb + 0.06, V3.PAL.c_363c44); C.add(2.96, 3.04, 0.3, 2.2, zf + 0.1, zb, V3.PAL.c_bfe0ea, 'v'); },
    /* cubierta plana inclinada (voladizo) sobre dos pilares, con listón de color */
    voladizo(C, o) { const { zf, zb, lc } = o;
      losa(C, -3.4, 3.4, 2.4, 0.12, zf - 0.9, zb + 0.35, V3.PAL.c_3d444c, 0.55); losa(C, -3.4, 3.4, 2.34, 0.06, zf - 0.9, zf - 0.8, lc, 0.0); C.add(-3.4, 3.4, 2.4, 2.54, zf - 0.92, zf - 0.86, V3.PAL.c_eeeeea);
      for (const x of [-2.6, 2.6]) { C.pil(x, zb + 0.05, 0, 2.9, 0.07, V3.PAL.c_363c44); C.add(x - 0.05, x + 0.05, 2.1, 2.46, zf - 0.7, zb, V3.PAL.c_363c44); }
      C.add(-2.6, 2.6, 0.3, 2.6, zb + 0.02, zb + 0.05, V3.PAL.c_bfe0ea, 'v'); for (const x of [-1.3, 0, 1.3]) C.add(x - 0.02, x + 0.02, 0.3, 2.6, zb + 0.01, zb + 0.06, V3.PAL.c_4a525a);
      C.add(-2.6, 2.6, 0.3, 0.34, zb, zb + 0.06, V3.PAL.c_363c44); },
    /* estación «tubo» de BRT: tubo de vidrio sobre andén elevado con rampas */
    tubo(C, o) { const { zf, zb, lc } = o, zc = (zf + zb) / 2, R = 1.25, yc = 1.5, hz = 1.4;
      C.add(-7.5, 7.5, 0.02, 0.9, zc - hz, zc + hz, V3.PAL.c_aaa69c); C.add(-7.5, 7.5, 0.9, 0.92, zc - hz, zc - hz + 0.1, V3.PAL.c_e0c030);
      C.s.push([7.5, 7.5 + 10.8, 0.02, 0.9, zc - hz, zc + hz, V3.PAL.c_aaa69c, 'x', -0.88], [-7.5 - 10.8, -7.5, 0.02, 0.1, zc - hz, zc + hz, V3.PAL.c_aaa69c, 'x', 0.8]);
      arco(C, -6.5, 6.5, zc, yc, R, 0, 360, 16, 0.05, V3.PAL.c_bfe0ea, 'v'); for (let x = -6.5; x <= 6.5; x += 1.3) costilla(C, x, zc, yc, R, 0, 360, 16, V3.PAL.c_6a727a);
      C.add(-6.55, 6.55, 0.9, 1.0, zc - hz + 0.1, zc + hz - 0.1, V3.PAL.c_7a828a); for (const x of [-6.5, 6.5]) C.add(x - 0.04, x + 0.04, 0.95, 3.7, zc - R, zc + R, V3.PAL.c_bfe0ea, 'v');
      C.add(-6.4, 6.4, yc + R, yc + R + 0.12, zc - 0.7, zc + 0.7, lc); C.add(-1.6, 1.6, yc + R + 0.12, yc + R + 0.7, zc - 0.05, zc + 0.05, V3.PAL.c_2a5fa8, 'l'); },
  };
  /* ---------- TRANVÍA: refugios de isla ---------- */
  const TRAM = {
    /* cubierta ondulada sobre pilares delgados */
    ondulada(C, o) { const { H, lc } = o, n = 14, L = 14.4, w = L / n;
      for (let i = 0; i < n; i++) { const x0 = -L / 2 + i * w, ya = 2.75 + 0.38 * Math.sin((i / n) * Math.PI * 4), yb = 2.75 + 0.38 * Math.sin(((i + 1) / n) * Math.PI * 4); losa(C, x0, x0 + w + 0.01, Math.min(ya, yb), 0.08, -0.85, 0.85, V3.PAL.c_e8eaec, yb - ya, null, 'x'); }
      for (const x of [-6, -2, 2, 6]) for (const z of [-0.45, 0.45]) C.pil(x, z, H, 2.95, 0.035, V3.PAL.c_363c44);
      C.add(-7.2, 7.2, 2.58, 2.62, -0.88, -0.84, lc); C.add(-7.2, 7.2, 2.58, 2.62, 0.84, 0.88, lc); for (const x of [-4, 0, 4]) C.add(x - 0.4, x + 0.4, 2.52, 2.56, -0.3, 0.3, V3.PAL.c_fff1c8, 'l');
      C.add(-6, 6, H + 0.2, 2.4, -0.47, -0.45, V3.PAL.c_bfe0ea, 'v'); },
    /* cubierta mariposa (en V) sobre columnas centrales */
    mariposa(C, o) { const { H, lc } = o;
      losa(C, -8, 8, 3.05, 0.1, -1.05, 0, V3.PAL.c_e8eaec, -0.5); losa(C, -8, 8, 2.55, 0.1, 0, 1.05, V3.PAL.c_e8eaec, 0.5); C.add(-8, 8, 2.52, 2.62, -0.05, 0.05, V3.PAL.c_4a525a);
      for (const x of [-6.5, -2.2, 2.2, 6.5]) { C.pil(x, 0, H, 2.55, 0.06, V3.PAL.c_363c44); losa(C, x - 0.05, x + 0.05, 2.5, 0.06, -0.8, 0, V3.PAL.c_4a525a, 0.5); losa(C, x - 0.05, x + 0.05, 2.5, 0.06, 0, 0.8, V3.PAL.c_4a525a, 0.5); }
      C.add(-8, 8, 3.1, 3.18, -1.08, -1.03, lc); C.add(-8, 8, 3.0, 3.08, 1.03, 1.08, lc); for (const x of [-4, 0, 4]) C.add(x - 0.5, x + 0.5, 2.46, 2.5, -0.25, 0.25, V3.PAL.c_fff1c8, 'l'); },
  };
  /* puerta exterior del edificio (lado contrario al andén): hueco iluminado, alero, farola y plazoleta de losas hasta el camino */
  function salida(C, fz, ancho, alto) {
    C.add(-1.4, 1.4, 0, alto, fz - 0.02, fz + 0.1, V3.PAL.c_555d66); C.add(-1.15, 1.15, 0.1, alto - 0.2, fz - 0.03, fz + 0.12, V3.PAL.c_fff1c8, 'l'); C.add(-0.03, 0.03, 0.1, alto - 0.2, fz - 0.04, fz + 0.13, V3.PAL.c_555d66);
    losa(C, -2.6, 2.6, alto + 0.3, 0.12, fz - 0.1, fz + 2.2, V3.PAL.c_6a7480, 0.2); for (const x of [-2.4, 2.4]) C.pil(x, fz + 2.0, -0.5, alto + 0.35, 0.07, V3.PAL.c_4a525a);
    C.add(-ancho / 2, ancho / 2, -2.2, -0.46, fz + 0.1, fz + 7, V3.PAL.c_bdb7a8); C.add(-ancho / 2, ancho / 2, -0.46, -0.44, fz + 6.8, fz + 7, V3.PAL.c_9a9488);
    for (const x of [-ancho / 2 + 0.6, ancho / 2 - 0.6]) { C.pil(x, fz + 4.5, -0.45, 3.4, 0.05, V3.PAL.c_363c44); C.add(x - 0.25, x + 0.25, 3.4, 3.5, fz + 4.25, fz + 4.75, V3.PAL.c_fff1c8, 'l'); }
    C.add(-3, 3, -0.45, -0.3, fz + 1.2, fz + 1.9, V3.PAL.c_8a6240); /* banco bajo el alero */
  }
  /* ---------- TREN: edificio y marquesina ---------- */
  const TREN = {
    /* edificio de ladrillo con tejado a dos aguas, torre de reloj con aguja y ventanas con dintel; origen en la fachada (bz0) */
    clasica(C, o) { const { bz0, lc } = o, bz1 = bz0 + 8.5, bx = 11, lad = V3.PAL.c_9a5a44, pie = V3.PAL.c_c9c2b2, piz = V3.PAL.c_3a3f46;
      C.add(-bx, bx, -2.2, 4.4, bz0, bz1, lad); C.add(-bx - 0.1, bx + 0.1, 0, 0.7, bz0 - 0.1, bz1 + 0.1, pie); C.add(-bx - 0.1, bx + 0.1, 4.3, 4.55, bz0 - 0.15, bz1 + 0.15, pie);
      gable(C, -bx - 0.7, bx + 0.7, 4.5, 3.1, bz0 - 0.9, bz1 + 0.9, 0.22, piz); hastial(C, [-bx, bx], 4.4, 3.0, bz0, bz1, lad);
      for (const x of [-7.5, 7.5]) C.add(x - 0.45, x + 0.45, 4.4, 8.1, bz1 - 1.6, bz1 - 0.7, lad), C.add(x - 0.55, x + 0.55, 8.0, 8.25, bz1 - 1.7, bz1 - 0.6, pie); /* chimeneas */
      for (const x of [-8.3, -5.4, 5.4, 8.3, -2.6 - 0.2, 2.6 + 0.2]) { C.add(x - 0.75, x + 0.75, 0.9, 3.5, bz0 - 0.03, bz0 + 0.02, V3.PAL.c_bfe0ea, 'v'); C.add(x - 0.9, x + 0.9, 3.5, 3.75, bz0 - 0.08, bz0 + 0.02, pie); C.add(x - 0.9, x + 0.9, 0.75, 0.9, bz0 - 0.08, bz0 + 0.02, pie); C.add(x - 0.04, x + 0.04, 0.9, 3.5, bz0 - 0.05, bz0 + 0.03, V3.PAL.c_e8e4d8); }
      /* torre central con reloj y aguja */
      C.add(-2.1, 2.1, -2.2, 9.6, bz0 - 0.7, bz0 + 3.3, lad); C.add(-2.25, 2.25, 9.5, 9.8, bz0 - 0.85, bz0 + 3.45, pie); C.add(-2.25, 2.25, 0, 0.7, bz0 - 0.85, bz0 + 3.45, pie);
      piramide(C, 0, bz0 + 1.3, 2.3, 2.3, 9.8, 4.4, piz, 9); C.add(-0.05, 0.05, 14.2, 15.4, bz0 + 1.25, bz0 + 1.35, V3.PAL.c_4a5058);
      for (const [x, z, dx, dz] of [[0, bz0 - 0.73, 1, 0], [0, bz0 + 3.33, 1, 0]]) { C.add(-1.0, 1.0, 6.9, 8.9, z - 0.03, z + 0.03, V3.PAL.c_f0ece0, 'l'); C.add(-0.05, 0.05, 7.9, 8.7, z - 0.05, z + 0.05, V3.PAL.c_202226); C.add(-0.05, 0.6, 7.9, 8.0, z - 0.05, z + 0.05, V3.PAL.c_202226); }
      for (const sx of [-2.13, 2.13]) { C.add(sx - 0.03, sx + 0.03, 6.9, 8.9, bz0 + 0.3, bz0 + 2.3, V3.PAL.c_f0ece0, 'l'); }
      /* portada con arco y marquesina de entrada */
      C.add(-1.5, 1.5, 0, 3.4, bz0 - 0.95, bz0 - 0.7, V3.PAL.c_555d66); C.add(-1.2, 1.2, 0.1, 3.2, bz0 - 0.98, bz0 - 0.72, V3.PAL.c_fff1c8, 'l'); C.add(-1.5, 1.5, 3.4, 3.8, bz0 - 0.98, bz0 - 0.68, pie);
      gable(C, -2.8, 2.8, 3.7, 0.9, bz0 - 2.2, bz0 - 0.65, 0.12, piz); for (const x of [-2.5, 2.5]) C.pil(x, bz0 - 2.0, -2.2, 3.8, 0.08, V3.PAL.c_363c44);
      C.add(-4.0, 4.0, 3.9, 4.3, bz0 - 2.28, bz0 - 2.22, V3.PAL.c_1d4f9a, 'l'); C.add(-4.0, 4.0, 4.22, 4.3, bz0 - 2.3, bz0 - 2.2, lc, 'l');
      salida(C, bz1, 14, 3.4); return bz1; },
    /* gran sala con bóveda de cristal y costillas blancas */
    moderna(C, o) { const { bz0, lc } = o, ancho = 14, R = 7.2, zc = bz0 + 6.5, yc = 1.0, L = 16;
      C.add(-L - 0.4, L + 0.4, -2.2, 0.6, zc - 7.2, zc + 7.2, V3.PAL.c_b8bcc0);
      arco(C, -L, L, zc, yc + 0.4, R, 0, 180, 14, 0.04, V3.PAL.c_bfe0ea, 'v'); arco(C, -L, L, zc, yc + 0.4, R + 0.03, 78, 102, 2, 0.12, V3.PAL.c_e8eaec); /* bóveda de cristal con lomo blanco */
      for (let x = -L; x <= L; x += 4) { costilla(C, x, zc, yc + 0.4, R, 0, 180, 14, V3.PAL.c_f4f4f0); C.pil(x, zc - R, -2.2, yc + 0.5, 0.12, V3.PAL.c_f4f4f0); C.pil(x, zc + R, -2.2, yc + 0.5, 0.12, V3.PAL.c_f4f4f0); }
      for (const x of [-L - 0.05, L + 0.05]) C.add(x - 0.05, x + 0.05, 0.6, yc + 0.5 + R * 0.95, zc - R, zc + R, V3.PAL.c_bfe0ea, 'v');
      C.add(-L, L, 0.6, 3.0, zc - R + 0.02, zc - R + 0.06, V3.PAL.c_bfe0ea, 'v'); C.add(-6, 6, 0.6, 3.0, zc - R - 0.02, zc - R + 0.02, V3.PAL.c_fff1c8, 'l'); C.add(-5, 5, 5.2, 6.1, zc - R - 0.12, zc - R - 0.04, V3.PAL.c_1d4f9a, 'l'); C.add(-5, 5, 6.02, 6.1, zc - R - 0.14, zc - R - 0.04, lc, 'l');
      losa(C, -7, 7, 3.3, 0.14, zc - R - 1.8, zc - R + 0.1, V3.PAL.c_e8eaec, 0.5); for (const x of [-6.5, 6.5]) C.pil(x, zc - R - 1.6, -2.2, 3.6, 0.1, V3.PAL.c_4a525a);
      C.add(-6, 6, 0.6, 3.0, zc + R - 0.06, zc + R - 0.02, V3.PAL.c_bfe0ea, 'v'); salida(C, zc + R, 18, 3.0); return zc + R; },
    /* apeadero de madera con alero amplio y reloj de mástil */
    rural(C, o) { const { bz0, lc } = o, bz1 = bz0 + 5.6, bx = 6.5, mad = V3.PAL.c_8a5a3c, mad2 = V3.PAL.c_a87850;
      C.add(-bx, bx, -2.2, 3.2, bz0, bz1, mad); for (let x = -bx + 0.5; x < bx; x += 0.5) C.add(x - 0.015, x + 0.015, 0, 3.2, bz0 - 0.02, bz0, V3.PAL.c_6e4630);
      C.add(-bx - 0.2, bx + 0.2, 0, 0.5, bz0 - 0.08, bz1 + 0.08, V3.PAL.c_8f8b82); gable(C, -bx - 1.2, bx + 1.2, 3.2, 2.2, bz0 - 1.8, bz1 + 1.2, 0.18, V3.PAL.c_6a2e28); hastial(C, [-bx, bx], 3.2, 2.1, bz0, bz1, mad2);
      for (const x of [-4.5, -1.2, 3.8]) { C.add(x - 0.6, x + 0.6, 1.0, 2.6, bz0 - 0.03, bz0 + 0.02, V3.PAL.c_bfe0ea, 'v'); C.add(x - 0.7, x + 0.7, 0.95, 1.0, bz0 - 0.07, bz0 + 0.02, V3.PAL.c_f0ece0); C.add(x - 0.7, x + 0.7, 2.6, 2.68, bz0 - 0.07, bz0 + 0.02, V3.PAL.c_f0ece0); }
      C.add(0.6, 2.0, 0, 2.5, bz0 - 0.06, bz0 + 0.03, V3.PAL.c_3a5a44); for (const x of [-bx - 0.8, bx + 0.8]) C.pil(x, bz0 - 1.5, 0, 3.4, 0.1, V3.PAL.c_5a3a28);
      C.add(-2.2, 2.2, 3.3, 3.95, bz0 - 1.86, bz0 - 1.82, V3.PAL.c_1d4f9a, 'l'); C.add(-2.2, 2.2, 3.88, 3.95, bz0 - 1.88, bz0 - 1.8, lc, 'l'); C.add(-bx + 0.4, -bx + 0.8, 3.2, 3.8, bz1 - 1.0, bz1 - 0.6, V3.PAL.c_7a4a34); salida(C, bz1, 10, 2.6); return bz1; },
  };
  /* marquesina del andén de tren: 'moderna' en bóveda, 'rural' corta y de dos aguas, 'clasica' plana (la de siempre se dibuja en estaciones.js) */
  const ANDEN = {
    moderna(C, o) { const { H, z0, zc, lc } = o, n = 8, m = o.m || 32;
      arco(C, -m, m, zc + 0.2, H + 3.3, 3.2, 20, 160, n, 0.1, V3.PAL.c_e8eaec); arco(C, -m, m, zc + 0.2, H + 3.25, 3.2, 20, 160, n, 0.05, lc);
      for (let x = -m + 2; x <= m - 2; x += 7.5) { costilla(C, x, zc + 0.2, H + 3.3, 3.2, 20, 160, n, V3.PAL.c_f4f4f0); C.pil(x, zc + 0.3, H, H + 4.0, 0.1, V3.PAL.c_f4f4f0); } },
    rural(C, o) { const { H, z0, zc, lc } = o;
      gable(C, -14, 14, H + 3.4, 1.0, z0 - 0.4, zc + 2.6, 0.12, V3.PAL.c_6a2e28); for (let x = -12; x <= 12; x += 6) { C.pil(x, zc, H, H + 3.5, 0.1, V3.PAL.c_5a3a28); C.add(x - 0.1, x + 0.1, H + 3.0, H + 3.4, zc - 1.1, zc + 1.1, V3.PAL.c_5a3a28); }
      C.add(-14, 14, H + 3.3, H + 3.4, z0 - 0.4, z0 - 0.3, lc); },
  };
  /* formas disponibles por tipo y la que se pone por defecto */
  const FORMAS = {
    bus: { curva: 'Marquesina curva', voladizo: 'Voladizo', tubo: 'Estación tubo (BRT)', clasica: 'Marquesina sencilla' },
    tranvia: { ondulada: 'Cubierta ondulada', mariposa: 'Cubierta mariposa', clasica: 'Refugio sencillo' },
    tren: { clasica: 'Torre de reloj (ladrillo)', moderna: 'Sala de cristal', rural: 'Apeadero de madera' },
  };
  const DEF = { bus: 'curva', tranvia: 'ondulada', tren: 'clasica' };
  V3.Dis = { salida, gable, hastial, piramide, arco, costilla, losa, BUS, TRAM, TREN, ANDEN, FORMAS, DEF, defecto: (tipo) => DEF[tipo], tiene: (tipo) => !!FORMAS[tipo] };
})();
