/* Vallesol v3 — la región entera a la vista: las demás ciudades guardadas se dibujan alrededor del mapa abierto en versión liviana
   (relieve, calles, edificios, árboles). La cámara recorre toda la región y se pasa de una zona a otra tocándola. Solo se simula la zona abierta. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, PASO = 8, $ = (i) => document.getElementById(i);
  const espera = () => new Promise((r) => setTimeout(r, 0));
  /* alturas típicas (percentiles 10, 50, 90 y máximo) por zona y densidad; «q» = cuadra cerrada */
  const ALT = { 11: [3.1, 6.2, 9.7, 13], 12: [7, 11, 14, 17], 13: [13, 16, 34, 52], '11q': [3.1, 6.5, 9, 14], '12q': [6.6, 7.9, 10.4, 17], '13q': [10.4, 19.6, 28.6, 47], 21: [4.2, 7.8, 9.1, 10], 22: [8, 9, 15, 18], 23: [15, 30, 60, 90], '21q': [4.2, 8.4, 9.1, 11], '22q': [8.2, 10.5, 15.4, 20], '23q': [15.4, 49, 78, 88], 31: [6, 9, 10, 14], 32: [7.4, 9.5, 18, 24], 33: [8, 12, 20, 28] };
  const MURO = [0xe8dfcf, 0xd9c7a8, 0xc9b9a6, 0xe3d3b8, 0xbfc4c4, 0xd8b59a, 0xcfd6d2, 0xe6e2da, 0xb9a48c].map((c) => new T.Color(c)), OFI = [0x9fb3bd, 0xb8c0c4, 0x8fa3ad, 0xc4c0b8].map((c) => new T.Color(c)), IND = [0xb7b4ac, 0xa8adb0, 0xc2b49c].map((c) => new T.Color(c));
  const uNoche = { value: 0 }, uTeja = { value: [0, 1, 2, 3].map(() => new T.Color(0x999999)) }, uInc = { value: 0.3 }; let geoCaja = null, matCaja = null, matVia = null, geoCopa = null, matCopa = null;
  /* una vez en la tarjeta gráfica, los números no hacen falta en memoria */
  const soltar = (ge) => { for (const a of [...Object.values(ge.attributes), ge.index]) a.onUpload(function () { this.array = null; }); };
  function recursos() {
    if (geoCaja) return;
    { const p = [], n = [], ix = [], cara = (a, b, c, d, m) => { const k = p.length / 3; for (const q of [a, b, c, d]) { p.push(...q); n.push(...m); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }, h = 0.5;
      cara([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], [0, 0, 1]); cara([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], [0, 0, -1]); cara([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], [1, 0, 0]); cara([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-1, 0, 0]); cara([-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h], [0, 1, 0]);
      geoCaja = new T.BufferGeometry(); geoCaja.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geoCaja.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); geoCaja.setIndex(ix); }
    matCaja = new T.MeshLambertMaterial({ color: 0xffffff }); /* ventanas pintadas en el sombreador: no cuestan triángulos */
    matCaja.onBeforeCompile = (sh) => { sh.uniforms.uNoche = uNoche; sh.uniforms.uTeja = uTeja; sh.uniforms.uInc = uInc;
      sh.vertexShader = 'varying vec3 vL; varying vec3 vN0; varying float vS; varying float vAl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vN0 = normal; vAl = length(instanceMatrix[1].xyz); vL = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vS = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.071);');
      sh.fragmentShader = 'uniform float uNoche, uInc; uniform vec3 uTeja[4]; varying float vAl; varying vec3 vL; varying vec3 vN0; varying float vS;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n float vent = 0.0, luzV = 0.0; if (vN0.y > 0.5) { float te = fract(vS * 17.31); if (vAl < 14.0 && te < uInc) { int k = int(vS * 3.99); diffuseColor.rgb = (k == 0 ? uTeja[0] : k == 1 ? uTeja[1] : k == 2 ? uTeja[2] : uTeja[3]) * 0.68; } else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.29, 0.27), 0.6) * (0.7 + 0.45 * vS); } else { vec2 q = vec2(abs(vN0.x) > 0.5 ? vL.z : vL.x, vL.y) / vec2(2.9, 3.2); vec2 f = fract(q), w = fwidth(q); float lejos = smoothstep(0.35, 0.9, max(w.x, w.y)); float m = step(0.28, f.x) * step(f.x, 0.72) * step(0.32, f.y) * step(f.y, 0.78); vent = mix(m, 0.2, lejos); vec2 id = floor(q); luzV = vent * mix(step(0.52, fract(sin(dot(id, vec2(12.99, 78.23)) + vS * 40.0) * 43758.5)), 0.45, lejos); diffuseColor.rgb *= 1.0 - 0.55 * vent; }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.76, 0.42) * luzV * uNoche * 0.75;'); };
    matCaja.customProgramCacheKey = () => 'cajas-region';
    matVia = new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: T.DoubleSide });
    { const p = [0, 1, 0, 0, 0.12, 0], ix = [], L = 5; for (let i = 0; i < L; i++) { const a = i / L * Math.PI * 2; p.push(Math.cos(a) * 0.5, 0.55, Math.sin(a) * 0.5); } for (let i = 0; i < L; i++) { const a = 2 + i, b = 2 + (i + 1) % L; ix.push(0, b, a, 1, a, b); } geoCopa = new T.BufferGeometry(); geoCopa.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geoCopa.setIndex(ix); geoCopa.computeVertexNormals(); matCopa = new T.MeshLambertMaterial({ color: 0x4d6b34 }); }
  }
  class RegionVista {
    constructor(j) { this.j = j; this.g = new T.Group(); this.g.name = 'regionVista'; j.scene.add(this.g); this.zonas = []; this.viva = true; this.sel = null; this.lista = false; this._pill(null); }
    get hay() { return this.zonas.length > 0; }
    /* se arma después de cargar, una ciudad por vez, para no trabar el juego */
    async construir() {
      const j = this.j, P = V3.CFG.PSZ; let rg = null; try { rg = await V3.Inicio.regionGuardada(j.reg.seed); } catch (e) { return; }
      if (!rg || !this.viva) return; const mio = [j.sx, j.sy, j.sx + j.k, j.sy + j.k];
      const L = Object.values(rg.ciudades || {}).filter((c) => c && c.id !== j.id && !(c.sx < mio[2] && c.sx + (c.k || 1) > mio[0] && c.sy < mio[3] && c.sy + (c.k || 1) > mio[1]));
      const cen = (c) => Math.hypot(c.sx + (c.k || 1) / 2 - j.sx - j.k / 2, c.sy + (c.k || 1) / 2 - j.sy - j.k / 2); L.sort((a, b) => cen(a) - cen(b));
      recursos(); (V3.TEJAS || []).slice(0, 4).forEach((c, i) => uTeja.value[i].set(c)); uInc.value = V3.estiloKey === 'caribe' ? 0.24 : 0.6;
      for (const c of L) {
        await espera(); if (!this.viva) return;
        try { const d = c.txt ? JSON.parse(await c.txt.text()) : c; if (!this.viva) return; if (!d.terreno || !d.calles) continue; await this._ciudad(d, c, P); } catch (e) { console.warn('[Vallesol] zona vecina', c.nombre, e); }
      }
      this.lista = true;
    }
    async _ciudad(d, c, P) {
      const j = this.j, k = c.k || 1, movil = matchMedia('(pointer:coarse)').matches, st = movil ? 4 : 3, N = V3.CFG.PC * k, n = Math.floor(N / st), nv = n + 1, WL = V3.CFG.WL, paso = PASO * st, SZ = k * P;
      const b = atob(d.terreno), B = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) B[i] = b.charCodeAt(i); const H16 = new Int16Array(B.buffer); if (H16.length !== (N + 1) * (N + 1)) return;
      const g = new T.Group(); g.position.set((c.sx - j.sx) * P, 0, (c.sy - j.sy) * P); const H = new Float32Array(nv * nv); const li = (i) => (i === n ? N : i * st);
      for (let q = 0; q < nv; q++) for (let p = 0; p < nv; p++) H[q * nv + p] = H16[li(q) * (N + 1) + li(p)] / 100;
      const pas = SZ / n; /* con 3 y 4 el lado sale exacto en mapas de 1, 2 y 3 parcelas, o casi */
      const alt = (x, z) => { const u = V3.clamp(x / pas, 0, n - 1e-4), v = V3.clamp(z / pas, 0, n - 1e-4), a = u | 0, e = v | 0, fu = u - a, fv = v - e, o = e * nv + a, h00 = H[o], h10 = H[o + 1], h01 = H[o + nv], h11 = H[o + nv + 1]; return fu + fv < 1 ? h00 + (h10 - h00) * fu + (h01 - h00) * fv : h11 + (h01 - h11) * (1 - fu) + (h10 - h11) * (1 - fv); };
      const cla = (d.zonas && Array.isArray(d.zonas.cla) && d.zonas.cla) || [];
      /* relieve; el suelo ocupado por lotes se ve urbano */
      const urb = new Float32Array(nv * nv); for (const q of cla) { if (q[7] == null) continue; const a = Math.round(q[7] / 100 / pas), e = Math.round(q[8] / 100 / pas); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const s = a + x, t = e + y; if (s >= 0 && t >= 0 && s <= n && t <= n) urb[t * nv + s] = Math.min(1, urb[t * nv + s] + (x || y ? 0.14 : 0.4)); } }
      const pos = [], col = [], idx = [], cc = new T.Color(), gris = new T.Color(0x857d6f), seed = d.reg && d.reg.seed || 1, ox = c.sx * P, oz = c.sy * P;
      for (let q = 0; q < nv; q++) for (let p = 0; p < nv; p++) { const i = q * nv + p, h = H[i], hx = H[q * nv + Math.min(n, p + 1)] - H[q * nv + Math.max(0, p - 1)], hz = H[Math.min(n, q + 1) * nv + p] - H[Math.max(0, q - 1) * nv + p]; V3.sueloColor(h, 2 * pas / Math.hypot(hx, 2 * pas, hz), V3.fbm((ox + p * pas) / 90, (oz + q * pas) / 90, seed + 5, 3), WL, cc); if (h >= WL && urb[i]) cc.lerp(gris, urb[i] * 0.34); pos.push(p * pas, h, q * pas); col.push(cc.r, cc.g, cc.b); }
      for (let q = 0; q < n; q++) for (let p = 0; p < n; p++) { const a = q * nv + p; idx.push(a, a + nv, a + 1, a + 1, a + nv, a + nv + 1); }
      { const faldon = (a, e) => { const o = pos.length / 3; for (const s of [a, e]) { pos.push(pos[s * 3], pos[s * 3 + 1] - 9, pos[s * 3 + 2]); col.push(col[s * 3], col[s * 3 + 1], col[s * 3 + 2]); } idx.push(a, e, o, e, o + 1, o, a, o, e, e, o, o + 1); }; for (let i = 0; i < n; i++) { faldon(i, i + 1); faldon(n * nv + i, n * nv + i + 1); faldon(i * nv, (i + 1) * nv); faldon(i * nv + n, (i + 1) * nv + n); } } /* faldón: tapa las rendijas entre mapas */
      const malla = (ps, cs, ix, mat) => { const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); ge.setIndex(ix); ge.computeVertexNormals(); ge.computeBoundingSphere(); soltar(ge); const m = new T.Mesh(ge, mat); g.add(m); return m; };
      malla(pos, col, idx, V3.mat.terrenoLejos); if (j.mundo.water && H.some((h) => h < WL)) { const w = V3.Agua.crearLejos({ SZ, N: nv, WL, H }, g.position.x, g.position.z, j.mundo.water); g.add(w); }
      await espera(); if (!this.viva) return;
      this._vias(d, alt, WL, malla); await espera(); if (!this.viva) return;
      this._edificios(d, cla, alt, WL, g); if (!movil && V3.Calidad.nivel > 0) this._arboles(d, alt, WL, g);
      const nombre = String(c.nombre || 'Ciudad').split(' · ').pop(), et = this._etiqueta(nombre); et.position.set(SZ / 2, Math.max(WL, alt(SZ / 2, SZ / 2)) + 150, SZ / 2); g.add(et);
      this.g.add(g); this.zonas.push({ c: { sx: c.sx, sy: c.sy, k, comp: c.comp }, g, et, nombre, alt, x0: g.position.x, z0: g.position.z, x1: g.position.x + SZ, z1: g.position.z + SZ }); this._quitarLejos(g.position.x, g.position.z, SZ);
    }
    _vias(d, alt, WL, malla) {
      const N = new Map(d.calles.n.map((q) => [q[0], q])), pos = [], col = [], idx = [], asf = new T.Color(0x55565a), auto = new T.Color(0x4a4c52), ace = new T.Color(0xaaa395), pea = new T.Color(0xb79f82), rl = new T.Color(0x6d6258);
      const franja = (A, B, nx, nz, w, dy, c) => { const o = pos.length / 3; pos.push(A[0] + nx * w, A[1] + dy, A[2] + nz * w, A[0] - nx * w, A[1] + dy, A[2] - nz * w, B[0] + nx * w, B[1] + dy, B[2] + nz * w, B[0] - nx * w, B[1] + dy, B[2] - nz * w); for (let i = 0; i < 4; i++) col.push(c.r, c.g, c.b); idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); };
      for (const s of d.calles.s) { const a = N.get(s[1]), b = N.get(s[2]), nivel = s[5] | 0; if (!a || !b || nivel < 0) continue; const tp = V3.PERFILES[s[3]]; const dx = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dz); if (L < 0.5) continue;
        const hw = tp ? tp.hw : 6, hc = tp ? tp.hwCalz : 4, cls = tp ? tp.cls : 'via', p = /^(paseo|pasaje)$/.test(s[3]), nx = -dz / L, nz = dx / L, y = (x, z) => { const h = alt(x, z); return h < WL ? WL + 6 : h; }, ya = y(a[1], a[2]), yb = y(b[1], b[2]), nt = Math.max(1, Math.ceil(L / 18)); let ant = null;
        const mojado = nivel > 0 || alt(a[1], a[2]) < WL || alt(b[1], b[2]) < WL || alt(a[1] + dx / 2, a[2] + dz / 2) < WL, ext = Math.min(2.5, hw * 0.3) / L;
        for (let i = 0; i <= nt; i++) { const t = -ext + (1 + 2 * ext) * i / nt, x = a[1] + dx * t, z = a[2] + dz * t, q = [x, mojado ? Math.max(ya + (yb - ya) * t, alt(x, z)) + nivel * 6 : alt(x, z), z]; if (ant) { if (cls === 'via') franja(ant, q, nx, nz, hw, 0.5, p ? pea : ace); if (!p) franja(ant, q, nx, nz, cls === 'via' ? hc : hw, 0.8, cls === 'auto' ? auto : cls === 'rail' ? rl : asf); } ant = q; } }
      if (idx.length) malla(pos, col, idx, matVia);
    }
    _edificios(d, cla, alt, WL, g) {
      const hechos = new Set(); for (const e of d.edificios || []) if (!e.a) for (const c of e.c || []) hechos.add(Math.round(c[0] * 10) + ',' + Math.round(c[1] * 10));
      const cajas = []; for (const q of cla) { if (q[7] == null || !q[2] || !q[3]) continue; const zona = q[9] >> 2, dens = q[9] & 3; const x = q[7] / 100, z = q[8] / 100; if (!hechos.has(Math.round(x * 10) + ',' + Math.round(z * 10))) continue;
        const cq = !!(q[4] & 16) || !!(q[4] & 2), r = V3.azar2(x * 1.7, z * 1.3), r2 = V3.azar2(z * 0.9 + 5, x * 1.1), A = ALT[(zona || 1) + '' + (dens || 1) + (cq ? 'q' : '')] || ALT[(zona || 1) + '' + (dens || 1)] || ALT[12], h = r < 0.5 ? A[0] + (A[1] - A[0]) * r * 2 : r < 0.93 ? A[1] + (A[2] - A[1]) * (r - 0.5) / 0.43 : A[2] + (A[3] - A[2]) * (r - 0.93) / 0.07;
        const w = Math.max(4, q[3][2] * (cq ? 0.98 : 0.8)), f = Math.max(4, q[3][0] * (cq ? 0.78 : 0.6)), C = zona === 3 ? IND : zona >= 2 && dens >= 2 && r2 < 0.4 ? OFI : MURO; cajas.push([x, z, w, h, f, q[2][5] / 1000, C[(r2 * 97 | 0) % C.length], 0.62 + 0.24 * r2]); }
      for (const s of d.servicios || []) { const df = V3.Servicios.DEFS.find((q) => q.id === s.i); if (!df || df.cat === 'pa' || !df.w || df.libre) continue; cajas.push([s.x, s.z, df.w * 0.55, 10, df.d * 0.5, -(s.r || 0), MURO[7], 0.8]); }
      if (!cajas.length) return; const m = new T.InstancedMesh(geoCaja, matCaja, cajas.length), M = m.instanceMatrix.array, c = new T.Color(), C = new Float32Array(cajas.length * 3);
      cajas.forEach(([x, z, w, h, f, an, cl, b], i) => { const o = i * 16, co = Math.cos(an), si = Math.sin(an), y = Math.max(WL, alt(x, z)) - 1.5; M[o] = co * w; M[o + 1] = 0; M[o + 2] = si * w; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = h + 1.5; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = -si * f; M[o + 9] = 0; M[o + 10] = co * f; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; c.copy(cl).multiplyScalar(b); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; });
      m.instanceColor = new T.InstancedBufferAttribute(C, 3); m.userData.compartida = true; g.add(m);
    }
    _arboles(d, alt, WL, g) {
      const A = (d.arboles || []).filter((a) => alt(a[0], a[1]) > WL + 0.3); if (!A.length) return; const m = new T.InstancedMesh(geoCopa, matCopa, A.length), M = m.instanceMatrix.array;
      A.forEach(([x, z, , s], i) => { const o = i * 16, w = 7.5 * (s || 1), h = 9 * (s || 1); M[o] = w; M[o + 5] = h; M[o + 10] = w; M[o + 1] = M[o + 2] = M[o + 3] = M[o + 4] = M[o + 6] = M[o + 7] = M[o + 8] = M[o + 9] = M[o + 11] = 0; M[o + 12] = x; M[o + 13] = alt(x, z); M[o + 14] = z; M[o + 15] = 1; }); m.userData.compartida = true; g.add(m);
    }
    _etiqueta(t) {
      const cv = document.createElement('canvas'), f = '600 34px system-ui,sans-serif'; let g = cv.getContext('2d'); g.font = f; const w = Math.ceil(g.measureText(t).width) + 40; cv.width = w; cv.height = 60; g = cv.getContext('2d'); g.font = f; g.fillStyle = 'rgba(19,23,31,.78)'; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, 60, 16); else g.rect(0, 0, w, 60); g.fill(); g.fillStyle = '#f2e6c4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, 32);
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true, fog: false, sizeAttenuation: false })); const h = 0.034; s.scale.set(h * w / 60, h, 1); s.renderOrder = 20; return s;
    }
    /* el relieve lejano de baja calidad se quita donde ya hay una zona dibujada */
    _quitarLejos(x0, z0, SZ) {
      const L = this.j.lejos; if (!L) return; const e = 1, dentro = (x, z) => x > x0 - e && x < x0 + SZ + e && z > z0 - e && z < z0 + SZ + e, gx = L.position.x, gz = L.position.z;
      const m = L.children[0], p = m.geometry.attributes.position, I = m.geometry.index.array, R = []; for (let i = 0; i < I.length; i += 3) { let q = 0; for (let k = 0; k < 3; k++) if (dentro(p.getX(I[i + k]) + gx, p.getZ(I[i + k]) + gz)) q++; if (q < 3) R.push(I[i], I[i + 1], I[i + 2]); } m.geometry.setIndex(R);
      const l = L.children[1]; if (l) { const a = l.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) if (dentro((a.getX(i) + a.getX(i + 1)) / 2 + gx, (a.getZ(i) + a.getZ(i + 1)) / 2 + gz)) { a.setXYZ(i, 0, -999, 0); a.setXYZ(i + 1, 0, -999, 0); } a.needsUpdate = true; }
    }
    zonaEn(x, z) { return this.zonas.find((q) => x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1) || null; }
    altura(x, z) { const q = this.zonaEn(x, z); return q ? Math.max(V3.CFG.WL, q.alt(x - q.x0, z - q.z0)) : null; }
    /* punto de la región bajo el dedo, fuera del mapa abierto */
    punto(p) { const j = this.j; j.mouse.set((p.x / innerWidth) * 2 - 1, -(p.y / innerHeight) * 2 + 1); j.ray.setFromCamera(j.mouse, j.cam); const o = j.ray.ray.origin, d = j.ray.ray.direction; if (d.y > -0.01) return null; let y = V3.CFG.WL, x = 0, z = 0; for (let i = 0; i < 6; i++) { const t = (y - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t; const h = this.altura(x, z); if (h == null) break; y = h; } return { x, z }; }
    tocar(p) { if (!this.hay) return false; const h = this.punto(p), q = h && this.zonaEn(h.x, h.z); this.sel = q ? { q, x: h.x, z: h.z } : null; return !!q; }
    _pill(s) {
      let el = $('zonaPill'); if (!s) { if (el) el.classList.remove('on'); this._pq = null; return; }
      if (!el) { el = document.createElement('div'); el.id = 'zonaPill'; el.innerHTML = '<span></span><button class="btn p">Entrar</button>'; document.body.appendChild(el); }
      if (this._pq !== s.q) { this._pq = s.q; el.querySelector('span').textContent = s.q.nombre; } el.querySelector('button').onclick = () => this.entrar(this._ult); el.classList.add('on'); this._ult = s;
    }
    async entrar(s) {
      if (!s || this._yendo) return; this._yendo = true; const j = this.j, c = s.q.c, P = V3.CFG.PSZ, k = c.k || 1, x = V3.clamp(s.x - s.q.x0, 60, k * P - 60), z = V3.clamp(s.z - s.q.z0, 60, k * P - 60), a = (c.comp || [[0, 0]])[0]; this._pill(null); if (j.setTool) j.setTool(null);
      try { await V3.Inicio.irAMapa(c.sx + a[0], c.sy + a[1], { x, z, dist: Math.min(j.camDist, 1000), yaw: j.camYaw, pitch: j.camPitch }); } finally { this._yendo = false; }
    }
    update(dt) {
      const j = this.j; uNoche.value = V3.nightK || 0; const f = j.scene.fog, dd = this.hay ? j.camDist : 0; f.near = Math.max(2600, dd * 1.15); f.far = Math.max(14000, dd * 4);
      if (!this.hay) return; for (const q of this.zonas) q.et.visible = j.camDist > 650;
      const t = j.camTarget; if (this.sel && Math.hypot(t.x - (this._cx || t.x), t.z - (this._cz || t.z)) > 400) this.sel = null; if (!this.sel) { this._cx = t.x; this._cz = t.z; }
      const q = this.zonaEn(t.x, t.z), s = this.sel || (q ? { q, x: t.x, z: t.z } : null); this._pill(s && !$('hud').classList.contains('oculto') && !j.cargando ? s : null);
    }
    dispose() { this.viva = false; this._pill(null); this.g.traverse((o) => { if (o.userData.agua) { o.userData.agua.tex.dispose(); o.material.dispose(); o.geometry.dispose(); } else if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.userData.compartida) o.geometry.dispose(); }); this.j.scene.remove(this.g); this.zonas = []; this.sel = this._ult = null; }
  }
  V3.RegionVista = RegionVista;
})();
