/* Vallesol v3 — modelos importados (SketchUp y otros): se leen glTF/GLB, COLLADA (.dae), OBJ y la «malla» JSON que sale del conector de SketchUp,
   se guardan comprimidos en el navegador (IndexedDB) y dentro de cada partida, y se colocan como un servicio decorativo (categoría 'im').
   Un .skp no se lee directo (formato cerrado de Trimble): se exporta a .dae / .glb desde SketchUp o se convierte con herramientas/skp-a-malla.py.
   Convención de ejes del modelo guardado: y arriba, el frente mira a +Z, centrado en x/z, base en y = 0, metros. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, $ = (id) => document.getElementById(id);
  const MAX_TRIS = 250000, AVISO_TRIS = 60000;
  const Imp = (V3.Imp = { modelos: new Map(), pend: null });

  /* ---------- utilidades ---------- */
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const deb64 = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  const hex = (r, g, b) => ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  const s2c = (c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); /* lineal → sRGB */
  const base = (n) => decodeURIComponent(String(n).split('?')[0]).replace(/\\/g, '/').split('/').pop().toLowerCase();
  const num = (s) => String(s).trim().split(/\s+/).map(Number);
  /* matrices 4×4 por columnas */
  const I4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const fromRows = (m) => [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], m[3], m[7], m[11], m[15]];
  const pt = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  const trs = (t, q, s) => { const [x, y, z, w] = q, xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
    return [(1 - 2 * (yy + zz)) * s[0], (2 * (xy + wz)) * s[0], (2 * (xz - wy)) * s[0], 0, (2 * (xy - wz)) * s[1], (1 - 2 * (xx + zz)) * s[1], (2 * (yz + wx)) * s[1], 0, (2 * (xz + wy)) * s[2], (2 * (yz - wx)) * s[2], (1 - 2 * (xx + yy)) * s[2], 0, t[0], t[1], t[2], 1]; };

  /* acumulador de triángulos: pos (9 por triángulo) y color (rgb 0-255, 3 por triángulo) */
  class Acum {
    constructor() { this.p = []; this.c = []; }
    tri(a, b, c, col) { this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); this.c.push(col[0], col[1], col[2]); }
    /* polígono con huecos opcionales (puntos 3D); cuatro lados convexos o menos se parten directo, el resto con la triangulación de three */
    poli(P, huecos, col) {
      if (P.length < 3) return; const n = P.length;
      if (!huecos && n === 3) { this.tri(P[0], P[1], P[2], col); return; }
      /* normal por el método de Newell */
      let nx = 0, ny = 0, nz = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
      const l = Math.hypot(nx, ny, nz); if (l < 1e-12) return; nx /= l; ny /= l; nz /= l;
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), k = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2, pr = (p) => (k === 0 ? [p[1], p[2]] : k === 1 ? [p[2], p[0]] : [p[0], p[1]]);
      if (!huecos) { /* ¿convexo? se corta en abanico */
        let sg = 0, ok = true; for (let i = 0; i < n && ok; i++) { const a = pr(P[i]), b = pr(P[(i + 1) % n]), c = pr(P[(i + 2) % n]), cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(cr) < 1e-12) continue; if (!sg) sg = Math.sign(cr); else if (Math.sign(cr) !== sg) ok = false; }
        if (ok) { for (let i = 1; i + 1 < n; i++) this.tri(P[0], P[i], P[i + 1], col); return; }
      }
      const mapa = new Map(), key = (q) => q[0].toFixed(5) + ',' + q[1].toFixed(5), q2 = (p) => { const q = pr(p); const kk = key(q); if (!mapa.has(kk)) mapa.set(kk, p); return new T.Vector2(q[0], q[1]); };
      const sh = new T.Shape(P.map(q2)); if (huecos) for (const h of huecos) if (h.length >= 3) sh.holes.push(new T.Shape(h.map(q2)));
      let g; try { g = new T.ShapeGeometry(sh); } catch (e) { return; }
      const pa = g.getAttribute('position'), ix = g.getIndex(); if (!pa) return; const tp = (i) => mapa.get(key([pa.getX(i), pa.getY(i)])) || null, m = ix ? ix.count : pa.count;
      for (let i = 0; i + 2 < m; i += 3) { const a = tp(ix ? ix.getX(i) : i), b = tp(ix ? ix.getX(i + 1) : i + 1), c = tp(ix ? ix.getX(i + 2) : i + 2); if (a && b && c) this.tri(a, b, c, col); }
      g.dispose();
    }
  }
  const GRIS = [190, 190, 190];

  /* color medio de una imagen (para texturas): se reduce a 8×8 */
  async function colorImagen(blob) {
    try { const bm = await createImageBitmap(blob), N = 8, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.drawImage(bm, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; let r = 0, gg = 0, b = 0, a = 0; for (let i = 0; i < d.length; i += 4) { r += d[i] * d[i + 3]; gg += d[i + 1] * d[i + 3]; b += d[i + 2] * d[i + 3]; a += d[i + 3]; } bm.close && bm.close(); return a ? [Math.round(r / a), Math.round(gg / a), Math.round(b / a)] : null; } catch (e) { return null; }
  }

  /* ---------- glTF / GLB ---------- */
  async function leerGltf(arch, extra) {
    const buf = new Uint8Array(await arch.arrayBuffer()); let js, bin = null;
    if (buf[0] === 0x67 && buf[1] === 0x6c && buf[2] === 0x54 && buf[3] === 0x46) {
      const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); let o = 12;
      while (o + 8 <= buf.length) { const ln = dv.getUint32(o, true), ty = dv.getUint32(o + 4, true); if (ty === 0x4e4f534a) js = JSON.parse(new TextDecoder().decode(buf.subarray(o + 8, o + 8 + ln))); else if (ty === 0x004e4942 && !bin) bin = buf.subarray(o + 8, o + 8 + ln); o += 8 + ln + ((4 - (ln % 4)) % 4); }
    } else js = JSON.parse(new TextDecoder().decode(buf));
    if (!js) throw new Error('El archivo glTF está dañado');
    const req = (js.extensionsRequired || []).filter((e) => /draco|meshopt/i.test(e)); if (req.length) throw new Error('Este modelo viene comprimido (' + req[0] + '). Expórtalo sin compresión.');
    const bufs = await Promise.all((js.buffers || []).map(async (b, i) => {
      if (b.uri == null) return bin; if (/^data:/.test(b.uri)) return deb64(b.uri.split(',')[1]);
      const f = extra.get(base(b.uri)); if (!f) throw new Error('Falta el archivo «' + b.uri + '»: elige el .gltf junto con su .bin'); return new Uint8Array(await f.arrayBuffer()); }));
    const CT = { 5120: [Int8Array, 1], 5121: [Uint8Array, 1], 5122: [Int16Array, 2], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const leer = (ai) => {
      const a = js.accessors[ai], bv = js.bufferViews[a.bufferView || 0], [Tp, sz] = CT[a.componentType], nc = NC[a.type], st = bv.byteStride || nc * sz, b = bufs[bv.buffer], off = (bv.byteOffset || 0) + (a.byteOffset || 0);
      const o = a.componentType === 5125 ? new Uint32Array(a.count * nc) : new Float32Array(a.count * nc), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
      const get = a.componentType === 5126 ? (p) => dv.getFloat32(p, true) : a.componentType === 5125 ? (p) => dv.getUint32(p, true) : a.componentType === 5123 ? (p) => dv.getUint16(p, true) : a.componentType === 5122 ? (p) => dv.getInt16(p, true) : a.componentType === 5121 ? (p) => dv.getUint8(p) : (p) => dv.getInt8(p);
      const nz = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 0;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < nc; k++) { let v = get(off + i * st + k * sz); if (nz) v = Math.max(v / nz, -1); o[i * nc + k] = v; }
      return o;
    };
    /* color de cada material (factor × color medio de la textura) */
    const imgCol = {}, colorMat = [];
    for (let i = 0; i < (js.materials || []).length; i++) {
      const m = js.materials[i], pb = m.pbrMetallicRoughness || {}, sg = m.extensions && m.extensions.KHR_materials_pbrSpecularGlossiness; let f = (pb.baseColorFactor || (sg && sg.diffuseFactor) || [1, 1, 1, 1]).slice(0, 3), tx = (pb.baseColorTexture || (sg && sg.diffuseTexture));
      let c = f.map(s2c);
      if (tx != null && js.textures && js.textures[tx.index] && js.textures[tx.index].source != null) {
        const si = js.textures[tx.index].source; if (!(si in imgCol)) { const im = js.images[si]; let blob = null; try { if (im.uri) blob = /^data:/.test(im.uri) ? new Blob([deb64(im.uri.split(',')[1])], { type: im.mimeType || 'image/png' }) : extra.get(base(im.uri)); else if (im.bufferView != null) { const bv = js.bufferViews[im.bufferView], b = bufs[bv.buffer]; blob = new Blob([b.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength)], { type: im.mimeType || 'image/png' }); } } catch (e) { blob = null; } imgCol[si] = blob ? await colorImagen(blob) : null; }
        const t = imgCol[si]; if (t) c = [Math.round(c[0] * t[0] / 255), Math.round(c[1] * t[1] / 255), Math.round(c[2] * t[2] / 255)]; else if (f[0] > 0.97 && f[1] > 0.97 && f[2] > 0.97) c = GRIS;
      }
      colorMat[i] = c;
    }
    const ac = new Acum();
    const prim = (mesh, M) => {
      for (const p of mesh.primitives || []) {
        const mode = p.mode == null ? 4 : p.mode; if (mode < 4 || p.attributes.POSITION == null) continue;
        const pos = leer(p.attributes.POSITION); let ix = p.indices != null ? leer(p.indices) : null; if (!ix) { ix = new Uint32Array(pos.length / 3); for (let i = 0; i < ix.length; i++) ix[i] = i; }
        const col = p.material != null && colorMat[p.material] ? colorMat[p.material] : GRIS, v = (i) => pt(M, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        if (mode === 4) for (let i = 0; i + 2 < ix.length; i += 3) ac.tri(v(ix[i]), v(ix[i + 1]), v(ix[i + 2]), col);
        else if (mode === 5) for (let i = 0; i + 2 < ix.length; i++) i % 2 ? ac.tri(v(ix[i + 1]), v(ix[i]), v(ix[i + 2]), col) : ac.tri(v(ix[i]), v(ix[i + 1]), v(ix[i + 2]), col);
        else for (let i = 1; i + 1 < ix.length; i++) ac.tri(v(ix[0]), v(ix[i]), v(ix[i + 1]), col);
      }
    };
    const nodo = (ni, Mp, prof) => {
      if (prof > 60) return; const n = js.nodes[ni], M = mul(Mp, n.matrix ? n.matrix.slice() : trs(n.translation || [0, 0, 0], n.rotation || [0, 0, 0, 1], n.scale || [1, 1, 1]));
      if (n.mesh != null) prim(js.meshes[n.mesh], M); for (const c of n.children || []) nodo(c, M, prof + 1);
    };
    const esc = (js.scenes && js.scenes[js.scene || 0]) || { nodes: (js.nodes || []).map((_, i) => i) }; for (const n of esc.nodes || []) nodo(n, I4(), 0);
    return { ac, unidad: 1, arriba: 'y' };
  }

  /* ---------- OBJ (+ MTL) ---------- */
  async function leerObj(arch, extra) {
    const txt = await arch.text(), lin = txt.split(/\r?\n/), V = [], mats = {}; let mtl = null;
    for (const l of lin) { const m = /^mtllib\s+(.+)$/.exec(l.trim()); if (m) { const f = extra.get(base(m[1])); if (f) { mtl = await f.text(); break; } } }
    if (!mtl) for (const [k, f] of extra) if (/\.mtl$/.test(k)) { mtl = await f.text(); break; }
    if (mtl) { let cur = null; for (const l of mtl.split(/\r?\n/)) { const t = l.trim().split(/\s+/); if (t[0] === 'newmtl') cur = t.slice(1).join(' '); else if (t[0] === 'Kd' && cur) mats[cur] = [Math.round(255 * Math.min(1, +t[1])), Math.round(255 * Math.min(1, +t[2])), Math.round(255 * Math.min(1, +t[3]))]; } }
    const ac = new Acum(); let col = GRIS;
    for (const l of lin) {
      const t = l.trim(); if (!t || t[0] === '#') continue; const w = t.split(/\s+/);
      if (w[0] === 'v') V.push([+w[1], +w[2], +w[3]]); else if (w[0] === 'usemtl') col = mats[w.slice(1).join(' ')] || GRIS;
      else if (w[0] === 'f') { const P = []; for (let i = 1; i < w.length; i++) { let k = parseInt(w[i].split('/')[0], 10); if (k < 0) k = V.length + k; else k -= 1; if (V[k]) P.push(V[k]); } ac.poli(P, null, col); }
    }
    return { ac, unidad: 1, arriba: 'y' };
  }

  /* ---------- COLLADA (.dae), el formato que SketchUp exporta en todas sus versiones ---------- */
  async function leerDae(arch, extra) {
    const doc = new DOMParser().parseFromString(await arch.text(), 'application/xml'); if (doc.getElementsByTagName('parsererror').length) throw new Error('El .dae está dañado');
    const A = (el, tag) => [...el.getElementsByTagName(tag)], U = (u) => String(u || '').replace(/^#/, '');
    const unidad = +((A(doc, 'unit')[0] || { getAttribute: () => 1 }).getAttribute('meter')) || 1, up = (A(doc, 'up_axis')[0] || {}).textContent || 'Y_UP';
    const imgs = {}; for (const im of A(doc, 'image')) { const i0 = A(im, 'init_from')[0]; if (i0) imgs[im.getAttribute('id')] = base(i0.textContent); }
    const efc = {};
    for (const ef of A(doc, 'effect')) {
      const id = ef.getAttribute('id'); let c = null; const d = A(ef, 'diffuse')[0] || A(ef, 'emission')[0];
      if (d) { const co = A(d, 'color')[0], tx = A(d, 'texture')[0];
        if (co) { const v = num(co.textContent); c = [Math.round(255 * Math.min(1, v[0])), Math.round(255 * Math.min(1, v[1])), Math.round(255 * Math.min(1, v[2]))]; }
        else if (tx) { const sm = A(ef, 'newparam').find((n) => n.getAttribute('sid') === tx.getAttribute('texture')); let ref = tx.getAttribute('texture'); const sa = sm && A(sm, 'source')[0]; if (sa) { const sf = A(ef, 'newparam').find((n) => n.getAttribute('sid') === sa.textContent.trim()); const ii = sf && A(sf, 'init_from')[0]; if (ii) ref = ii.textContent.trim(); }
          const fn = imgs[ref]; const f = fn && extra.get(fn); c = f ? await colorImagen(f) : null; if (!c) c = [200, 195, 185]; } }
      efc[id] = c || GRIS;
    }
    const mat = {}; for (const m of A(doc, 'material')) { const ie = A(m, 'instance_effect')[0]; if (ie) mat[m.getAttribute('id')] = efc[U(ie.getAttribute('url'))] || GRIS; }
    const geo = {};
    for (const g of A(doc, 'geometry')) {
      const me = A(g, 'mesh')[0]; if (!me) continue; const fuentes = {};
      for (const s of A(me, 'source')) { const fa = A(s, 'float_array')[0]; if (!fa) continue; const ac2 = A(s, 'accessor')[0], st = ac2 ? +ac2.getAttribute('stride') || 3 : 3; fuentes[s.getAttribute('id')] = { a: Float32Array.from(num(fa.textContent)), st }; }
      const vtx = {}; for (const v of A(me, 'vertices')) for (const i of A(v, 'input')) if (i.getAttribute('semantic') === 'POSITION') vtx[v.getAttribute('id')] = U(i.getAttribute('source'));
      const prims = [];
      for (const p of me.children) {
        const tg = p.tagName; if (!/^(triangles|polylist|polygons|trifans|tristrips)$/.test(tg)) continue;
        let off = 0, src = null, maxo = 0; for (const i of A(p, 'input')) { const o = +i.getAttribute('offset'); maxo = Math.max(maxo, o); if (i.getAttribute('semantic') === 'VERTEX') { off = o; const s0 = U(i.getAttribute('source')); src = fuentes[vtx[s0] || s0]; } }
        if (!src) continue; const st = maxo + 1, P = [], vc = A(p, 'vcount')[0];
        for (const q of p.children) if (q.tagName === 'p') P.push(Int32Array.from(num(q.textContent)));
        prims.push({ tg, mat: p.getAttribute('material'), src, off, st, P, vc: vc ? num(vc.textContent) : null });
      }
      geo[g.getAttribute('id')] = prims;
    }
    const ac = new Acum(), colDe = (map, sym) => { const t = map && map[sym]; return mat[t] || GRIS; };
    const dibujar = (id, M, map) => {
      for (const p of geo[id] || []) {
        const col = colDe(map, p.mat), { a, st: ss } = p.src, v = (idx) => pt(M, a[idx * ss], a[idx * ss + 1], a[idx * ss + 2]);
        for (const arr of p.P) {
          const corn = (k) => arr[k * p.st + p.off];
          if (p.tg === 'triangles') for (let k = 0; k + 2 < arr.length / p.st; k += 3) ac.tri(v(corn(k)), v(corn(k + 1)), v(corn(k + 2)), col);
          else if (p.tg === 'polylist' && p.vc) { let k = 0; for (const n of p.vc) { const P = []; for (let j = 0; j < n; j++) P.push(v(corn(k + j))); k += n; ac.poli(P, null, col); } }
          else if (p.tg === 'polygons') { const P = []; for (let k = 0; k < arr.length / p.st; k++) P.push(v(corn(k))); ac.poli(P, null, col); }
          else if (p.tg === 'trifans') { for (let k = 1; k + 1 < arr.length / p.st; k++) ac.tri(v(corn(0)), v(corn(k)), v(corn(k + 1)), col); }
          else for (let k = 0; k + 2 < arr.length / p.st; k++) k % 2 ? ac.tri(v(corn(k + 1)), v(corn(k)), v(corn(k + 2)), col) : ac.tri(v(corn(k)), v(corn(k + 1)), v(corn(k + 2)), col);
        }
      }
    };
    const nodos = {}; for (const n of A(doc, 'node')) if (n.getAttribute('id')) nodos[n.getAttribute('id')] = n;
    const local = (n) => { let M = I4(); for (const c of n.children) { const t = c.tagName, v = t === 'instance_geometry' ? null : num(c.textContent || '0');
        if (t === 'matrix') M = mul(M, fromRows(v)); else if (t === 'translate') M = mul(M, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, v[0], v[1], v[2], 1]); else if (t === 'scale') M = mul(M, [v[0], 0, 0, 0, 0, v[1], 0, 0, 0, 0, v[2], 0, 0, 0, 0, 1]);
        else if (t === 'rotate') { const l = Math.hypot(v[0], v[1], v[2]) || 1, x = v[0] / l, y = v[1] / l, z = v[2] / l, a = v[3] * Math.PI / 180, c0 = Math.cos(a), s = Math.sin(a), k = 1 - c0; M = mul(M, [c0 + x * x * k, y * x * k + z * s, z * x * k - y * s, 0, x * y * k - z * s, c0 + y * y * k, z * y * k + x * s, 0, x * z * k + y * s, y * z * k - x * s, c0 + z * z * k, 0, 0, 0, 0, 1]); } }
      return M; };
    const rec = (n, Mp, prof) => {
      if (prof > 60) return; const M = mul(Mp, local(n));
      for (const c of n.children) {
        if (c.tagName === 'instance_geometry') { const map = {}; for (const im of A(c, 'instance_material')) map[im.getAttribute('symbol')] = U(im.getAttribute('target')); dibujar(U(c.getAttribute('url')), M, map); }
        else if (c.tagName === 'instance_node') { const t = nodos[U(c.getAttribute('url'))]; if (t) rec(t, M, prof + 1); }
        else if (c.tagName === 'node') rec(c, M, prof + 1);
      }
    };
    const esc = A(doc, 'visual_scene')[0]; if (!esc) throw new Error('El .dae no tiene escena');
    for (const n of esc.children) if (n.tagName === 'node') rec(n, I4(), 0);
    return { ac, unidad, arriba: /^Z/i.test(up) ? 'z' : /^X/i.test(up) ? 'x' : 'y' };
  }

  /* ---------- «malla» JSON de SketchUp (herramientas/skp-a-malla.py): polígonos con huecos, z arriba, pulgadas ---------- */
  async function leerMalla(arch) {
    const j = JSON.parse(await arch.text()); if (!j || !Array.isArray(j.polys)) throw new Error('No es una malla de Valletrópolis'); const ac = new Acum();
    const tr = (a) => { const o = []; for (let i = 0; i + 2 < a.length; i += 3) o.push([a[i], a[i + 1], a[i + 2]]); return o; };
    for (const p of j.polys) { const c = p.c ? [parseInt(p.c.slice(0, 2), 16), parseInt(p.c.slice(2, 4), 16), parseInt(p.c.slice(4, 6), 16)] : GRIS; ac.poli(tr(p.v), p.h && p.h.length ? p.h.map(tr) : null, c); }
    return { ac, unidad: j.unidad || 0.0254, arriba: j.arriba || 'z' };
  }

  /* ---------- lectura según el tipo de archivo ---------- */
  Imp.leer = async function (files) {
    const lista = [...files], extra = new Map(); for (const f of lista) extra.set(base(f.name), f);
    const pri = lista.find((f) => /\.(glb|gltf)$/i.test(f.name)) || lista.find((f) => /\.dae$/i.test(f.name)) || lista.find((f) => /\.obj$/i.test(f.name)) || lista.find((f) => /\.json$/i.test(f.name));
    if (!pri) { if (lista.some((f) => /\.skp$/i.test(f.name))) throw new Error('Los .skp son un formato cerrado de SketchUp y el juego no los abre directo. En SketchUp usa Archivo ▸ Exportar ▸ Modelo 3D (.dae o .glb) y elige ese archivo, o pásame el .skp y lo convierto.'); throw new Error('Elige un archivo .glb, .gltf, .dae, .obj o .json (malla)'); }
    let r; if (/\.(glb|gltf)$/i.test(pri.name)) r = await leerGltf(pri, extra); else if (/\.dae$/i.test(pri.name)) r = await leerDae(pri, extra); else if (/\.obj$/i.test(pri.name)) r = await leerObj(pri, extra); else r = await leerMalla(pri);
    const ac = r.ac, n = ac.c.length / 3; if (!n) throw new Error('El archivo no tiene caras que dibujar'); if (n > MAX_TRIS) throw new Error('El modelo tiene ' + n.toLocaleString('es') + ' triángulos; el máximo es ' + MAX_TRIS.toLocaleString('es') + '. Simplifícalo en SketchUp (sin árboles ni mobiliario interior).');
    const p = new Float32Array(ac.p); /* a y arriba; el frente de SketchUp (−Y) pasa a +Z */
    if (r.arriba === 'z') for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], z = p[i + 2]; p[i + 1] = z; p[i + 2] = -y; }
    else if (r.arriba === 'x') for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1]; p[i] = y; p[i + 1] = x; }
    return { pos: p, col: Uint8Array.from(ac.c), unidad: r.unidad, nombre: pri.name.replace(/\.[^.]+$/, ''), arch: pri.name };
  };

  /* ---------- construir el modelo guardable ---------- */
  function cajaDe(pos, k, s) {
    const c = Math.cos(k * Math.PI / 2), sn = Math.sin(k * Math.PI / 2), o = new Float32Array(pos.length); let x0 = 1e30, x1 = -1e30, y0 = 1e30, y1 = -1e30, z0 = 1e30, z1 = -1e30;
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i] * s, y = pos[i + 1] * s, z = pos[i + 2] * s, X = c * x + sn * z, Z = -sn * x + c * z; o[i] = X; o[i + 1] = y; o[i + 2] = Z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; }
    return { o, x0, x1, y0, y1, z0, z1 };
  }
  /* medidas con una escala y un giro, sin construir nada (para la vista previa del diálogo) */
  Imp.medidas = (leido, esc, giro) => { const c = cajaDe(leido.pos, giro, esc); return { w: c.x1 - c.x0, h: c.y1 - c.y0, d: c.z1 - c.z0, ...c }; };
  /* quita lo que no es el edificio: suelos y losas, jardineras, árboles, farolas, bancos (piezas sueltas y chicas pegadas al suelo) */
  Imp.limpiar = function (l, esc) {
    const n = l.col.length / 3, P = l.pos, pa = [], idx = new Map(), cel = 0.02; const kk = (x, y, z) => ((Math.round(x * esc / cel) + 40000) * 80000 + (Math.round(y * esc / cel) + 40000)) * 80000 + Math.round(z * esc / cel) + 40000;
    const f = (i) => { while (pa[i] !== i) { pa[i] = pa[pa[i]]; i = pa[i]; } return i; }, tv = new Int32Array(n * 3);
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3, key = kk(P[i], P[i + 1], P[i + 2]); let v = idx.get(key); if (v == null) { v = pa.length; idx.set(key, v); pa.push(v); } tv[t * 3 + k] = v; }
    for (let t = 0; t < n; t++) { const a = f(tv[t * 3]), b = f(tv[t * 3 + 1]), c = f(tv[t * 3 + 2]); if (a !== b) pa[b] = a; const b2 = f(a), c2 = f(c); if (b2 !== c2) pa[c2] = b2; }
    const B = new Map(); /* caja de cada pieza, en metros */
    for (let t = 0; t < n; t++) { const r = f(tv[t * 3]); let o = B.get(r); if (!o) { o = { x0: 1e30, x1: -1e30, y0: 1e30, y1: -1e30, z0: 1e30, z1: -1e30 }; B.set(r, o); } for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3, x = P[i] * esc, y = P[i + 1] * esc, z = P[i + 2] * esc; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y; if (z < o.z0) o.z0 = z; if (z > o.z1) o.z1 = z; } }
    let ymin = 1e30; for (const o of B.values()) ymin = Math.min(ymin, o.y0);
    const dim = (o) => ({ h: o.y1 - o.y0, ancho: Math.max(o.x1 - o.x0, o.z1 - o.z0), pie: o.y0 - ymin < 0.8 }), pequena = (o) => { const d = dim(o); return d.ancho < 8 && d.h < 14; };
    let g0 = 1e30, g1 = -1e30, h0 = 1e30, h1 = -1e30; for (const o of B.values()) { const d = dim(o); if (d.pie && (d.h < 2.2 || pequena(o))) continue; if (pequena(o)) continue; g0 = Math.min(g0, o.x0); g1 = Math.max(g1, o.x1); h0 = Math.min(h0, o.z0); h1 = Math.max(h1, o.z1); } /* caja de lo que sí es edificio */
    const fuera = (o) => { const d = dim(o); if (d.pie && (d.h < 2.2 || pequena(o))) return true; if (pequena(o) && g1 > g0) { const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2; return cx < g0 - 1 || cx > g1 + 1 || cz < h0 - 1 || cz > h1 + 1; } return false; };
    const pos = [], col = []; let q = 0;
    for (let t = 0; t < n; t++) { if (fuera(B.get(f(tv[t * 3])))) continue; for (let k = 0; k < 9; k++) pos.push(P[t * 9 + k]); col.push(l.col[t * 3], l.col[t * 3 + 1], l.col[t * 3 + 2]); q++; }
    if (q < n * 0.05 || !q) return l; /* si se llevaría casi todo, es que el modelo es una sola cosa: se deja entero */
    return { ...l, pos: Float32Array.from(pos), col: Uint8Array.from(col) };
  };
  /* colores principales (por área) para el cambio de materiales; se agrupan en pasos de 16 */
  const k16 = (r, g, b) => hex(Math.min(255, (r >> 4) * 16 + 8), Math.min(255, (g >> 4) * 16 + 8), Math.min(255, (b >> 4) * 16 + 8));
  Imp.paleta = function (l) {
    const n = l.col.length / 3, A = new Map(), P = l.pos; let tot = 0;
    for (let t = 0; t < n; t++) { const i = t * 9, ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2], a = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2, k = k16(l.col[t * 3], l.col[t * 3 + 1], l.col[t * 3 + 2]); A.set(k, (A.get(k) || 0) + a); tot += a; }
    return [...A].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, a]) => ({ k, f: a / (tot || 1) })).filter((e) => e.f > 0.01);
  };
  /* «Materiales: 4a6fa5=vidrio, bebab0=concreto» en la descripción: cada color del modelo pasa a la fachada del juego */
  Imp.matsDeTexto = function (txt) { const m = /materiales?\s*:\s*([^\n]+)/i.exec(txt || ''), r = {}; if (!m) return r; for (const par of m[1].split(/[,;]/)) { const e = /#?([0-9a-f]{6})\s*=\s*([a-zñ_0-9]+)/i.exec(par.trim()); if (!e) continue; const n = parseInt(e[1], 16), k = k16((n >> 16) & 255, (n >> 8) & 255, n & 255), kd = e[2].toLowerCase(); if (V3.FAC_KINDS.indexOf(kd) >= 0) r[k] = kd; } return r; };
  Imp.construir = function (leido, o) {
    if (!o.mats && o.txt) o = { ...o, mats: Imp.matsDeTexto(o.txt) };
    if (o.limpiar) leido = Imp.limpiar(leido, o.esLimp || o.escala);
    const c = cajaDe(leido.pos, o.giro || 0, o.escala), w = c.x1 - c.x0, h = c.y1 - c.y0, d = c.z1 - c.z0, cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, mx = Math.max(w, h, d) || 1, q = mx / 32000;
    const idx = new Map(), V = [], I = [], cols = [], n = leido.col.length / 3, pal = [], palI = new Map(), cell = [0, 0.25, 0.6][o.calidad || 0], pm = {};
    /* paleta: si hay más de 255 colores se agrupan en pasos de 8 y luego de 16 */
    let paso = 1; const cuenta = (sh) => { const s = new Set(); for (let t = 0; t < n; t++) s.add((leido.col[t * 3] >> sh) << 16 | (leido.col[t * 3 + 1] >> sh) << 8 | (leido.col[t * 3 + 2] >> sh)); return s.size; };
    if (cuenta(0) > 255) paso = cuenta(3) > 255 ? 16 : 8;
    for (let t = 0; t < n; t++) {
      const ids = [];
      for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3, sn = (v) => (cell ? Math.round(v / cell) * cell : v), X = Math.round(sn(c.o[i] - cx) / q), Y = Math.round(sn(c.o[i + 1] - c.y0) / q) - 16000, Z = Math.round(sn(c.o[i + 2] - cz) / q), key = X + ',' + Y + ',' + Z; let vi = idx.get(key); if (vi == null) { vi = V.length / 3; idx.set(key, vi); V.push(X, Y, Z); } ids.push(vi); }
      if (ids[0] === ids[1] || ids[1] === ids[2] || ids[0] === ids[2]) continue; /* triángulo degenerado tras redondear */
      let r = leido.col[t * 3], g = leido.col[t * 3 + 1], b = leido.col[t * 3 + 2]; if (paso > 1) { r = Math.min(255, Math.round(r / paso) * paso); g = Math.min(255, Math.round(g / paso) * paso); b = Math.min(255, Math.round(b / paso) * paso); }
      const hx = hex(r, g, b); let pi = palI.get(hx); if (pi == null) { if (pal.length < 255) { pi = pal.length; pal.push(hx); palI.set(hx, pi); } else pi = 0; } if (o.mats) { const kd = o.mats[k16(leido.col[t * 3], leido.col[t * 3 + 1], leido.col[t * 3 + 2])]; if (kd) pm[pi] = kd; }
      I.push(ids[0], ids[1], ids[2]); cols.push(pi);
    }
    if (!I.length) throw new Error('El modelo quedó vacío');
    let gar; if (o.gar && !o.giro) gar = { u: +(o.gar.p[0] - cx).toFixed(2), w: +(o.gar.p[1] - cz).toFixed(2), x0: +(o.gar.c[0] - cx).toFixed(2), x1: +(o.gar.c[1] - cx).toFixed(2), z0: +(o.gar.c[2] - cz).toFixed(2), z1: +(o.gar.c[3] - cz).toFixed(2), n: o.gar.n.map((y) => +(y - c.y0).toFixed(2)) };
    const v16 = new Int16Array(V), big = V.length / 3 > 65535, ix = big ? new Uint32Array(I) : new Uint16Array(I);
    return { id: o.id || 'imp_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), n: o.nombre || leido.nombre || 'Modelo', w: Math.max(2, +w.toFixed(2)), d: Math.max(2, +d.toFixed(2)), h: +h.toFixed(2), costo: o.costo == null ? 2000 : o.costo, fn: o.fn, mant: o.mant, pm: Object.keys(pm).length ? pm : undefined, park: o.park || 0, strip: [0, 11, 16][o.park || 0], ba: o.ba || undefined, la: o.la || undefined, suelo: o.suelo || undefined, gar, q, big, v: b64(new Uint8Array(v16.buffer)), i: b64(new Uint8Array(ix.buffer)), c: b64(Uint8Array.from(cols)), pal, tris: cols.length, fecha: Date.now() };
  };

  /* ---------- decodificar para dibujar (con caché) ---------- */
  function dec(mod) {
    if (mod._dec) return mod._dec; const vb = deb64(mod.v), v16 = new Int16Array(vb.buffer, vb.byteOffset, vb.byteLength >> 1), ib = deb64(mod.i), ix = mod.big ? new Uint32Array(ib.buffer, ib.byteOffset, ib.byteLength >> 2) : new Uint16Array(ib.buffer, ib.byteOffset, ib.byteLength >> 1), cols = deb64(mod.c);
    const cc = mod.pal.map((h) => new T.Color(parseInt(h, 16))); mod._dec = { v: v16, ix, cols, cc, q: mod.q }; return mod._dec;
  }
  /* dibujo dentro del motor de servicios: u = −x del modelo, v = −z (así el frente +Z queda hacia la calle) */
  V3.ModelosServ = V3.ModelosServ || {};
  V3.ModelosServ.importado = (E, def, SV, H) => {
    const mod = Imp.modelos.get(def.id); if (!mod) return; const D = dec(mod), mb = H.mb, q = D.q, st = mod.strip || 0, ba = mod.ba || 0, la = mod.la || 0, vo = (st - ba) / 2, uo = -la / 2, W = SV.w, Dd = SV.d, y0 = H.y0, R = H.R, P2 = H.P;
    const cu = V3.col, tint = V3.tint;
    if (mod.suelo) E.flat(R(-W / 2, W / 2, -Dd / 2, Dd / 2), y0 + 0.03, mod.suelo === 'cesped' ? tint('hojaClara', -0.1) : tint('concreto', -0.05));
    if (st) { /* parqueo delante: asfalto, rayas, plazas y una senda peatonal hasta la puerta */
      const rayas = (u0, u1, v0, v1) => { const a = P2(u0, v0), b = P2(u1, v0), c = P2(u1, v1), d = P2(u0, v1), y = y0 + 0.09; mb.quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], new T.Color(V3.PAL.c_f2f2ee), 1, 1); };
      E.flat(R(-W / 2 + 0.4, W / 2 - 0.4, -Dd / 2, -Dd / 2 + st - 0.4), y0 + 0.06, cu('asfalto'));
      const cs = Math.cos(SV.rot), sn = Math.sin(SV.rot), tu = [cs, sn], nv = [-sn, cs], filas = mod.park === 2 ? [-Dd / 2, -Dd / 2 + 11] : [-Dd / 2]; if (E.info) E.info.plazas = E.info.plazas || []; const PL = E.info ? E.info.plazas : [];
      const ug = mod.gar ? -mod.gar.u : null; for (const v0 of filas) for (let u = -W / 2 + 3; u < W / 2 - 3; u += 2.6) { if (Math.abs(u + 1.3) < 2.4 || (ug != null && Math.abs(u + 1.3 - ug) < 4.2)) continue; rayas(u - 0.06, u + 0.06, v0, v0 + 5); const p = P2(u + 1.3, v0 + 2.5); PL.push({ x: p[0], z: p[1], tx: tu[0], tz: tu[1], nx: nv[0], nz: nv[1] }); }
      E.flat(R(-1.6, 1.6, -Dd / 2, -Dd / 2 + st), y0 + 0.08, tint('concreto', 0.12));
    }
    if (ba || la) { /* calles de servicio: detrás del edificio y por su lado, con eje amarillo */
      const asf = cu('asfalto'), am2 = new T.Color(V3.PAL.c_e8c33a), y = y0 + 0.09, rr = (u0, u1, v0, v1) => { const a = P2(u0, v0), b = P2(u1, v0), c = P2(u1, v1), d = P2(u0, v1); mb.quad([a[0], y + 0.02, a[1]], [b[0], y + 0.02, b[1]], [c[0], y + 0.02, c[1]], [d[0], y + 0.02, d[1]], am2, 1, 1); };
      if (ba) { E.flat(R(-W / 2, W / 2, Dd / 2 - ba, Dd / 2), y0 + 0.1, asf); for (let u = -W / 2 + 2; u < W / 2 - la - 3; u += 4) rr(u, u + 2, Dd / 2 - ba / 2 - 0.08, Dd / 2 - ba / 2 + 0.08); }
      if (la) { E.flat(R(W / 2 - la, W / 2, -Dd / 2, Dd / 2), y0 + 0.1, asf); for (let v = -Dd / 2 + 2; v < Dd / 2 - 3; v += 4) rr(W / 2 - la / 2 - 0.08, W / 2 - la / 2 + 0.08, v, v + 2); }
    }
    if (mod.gar) { /* entrada al garaje del modelo: carril de dos sentidos desde la calle hasta su puerta, y autos en cada nivel */
      const g = mod.gar, ul = -g.u + uo, vp = -g.w + vo, y = y0 + 0.09, a0 = -Dd / 2, rn = (u0, u1, v0, v1, c) => { const a = P2(u0, v0), b = P2(u1, v0), cc = P2(u1, v1), d = P2(u0, v1); mb.quad([a[0], y + 0.02, a[1]], [b[0], y + 0.02, b[1]], [cc[0], y + 0.02, cc[1]], [d[0], y + 0.02, d[1]], c, 1, 1); };
      E.flat(R(ul - 3.2, ul + 3.2, a0, vp), y0 + 0.1, cu('asfalto'));
      if (la && ul + 3.2 < W / 2 - la) { E.flat(R(ul + 3.2, W / 2 - la, vp - 9, vp - 3.5), y0 + 0.1, cu('asfalto')); for (let u = ul + 4; u < W / 2 - la - 3; u += 4) rn(u, u + 2, vp - 6.33, vp - 6.17, new T.Color(V3.PAL.c_e8c33a)); } /* enlace del carril del garaje con la calle del lado */
      const am = new T.Color(V3.PAL.c_e8c33a); for (let v = a0 + 1; v < vp - 3; v += 4) rn(ul - 0.08, ul + 0.08, v, v + 2, am);
      rn(ul - 3.2, ul + 3.2, vp - 0.5, vp - 0.2, new T.Color(V3.PAL.c_f2f2ee)); /* línea de parada ante la puerta */
      if (E.info) { const PL = (E.info.plazas = E.info.plazas || []), cs = Math.cos(SV.rot), sn = Math.sin(SV.rot), nv = [-sn, cs], tu = [cs, sn];
        for (const hn of g.n) for (let mz = g.z0 + 4.5; mz < g.z1 - 4; mz += 16) for (let mx = g.x0 + 3; mx < g.x1 - 3; mx += 2.6) { const p = P2(-mx + uo, -mz + vo + 2.5); PL.push({ x: p[0], z: p[1], tx: tu[0], tz: tu[1], nx: nv[0], nz: nv[1], dy: hn + 0.1 }); } }
    }
    const P = (i) => { const p = P2(-D.v[i * 3] * q + uo, -D.v[i * 3 + 2] * q + vo); return [p[0], y0 + (D.v[i * 3 + 1] + 16000) * q + 0.1, p[1]]; };
    for (let t = 0; t < D.ix.length / 3; t++) {
      const a = P(D.ix[t * 3]), b = P(D.ix[t * 3 + 1]), c = P(D.ix[t * 3 + 2]), col = D.cc[D.cols[t]] || D.cc[0], kd = mod.pm && mod.pm[D.cols[t]];
      if (kd && V3.mat.facade[kd]) { /* material del juego en las paredes: la textura se reparte por metros reales */
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        if (Math.abs(ny) < 0.6) { const tl = Math.hypot(nz, nx) || 1, tx = nz / tl, tz = -nx / tl, m2 = E.mb(kd), cc = new T.Color(1, 1, 1).lerp(col, 0.45), i0 = m2.p.length / 3;
          for (const p of [a, b, c]) m2.vert(p[0], p[1], p[2], nx, ny, nz, (p[0] * tx + p[2] * tz) / 4, (p[1] - y0) / 3.4, cc); m2.i.push(i0, i0 + 1, i0 + 2); continue; } }
      mb.tri(a, b, c, col);
    }
  };

  /* ---------- registro como servicio decorativo ---------- */
  /* función: el modelo copia las reglas de un servicio existente (cobertura, capacidad, producción, mantenimiento); sin función es decoración */
  const SKIP = { id: 1, n: 1, ic: 1, w: 1, d: 1, m: 1, c: 1, p: 1, costo: 1, mant: 1, libre: 1, unico: 1, hidro: 1, costero: 1, neg: 1, pieza: 1, desc: 1, imp: 1, fn: 1 };
  Imp.negocios = () => V3.Negocios.LISTA.filter((e) => !e.modelo);
  Imp.bases = () => S.DEFS.filter((d) => !d.imp && !d.libre && !d.unico && !d.hidro && !d.costero && !d.neg && !d.pieza && !d.campus && (d.cob || d.en || d.ag || d.al || d.ba || d.bat) && d.cat !== 'cl');
  const NEGX = () => (V3.Negocios && V3.Negocios.X) || {};
  const defNeg = (m, e) => { /* negocio con su propio terreno y demanda: copia los valores del tipo base (clientes, empleos, impuestos) */
    const X = NEGX(), L = V3.Negocios.LISTA, o = { ...e, ...(m.neg || {}), id: m.id, n: m.n, w: m.w + (m.la || 0), d: m.d + (m.strip || 0) + (m.ba || 0), costo: m.costo, ic: e.ic, modelo: 1 }; if (X[m.id]) Object.assign(X[m.id], o); else { X[m.id] = o; L.push(o); }
    return { id: m.id, cat: 'co', n: m.n, ic: e.ic, w: m.w + (m.la || 0), d: m.d + (m.strip || 0) + (m.ba || 0), costo: m.costo, mant: 0, r: o.r, neg: e.t, m: 'importado', imp: 1, fn: m.fn, desc: (m.txt || e.q) + ' (modelo importado, ' + m.tris.toLocaleString('es') + ' triángulos.)' };
  };
  const defDe = (m) => {
    if (m.fn && /^n_/.test(m.fn) && NEGX()[m.fn] && !NEGX()[m.fn].modelo) return defNeg(m, NEGX()[m.fn]);
    const b = m.fn && !/^n_/.test(m.fn) && S.DEFS.find((d) => d.id === m.fn && !d.imp), o = { id: m.id, cat: b ? b.cat : 'im', n: m.n, ic: '📦', w: m.w + (m.la || 0), d: m.d + (m.strip || 0) + (m.ba || 0), costo: m.costo, mant: m.mant != null ? m.mant : Math.round(m.costo * 0.004), m: 'importado', imp: 1, fn: b ? b.id : undefined };
    if (b) for (const k of Object.keys(b)) if (!SKIP[k]) o[k] = b[k];
    o.desc = 'Modelo importado (' + m.tris.toLocaleString('es') + ' triángulos, ' + m.w.toFixed(0) + '×' + m.d.toFixed(0) + '×' + m.h.toFixed(0) + ' m). ' + (b ? 'Funciona como ' + b.n + ': ' + (V3.Servicios.descripcion ? V3.Servicios.descripcion(o) : '') : 'Decoración: no produce ni cubre nada.');
    return o;
  };
  Imp.registrar = function (m) {
    if (!m || !m.id || !m.v) return null; Imp.modelos.set(m.id, m); const ya = S.DEFS.find((d) => d.id === m.id);
    if (ya) { const nd = defDe(m); for (const k of Object.keys(ya)) delete ya[k]; Object.assign(ya, nd); S.CAP[m.id] = (m.fn && S.CAP[m.fn]) || 0; return ya; } const d = defDe(m); S.CAP[m.id] = (m.fn && S.CAP[m.fn]) || 0; S.registrar(d); return d;
  };
  Imp.registrarLista = (a) => { if (Array.isArray(a)) for (const m of a) { try { if (!Imp.modelos.has(m.id)) Imp.registrar(m); } catch (e) { console.warn('[Vallesol] modelo importado', e); } } };
  Imp.usados = (items) => { const ids = new Set(items.filter((i) => i.def && i.def.imp && !(Imp.modelos.get(i.id) || {}).inc).map((i) => i.id)); return [...ids].map((id) => { const m = Imp.modelos.get(id); if (!m) return null; const { _dec, ...r } = m; return r; }).filter(Boolean); };
  Imp.items = () => [{ id: 'imp_nuevo', icon: '➕', nombre: 'Importar modelo…', desc: 'Elige un archivo de SketchUp exportado (.dae o .glb), un .gltf, un .obj o una malla .json.', accion: 'importar' }, ...[...Imp.modelos.values()].sort((a, b) => b.fecha - a.fecha).map((m) => ({ id: m.id, icon: '📦', nombre: m.n, desc: defDe(m).desc + ' ' + V3.fmtMoney(m.costo) + '.', tool: { k: 'servicio', s: m.id } }))];

  /* ---------- biblioteca en el navegador (IndexedDB aparte de las partidas) ---------- */
  const bd = () => new Promise((res, rej) => { try { const r = indexedDB.open('vallesol3-modelos', 1); r.onupgradeneeded = () => r.result.createObjectStore('m', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  const tx = async (modo, fn) => { const d = await bd(); return new Promise((res, rej) => { const t = d.transaction('m', modo), s = t.objectStore('m'), r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
  Imp.guardar = (m) => { const { _dec, ...r } = m; return tx('readwrite', (s) => s.put(r)); };
  Imp.borrar = (id) => tx('readwrite', (s) => s.delete(id));
  Imp.cargarBiblioteca = async function () { try { const a = await tx('readonly', (s) => s.getAll()); Imp.registrarLista(a || []); } catch (e) { console.warn('[Vallesol] biblioteca de modelos', e); } };

  /* ---------- diálogo de importación ---------- */
  const CSS = '#impDlg{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(5,8,12,.62)}#impDlg .im{width:min(560px,94vw);max-height:92vh;overflow:auto;padding:14px 16px;border-radius:14px;background:rgba(19,23,31,.96);border:1px solid rgba(255,255,255,.14);color:#eef2f6;font-size:13px;box-shadow:0 10px 40px rgba(0,0,0,.5)}#impDlg h3{margin:0 0 8px;display:flex;justify-content:space-between;font-size:16px}#impDlg h3 button{background:none;border:0;color:#9bb;font-size:18px;cursor:pointer}#impDlg .fila{display:flex;gap:8px;align-items:center;margin:7px 0;flex-wrap:wrap}#impDlg .fila>label{width:96px;color:#98a4b3}#impDlg input[type=text],#impDlg input[type=number],#impDlg select{background:rgba(6,14,20,.8);border:1px solid rgba(255,255,255,.18);color:#eef2f6;border-radius:8px;padding:6px 8px;min-width:0;flex:1}#impDlg canvas{width:100%;height:200px;background:linear-gradient(#27394a,#16202b);border-radius:10px;display:block}#impDlg .bt{padding:8px 13px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:#1e2a3a;color:#eef2f6;cursor:pointer;font-size:13px}#impDlg .bt.p{background:#2f8a7e;border-color:#7fe0d3}#impDlg .giro button{padding:6px 10px}#impDlg .giro button.on{background:#2f8a7e;border-color:#7fe0d3}#impDlg .msg{color:#ffb4a6;margin:6px 0}#impDlg .nota{color:#98a4b3;font-size:11.5px;margin:4px 0}#impDlg .lib{display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-top:1px solid rgba(255,255,255,.08)}';
  function previa(cv, leido, esc, giro) { /* dibujo rápido: triángulos con el método del pintor, desde delante-arriba; se marca el frente con una flecha */
    const g = cv.getContext('2d'), W = cv.width = cv.clientWidth * 1 || 520, H = cv.height = 200; g.clearRect(0, 0, W, H);
    const c = cajaDe(leido.pos, giro, esc), cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, n = leido.col.length / 3, paso = Math.max(1, Math.floor(n / 12000)), az = -0.6, ca = Math.cos(az), sa = Math.sin(az), el = 0.55, ce = Math.cos(el), se = Math.sin(el), L = [];
    const pr = (i) => { const x = c.o[i] - cx, y = c.o[i + 1] - c.y0, z = c.o[i + 2] - cz, X = ca * x + sa * z, Z = -sa * x + ca * z; return [X, y * ce - Z * se, Z * ce + y * se]; };
    let mn = [1e30, 1e30], mxx = [-1e30, -1e30];
    for (let t = 0; t < n; t += paso) { const a = pr(t * 9), b = pr(t * 9 + 3), d = pr(t * 9 + 6); const nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]), l = Math.hypot(nx, ny, nz) || 1, luz = 0.55 + 0.45 * Math.abs((nx * 0.3 + ny * 0.7 + nz * 0.5) / l) ; L.push([(a[2] + b[2] + d[2]) / 3, a, b, d, t, luz]); for (const p of [a, b, d]) { mn[0] = Math.min(mn[0], p[0]); mn[1] = Math.min(mn[1], p[1]); mxx[0] = Math.max(mxx[0], p[0]); mxx[1] = Math.max(mxx[1], p[1]); } }
    L.sort((p, q) => p[0] - q[0]); const sc = Math.min((W - 30) / ((mxx[0] - mn[0]) || 1), (H - 40) / ((mxx[1] - mn[1]) || 1)), ox = W / 2 - (mn[0] + mxx[0]) / 2 * sc, oy = H / 2 + (mn[1] + mxx[1]) / 2 * sc + 6;
    for (const [, a, b, d, t, luz] of L) { g.fillStyle = 'rgb(' + Math.round(leido.col[t * 3] * luz) + ',' + Math.round(leido.col[t * 3 + 1] * luz) + ',' + Math.round(leido.col[t * 3 + 2] * luz) + ')'; g.beginPath(); g.moveTo(ox + a[0] * sc, oy - a[1] * sc); g.lineTo(ox + b[0] * sc, oy - b[1] * sc); g.lineTo(ox + d[0] * sc, oy - d[1] * sc); g.closePath(); g.fill(); }
    /* flecha del frente: sale del centro hacia +Z del modelo (el lado que mira a la calle) */
    const f = pr0(0, 0, (c.z1 - c.z0) / 2 + 3); function pr0(x, y, z) { const X = ca * x + sa * z, Z = -sa * x + ca * z; return [ox + X * sc, oy - (y * ce - Z * se) * sc]; } const o0 = pr0(0, 0, 0);
    g.strokeStyle = '#ffd34a'; g.lineWidth = 3; g.beginPath(); g.moveTo(o0[0], o0[1]); g.lineTo(f[0], f[1]); g.stroke(); g.fillStyle = '#ffd34a'; g.font = '12px sans-serif'; g.fillText('frente (calle)', Math.min(W - 80, f[0] + 4), f[1] + 12);
  }
  Imp.abrir = function (J) {
    Imp.cerrar(); if (!$('impCss')) { const s = document.createElement('style'); s.id = 'impCss'; s.textContent = CSS; document.head.appendChild(s); }
    const dlg = document.createElement('div'); dlg.id = 'impDlg'; document.body.appendChild(dlg); let leido = null, giro = 0, nuevo = false, opt = { limp: false, cal: 0, park: 0, suelo: '', mats: {} };
    const lib = () => [...Imp.modelos.values()].sort((a, b) => b.fecha - a.fecha).map((m) => `<div class="lib"><span>📦 ${m.n.replace(/</g, '&lt;')} · ${m.w.toFixed(0)}×${m.d.toFixed(0)}×${m.h.toFixed(0)} m · ${V3.fmtMoney(m.costo)}</span><span><button class="bt" data-pon="${m.id}">Colocar</button> ${m.inc ? '' : `<button class="bt" data-bor="${m.id}">🗑</button>`}</span></div>`).join('') || '<div class="nota">Aún no tienes modelos importados.</div>';
    const pinta = (msg) => {
      dlg.innerHTML = `<div class="im"><h3>📦 Importar modelo <button id="imX">✕</button></h3>
        <div class="nota">Formatos: <b>.dae</b> o <b>.glb/.gltf</b> (desde SketchUp: Archivo ▸ Exportar ▸ Modelo 3D), <b>.obj</b> y la malla <b>.json</b>. Los .skp no se abren directo: expórtalos o pásamelos y los convierto. Las texturas se reducen a su color medio.</div>
        <div class="fila"><button class="bt p" id="imElige">📂 Elegir archivo(s)</button><span class="nota" id="imNom">${leido ? leido.arch : 'Para .gltf elige también su .bin; para .obj su .mtl; para .dae su carpeta de texturas.'}</span></div>
        <input type="file" id="imArch" multiple style="display:none">
        ${msg ? '<div class="msg">' + msg + '</div>' : ''}
        ${leido ? `<canvas id="imCv"></canvas>
        <div class="fila"><label>Nombre</label><input type="text" id="imN" maxlength="40" value="${leido.nombre.replace(/"/g, '&quot;')}"></div>
        <div class="fila"><label>Unidad</label><select id="imU"><option value="1">metros</option><option value="0.0254">pulgadas</option><option value="0.3048">pies</option><option value="0.01">centímetros</option><option value="0.001">milímetros</option></select><label style="width:auto">Alto (m)</label><input type="number" id="imAl" step="0.5" min="1" style="max-width:90px"></div>
        <div class="fila giro"><label>Frente</label>${[0, 1, 2, 3].map((k) => `<button class="bt" data-g="${k}">${['0°', '90°', '180°', '270°'][k]}</button>`).join('')}<span class="nota">Gira el modelo hasta que la flecha amarilla apunte a la calle.</span></div>
        <div class="fila"><label>Tamaño</label><b id="imTam"></b></div>
        <div class="fila"><label>Limpieza</label><label style="width:auto;color:#eef2f6"><input type="checkbox" id="imL"${opt.limp ? ' checked' : ''}> Quitar suelo, jardines, árboles y farolas del modelo</label></div>
        <div class="fila"><label>Peso</label><select id="imQ"><option value="0">Completo</option><option value="1">Ligero (más liviano)</option><option value="2">Muy ligero (tablet)</option></select><span class="nota" id="imQN"></span></div>
        <div class="fila"><label>Materiales</label><span class="nota">Cambia los colores del modelo por materiales del juego (solo paredes):</span></div><div id="imMats"></div>
        <div class="fila"><label>Parqueo</label><select id="imP"><option value="0">Sin parqueo</option><option value="1">1 fila delante (11 m)</option><option value="2">2 filas delante (16 m)</option></select><label style="width:auto">Suelo</label><select id="imS"><option value="">Ninguno</option><option value="pav">Pavimento</option><option value="cesped">Césped</option></select></div>
        <div class="nota">El resto (jardines, parques, caminos) se pone después con las herramientas del juego alrededor del modelo.</div>
        <div class="fila"><label>Función</label><select id="imF"><option value="">Decoración (no hace nada)</option>${Imp.negocios().map((d) => `<option value="${d.id}">Negocio: ${d.n}</option>`).join('') + Imp.bases().map((d) => `<option value="${d.id}">Servicio: ${d.n}</option>`).join('')}</select></div>
        <div class="fila"><label>Costo Ⓥ</label><input type="number" id="imC" min="0" step="500"></div><div class="nota" id="imFN"></div>
        <div class="fila"><button class="bt p" id="imOk">✔ Importar y colocar</button><button class="bt" id="imNo">Cancelar</button></div>` : ''}
        <h3 style="margin-top:14px;font-size:14px">Mis modelos</h3>${lib()}</div>`;
      $('imX').onclick = () => Imp.cerrar(); $('imElige').onclick = () => $('imArch').click();
      $('imArch').onchange = async (e) => {
        const fs = [...e.target.files]; if (!fs.length) return; $('imNom').textContent = 'Leyendo…';
        try { leido = await Imp.leer(fs); const med = Imp.medidas(leido, leido.unidad, 0), mm = Math.max(med.w, med.h, med.d); /* unidad: si lo leído mide muy distinto de un edificio, se prueba la más probable */
          giro = 0; opt = { limp: false, cal: 0, park: 0, suelo: '', mats: {} }; nuevo = true; pinta(leido.pos.length / 9 > AVISO_TRIS ? 'Aviso: ' + (leido.pos.length / 9).toLocaleString('es') + ' triángulos. En tablet conviene un modelo más liviano.' : ''); void mm; }
        catch (er) { leido = null; pinta(er.message || String(er)); }
      };
      dlg.querySelectorAll('[data-pon]').forEach((b) => { b.onclick = () => { Imp.cerrar(); J.setTool({ k: 'servicio', s: b.dataset.pon }); J.aviso('Haz clic junto a una calle para colocar el modelo'); }; });
      dlg.querySelectorAll('[data-bor]').forEach((b) => { b.onclick = async () => { const id = b.dataset.bor; if (J.servicios.items.some((i) => i.id === id)) { pinta('Hay ' + J.servicios.items.filter((i) => i.id === id).length + ' de ese modelo en la ciudad: demuélelos antes de borrarlo.'); return; } Imp.modelos.delete(id); const i = S.DEFS.findIndex((d) => d.id === id); if (i >= 0) S.DEFS.splice(i, 1); { const X = NEGX(), li = V3.Negocios.LISTA.findIndex((e) => e.id === id); if (li >= 0) V3.Negocios.LISTA.splice(li, 1); delete X[id]; } try { await Imp.borrar(id); } catch (e) { /* sigue */ } if (V3.UI && V3.UI.construir) V3.UI.construir(); pinta(); }; });
      if (!leido) return;
      const vistaDe = (u) => (opt.limp ? Imp.limpiar(leido, u) : leido);
      const act = () => { const u = +$('imU').value, al = +$('imAl').value, V0 = vistaDe(u), med0 = Imp.medidas(V0, u, giro); const esc = al > 0 && Math.abs(al - med0.h) > 0.01 ? u * al / (med0.h || 1) : u, med = Imp.medidas(V0, esc, giro); $('imTam').textContent = med.w.toFixed(1) + ' × ' + med.d.toFixed(1) + ' m, alto ' + med.h.toFixed(1) + ' m'; return { esc, med, u, V0 }; };
      const pintaMats = () => { const V0 = vistaDe(+$('imU').value), pal = Imp.paleta(V0), kinds = ['', ...V3.FAC_KINDS.filter((k) => !/^med|^local/.test(k))]; $('imMats').innerHTML = pal.map((e) => `<div class="fila"><span style="width:26px;height:22px;border-radius:5px;background:#${e.k};border:1px solid rgba(255,255,255,.3)"></span><span class="nota" style="width:44px">${Math.round(e.f * 100)} %</span><select data-mk="${e.k}">${kinds.map((k) => `<option value="${k}"${opt.mats[e.k] === k ? ' selected' : ''}>${k || 'Color original'}</option>`).join('')}</select></div>`).join('') || '<div class="nota">Sin colores que cambiar</div>'; dlg.querySelectorAll('[data-mk]').forEach((x) => { x.onchange = () => { if (x.value) opt.mats[x.dataset.mk] = x.value; else delete opt.mats[x.dataset.mk]; }; }); };
      const ajusta = (primera) => { if (!$('imU')) return; if (primera) { /* la unidad del archivo, y un alto razonable si resulta absurdo */ const sel = $('imU'), o = [...sel.options].find((x) => Math.abs(+x.value - leido.unidad) < 1e-9); if (o) sel.value = o.value; else { sel.insertAdjacentHTML('afterbegin', `<option value="${leido.unidad}">unidad del archivo</option>`); sel.value = String(leido.unidad); }
          const m = Imp.medidas(leido, +sel.value, 0); $('imAl').value = ''; if (m.h > 150 || m.h < 1.5) $('imAl').value = m.h > 150 ? 30 : 6; const r = act(); $('imC').value = Math.max(2000, Math.round(r.med.w * r.med.d * 25 / 500) * 500); } const r = act(); previa($('imCv'), r.V0, r.esc, giro); dlg.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('on', +b.dataset.g === giro)); };
      if ($('imU')) { $('imQ').value = opt.cal; $('imP').value = opt.park; $('imS').value = opt.suelo; ajusta(nuevo); nuevo = false; pintaMats(); $('imL').onchange = () => { opt.limp = $('imL').checked; opt.mats = {}; ajusta(); pintaMats(); }; $('imQ').onchange = () => { opt.cal = +$('imQ').value; $('imQN').textContent = opt.cal ? 'Se funden detalles menores de ' + [0, 25, 60][opt.cal] + ' cm' : ''; }; $('imP').onchange = () => { opt.park = +$('imP').value; }; $('imS').onchange = () => { opt.suelo = $('imS').value; }; $('imF').onchange = () => { const b = S.DEFS.find((d) => d.id === $('imF').value) || NEGX()[$('imF').value]; if (b) $('imC').value = b.costo; else $('imC').value = Math.max(2000, Math.round(Imp.medidas(leido, act().esc, giro).w * Imp.medidas(leido, act().esc, giro).d * 25 / 500) * 500); $('imFN').textContent = b ? 'Copia sus reglas: ' + (b.q || (S.descripcion ? S.descripcion(b) : b.n)) : ''; }; $('imU').onchange = () => { $('imAl').value = ''; ajusta(); }; $('imAl').oninput = () => ajusta(); dlg.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { giro = +b.dataset.g; ajusta(); }; }); $('imNo').onclick = () => { leido = null; pinta(); };
        $('imOk').onclick = async () => { const r = act(); const mod = Imp.construir(leido, { escala: r.esc, esLimp: r.u, limpiar: opt.limp, calidad: opt.cal, park: opt.park, suelo: opt.suelo || undefined, mats: opt.mats, giro, nombre: ($('imN').value || leido.nombre).trim().slice(0, 40), costo: Math.max(0, +$('imC').value || 0), fn: $('imF').value || undefined, mant: ($('imF').value && (S.DEFS.find((d) => d.id === $('imF').value) || {}).mant) || undefined });
          if (mod.w > 260 || mod.d > 260) { pinta('El modelo mide ' + mod.w.toFixed(0) + '×' + mod.d.toFixed(0) + ' m: es más grande que cualquier servicio. Baja el alto o cambia la unidad.'); return; }
          Imp.registrar(mod); try { await Imp.guardar(mod); } catch (e) { J.aviso('No se pudo guardar el modelo en este navegador, pero queda en esta partida'); } if (V3.UI && V3.UI.construir) V3.UI.construir(); Imp.cerrar(); J.setTool({ k: 'servicio', s: mod.id }); J.aviso(mod.n + ' importado (' + mod.tris.toLocaleString('es') + ' triángulos, ' + Math.round((mod.v.length + mod.i.length + mod.c.length) / 1024) + ' KB). Haz clic junto a una calle para colocarlo'); }; }
    };
    pinta(); dlg.addEventListener('pointerdown', (e) => { if (e.target === dlg) Imp.cerrar(); });
  };
  Imp.cerrar = () => { const d = $('impDlg'); if (d) d.remove(); };
  /* ---------- ganchos ---------- */
  if (S.prototype && !S.prototype._impOk) S.prototype._impOk = 1;
  Imp.incluidos = () => { for (const m of V3.ModelosIncluidos || []) { m.inc = 1; if (!Imp.modelos.has(m.id)) Imp.registrar(m); } };
  Imp.incluidos();
  const boot = () => Imp.cargarBiblioteca(); if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
