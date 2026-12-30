/* Vallesol v3 — árboles. UNA sola forma de dibujar árboles para el terreno, los lotes y las calles:
   un conjunto instanciado por especie con los colores de la paleta única. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  const SPECIES = ['roble', 'conifera', 'palma', 'otono', 'ceiba', 'arbusto', 'pino', 'sombrilla1', 'sombrilla2', 'sombrilla3', 'cipres', 'acacia', 'cerezo', 'jacaranda', 'bambu', 'olivo']; /* las sombrillas de playa van aquí para compartir instancias, guardado y talado */

  function addGeo(mb, geo, m, col, hoja) {
    if (!mb.vert && mb.raw) mb = mb.raw; /* el filtro de pasos a nivel solo cambia quads: lo suelto va a la malla real */
    const p = geo.attributes.position, n = geo.attributes.normal, idx = geo.index;
    const base = mb.nv !== undefined ? mb.nv : mb.p.length / 3, v = new T.Vector3(), nn = new T.Vector3(), nm = new T.Matrix4().extractRotation(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); nn.fromBufferAttribute(n, i).applyMatrix4(nm).normalize();
      mb.vert(v.x, v.y, v.z, nn.x, nn.y, nn.z, hoja || 0, 0, col);
    }
    if (idx) for (let i = 0; i < idx.count; i++) mb.i.push(base + idx.getX(i));
    else for (let i = 0; i < p.count; i++) mb.i.push(base + i);
  }
  V3.addGeo = addGeo;
  const mat4 = (x, y, z, sx, sy, sz, ry) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(sx, sy, sz));

  /* bolas de vértices compartidos: icosaedro (lejos, 20 caras) y su subdivisión (cerca, 80 caras) */
  const BOLA0 = (() => { const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }); return [V, [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]]; })();
  const BOLA1 = (() => { const V = BOLA0[0].slice(), F = [], M = new Map(), med = (a, b) => { const k = a < b ? a * 99 + b : b * 99 + a; if (!M.has(k)) { const v = [0, 1, 2].map((i) => V[a][i] + V[b][i]), l = Math.hypot(...v); M.set(k, V.length); V.push(v.map((c) => c / l)); } return M.get(k); }; for (const [a, b, c] of BOLA0[1]) { const x = med(a, b), y = med(b, c), z = med(c, a); F.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } return [V, F]; })();
  /* radio de copa de cada especie a escala 1, y escala al dibujar: natural (dueño 0) o de calle y lote */
  const RADIO = [2.85, 2.6, 3.0, 2.6, 4.3, 1.25, 1.9, 1, 1, 1, 0.85, 3.7, 2.7, 2.8, 1.7, 2.2], esSombrilla = (k) => k > 6 && k < 10, escala = (k, o) => (esSombrilla(k) ? 1.9 : o === 0 && k !== 2 ? 1.6 : 1.4);
  V3.azar2 = (x, z) => { let h = Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663); h = Math.imul(h ^ (h >>> 15), 1274126177); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

  /* Árboles de referencia: copas densas e irregulares (muchas masas con tonos que bajan del claro al oscuro), troncos con ramas,
     palmeras con hojas arqueadas, ceibas de copa ancha, pinos altos y arbustos. Todo con la paleta única. */
  /* lejos = versión ligera de la misma forma (la mitad de masas, más grandes y con menos caras): se usa donde no se nota la diferencia */
  function sombrilla(kind) { /* sombrilla a gajos con dos tumbonas; medidas en metros, divididas por la escala 1,9 de los objetos naturales */
    const mb = new V3.MB(), K = 1 / 1.9, y0 = 0.2 * K, A = new T.Color([V3.PAL.c_c8473a, V3.PAL.c_2f7fa6, V3.PAL.c_e0a53a][kind - 7]), B = V3.col('blanco'), n = 8, R = 1.65 * K, yb = y0 + 2.05 * K, yt = y0 + 2.65 * K, P = (a) => [Math.cos(a) * R, yb, Math.sin(a) * R];
    const caja = (x, y, z, w, h, d, c, rz) => addGeo(mb, new T.BoxGeometry(w * K, h * K, d * K), new T.Matrix4().compose(new T.Vector3(x * K, y0 + y * K, z * K), new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz || 0)), new T.Vector3(1, 1, 1)), c);
    caja(0, 1.2, 0, 0.07, 2.6, 0.07, B);
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, p = P(a), q = P(b), c = i % 2 ? B : A, v = (r, up) => mb.vert(r[0], r[1], r[2], Math.cos(m) * 0.34 * up, 0.94 * up, Math.sin(m) * 0.34 * up, 0, 0, c), t = [0, yt, 0]; let v0 = v(t, 1), v1 = v(q, 1), v2 = v(p, 1); mb.i.push(v0, v1, v2); v0 = v(t, -1); v1 = v(p, -1); v2 = v(q, -1); mb.i.push(v0, v1, v2); }
    for (const z of [-0.95, 0.95]) { caja(0.25, 0.32, z, 1.3, 0.09, 0.62, B); caja(-0.68, 0.52, z, 0.72, 0.09, 0.62, B, -0.62); caja(0.25, 0.38, z, 1.1, 0.04, 0.5, A); for (const x of [-0.3, 0.8]) caja(x, 0.1, z, 0.06, 0.4, 0.56, V3.col('tronco')); }
    return mb.geometry();
  }
  /* cómo le sientan las estaciones a cada copa (va en uv.y): 1 pierde la hoja, 2 se enciende en otoño, 3 y 4 florecen (cerezo, jacarandá); sin número, siempre verde */
  const TIPO = { 0: 1, 3: 2, 12: 3, 13: 4 };
  function build(kind, lejos) {
    if (esSombrilla(kind)) return sombrilla(kind);
    const mb = new V3.MB(), tr = V3.col('tronco'), R = V3.rng(1000 + kind * 77), lados = lejos ? 5 : 8;
    const cyl = (r0, r1, h, x, y, z, rx, rz, c) => lejos && (rx || Math.abs(rz || 0) > 0.5) ? 0 : addGeo(mb, new T.CylinderGeometry(r0, r1, h, lejos ? 3 : 6, 1, true), new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, 0, rz || 0)), new T.Vector3(1, 1, 1)), c || tr);
    /* copa: racimo de bolas de hoja alrededor de un centro. La luz sale de una mezcla entre la bola y la copa entera, así se lee como un solo volumen
       de follaje; los huecos entre bolas y la parte de abajo quedan más oscuros. u = 1 marca hoja (el material le pone detalle y borde irregular) */
    const copa = (cx, cy, cz, L, base, k0, k1) => {
      let y0 = 1e9, y1 = -1e9; for (const m of L) { y0 = Math.min(y0, m[1] - m[4]); y1 = Math.max(y1, m[1] + m[4]); }
      const [V, F] = lejos ? BOLA0 : BOLA1, A = V3.tint(base, k0), B = V3.tint(base === 'hoja' ? 'hojaClara' : base, k1), c = new T.Color();
      L.forEach((m, q) => { const [x, y, z, rx, ry] = m, i0 = mb.p.length / 3, g = R() * 6.28, cg = Math.cos(g), sg = Math.sin(g), jit = (R() - 0.5) * 0.1;
        for (const v of V) { const d = 1 + (R() - 0.5) * (lejos ? 0.1 : 0.16), nx = v[0] * cg - v[2] * sg, nz = v[0] * sg + v[2] * cg, px = x + nx * rx * d, py = y + v[1] * ry * d, pz = z + nz * rx * d;
          let ex = px - cx, ey = (py - cy) * 1.25, ez = pz - cz; const l = Math.hypot(ex, ey, ez) || 1; ex /= l; ey /= l; ez /= l;
          let ax = nx * 0.55 + ex * 0.6, ay = v[1] * 0.55 + ey * 0.6 + 0.12, az = nz * 0.55 + ez * 0.6; const n = Math.hypot(ax, ay, az) || 1; ax /= n; ay /= n; az /= n;
          let hueco = 0; for (let o = 0; o < L.length; o++) if (o !== q) { const w = L[o], e = Math.hypot((px - w[0]) / w[3], (py - w[1]) / w[4], (pz - w[2]) / w[3]); hueco = Math.max(hueco, V3.clamp((1.18 - e) / 0.4, 0, 1)); }
          c.copy(A).lerp(B, V3.clamp((py - y0) / (y1 - y0), 0, 1)).multiplyScalar((1 + jit) * (1 - 0.3 * hueco)); mb.vert(px, py, pz, ax, ay, az, 1, TIPO[kind] || 0, c); }
        for (const t of F) mb.i.push(i0 + t[0], i0 + t[1], i0 + t[2]); });
    };
    /* corona de n bolas en anillo más una o varias arriba; la versión lejana usa menos y más grandes */
    const anillo = (n, rr, y, r, h, v) => { const L = [], m = lejos ? Math.max(3, n >> 1) : n, e = lejos ? 1.16 : 1, g = R() * 6.28; for (let i = 0; i < m; i++) { const a = g + (i + (R() - 0.5) * 0.45) / m * 6.2832, q = rr * (0.88 + R() * 0.24), s = r * (0.88 + R() * 0.26) * e; L.push([Math.cos(a) * q, y + (R() - 0.5) * (v || 0.6), Math.sin(a) * q, s, s * h]); } return L; };
    if (kind === 0) { /* árbol de sombra: tronco con dos ramas y copa redonda */
      cyl(0.17, 0.3, 3.4, 0, 1.7, 0); cyl(0.08, 0.15, 1.9, 0.5, 3.7, 0.1, 0, -0.6); cyl(0.08, 0.15, 1.8, -0.45, 3.6, -0.2, 0, 0.6);
      copa(0, 4.9, 0, [[0, 5.0, 0, 1.95, 1.7], ...anillo(6, 1.55, 4.35, 1.3, 0.82, 0.7), ...anillo(4, 0.85, 5.9, 1.15, 0.85, 0.4)], 'hoja', -0.36, -0.17);
    } else if (kind === 1) { /* conífera: pisos de conos irregulares */
      cyl(0.2, 0.32, 2.4, 0, 1.2, 0);
      for (let i = 0; i < 6; i++) { const t = i / 5, r = 2.6 - t * 1.9, y = 2.2 + i * 1.6; addGeo(mb, new T.ConeGeometry(1, 1, lados, 1, true), mat4((R() - 0.5) * 0.25, y + 1.0, (R() - 0.5) * 0.25, r, 2.5 - t * 0.5, r, R() * 6.28), V3.tint('conifera', -0.24 + t * 0.26), 1); }
    } else if (kind === 2) { /* palma: tronco fino, algo curvo, y hojas largas que caen */
      const segs = lejos ? 3 : 6, al = 7.4; let px = 0, py = 0;
      for (let i = 0; i < segs; i++) { const h = al / segs, nx = Math.pow((i + 1) / segs, 1.7) * 0.9, ny = py + h, d = nx - px; addGeo(mb, new T.CylinderGeometry(0.2 - i / segs * 0.06, 0.24 - i / segs * 0.06, Math.hypot(d, h) * 1.02, lejos ? 3 : 6, 1, true), new T.Matrix4().compose(new T.Vector3((px + nx) / 2, (py + ny) / 2, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, -Math.atan2(d, h))), new T.Vector3(1, 1, 1)), V3.tint('tronco', 0.2 + (i % 2) * 0.07)); px = nx; py = ny; }
      const nh = lejos ? 8 : 14, ns = lejos ? 2 : 4;
      for (let k = 0; k < nh; k++) { const a = (k + (R() - 0.5) * 0.5) / nh * 6.2832, L = 2.5 + R() * 0.6, sube = k % 2 ? 0.75 : 0.25, cae = k % 2 ? 1.5 : 2.1, ca = Math.cos(a), sa = Math.sin(a), T0 = [];
        for (let i = 0; i <= ns; i++) { const t = i / ns, r = L * t * (1 - 0.12 * t), y = py + 0.1 + sube * Math.sin(t * 2.2) - cae * t * t * 0.95, w = 0.46 * Math.sin(Math.min(1, t * 1.15 + 0.16) * 2.75); T0.push([r, y, Math.max(0.03, w)]); }
        const P = (t, s) => [px + ca * t[0] - sa * t[2] * s, t[1] - Math.abs(s) * t[2] * 0.55, sa * t[0] + ca * t[2] * s], col = (i) => V3.tint('palma', -0.42 + 0.26 * (1 - i / ns) * (k % 2 ? 1 : 0.6) + (k % 3) * 0.03);
        for (let i = 0; i < ns; i++) for (const s of [-1, 1]) for (const cara of [1, -1]) { const v = (t, q, j) => { const p = P(t, q); return mb.vert(p[0], p[1], p[2], (ca * 0.25 - sa * s * 0.35) , 0.88 * (cara > 0 ? 1 : 0.35), (sa * 0.25 + ca * s * 0.35), 0, 0, col(j)); }, q0 = v(T0[i], 0, i), q1 = v(T0[i + 1], 0, i + 1), q2 = v(T0[i + 1], s, i + 1), q3 = v(T0[i], s, i); if (s * cara > 0) mb.i.push(q0, q2, q1, q0, q3, q2); else mb.i.push(q0, q1, q2, q0, q2, q3); } }
    } else if (kind === 3) { /* otoño: como el de sombra en tonos cálidos */
      cyl(0.17, 0.3, 3.2, 0, 1.6, 0);
      copa(0, 4.6, 0, [[0, 4.7, 0, 1.8, 1.65], ...anillo(6, 1.4, 4.1, 1.2, 0.85, 0.7), ...anillo(3, 0.7, 5.6, 1.1, 0.9, 0.4)], 'otono', -0.32, 0.1);
    } else if (kind === 4) { /* ceiba: tronco grueso y copa ancha y baja */
      cyl(0.34, 0.62, 4.6, 0, 2.3, 0); cyl(0.13, 0.24, 2.8, 1.15, 5.2, 0, 0, -0.95); cyl(0.13, 0.24, 2.7, -1.1, 5.1, 0.2, 0, 0.95); cyl(0.12, 0.22, 2.5, 0.1, 5.0, -1.0, 0.95, 0);
      copa(0, 6.1, 0, [[0, 6.6, 0, 2.5, 1.35], ...anillo(8, 2.75, 6.0, 1.55, 0.62, 0.5), ...anillo(4, 1.3, 7.2, 1.4, 0.65, 0.3)], 'hoja', -0.38, -0.15);
    } else if (kind === 5) { /* arbusto */
      copa(0, 0.5, 0, [[0, 0.7, 0, 0.85, 0.7], ...anillo(4, 0.65, 0.55, 0.62, 0.85, 0.2)], 'hoja', -0.32, -0.14);
    } else if (kind === 10) { /* ciprés: columna estrecha */
      cyl(0.12, 0.18, 1, 0, 0.5, 0); copa(0, 4.2, 0, [[0, 1.8, 0, 0.72, 1.3], [0.05, 3.4, 0, 0.8, 1.6], [-0.04, 5.2, 0.03, 0.66, 1.5], [0, 6.8, 0, 0.42, 1.3]], 'conifera', -0.3, 0.02);
    } else if (kind === 11) { /* acacia: copa plana en sombrilla sobre ramas abiertas */
      cyl(0.16, 0.3, 2.6, 0, 1.3, 0); cyl(0.08, 0.15, 2.9, 0.95, 3.4, 0, 0, -0.75); cyl(0.08, 0.15, 2.8, -0.9, 3.4, 0.2, 0, 0.75); cyl(0.07, 0.14, 2.6, 0, 3.4, -0.8, 0.75, 0);
      copa(0, 4.4, 0, [[0, 4.75, 0, 2, 0.5], ...anillo(8, 2.4, 4.5, 1.2, 0.36, 0.3)], 'olivo', -0.32, 0);
    } else if (kind === 12 || kind === 13) { /* cerezo y jacarandá: copa abierta en flor */
      const f = kind === 12, h = f ? 0 : 1; cyl(0.15, 0.26, 2.4 + h, 0, 1.2 + h / 2, 0); cyl(0.07, 0.14, 2, 0.6, 2.9 + h, 0, 0, -0.7); cyl(0.07, 0.14, 2, -0.55, 2.9 + h, 0.1, 0, 0.7);
      copa(0, 3.9 + h, 0, [[0, 4.1 + h, 0, 1.7, 1.15], ...anillo(7, 1.6, 3.7 + h, 1.15, 0.7, 0.6), ...anillo(3, 0.8, 4.8 + h, 1, 0.7, 0.3)], f ? 'cerezo' : 'jacaranda', -0.2, 0.12);
    } else if (kind === 14) { /* mata de bambú: cañas que se abren arriba */
      const n = lejos ? 4 : 8; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + R() * 0.5, q = 0.35 + R() * 0.35, in1 = 0.1 + R() * 0.1; addGeo(mb, new T.CylinderGeometry(0.035, 0.06, 6, lejos ? 3 : 5, 1, true), new T.Matrix4().compose(new T.Vector3(Math.cos(a) * (q + 0.3), 3, Math.sin(a) * (q + 0.3)), new T.Quaternion().setFromEuler(new T.Euler(Math.sin(a) * in1, 0, -Math.cos(a) * in1)), new T.Vector3(1, 1, 1)), V3.tint('bambu', 0.08)); }
      copa(0, 5, 0, [[0, 5.6, 0, 0.9, 1.2], ...anillo(6, 0.95, 4.7, 0.66, 1.5, 1.4), ...anillo(4, 1.2, 6, 0.55, 1.1, 0.6)], 'bambu', -0.32, 0.04);
    } else if (kind === 15) { /* olivo: tronco corto y torcido, copa gris verdosa */
      cyl(0.2, 0.36, 1.5, 0.05, 0.75, 0, 0, 0.12); cyl(0.1, 0.18, 1.5, 0.4, 1.9, 0, 0, -0.6); cyl(0.1, 0.18, 1.5, -0.45, 1.9, 0.1, 0, 0.6);
      copa(0, 2.8, 0, [[0, 3.1, 0, 1.3, 0.95], ...anillo(6, 1.2, 2.7, 0.92, 0.8, 0.5)], 'olivo', -0.24, 0.1);
    } else { /* pino alto: tronco largo y copa estrecha */
      cyl(0.18, 0.34, 7.5, 0, 3.75, 0);
      for (let i = 0; i < 7; i++) { const t = i / 6, r = 1.9 - t * 1.3, y = 5.0 + i * 1.4; addGeo(mb, new T.ConeGeometry(1, 1, lados, 1, true), mat4((R() - 0.5) * 0.35, y + 0.8, (R() - 0.5) * 0.35, r, 2.0, r, R() * 6.28), V3.tint('conifera', -0.2 + t * 0.26), 1); }
    }
    return mb.geometry();
  }

  const DET = 380; /* a esa distancia un árbol mide unos 50 puntos de alto: la versión ligera ya no se distingue */
  class Arboles {
    constructor(scene, cap) {
      this.cap = cap || 14000;
      this.x = []; this.z = []; this.y = []; this.k = []; this.s = []; this.o = []; this.r = [];
      const malla = (lejos) => SPECIES.map((_, k) => {
        const m = new T.InstancedMesh(build(k, lejos || V3.Perfil.ligero), V3.mat.tree, this.cap);
        m.count = 0; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(m); return m;
      });
      this.meshes = malla(false); this.lejos = malla(true);
      this.dirty = true; this.nr = 0; this.terrain = null;
    }
    add(x, z, kind, scale, owner, rot) {
      if (this.x.length >= this.cap * 3) return;
      if (esSombrilla(kind) && this.terrain && this.terrain.marcarArena) this.terrain.marcarArena(x, z, 20);
      this.x.push(x); this.z.push(z); this.y.push(this.terrain ? this.terrain.heightAt(x, z) : 0); this.k.push(kind); this.s.push(scale || 1); this.o.push(owner || 0); this.r.push(rot == null ? Math.random() * 6.28 : rot);
      this.dirty = true; if (!owner) this.nuevos = true; /* árbol natural nuevo: calles.js revisa si cayó sobre una vía */
    }
    removeIf(fn) {
      let j = 0; const n = this.x.length;
      for (let i = 0; i < n; i++) {
        if (fn(this.x[i], this.z[i], this.o[i], this.s[i])) continue;
        if (i !== j) { this.x[j] = this.x[i]; this.z[j] = this.z[i]; this.y[j] = this.y[i]; this.k[j] = this.k[i]; this.s[j] = this.s[i]; this.o[j] = this.o[i]; this.r[j] = this.r[i]; }
        j++;
      }
      for (const a of [this.x, this.z, this.y, this.k, this.s, this.o, this.r]) a.length = j;
      if (j !== n) this.dirty = true;
      return n - j;
    }
    /* los árboles de un lote se ajustan al hueco que dejó su edificio: la copa no se mete en las paredes ni pasa mucho del lindero; si no cabe, queda un arbusto o nada */
    ajustar(owner, pies, poly) {
      const seg = (P, x, z) => { let e = 1e9, d = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[i], b = P[k], vx = b[0] - a[0], vz = b[1] - a[1], t = V3.clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1), 0, 1); e = Math.min(e, Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z)); if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return [e, d]; };
      const mal = new Set(), p = []; let i = this.o.length - 1; for (; i >= 0 && this.o[i] === owner; i--) { const k = this.k[i], x = this.x[i], z = this.z[i]; if (esSombrilla(k)) continue;
        let h = 1e9, dentro = false; for (const q of pies) { if (x < q.x0 - 7 || x > q.x1 + 7 || z < q.z0 - 7 || z > q.z1 + 7) continue; const [e, d] = seg(q.p, x, z); if (d) dentro = true; h = Math.min(h, e); }
        if (poly && poly.length > 2) h = Math.min(h, seg(poly, x, z)[0] + 1.6); for (const e of p) h = Math.min(h, Math.hypot(e[0] - x, e[1] - z) - e[2] * 0.75);
        if (dentro || h < 0.7) { mal.add(i); continue; }
        let r = RADIO[k] * 1.4 * this.s[i]; if (r > h + 0.5) { if (k !== 2 && k !== 5 && (h + 0.5) / (RADIO[0] * 1.4) < 0.52) { this.k[i] = 5; this.s[i] = Math.min(1, (h + 0.2) / (RADIO[5] * 1.4)); } else { const kk = k === 4 ? 0 : k; this.k[i] = kk; this.s[i] = Math.min(this.s[i], Math.max(kk === 2 ? 0.55 : 0.3, (h + 0.5) / (RADIO[kk] * 1.4))); } r = RADIO[this.k[i]] * 1.4 * this.s[i]; }
        p.push([x, z, r]); }
      if (mal.size) { for (const a of [this.x, this.z, this.y, this.k, this.s, this.o, this.r]) { let j = i + 1; for (let q = i + 1; q < a.length; q++) if (!mal.has(q)) a[j++] = a[q]; a.length = j; } }
      this.dirty = true;
    }
    removeOwner(o) { return this.removeIf((x, z, ow) => ow === o); }
    removeInCircle(cx, cz, r, onlyNatural) { return this.removeIf((x, z, ow) => (!onlyNatural || ow === 0) && (x - cx) * (x - cx) + (z - cz) * (z - cz) <= r * r); }
    refreshHeights() { for (let i = 0; i < this.x.length; i++) this.y[i] = this.terrain.heightAt(this.x[i], this.z[i]); this.dirty = true; }
    /* solo se dibujan los árboles a la vista, con detalle completo a menos de DET metros de la cámara; se reparte de nuevo cuando la cámara se mueve bastante */
    enfocar() { if (V3.Vista.ver !== this._vv) { this._vv = V3.Vista.ver; this.dirty = true; } }
    rebuild() {
      if (!this.dirty) return; this.dirty = false; this.nr++; /* graficos.js rehace la sombra */
      const cn = SPECIES.map(() => 0), cl = SPECIES.map(() => 0), col = new T.Color(), W = V3.Vista, cam = W.c, r2 = W.lista ? DET * DET : 0;
      for (let i = 0; i < this.x.length; i++) {
        if (!W.veAncho(this.x[i], this.y[i] + 5, this.z[i], 45)) continue; const k = this.k[i], dx = this.x[i] - cam[0], dy = this.y[i] - cam[1], dz = this.z[i] - cam[2], cerca = dx * dx + dy * dy + dz * dz < r2, cnt = cerca ? cn : cl, mesh = (cerca ? this.meshes : this.lejos)[k], n = cnt[k]; if (n >= this.cap) continue;
        const s = this.s[i] * escala(k, this.o[i]), c = Math.cos(this.r[i]) * s, d = Math.sin(this.r[i]) * s, M = mesh.instanceMatrix.array, q = n * 16; /* copas de 7-12 m en bosque, 5-9 m en calles y lotes */
        M[q] = c; M[q + 1] = 0; M[q + 2] = -d; M[q + 3] = 0; M[q + 4] = 0; M[q + 5] = s; M[q + 6] = 0; M[q + 7] = 0; M[q + 8] = d; M[q + 9] = 0; M[q + 10] = c; M[q + 11] = 0; M[q + 12] = this.x[i]; M[q + 13] = this.y[i] - 0.1; M[q + 14] = this.z[i]; M[q + 15] = 1;
        const v = ((((this.x[i] * 97 + this.z[i] * 57) | 0) * 2654435761) >>> 0) / 4294967296, w = (v * 997) % 1; col.setRGB((0.9 + v * 0.2) * (1 + (w - 0.5) * 0.16), 0.9 + v * 0.2, (0.9 + v * 0.2) * (1 - (w - 0.5) * 0.16)); mesh.setColorAt(n, col); /* cada árbol con su tono, fijo por su posición (antes cambiaba al talar otro) */
        cnt[k]++;
      }
      for (const [ms, cnt] of [[this.meshes, cn], [this.lejos, cl]]) ms.forEach((mesh, k) => V3.sube(mesh, cnt[k]));
    }
    clear() { for (const a of [this.x, this.z, this.y, this.k, this.s, this.o, this.r]) a.length = 0; this.dirty = true; }
  }
  V3.Arboles = Arboles;
})();
