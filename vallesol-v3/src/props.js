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
    hidrante: { n: 'Hidrante', col: { a: P.c_b8392e, b: P.c_8a8f94 }, fn: () => hidrante() },
    buzon: { n: 'Buzón', col: { a: P.c_2f62b8, b: P.c_363c44 }, fn: () => buzon() },
    bolardo: { n: 'Bolardo', col: { a: P.c_8a8f94, b: P.c_e9e7df }, fn: () => bolardo() },
    marquesina: { n: 'Marquesina de bus', col: { a: P.c_4a5058, b: P.c_bcd4dc, c: P.c_e9e7df }, fn: () => marquesina() },
    mesa: { n: 'Mesa de pícnic', col: { a: P.c_7a5a3a, b: P.c_6b4e36 }, fn: () => mesa() },
    barra_dominadas: { n: 'Barras de dominadas', col: { a: P.c_2a5fa8, b: P.c_5c636b }, fn: () => barras() },
    paralelas: { n: 'Barras paralelas', col: { a: P.c_5c636b, b: P.c_7a5a3a }, fn: () => paralelas() },
    banos: { n: 'Baños públicos', col: { a: P.c_c9c5ba, b: P.c_4a5058, c: P.c_2a5fa8 }, fn: () => banos() },
    farola_brazo: { n: 'Farola de brazo', col: { a: P.c_3b4046, c: P.c_fff0b0 }, fn: () => farolaBrazo(7.2, 1.7, 0.1, 0.42) },
    farola_led: { n: 'Farola LED', col: { a: P.c_4a5058, c: P.c_f6e8b8 }, fn: () => farolaBrazo(8, 1.5, 0.09, 0.85) },
    farola_poste: { n: 'Poste con luz', col: { a: P.c_8a8f94, c: P.c_fff0b0 }, fn: () => farolaPoste() },
  };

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
  function bolardo() { return { a: ensamblar([cil(0.07, 0.85, 0, 0, 0, 8)]), b: ensamblar([cil(0.075, 0.08, 0, 0.62, 0, 8)]) }; }
  function marquesina() { return { a: ensamblar([caja(0.06, 2.5, 0.06, -1.45, 0, -0.7), caja(0.06, 2.5, 0.06, 1.45, 0, -0.7), caja(3.1, 0.1, 1.6, 0, 2.5, -0.1), caja(0.06, 0.5, 0.06, -1.45, 0, 0.6), caja(3.0, 0.05, 0.05, 0, 2.4, -0.72)]), b: ensamblar([caja(2.8, 1.5, 0.03, 0, 0.5, -0.72), caja(0.03, 1.5, 0.9, -1.45, 0.5, -0.2)]), c: ensamblar([caja(1.4, 0.7, 0.04, 0.8, 1.2, -0.7)]) }; }
  function mesa() { /* tablones con holgura, bancos unidos y patas en A (2,4 × 1,5 m) */
    const A = [], B = []; for (let i = 0; i < 5; i++) A.push(caja(2.4, 0.045, 0.15, 0, 0.73, -0.38 + i * 0.19));
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) A.push(caja(2.4, 0.045, 0.14, 0, 0.43, s * 0.7 + (i ? 0.075 : -0.075) * 1.2 - 0.0));
    for (const u of [-0.85, 0.85]) { B.push([new T.BoxGeometry(0.07, 0.95, 0.07), u, 0.475, -0.3, 0.42], [new T.BoxGeometry(0.07, 0.95, 0.07), u, 0.475, 0.3, -0.42], caja(0.06, 0.06, 2.0, u, 0.43, 0), caja(0.06, 0.06, 1.0, u, 0.71, 0)); }
    B.push(caja(1.7, 0.05, 0.05, 0, 0.3, 0)); return { a: ensamblar(A), b: ensamblar(B) };
  }
  function barras() { const L = []; for (const x of [-0.9, 0.9]) L.push(cil(0.05, 2.35, x, 0, 0, 6)); return { a: ensamblar(L), b: ensamblar([caja(1.9, 0.07, 0.07, 0, 2.3, 0), caja(1.9, 0.07, 0.07, 0, 1.9, 0)]) }; }
  function paralelas() { const L = []; for (const z of [-0.3, 0.3]) for (const x of [-1.6, 1.6]) L.push(cil(0.05, 1.05, x, 0, z, 6)); return { a: ensamblar(L), b: ensamblar([caja(3.3, 0.06, 0.06, 0, 1.05, -0.3), caja(3.3, 0.06, 0.06, 0, 1.05, 0.3)]) }; }
  function banos() { return { a: ensamblar([caja(5.4, 2.6, 3.4, 0, 0, 0)]), b: ensamblar([caja(5.6, 0.2, 3.6, 0, 2.6, 0), caja(1.6, 0.04, 0.9, 0, 1.2, 1.72)]), c: ensamblar([caja(0.9, 2.0, 0.06, -1.5, 0, 1.72), caja(0.9, 2.0, 0.06, 1.5, 0, 1.72)]) }; }
  function farolaPoste() { return { a: ensamblar([cil(0.14, 9.4, 0, 0, 0, 8), caja(0.1, 0.1, 1.7, 0, 8.9, 0.85), caja(0.1, 0.1, 1.7, 0, 8.1, 0.85), caja(0.3, 0.5, 0.2, 0, 6.8, 0.2)]), c: ensamblar([caja(0.5, 0.14, 0.3, 0, 8.7, 1.6)]) }; }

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
  function partes(id) { if (memo[id] !== undefined) return memo[id]; const c = CAT[id]; return (memo[id] = c ? (c.fn ? c.fn() : desdeDatos(id)) : null); }

  const col = (h) => V3.col(h);
  const mat = (x, y, z, s, ry) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(s, s, s));
  /* color de cada parte: el del sitio (o.col) o el del catálogo */
  const colorDe = (id, k, o) => { const c = (o && o.col && o.col[k]) || CAT[id].col[k] || CAT[id].col.a; return c instanceof T.Color ? c : col(c); };

  const Props = {
    CAT,
    ids: () => Object.keys(CAT),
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
  V3.Props = Props;
})();
