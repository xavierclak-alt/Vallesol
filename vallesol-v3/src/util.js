/* Vallesol v3 — utilidades base: espacio de nombres, azar con semilla, ruido, geometría 2D */
(function () {
  'use strict';
  const V3 = (window.V3 = window.V3 || {});
  /*{{RECURSOS}}*/
  /* Perfil del equipo: 'apk' (app de Android, modelos y recursos ligeros) o 'pc' (todo el detalle). Se detecta solo; en Opciones se puede cambiar (vs3_perfil) y se aplica al reiniciar. */
  const _pf = (() => { try { return localStorage.getItem('vs3_perfil'); } catch (e) { return null; } })();
  V3.Perfil = { id: _pf === 'apk' || _pf === 'pc' ? _pf : (window.Android ? 'apk' : 'pc') };
  V3.Perfil.ligero = V3.Perfil.id === 'apk'; V3.Perfil.tex = V3.Perfil.ligero ? 1 : 2; /* factor de detalle de texturas */
  V3.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  /* flujo común de azar para los efectos y la vida de la ciudad (agenda, parques): se siembra al cargar cada ciudad, así repetir la misma semilla da la misma vida */
  V3.azar = (function () { let f = V3.rng(1); const r = () => f(); r.semilla = (q) => { f = V3.rng(q); }; return r; })();
  function hash2(x, y, seed) {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const sm = (t) => t * t * (3 - 2 * t);
  V3.vnoise = function (x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = sm(x - xi), fy = sm(y - yi);
    const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  V3.fbm = function (x, y, seed, oct) {
    let s = 0, amp = 0.5, f = 1, n = 0;
    for (let i = 0; i < (oct || 4); i++) { s += amp * V3.vnoise(x * f, y * f, seed + i * 17); n += amp; amp *= 0.5; f *= 2; }
    return s / n;
  };
  V3.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  V3.lerp = (a, b, t) => a + (b - a) * t;
  V3.smoothstep = (a, b, v) => { const t = V3.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  V3.dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  /* distancia de un punto a un segmento; devuelve {d,t,x,z} */
  V3.ptSeg = function (px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const x = ax + dx * t, z = az + dz * t;
    return { d: Math.hypot(px - x, pz - z), t, x, z };
  };
  /* intersección de segmentos; devuelve {t,u,x,z} o null */
  V3.segInter = function (ax, az, bx, bz, cx, cz, dx, dz) {
    const r1x = bx - ax, r1z = bz - az, r2x = dx - cx, r2z = dz - cz;
    const den = r1x * r2z - r1z * r2x;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((cx - ax) * r2z - (cz - az) * r2x) / den;
    const u = ((cx - ax) * r1z - (cz - az) * r1x) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return { t, u, x: ax + r1x * t, z: az + r1z * t };
  };
  /* rectángulo orientado: {x,z,rot,w,d}; u=(cos,sin) a lo largo, v=(-sin,cos) en profundidad */
  V3.obbCorners = function (o, grow) {
    const g = grow || 0, c = Math.cos(o.rot), s = Math.sin(o.rot);
    const hw = o.w / 2 + g, hd = o.d / 2 + g, out = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push([o.x + c * a * hw - s * b * hd, o.z + s * a * hw + c * b * hd]);
    return out;
  };
  V3.obbOverlap = function (A, B, margin) {
    const ca = V3.obbCorners(A, margin || 0), cb = V3.obbCorners(B, margin || 0);
    for (const poly of [ca, cb]) {
      for (let i = 0; i < 4; i++) {
        const p = poly[i], q = poly[(i + 1) % 4];
        const nx = -(q[1] - p[1]), nz = q[0] - p[0];
        let a0 = 1e18, a1 = -1e18, b0 = 1e18, b1 = -1e18;
        for (const c of ca) { const v = c[0] * nx + c[1] * nz; if (v < a0) a0 = v; if (v > a1) a1 = v; }
        for (const c of cb) { const v = c[0] * nx + c[1] * nz; if (v < b0) b0 = v; if (v > b1) b1 = v; }
        if (a1 < b0 || b1 < a0) return false;
      }
    }
    return true;
  };
  /* punto dentro de un polígono [[x,z],…] o a menos de «grow» de su borde */
  V3.inPolyGrow = function (P, x, z, grow) {
    let c = false, n = P.length; const g = grow || 0;
    for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }
    if (c || g <= 0) return c;
    for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[j], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) <= g) return true; }
    return false;
  };
  V3.inObb = function (o, x, z, grow) {
    const c = Math.cos(o.rot), s = Math.sin(o.rot), dx = x - o.x, dz = z - o.z;
    const u = dx * c + dz * s, v = -dx * s + dz * c, g = grow || 0;
    if (!(Math.abs(u) <= o.w / 2 + g && Math.abs(v) <= o.d / 2 + g)) return false;
    return o.pw ? V3.inPolyGrow(o.pw, x, z, g) : true; /* parques de forma libre: la caja solo es el recinto, vale el contorno */
  };
  V3.fmtMoney = (n) => 'Ⓥ ' + Math.round(n).toLocaleString('es');
  V3.fmtNum = (n) => Math.round(n).toLocaleString('es', { useGrouping: 'always' });
})();
