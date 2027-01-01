/* Valletrópolis v3 — props: UN solo catálogo de objetos sueltos (banca, farola, papelera, columpio, tobogán).
   Calles, parques, campus, plazas y estaciones piden el objeto aquí; nadie lo dibuja por su cuenta.
   - Los modelos salen de piezas CC0 de OpenGameArt, aligeradas (recursos/exportar-props.py → propsdatos.js).
   - Cada modelo tiene hasta 3 colores: a (principal), b (secundario) y c (luz: brilla de noche).
   - Todos miran hacia +Z (la banca: respaldo en -Z). ry gira el objeto alrededor de Y.
   - Se dibujan dentro de la malla que ya tiene cada sitio (mb), sin mallas ni instancias nuevas. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, P = V3.PAL;

  /* colores de cada objeto (a, b, c); el sitio puede cambiarlos con o.col */
  const CAT = {
    banca: { n: 'Banca', col: { a: P.c_7a5a3a, b: P.c_363c44 } },
    papelera: { n: 'Papelera', col: { a: P.c_3f7a4a, b: P.c_363c44 } },
    farola: { n: 'Farola clásica', col: { a: P.c_3b4046, c: P.c_fff0b0 }, fn: () => farolaClasica() },
    columpio: { n: 'Columpios', col: { a: P.c_b8392e, b: P.c_363c44 } },
    tobogan: { n: 'Tobogán', col: { a: P.c_d9b23c, b: P.c_2a5fa8 } },
    /* farolas de otros estilos: se arman con piezas simples, pero viven aquí y se piden igual */
    /* mobiliario urbano y de parque hecho por código con medidas reales (no hay modelo CC0 bueno) */
    /* campamento de gente sin hogar: tiendas de campaña, lona, colchón, carrito de supermercado y barril con fuego (medidas reales aproximadas) */
    tienda_a: { n: 'Tienda de campaña (carpa)', col: { a: P.c_c9793a, b: P.c_363c44 }, fn: () => tiendaA() },
    tienda_domo: { n: 'Tienda de campaña (domo)', col: { a: P.c_3f7fa6, b: P.c_363c44 }, fn: () => tiendaDomo() },
    lona: { n: 'Lona entre palos', col: { a: P.c_2f62b8, b: P.c_5c4a36 }, fn: () => lona() },
    colchon: { n: 'Colchón y manta', col: { a: P.c_c9c5ba, b: P.c_8a4a3a }, fn: () => colchon() },
    carrito: { n: 'Carrito con bolsas', col: { a: P.c_8a8f94, b: P.c_d9b23c }, fn: () => carrito() },
    barril_fuego: { n: 'Barril con fuego', col: { a: P.c_5c4a36, c: P.c_ff8a2a }, fn: () => barrilFuego() },
    hidrante: { n: 'Hidrante', col: { a: P.c_b8392e, b: P.c_8a8f94 }, fn: () => hidrante() },
    buzon: { n: 'Buzón', col: { a: P.c_2f62b8, b: P.c_363c44 }, fn: () => buzon() },
    cono: { n: 'Cono de tránsito', col: { a: P.c_e07a30, b: P.c_e8e8e8 }, fn: () => cono() },
    cartel: { n: 'Cartel de protesta', col: { a: P.c_7a5a3a, b: P.c_e9e7df }, fn: () => cartel() },
    bolardo: { n: 'Bolardo', col: { a: P.c_8a8f94, b: P.c_e9e7df }, fn: () => bolardo() },
    marquesina: { n: 'Marquesina de bus', col: { a: P.c_4a5058, b: P.c_bcd4dc, c: P.c_e9e7df }, fn: () => marquesina() },
    mesa: { n: 'Mesa de pícnic', col: { a: P.c_7a5a3a, b: P.c_6b4e36 }, fn: () => mesa() },
    barra_dominadas: { n: 'Barras de dominadas', col: { a: P.c_2a5fa8, b: P.c_5c636b }, fn: () => barras() },
    paralelas: { n: 'Barras paralelas', col: { a: P.c_5c636b, b: P.c_7a5a3a }, fn: () => paralelas() },
    banos: { n: 'Baños públicos', col: { a: P.c_c9c5ba, b: P.c_4a5058, c: P.c_2a5fa8 }, fn: () => banos() },
    fuente: { n: 'Fuente de piedra', multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;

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
    } },
    estatua: { n: 'Monumento', multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;

          g(caja(3.2, 0.3, 3.2), 0, 0, 0, 0, piedraO); g(caja(2.6, 0.3, 2.6), 0, 0.3, 0, 0, piedraC); g(caja(2.0, 1.1, 2.0), 0, 0.6, 0, 0, piedra); g(caja(2.3, 0.16, 2.3), 0, 1.7, 0, 0, piedraC); g(caja(1.9, 0.1, 1.9), 0, 1.86, 0, 0, piedraO);
          const y = 1.96; g(barra([-0.17, y, 0], [-0.17, y + 0.95, 0], 0.11), 0, 0, 0, 0, bronce); g(barra([0.17, y, 0], [0.17, y + 0.95, 0], 0.11), 0, 0, 0, 0, bronce);
          g(lathe([[0.01, y + 0.9], [0.36, y + 0.95], [0.4, y + 1.5], [0.3, y + 2.0], [0.12, y + 2.1], [0.01, y + 2.12]], 12, true), 0, 0, 0, 0, bronce);
          g(barra([0.3, y + 1.95, 0], [0.62, y + 2.55, 0.1], 0.07), 0, 0, 0, 0, bronce); g(barra([-0.3, y + 1.9, 0], [-0.42, y + 1.2, 0.2], 0.07), 0, 0, 0, 0, bronce);
          g(bola(0.19, 10), 0, y + 2.3, 0, 0, bronce); g(bola(0.07, 6), 0.62, y + 2.58, 0.1, 0, bronce);
          
    } },
    glorieta: { n: 'Glorieta', multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;

          g(lathe([[0, 0], [3.6, 0], [3.6, 0.2], [3.3, 0.2], [0, 0.2]], 6), 0, 0, 0, PI / 6, piedraC);
          for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2, b = (k + 1) / 6 * PI * 2, x0 = Math.cos(a) * 3.1, z0 = Math.sin(a) * 3.1, x1 = Math.cos(b) * 3.1, z1 = Math.sin(b) * 3.1;
            g(lathe([[0.17, 0], [0.12, 0.2], [0.1, 2.9], [0.16, 3.0]], 8, true), x0, 0.2, z0, 0, blanco);
            if (k !== 0) { g(barra([x0, 0.75, z0], [x1, 0.75, z1], 0.035), 0, 0, 0, 0, blanco); g(barra([x0, 1.2, z0], [x1, 1.2, z1], 0.04), 0, 0, 0, 0, blanco); for (let i = 1; i < 6; i++) { const t = i / 6; g(barra([x0 + (x1 - x0) * t, 0.75, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, 1.2, z0 + (z1 - z0) * t], 0.02), 0, 0, 0, 0, blanco); } }
            g(barra([x0, 3.1, z0], [x1, 3.1, z1], 0.07), 0, 0, 0, 0, blanco); }
          g(lathe([[4.5, 3.1], [4.45, 3.25], [3.2, 3.4], [2.0, 4.25], [0.8, 4.9], [0.3, 5.3], [0.1, 5.5]], 6, true), 0, 0, 0, PI / 6, col('4a8f8a'));
          g(bola(0.14), 0, 5.55, 0, 0, col('d0b040')); g(barra([0, 5.5, 0], [0, 5.9, 0], 0.025), 0, 0, 0, 0, metal);
          for (const a of [0.5, 2.6, 4.7]) g(caja(1.1, 0.07, 0.4), Math.cos(a) * 2.3, 0.5, Math.sin(a) * 2.3, { ry: -a + PI / 2 }, madera);
          
    } },
    pergola: { n: 'Pérgola', multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;

          for (const u of [-3.4, -1.1, 1.1, 3.4]) for (const v of [-1.5, 1.5]) { g(lathe([[0.2, 0], [0.2, 0.12], [0.13, 0.2], [0.13, 2.6], [0.19, 2.7], [0.19, 2.85]], 8, true), u, 0, v, 0, blanco); }
          for (const v of [-1.5, 1.5]) g(caja(7.8, 0.28, 0.2), 0, 2.85, v, 0, blanco);
          for (let u = -3.6; u <= 3.7; u += 0.6) { g(caja(0.12, 0.14, 3.9), u, 3.13, 0, 0, madera); }
          for (let i = 0; i < 26; i++) { const u = -3.5 + rng() * 7, v = (rng() - 0.5) * 3.2; g(bola(0.28 + rng() * 0.2, 6), u, 3.25 + rng() * 0.15, v, 0, hoja(i)); }
          g(caja(5.6, 0.06, 0.55), 0, 0.46, 0, 0, madera); g(caja(5.6, 0.06, 0.5), 0, 0.46, -0.65, 0, madera); for (const u of [-2.5, 2.5]) g(caja(0.1, 0.46, 1.2), u, 0, -0.3, 0, maderaO);
          
    } },
    quiosco: { n: 'Quiosco de comida', multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;

          const c = d.c; g(caja(c.w - 0.8, 2.7, c.d - 0.7), 0, 0, 0.15, 0, col('e9d9b0')); g(caja(c.w - 0.4, 0.2, c.d - 0.3), 0, 2.7, 0.1, 0, col('d9453a'));
          g(caja(c.w - 1.6, 1.1, 0.12), 0, 1.0, -hd + 0.46, 0, col('3a4a58')); g(caja(c.w - 1.0, 0.07, 0.5), 0, 0.98, -hd + 0.25, 0, madera); g(caja(c.w - 1.2, 1.0, 0.08), 0, 0, -hd + 0.3, 0, maderaO);
          const n = Math.max(4, Math.round((c.w - 0.4) / 0.5)); for (let i = 0; i < n; i++) { const u = -(c.w - 0.4) / 2 + (c.w - 0.4) * (i + 0.5) / n; g(caja((c.w - 0.4) / n, 0.04, 1.3), u, 2.35, -hd + 0.75, { rx: 0.45 }, i % 2 ? blanco : col('d9453a')); g(bola(0.15, 6), u, 2.05, -hd + 0.18, 0, i % 2 ? blanco : col('d9453a')); }
          g(lathe([[0.12, 0], [0.09, 0.4], [0, 0.45]], 8, true), 0, 3.0, 0.1, PI, col('e8c9a0')); g(bola(0.22, 8), 0, 3.55, 0.1, 0, col('e0507a')); g(bola(0.17, 8), 0, 3.85, 0.1, 0, col('f4f0e6'));
          
    } },
    flores: { n: 'Jardín de flores', tam: { w: 6, d: 6 }, multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;

          const c = d.c, W = c.w - 0.2, D = c.d - 0.2;
          for (const [u, v, w, dd] of [[0, -D / 2, W, 0.3], [0, D / 2, W, 0.3], [-W / 2, 0, 0.3, D], [W / 2, 0, 0.3, D]]) g(caja(w + 0.1, 0.34, dd + 0.1), u, 0, v, 0, piedraO);
          g(caja(W - 0.3, 0.3, D - 0.3), 0, 0, 0, 0, col('5a4030'));
          const cols = [col('e0507a'), col('f2c94c'), col('b06ae0'), col('ff8a3c'), col('f4f0e6')];
          for (let i = 0; i < 70; i++) { const u = (rng() - 0.5) * (W - 0.6), v = (rng() - 0.5) * (D - 0.6), h = 0.28 + rng() * 0.45; g(barra([0, 0.28, 0], [0, h + 0.28, 0], 0.012, 4), u, 0, v, 0, hoja(1)); g(bola(0.09 + rng() * 0.05, 5), u, h + 0.3, v, 0, cols[(i * 7 + ((rng() * 3) | 0)) % 5]); if (i % 3 === 0) g(bola(0.2, 6), u + 0.1, 0.35, v, 0, hoja(i)); }
    } },
    seto: { n: 'Seto', tam: { w: 6, d: 1.1 }, multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;

          const L = d.c.w, ne = Math.max(2, Math.round(L / 0.8)); g(caja(L - 0.4, 0.6, d.c.d * 0.7), 0, 0.2, 0, 0, hoja(0));
          for (let i = 0; i < ne; i++) { const u = -L / 2 + 0.4 + (L - 0.8) * i / (ne - 1), r = 0.55 + rng() * 0.12; g(bola(r, 8), u, 0.65 + rng() * 0.12, (rng() - 0.5) * 0.15, 0, hoja(i)); }
    } },
    estanque: { n: 'Estanque', tam: { w: 13, d: 13 }, multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;
      const E = { flat: (pl, y, c) => flat(pl, y, c) }, Q = (u, v) => [u, v], y0 = 0;

          const r = 6.2, o = [], a = []; for (let k = 0; k < 18; k++) { const t = k / 18 * PI * 2, rr = r * (1 + 0.1 * Math.sin(t * 3 + d.p.u)); o.push(Q(Math.cos(t) * rr, Math.sin(t) * rr)); a.push(Q(Math.cos(t) * (rr - 0.8), Math.sin(t) * (rr - 0.8))); }
          E.flat(o, y0 + 0.1, col('9d9a90')); E.flat(a, y0 + 0.13, col('3a8fb0'));
          for (let k = 0; k < 26; k++) { const t = k / 26 * PI * 2 + rng() * 0.1, rr = r * (1 + 0.1 * Math.sin(t * 3 + d.p.u)) - 0.1 + rng() * 0.5, s = 0.35 + rng() * 0.35; g(bola(1, 6), Math.cos(t) * rr, 0.15, Math.sin(t) * rr, { ry: rng() * 6 }, [piedraO, piedraC, col('9d9a90')][k % 3]); const gg = bola(1, 6); gg.scale(s * 1.3, s * 0.7, s); g(gg, Math.cos(t) * rr, 0.1 + s * 0.3, Math.sin(t) * rr, { ry: rng() * 6 }, [piedraO, piedraC, col('9d9a90')][k % 3]); }
          for (let k = 0; k < 9; k++) { const t = k * 0.85 + rng(), rr = 4.0 + rng() * 1.3, h = 1.3 + rng() * 0.7, u = Math.cos(t) * rr, v = Math.sin(t) * rr; g(barra([0, 0.1, 0], [(rng() - 0.5) * 0.2, h, (rng() - 0.5) * 0.2], 0.03, 4), u, 0, v, 0, col('6f8a3c')); if (k % 2 === 0) g(barra([0, h - 0.05, 0], [0, h + 0.3, 0], 0.07, 5), u, 0, v, 0, col('6b4e36')); }
          for (const [u, v, s] of [[1.5, 0.5, 0.5], [-1.8, -1.5, 0.42], [0.4, -2.4, 0.38]]) { const lp = lathe([[0, 0], [s, 0], [s, 0.03]], 10); g(lp, u, 0.15, v, 0, col('4f9a52')); g(bola(0.1, 5), u + 0.1, 0.2, v, 0, col('f4f0e6')); }
    } },
    balancin: { n: 'Balancín', multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;
      const rojo = col('d9453a'), azul = col('2a6fb0'), amar = col('f2c94c'), verde = col('2a9d5a'), negro = col('1c1c1e');
    g(caja(0.3, 0.45, 0.3), 0, 0.1, 0, 0, metal); g(caja(0.12, 0.7, 0.1), 0, 0.1, 0, 0, metal);
    g(caja(3.0, 0.09, 0.3), 0, 0.55, 0, { rz: 0.17 }, verde);
    for (const s of [-1, 1]) { g(caja(0.3, 0.04, 0.3), s * 1.3, 0.55 + s * -0.21 + 0.25, 0, 0, madera); g(barra([0, 0, 0], [0, 0.28, 0], 0.015, 4), s * 1.05, 0.55 - s * 0.19 + 0.12, 0, 0, metal); }
    } },
    caballito: { n: 'Caballito de resorte', multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;
      const rojo = col('d9453a'), azul = col('2a6fb0'), amar = col('f2c94c'), verde = col('2a9d5a'), negro = col('1c1c1e');
    const cu = 0, cv = 0;
    g(lathe([[0.3, 0], [0.28, 0.04], [0.1, 0.06]], 10), cu, 0.1, cv, 0, rojo);
    for (let i = 0; i < 4; i++) g(arco(0, 0.18 + i * 0.1, 0.09, 0, PI * 2, 0.018, 8, 4, 'xz'), cu, 0.1, cv, 0, metal);
    g(barra([-0.35, 0.62, 0], [0.35, 0.68, 0], 0.15, 7), cu, 0.1, cv, 0, amar); g(barra([0.35, 0.68, 0], [0.55, 1.0, 0], 0.09, 7), cu, 0.1, cv, 0, amar); g(bola(0.12, 7), cu + 0.6, 1.1, cv, 0, amar);
    g(caja(0.3, 0.04, 0.3), cu - 0.05, 0.78, cv, 0, azul); g(barra([0, 0, -0.18], [0, 0, 0.18], 0.015, 4), cu + 0.45, 1.05, cv, 0, metal);
    } },
    arenero: { n: 'Arenero', tam: { w: 11, d: 8 }, multi: (g, X) => {
      const { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, hd, d, rng, flat } = X;
      const E = { flat: (pl, y, c) => flat(pl, y, c) }, Q = (u, v) => [u, v], y0 = 0;
      const hw = 5.5;
    E.flat([Q(-hw, -hd), Q(hw, -hd), Q(hw, hd), Q(-hw, hd)], y0 + 0.1, col('d9c48f'));
    for (let u = -hw + 0.5; u < hw; u += 1.0) { g(barra([-0.5, 0, 0], [0.5, 0, 0], 0.13, 7), u, 0.15, -hd + 0.1, 0, maderaO); g(barra([-0.5, 0, 0], [0.5, 0, 0], 0.13, 7), u, 0.15, hd - 0.1, 0, maderaO); }
    for (let v = -hd + 0.5; v < hd; v += 1.0) { g(barra([0, 0, -0.5], [0, 0, 0.5], 0.13, 7), -hw + 0.1, 0.15, v, 0, maderaO); g(barra([0, 0, -0.5], [0, 0, 0.5], 0.13, 7), hw - 0.1, 0.15, v, 0, maderaO); }
    } },
    farola_brazo: { n: 'Farola de brazo', col: { a: P.c_3b4046, c: P.c_fff0b0 }, fn: () => farolaBrazo(7.2, 1.7, 0.1, 0.42) },
    farola_led: { n: 'Farola LED', col: { a: P.c_4a5058, c: P.c_f6e8b8 }, fn: () => farolaBrazo(8, 1.5, 0.09, 0.85) },
    poste_catenaria: { n: 'Poste de catenaria', col: { a: P.c_8a8f94 }, fn: () => posteCatenaria() },
    equipo_aire: { n: 'Equipo de aire de azotea', col: { a: P.c_c9ccc9, b: P.c_2a2e32 }, fn: () => equipoAire() },
    ventilacion_azotea: { n: 'Ventilación de azotea', col: { a: P.c_c9ccc9, b: P.c_8a8f94 }, fn: () => ventilacionAzotea() },
    tanque_agua: { n: 'Tinaco de azotea', col: { a: P.c_6b4e36, b: P.c_3a3d40, e: P.c_2e3033, f: P.c_4a4038 }, fn: () => tanqueAgua() },
    conducto_azotea: { n: 'Conducto de azotea', col: { a: P.c_8a8f94, b: P.c_3a3d40, e: P.c_c9ccc9 }, fn: () => conductoAzotea() },
    paneles_solares: { n: 'Paneles solares de azotea', col: { a: P.c_1e2c44, b: P.c_c9ccc9 }, fn: () => panelesSolares() },
    terraza_azotea: { n: 'Terraza de azotea', col: { a: P.c_8a6a4a, b: P.c_8a8f94, e: P.c_3d5f7a, f: P.c_d8d4c8, g: P.c_d8cfba }, fn: () => terrazaAzotea() },
    farola_poste: { n: 'Poste con luz', col: { a: P.c_8a8f94, c: P.c_fff0b0 }, fn: () => farolaPoste() },
  };

  /* herramientas de forma para los objetos de varias piezas (tornos, tubos, canales); salen de parquesobjetos.js */
  const GEO = (() => {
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

    return { mk, lathe, tubo, barra, arco, caja, bola, canal };
  })();

  /* ---------- geometría ---------- */
  function ensamblar(lst) { /* [[geometría, x, y, z, rotX]] → una sola geometría plana (caras con su normal) */
    const pos = [];
    for (const [g, x, y, z, rx] of lst) {
      const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, 0, 0)), new T.Vector3(1, 1, 1)), ng = g.index ? g.toNonIndexed() : g, p = ng.attributes.position, v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); }
    }
    return plana(new Float32Array(pos));
  }
  function plana(pos) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
  const caja = (w, h, d, x, y, z) => [new T.BoxGeometry(w, h, d), x, y + h / 2, z], cil = (r, h, x, y, z, n) => [new T.CylinderGeometry(r, r * 1.15, h, n || 6), x, y + h / 2, z];
  function farolaBrazo(alto, brazo, r, lw) { return { a: ensamblar([cil(r * 1.9, 0.5, 0, 0, 0, 8), cil(r, alto, 0, 0, 0), caja(r * 1.4, 0.16, brazo, 0, alto - 0.16, brazo / 2)]), c: ensamblar([caja(lw, 0.12, lw * 0.5, 0, alto - 0.3, brazo)]) }; }
  function farolaClasica() { return { a: ensamblar([cil(0.2, 0.7, 0, 0, 0, 8), cil(0.12, 0.25, 0, 0.7, 0, 8), cil(0.06, 3.5, 0, 0.8, 0, 8), caja(0.34, 0.14, 0.34, 0, 4.3, 0), [new T.ConeGeometry(0.3, 0.3, 6), 0, 5.12, 0], caja(0.08, 0.2, 0.08, 0, 5.27, 0)]), c: ensamblar([cil(0.14, 0.58, 0, 4.4, 0, 6)]) }; }
  /* medidas reales: hidrante 0,6 m, buzón de recogida 1,1 m, bolardo 0,85 m, marquesina 3 × 1,5 × 2,5 m, mesa de pícnic 1,8 × 1,5 m */
  function hidrante() { return { a: ensamblar([cil(0.11, 0.62, 0, 0, 0, 8), cil(0.13, 0.08, 0, 0.5, 0, 8), [new T.SphereGeometry(0.11, 8, 4, 0, 6.2832, 0, 1.5708), 0, 0.62, 0]]), b: ensamblar([cil(0.05, 0.16, 0.14, 0.32, 0, 6), cil(0.05, 0.16, -0.14, 0.32, 0, 6), caja(0.09, 0.06, 0.09, 0, 0.76, 0)]) }; }
  function buzon() { return { a: ensamblar([caja(0.5, 0.85, 0.42, 0, 0.2, 0), [new T.CylinderGeometry(0.21, 0.21, 0.5, 8, 1, false, 0, 3.1416), 0, 1.05, 0, 0]]), b: ensamblar([caja(0.08, 0.2, 0.08, -0.15, 0, 0), caja(0.08, 0.2, 0.08, 0.15, 0, 0), caja(0.34, 0.04, 0.02, 0, 0.85, 0.215)]) }; }
  /* cono de tránsito de 0,7 m y cartel de mano de 0,9 × 0,6 m con palo (las protestas los usan, vida cívica) */
  function cono() { return { a: ensamblar([caja(0.4, 0.04, 0.4, 0, 0, 0), [new T.ConeGeometry(0.17, 0.66, 8), 0, 0.37, 0]]), b: ensamblar([cil(0.1, 0.07, 0, 0.3, 0, 8)]) }; }
  function cartel() { return { a: ensamblar([cil(0.025, 1.7, 0, 0, 0, 5)]), b: ensamblar([caja(0.9, 0.6, 0.03, 0, 1.6, 0)]) }; }
  function bolardo() { return { a: ensamblar([cil(0.07, 0.85, 0, 0, 0, 8)]), b: ensamblar([cil(0.075, 0.08, 0, 0.62, 0, 8)]) }; }
  function marquesina() { return { a: ensamblar([caja(0.06, 2.5, 0.06, -1.45, 0, -0.7), caja(0.06, 2.5, 0.06, 1.45, 0, -0.7), caja(3.1, 0.1, 1.6, 0, 2.5, -0.1), caja(0.06, 0.5, 0.06, -1.45, 0, 0.6), caja(3.0, 0.05, 0.05, 0, 2.4, -0.72)]), b: ensamblar([caja(2.8, 1.5, 0.03, 0, 0.5, -0.72), caja(0.03, 1.5, 0.9, -1.45, 0.5, -0.2)]), c: ensamblar([caja(1.4, 0.7, 0.04, 0.8, 1.2, -0.7)]) }; }
  function mesa() { /* tablones con holgura, bancos unidos y patas en A (2,4 × 1,5 m) */
    const A = [], B = []; for (let i = 0; i < 5; i++) A.push(caja(2.4, 0.045, 0.15, 0, 0.73, -0.38 + i * 0.19));
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) A.push(caja(2.4, 0.045, 0.14, 0, 0.43, s * 0.7 + (i ? 0.075 : -0.075) * 1.2 - 0.0));
    for (const u of [-0.85, 0.85]) { B.push([new T.BoxGeometry(0.07, 0.95, 0.07), u, 0.475, -0.3, 0.42], [new T.BoxGeometry(0.07, 0.95, 0.07), u, 0.475, 0.3, -0.42], caja(0.06, 0.06, 2.0, u, 0.43, 0), caja(0.06, 0.06, 1.0, u, 0.71, 0)); }
    B.push(caja(1.7, 0.05, 0.05, 0, 0.3, 0)); return { a: ensamblar(A), b: ensamblar(B) };
  }
  /* geometría a partir de triángulos [[x,y,z]*3]; con dos=true se añade la cara de atrás (telas) */
  const tris = (T3, dos) => { const P = []; for (const t of T3) { P.push(...t[0], ...t[1], ...t[2]); if (dos) P.push(...t[0], ...t[2], ...t[1]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); return g; };
  const quadT = (a, b, c, d) => [[a, b, c], [a, c, d]];
  /* carpa en A (tipo canadiense): 2,0 m de ancho, 1,35 m de alto, 2,3 m de largo; dos faldones, dos hastiales y la entrada en el hastial delantero (+Z) */
  function tiendaA() {
    const w = 1.0, h = 1.35, L = 1.15, A = [[-w, 0, -L], [w, 0, -L], [0, h, -L]], B = [[-w, 0, L], [w, 0, L], [0, h, L]];
    const T3 = [...quadT(A[0], B[0], B[2], A[2]), ...quadT(B[1], A[1], A[2], B[2]), [A[1], A[0], A[2]], [B[0], B[1], B[2]]];
    return { a: ensamblar([[tris(T3, true), 0, 0, 0]]), b: ensamblar([[tris([[[-0.32, 0.02, L + 0.012], [0.32, 0.02, L + 0.012], [0.0, 1.02, L + 0.012]]], true), 0, 0, 0], caja(0.04, 1.42, 0.04, 0, 0, L + 0.32), caja(0.04, 1.42, 0.04, 0, 0, -L - 0.32), caja(0.04, 0.04, 2.9, 0, 1.38, 0), cil(0.02, 0.3, -1.25, 0, L, 4), cil(0.02, 0.3, 1.25, 0, L, 4)]) };
  }
  /* domo de 2 personas: 2,1 m de diámetro, 1,2 m de alto (elipsoide bajo), dos varillas cruzadas y puerta en forma de D al frente */
  function tiendaDomo() {
    const dom = new T.SphereGeometry(1.0, 14, 7, 0, 6.2832, 0, 1.5708); const p = dom.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.05, p.getY(i) * 1.18, p.getZ(i) * 1.05); dom.computeVertexNormals();
    const arc = (ang) => { const P = []; for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + Math.PI * i / 10, r = 1.07; P.push([Math.cos(ang) * Math.sin(t) * r, Math.cos(t) * 1.2, Math.sin(ang) * Math.sin(t) * r]); } return GEO.tubo(P, 0.022, 4); };
    return { a: ensamblar([[dom, 0, 0, 0]]), b: ensamblar([[arc(0), 0, 0, 0], [arc(Math.PI / 2), 0, 0, 0], [tris([[[-0.36, 0.02, 0.98], [0.36, 0.02, 0.98], [0.3, 0.7, 0.84]], [[-0.36, 0.02, 0.98], [0.3, 0.7, 0.84], [-0.3, 0.7, 0.84]]], true), 0, 0, 0]]) };
  }
  /* lona azul (2,4 × 2,4 m) tensada entre dos palos traseros de 1,9 m y estacas delanteras a 0,6 m: caída para la lluvia, abierta por delante */
  function lona() {
    const w = 1.2, a0 = [-w, 1.9, -1.1], a1 = [w, 1.9, -1.1], b1 = [w, 0.6, 1.1], b0 = [-w, 0.6, 1.1];
    return { a: ensamblar([[tris(quadT(a0, a1, b1, b0), true), 0, 0, 0]]), b: ensamblar([cil(0.04, 1.95, -w, 0, -1.1, 5), cil(0.04, 1.95, w, 0, -1.1, 5), cil(0.03, 0.62, -w, 0, 1.1, 5), cil(0.03, 0.62, w, 0, 1.1, 5), caja(2.3, 0.04, 0.04, 0, 1.82, -1.08)]) };
  }
  /* colchón de 0,9 × 1,9 m con manta doblada y almohada */
  function colchon() { return { a: ensamblar([caja(0.9, 0.16, 1.9, 0, 0, 0), caja(0.5, 0.1, 0.3, 0, 0.16, -0.7)]), b: ensamblar([caja(0.92, 0.07, 1.0, 0, 0.16, 0.35)]) }; }
  /* carrito de supermercado: 0,55 × 1,0 m, cesta de alambre (se ve como cuadros) cargado de bolsas */
  function carrito() { const L = []; for (const x of [-0.27, 0.27]) for (const z of [-0.42, 0.42]) L.push(cil(0.035, 0.09, x, 0, z, 6)); L.push(caja(0.56, 0.04, 0.9, 0, 0.1, 0), caja(0.04, 0.5, 0.9, -0.27, 0.14, 0), caja(0.04, 0.5, 0.9, 0.27, 0.14, 0), caja(0.56, 0.5, 0.04, 0, 0.14, 0.44), caja(0.5, 0.05, 0.04, 0, 0.93, -0.48), caja(0.04, 0.5, 0.04, -0.24, 0.5, -0.48), caja(0.04, 0.5, 0.04, 0.24, 0.5, -0.48)); return { a: ensamblar(L), b: ensamblar([caja(0.42, 0.4, 0.36, -0.05, 0.3, 0.05), caja(0.3, 0.3, 0.3, 0.08, 0.55, -0.1)]) }; }
  /* barril metálico de 200 L (0,58 m de diámetro, 0,88 m) con fuego que brilla de noche */
  function barrilFuego() { return { a: ensamblar([[new T.CylinderGeometry(0.29, 0.29, 0.88, 12), 0, 0.44, 0], [new T.CylinderGeometry(0.3, 0.3, 0.05, 12), 0, 0.3, 0], [new T.CylinderGeometry(0.3, 0.3, 0.05, 12), 0, 0.6, 0]]), c: ensamblar([[new T.ConeGeometry(0.17, 0.4, 6), 0, 1.05, 0]]) }; }
  function barras() { const L = []; for (const x of [-0.9, 0.9]) L.push(cil(0.05, 2.35, x, 0, 0, 6)); return { a: ensamblar(L), b: ensamblar([caja(1.9, 0.07, 0.07, 0, 2.3, 0), caja(1.9, 0.07, 0.07, 0, 1.9, 0)]) }; }
  function paralelas() { const L = []; for (const z of [-0.3, 0.3]) for (const x of [-1.6, 1.6]) L.push(cil(0.05, 1.05, x, 0, z, 6)); return { a: ensamblar(L), b: ensamblar([caja(3.3, 0.06, 0.06, 0, 1.05, -0.3), caja(3.3, 0.06, 0.06, 0, 1.05, 0.3)]) }; }
  function banos() { return { a: ensamblar([caja(5.4, 2.6, 3.4, 0, 0, 0)]), b: ensamblar([caja(5.6, 0.2, 3.6, 0, 2.6, 0), caja(1.6, 0.04, 0.9, 0, 1.2, 1.72)]), c: ensamblar([caja(0.9, 2.0, 0.06, -1.5, 0, 1.72), caja(0.9, 2.0, 0.06, 1.5, 0, 1.72)]) }; }
  /* poste de catenaria de tren: 7,4 m con ménsula de 2,6 m hacia la vía (+Z) */
  function posteCatenaria() { return { a: ensamblar([cil(0.13, 7.4, 0, 0, 0, 4), caja(0.1, 0.1, 2.6, 0, 6.6, 1.3), caja(0.08, 0.08, 1.3, 0, 7.0, 0.65)]) }; }
  /* equipo de aire de azotea (1 de escala = 2,2 × 1,2 × 1,76 m, dos ventiladores) */
  function equipoAire() { return { a: ensamblar([caja(2.2, 1.2, 1.76, 0, 0, 0)]), b: ensamblar([[new T.CylinderGeometry(0.46, 0.46, 0.08, 12), -0.5, 1.24, 0], [new T.CylinderGeometry(0.46, 0.46, 0.08, 12), 0.5, 1.24, 0]]) }; }
  /* ventilación de azotea: tubo de 2,8 m con sombrerete */
  function ventilacionAzotea() { return { a: ensamblar([cil(0.35, 2.8, 0, 0, 0, 8)]), b: ensamblar([cil(0.6, 0.15, 0, 2.78, 0, 8)]) }; }
  /* tinaco de azotea (tanque de agua sobre patas): plataforma de 2,7 m a 2,9 m del suelo, cuerpo de 2,9 m de diámetro y 2,7 m de alto con aros y tapa cónica */
  function tanqueAgua() { const hp = 2.9, L = []; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.push(caja(0.2, hp, 0.2, p, 0, q)); L.push(caja(2.7, 0.18, 2.7, 0, hp, 0));
    return { a: ensamblar([cil(1.45, 2.7, 0, hp + 0.18, 0, 10)]), b: ensamblar(L), e: ensamblar([0.6, 1.5, 2.3].map((e) => cil(1.49, 0.08, 0, hp + 0.18 + e, 0, 10))), f: ensamblar([[new T.ConeGeometry(1.65, 1.0, 10), 0, hp + 0.18 + 2.7 + 0.5, 0]]) }; }
  /* conducto de aire de azotea: tubo rectangular de 6,8 m sobre tres apoyos y una caja de equipo en la punta (+X) */
  function conductoAzotea() { return { a: ensamblar([caja(6.8, 0.8, 0.9, 0, 0.35, 0)]), b: ensamblar([-2.6, 0, 2.6].map((e) => caja(0.24, 0.35, 0.9, e, 0, 0))), e: ensamblar([caja(1.4, 1.7, 1.6, 3.4, 0, 0)]) }; }
  /* paneles solares de azotea: tres filas inclinadas de 6 m × 1,3 m (alto 0,3 a 0,95 m) con su respaldo */
  function panelesSolares() { const P = [], B = []; for (const e of [-1.7, 0, 1.7]) { const a = [-3, 0.3, e - 0.62], b = [3, 0.3, e - 0.62], c = [3, 0.95, e + 0.62], d = [-3, 0.95, e + 0.62]; P.push([a, b, c], [a, c, d]); const r0 = [-3, 0, e + 0.62], r1 = [3, 0, e + 0.62], r2 = [3, 0.93, e + 0.62], r3 = [-3, 0.93, e + 0.62]; B.push([r0, r1, r2], [r0, r2, r3]); }
    return { a: ensamblar([[tris(P, true), 0, 0, 0]]), b: ensamblar([[tris(B, true), 0, 0, 0]]) }; }
  /* terraza de azotea: piso de 6,4 × 4,6 m, dos jardineras de 0,55 m y dos sombrillas de 2,1 m */
  function terrazaAzotea() { return { a: ensamblar([caja(6.4, 0.09, 4.6, 0, 0, 0)]), b: ensamblar([caja(6.4, 0.55, 0.64, 0, 0.09, -2.0), caja(0.64, 0.55, 3.4, 2.9, 0.09, 0.3)]), e: ensamblar([caja(6.3, 0.4, 0.56, 0, 0.64, -2.0), caja(0.56, 0.4, 3.3, 2.9, 0.64, 0.3)]), f: ensamblar([-1.4, 0.8].map((x) => cil(0.05, 2.1, x, 0.09, 0.6, 5))), g: ensamblar([-1.4, 0.8].map((x) => [new T.ConeGeometry(1.15, 0.45, 10), x, 2.05 + 0.225, 0.6])) }; }
  function farolaPoste() { return { a: ensamblar([cil(0.14, 9.4, 0, 0, 0, 8), caja(0.1, 0.1, 1.7, 0, 8.9, 0.85), caja(0.1, 0.1, 1.7, 0, 8.1, 0.85), caja(0.3, 0.5, 0.2, 0, 6.8, 0.2)]), c: ensamblar([caja(0.5, 0.14, 0.3, 0, 8.7, 1.6)]) }; }


  /* ---------- objetos de varias piezas y colores (fuente, glorieta…): se arman una vez con g(geo, u, altura, v, giro, color) ---------- */
  const PI = Math.PI, hexC = (h) => { const v = P['c_' + h]; if (v == null) throw new Error('color fuera de la paleta: c_' + h); return new T.Color(v); };
  function armarMulti(id) {
    const { lathe, tubo, barra, arco, caja, bola, canal } = GEO, cubos = {}, rng = V3.rng(id.length * 7 + 3), eu = new T.Euler(), qe = new T.Quaternion(), un = new T.Vector3(1, 1, 1), col = hexC;
    const g = (geo, u, h, v, o, c) => { o = o || {}; eu.set(o.rx || 0, -(o.ry || 0), o.rz || 0, 'YXZ'); qe.setFromEuler(eu); const k = c.getHex(); (cubos[k] || (cubos[k] = [])).push([geo, new T.Matrix4().compose(new T.Vector3(u, h, v), qe, un)]); };
    const madera = col('7a5a3a'), maderaO = col('6b4e36'), hierro = col('3b4046'), metal = col('5c636b'), blanco = col('e8eef2');
    const piedra = col('d8d6ce'), piedraO = col('b7b2a4'), piedraC = col('cfc9ba'), agua = col('4aa8c8'), chorro = col('bfe8ff'), bronce = col('5f8a72');
    const hoja = (k) => col(['2f6a36', '2f8a3a', '3a8a5a', '4f9a48'][k % 4]), c = CAT[id].tam || { w: 4.6, d: 3.6 }, hd = c.d / 2, d = { c, p: { u: 0 } };
    const flat = (poly, y, cc) => { let cx = 0, cz = 0; for (const q of poly) { cx += q[0]; cz += q[1]; } cx /= poly.length; cz /= poly.length; let ar = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; ar += a[0] * b[1] - b[0] * a[1]; } const pos = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (ar >= 0) pos.push(cx, y, cz, b[0], y, b[1], a[0], y, a[1]); else pos.push(cx, y, cz, a[0], y, a[1], b[0], y, b[1]); } (cubos[cc.getHex()] || (cubos[cc.getHex()] = [])).push([plana(new Float32Array(pos)), new T.Matrix4()]); };
    CAT[id].multi(g, { lathe, tubo, barra, arco, caja, bola, canal, col, madera, maderaO, hierro, metal, blanco, piedra, piedraO, piedraC, agua, chorro, bronce, hoja, c, hd, d, rng, flat });
    const o = {}; for (const k in cubos) { const pos = []; const v = new T.Vector3(); for (const [geo, M] of cubos[k]) { const ng = geo.index ? geo.toNonIndexed() : geo, pa = ng.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); } } o[k] = plana(new Float32Array(pos)); }
    return o;
  }

  /* ---------- modelos CC0 (datos de propsdatos.js) ---------- */
  const b64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  function desdeDatos(id) {
    const d = V3.PropsDatos && V3.PropsDatos[id]; if (!d) return null; const o = {};
    for (const p of d.p) {
      const v = new Int16Array(b64(p.v)), f = new Uint16Array(b64(p.i)), pos = new Float32Array(f.length * 3);
      for (let i = 0; i < f.length; i++) { pos[i * 3] = v[f[i] * 3] * d.q; pos[i * 3 + 1] = v[f[i] * 3 + 1] * d.q; pos[i * 3 + 2] = v[f[i] * 3 + 2] * d.q; }
      o[p.k] = plana(pos);
    }
    return o;
  }
  const memo = {};
  function partes(id) { if (memo[id] !== undefined) return memo[id]; const c = CAT[id]; return (memo[id] = c ? (c.multi ? armarMulti(id) : c.fn ? c.fn() : desdeDatos(id)) : null); }

  const col = (h) => V3.col(h);
  const mat = (x, y, z, s, ry) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(s, s, s));
  /* color de cada parte: el del sitio (o.col) o el del catálogo */
  const colorDe = (id, k, o) => { if (CAT[id].multi) return col(+k); const c = (o && o.col && o.col[k]) || CAT[id].col[k] || CAT[id].col.a; return c instanceof T.Color ? c : col(c); };

  const Props = {
    CAT,
    ids: () => Object.keys(CAT),
    /* las mallas por parte y su color, para dibujar muchas copias con InstancedMesh (vida cívica) */
    partes, color: (id, k) => colorDe(id, k),
    /* dibuja el objeto dentro de la malla mb (x, y, z al pie; ry gira; o.s escala; o.col cambia colores; o.gl = malla de luces) */
    poner(mb, id, x, y, z, ry, o) {
      const g = partes(id); if (!g) return false; const M = mat(x, y, z, (o && o.s) || 1, ry);
      for (const k in g) V3.addGeo(k === 'c' && o && o.gl ? o.gl : mb, g[k], M, colorDe(id, k, o));
      return true;
    },
    /* en un sitio con coordenadas propias (u, v): P(u, v) → [x, z] mundo; phi 0 = el frente mira a +v, X del modelo = eje u */
    local(E, P, y0, id, u, v, phi, o) { const a = P(0, 0), b = P(1, 0), q = P(u, v); return Props.poner(E.mb('plain'), id, q[0], y0, q[1], -Math.atan2(b[1] - a[1], b[0] - a[0]) + (phi || 0), o); },
    /* para las estaciones (cajas): anota el objeto y armar() lo une a sus mallas */
    anotar(C, id, x, y, z, ry, o) { (C.p || (C.p = [])).push([id, x, y, z, ry, o]); },
    geoAnotados(lst) {
      const s = { p: [], n: [], c: [] }, l = { p: [], n: [], c: [] }, v = new T.Vector3(), nm = new T.Vector3();
      for (const [id, x, y, z, ry, o] of lst) {
        const g = partes(id); if (!g) continue; const M = mat(x, y, z, (o && o.s) || 1, ry), R = new T.Matrix4().extractRotation(M);
        for (const k in g) {
          const D = k === 'c' ? l : s, c = colorDe(id, k, o), p = g[k].attributes.position, n = g[k].attributes.normal;
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); nm.fromBufferAttribute(n, i).applyMatrix4(R).normalize(); D.p.push(v.x, v.y, v.z); D.n.push(nm.x, nm.y, nm.z); D.c.push(c.r, c.g, c.b); }
        }
      }
      const mk = (D) => { if (!D.p.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(D.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(D.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(D.c, 3)); return g; };
      return { s: mk(s), l: mk(l) };
    },
    /* tamaño (ancho, alto, fondo) para colocar y para que la gente sepa dónde sentarse */
    medidas(id) { const g = partes(id); if (!g) return null; const b = new T.Box3(); for (const k in g) { g[k].computeBoundingBox(); b.union(g[k].boundingBox); } return [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; },
    /* triángulos de un objeto (para medir el peso) */
    tris(id) { const g = partes(id); let n = 0; if (g) for (const k in g) n += g[k].attributes.position.count / 3; return n; },
  };
  Props.G = GEO;
  V3.Props = Props;
})();
