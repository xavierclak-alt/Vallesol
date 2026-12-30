/* Vallesol v3 — vista subterránea (tecla X): oculta la ciudad de superficie y deja ver, bajo un suelo translúcido, las calles y los edificios como fantasmas,
   las tuberías de agua, el alcantarillado, los cables de energía (con su estado: abastecido, con déficit o sin fuente), las acometidas de cada edificio,
   las plantas y bombas, los túneles viales y el metro (túneles, estaciones y trenes, que dibuja V3.Transporte en gSub).
   Se activa desde V3.Transporte._vistas; frame(j) se llama antes de cada dibujo (graficos.js) para mantener oculta la superficie. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, $ = (id) => document.getElementById(id);
  const COL = { ag: [0.1, 0.5, 1], al: [0.72, 0.38, 0.1], en: [1, 0.86, 0.05], vial: [1, 0.55, 0.15] };
  const PROF = { ag: 2.2, al: 4.2, en: 1.0 }, LAT = { ag: 3.2, al: -3.2, en: 0.2 }, RAD = { ag: 1.0, al: 1.5, en: 0.6 };
  const NOM = { ag: 'Agua', al: 'Alcantarillado', en: 'Energía' };
  const S = { on: false, capas: { ag: true, al: true, en: true, metro: true, vial: true, fant: true }, g: null, ocultos: new Set(), key: '', t: 0, stats: null, ter: null, bg: null };

  /* acumulador de geometría con color por vértice */
  class Acc { constructor() { this.p = []; this.c = []; this.i = []; this.n = 0; }
    /* tubo de N lados a lo largo de una polilínea de {x,y,z}; col = [r,g,b] o función(i) */
    tubo(pts, r, col, N = 6) { if (pts.length < 2) return; const k0 = this.n;
      pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const c = typeof col === 'function' ? col(i) : col;
        for (let k = 0; k < N; k++) { const an = k / N * Math.PI * 2, u = Math.cos(an) * r, v = Math.sin(an) * r; this.p.push(p.x - dz * u, p.y + v, p.z + dx * u); const sh = 0.72 + 0.28 * Math.sin(an + 0.9); this.c.push(c[0] * sh, c[1] * sh, c[2] * sh); this.n++; }
        if (i) for (let k = 0; k < N; k++) { const a0 = k0 + (i - 1) * N + k, a1 = k0 + (i - 1) * N + (k + 1) % N, b0 = a0 + N, b1 = a1 + N; this.i.push(a0, b0, a1, a1, b0, b1); } }); }
    cinta(pts, w, col) { if (pts.length < 2) return; const k0 = this.n; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const c = typeof col === 'function' ? col(i) : col;
        for (const o of [-w / 2, w / 2]) { this.p.push(p.x - dz * o, p.y, p.z + dx * o); this.c.push(c[0], c[1], c[2]); this.n++; } if (i) { const q = k0 + (i - 1) * 2; this.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }); }
    caja(x, y, z, sx, sy, sz, col) { const k = this.n, h = [sx / 2, sy / 2, sz / 2]; for (let a = 0; a < 8; a++) { this.p.push(x + (a & 1 ? h[0] : -h[0]), y + (a & 2 ? h[1] : -h[1]), z + (a & 4 ? h[2] : -h[2])); const s = 0.7 + 0.3 * (a & 2 ? 1 : 0); this.c.push(col[0] * s, col[1] * s, col[2] * s); this.n++; }
      for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) this.i.push(k + f[0], k + f[1], k + f[2], k + f[0], k + f[2], k + f[3]); }
    malla(mat, orden) { if (!this.n) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = orden || 0; return m; } }

  const matL = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: V3.PAL.c_303030 });
  const matB = (op, depth) => new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, depthWrite: false, depthTest: !!depth, side: T.DoubleSide, fog: false });
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const GRIS = [0.5, 0.52, 0.56], ROJO = [1, 0.2, 0.18];
  /* color de una red en una calle: base si está abastecida, hacia rojo con déficit, gris si no hay fuente alguna */
  function colRed(S0, k, comp) { const o = S0.CS && S0.CS.get(comp), b = COL[k]; if (!o) return mix(b, GRIS, 0.75); const r = o[k]; if (!(r.prod > 0) && !(S0.r && S0.r.compra && S0.r.compra[k] > 0)) return mix(b, GRIS, 0.75); if (r.dem > 0 && r.ratio < 0.999) return mix(b, ROJO, Math.min(1, 0.45 + (1 - r.ratio))); return b; }

  function rotulo(txt, ic, col, esc) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const g = cv.getContext('2d'); g.fillStyle = col; g.beginPath(); g.arc(128, 66, 54, 0, Math.PI * 2); g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.font = '58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(ic, 128, 70);
    g.fillStyle = 'rgba(14,20,28,.9)'; g.beginPath(); g.roundRect ? g.roundRect(14, 132, 228, 46, 14) : g.rect(14, 132, 228, 46); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.fillText(String(txt).slice(0, 18), 128, 156, 212);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false, transparent: true, sizeAttenuation: false })); sp.scale.set(esc || 0.085, (esc || 0.085) * 0.75, 1); sp.renderOrder = 30; return sp;
  }

  /* ---------- construcción de las redes (se rehace al cambiar calles, servicios o estado de las redes) ---------- */
  function firma(j) { const s = j.servicios, G = s._grafo(); let h = G.v * 131 + s.items.length * 17 + j.edificios.lotes.size; if (s.CS) for (const [k, o] of s.CS) h += k * 3 + Math.round(o.en.ratio * 100) + Math.round(o.ag.ratio * 100) * 7 + Math.round(o.al.ratio * 100) * 11 + (o.en.prod > 0) + (o.ag.prod > 0) * 2 + (o.al.prod > 0) * 3; return h + '|' + S.capas.fant; }
  function limpiar() { if (!S.g) return; for (const c of [...S.g.children]) { S.g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } }
  const gy = (j, p) => (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z));
  function construir(j) {
    limpiar(); const s = j.servicios, G = s._grafo(), C = j.calles, st = { km: { ag: 0, al: 0, en: 0 }, sin: 0, lotes: 0, plantas: { en: 0, ag: 0, al: 0 }, vial: 0, falla: { ag: 0, al: 0, en: 0 } };
    const red = new Acc(), fant = new Acc(), via = new Acc(), plan = new Acc();
    /* 1. redes bajo cada calle */
    for (const ch of G.chs) { const ix = G.ids.get(ch.id); if (!ix) continue; const comp = G.comp[ix[0]]; const base = ch.pts.filter((p) => !p.bridge && !p.tunel); if (base.length < 2) continue;
      /* calles fantasma de superficie */
      if (S.capas.fant) for (const sg of [-1, 1]) fant.cinta(ch.pts.map((p) => ({ x: p.x - p.tz * ch.tp.hw * sg, y: gy(j, p) + 0.25, z: p.z + p.tx * ch.tp.hw * sg })), 0.8, [0.6, 0.72, 0.85]);
      for (const k of ['ag', 'al', 'en']) { if (!S.capas[k]) continue; const c = colRed(s, k, comp), tr = ch.pts.map((p) => ({ x: p.x - p.tz * LAT[k], y: gy(j, p) - PROF[k] - (k === 'al' ? 0.5 : 0), z: p.z + p.tx * LAT[k], ok: !p.bridge && !p.tunel }));
        let seg = []; for (const q of tr) { if (q.ok) seg.push(q); else { if (seg.length > 1) red.tubo(seg, RAD[k], c); seg = []; } } if (seg.length > 1) red.tubo(seg, RAD[k], c); let L = 0; for (let i = 1; i < base.length; i++) L += Math.hypot(base[i].x - base[i - 1].x, base[i].z - base[i - 1].z); st.km[k] += L / 1000; if (c === ROJO || c[0] > 0.9 && c[1] < 0.5 && k !== 'al') st.falla[k] += L; }
      /* registros (pozos) cada ~40 m */
      if (S.capas.al) { let nx = 0; for (const p of base) { if (p.s == null || p.s < nx) continue; nx = p.s + 40; red.caja(p.x - p.tz * LAT.al, gy(j, p) - 3.2, p.z + p.tx * LAT.al, 2.2, 3.4, 2.2, mix(COL.al, [0.3, 0.3, 0.3], 0.35)); } } }
    /* 2. túneles viales */
    for (const ch of C.chains) { if (ch.cls === 'rail' || !ch.pts.some((p) => p.tunel)) continue; let seg = []; const fl = () => { if (seg.length > 1) { via.tubo(seg, ch.tp.hw * 0.62, [1, 0.55, 0.15], 8); via.cinta(seg.map((q) => ({ x: q.x, y: q.y - ch.tp.hw * 0.62 + 0.15, z: q.z })), ch.tp.hw * 1.5, [0.3, 0.3, 0.34]); st.vial += seg.length; } seg = []; };
      ch.pts.forEach((p) => { if (p.tunel) seg.push({ x: p.x, y: p.y, z: p.z }); else fl(); }); fl(); }
    /* 3. acometidas de cada edificio y su contorno fantasma */
    let n = 0; const lotes = [...j.edificios.lotes.values()]; const paso = Math.max(1, Math.ceil(lotes.length / 5000));
    for (const l of lotes) { if (!l.poly || l.poly.length < 3 || (l.estado !== 'listo' && l.estado !== 'obra' && l.estado !== 'abandonado')) continue; st.lotes++;
      const sv = l.srv || { luz: 1, agua: 1, alc: 1 }, mal = { en: sv.luz < 0.5, ag: sv.agua < 0.5, al: sv.alc < 0.5 }, peor = mal.en || mal.ag || mal.al; if (peor) st.sin++;
      const P = l.poly.map((q) => (Array.isArray(q) ? { x: q[0], z: q[1] } : { x: q.x, z: q.z })), h = gy(j, { x: l.cx, z: l.cz });
      if (S.capas.fant) { const y = h + 0.35, cc = peor ? ROJO : [0.62, 0.74, 0.86]; const lad = P.map((q) => ({ x: q.x, y, z: q.z })); lad.push(lad[0]); fant.cinta(lad, peor ? 1.1 : 0.7, cc); }
      if (n++ % paso) continue; s._compDe(l.cx, l.cz, l); const e = l._cn && l._cn.e; if (!e || G.pt[e.n] == null) continue; const q = G.pt[e.n], dx = q.x - l.cx, dz = q.z - l.cz, L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
      for (const k of ['ag', 'al', 'en']) { if (!S.capas[k]) continue; const o = k === 'ag' ? 0.9 : k === 'al' ? -0.9 : 0, c = mal[k] ? ROJO : COL[k], y1 = h - PROF[k] * 0.6;
        red.tubo([{ x: l.cx + px * o, y: y1, z: l.cz + pz * o }, { x: q.x - q.tz * LAT[k] * 0.6 + px * o * 0.2, y: gy(j, q) - PROF[k] - (k === 'al' ? 0.5 : 0), z: q.z + q.tx * LAT[k] * 0.6 + pz * o * 0.2 }], k === 'al' ? 0.4 : 0.22, c, 4); red.caja(l.cx + px * o, y1, l.cz + pz * o, 1.1, 1.1, 1.1, c); } }
    /* 4. plantas y bombas con su rótulo */
    const rot = [];
    for (const it of s.items) { const d = it.def; const k = d.cat === 'en' ? 'en' : (d.cat === 'ag' && d.al ? 'al' : d.cat === 'ag' ? 'ag' : null); if (!k) continue; if (!S.capas[k]) continue; st.plantas[k]++;
      const y = gy(j, it) - PROF[k] - (k === 'al' ? 0.5 : 0), c = COL[k]; plan.caja(it.x, y, it.z, Math.min(d.w || 14, 24), 3.4, Math.min(d.d || 14, 24), c); plan.caja(it.x, gy(j, it) + 4, it.z, 3, 8, 3, c);
      if (it._ne === undefined) it._ne = s._nodoDe(it.x, it.z); const e = it._ne, q = e && G.pt[e.n]; if (q) red.tubo([{ x: it.x, y, z: it.z }, { x: q.x - q.tz * LAT[k], y: gy(j, q) - PROF[k] - (k === 'al' ? 0.5 : 0), z: q.z + q.tx * LAT[k] }], RAD[k] * 1.6, c, 6);
      const sp = rotulo(d.n, d.ic || '⚙', k === 'en' ? '#b8921a' : k === 'ag' ? '#2a78c8' : '#7a5326'); sp.position.set(it.x, gy(j, it) + 14, it.z); rot.push(sp); }
    /* 5. metro: rótulos de estaciones bajo tierra */
    if (S.capas.metro) for (const q of j.transporte.todas()) { if (q.tipo !== 'metro') continue; const l = j.transporte.lineas.find((o) => o.paradas.includes(q)) || { c: 0x8a98a8 }; { if (q.sup) continue; const sp = rotulo(q.nombre || 'Estación', '🚇', '#' + (l.c >>> 0).toString(16).padStart(6, '0').slice(-6), 0.075); sp.position.set(q.x, gy(j, q) + 12, q.z); rot.push(sp); } }
    const add = (a, m, o) => { const me = a.malla(m, o); if (me) S.g.add(me); return me; };
    add(fant, matB(0.75, false), 2); add(via, new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false }), 4); add(red, matL(), 5); add(plan, matL(), 6); rot.forEach((r) => S.g.add(r));
    S.stats = st; S.key = firma(j); panel(j);
  }

  /* ---------- panel de capas y leyenda ---------- */
  function panel(j) {
    let p = $('panelSubte'); if (!p) { p = document.createElement('div'); p.id = 'panelSubte'; $('hud').appendChild(p); p.addEventListener('pointerdown', (e) => e.stopPropagation()); p.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { const k = b.dataset.k; S.capas[k] = !S.capas[k]; S.key = ''; if (k === 'metro') j.transporte.gSub.visible = S.capas.metro; } if (e.target.closest('.sx')) j.transporte.setVista('subte'); }); }
    const st = S.stats || { km: {}, plantas: {}, falla: {} }, f = (v) => (v >= 10 ? Math.round(v) : v.toFixed(1)), linea = (k, ic, txt, det) => `<button class="sc ${S.capas[k] ? 'on' : ''}" data-k="${k}"><i style="background:${k === 'metro' ? '#9aa4ae' : k === 'vial' ? '#ff8c26' : k === 'fant' ? '#8ba5c0' : 'rgb(' + COL[k].map((v) => Math.round(v * 255)).join(',') + ')'}"></i><b>${ic} ${txt}</b><small>${det}</small></button>`;
    p.innerHTML = '<h4><span>🕳️ Bajo tierra</span><button class="sx" title="Volver a la superficie (X)">Salir</button></h4>' +
      linea('en', '⚡', 'Cables de energía', f(st.km.en || 0) + ' km · ' + (st.plantas.en || 0) + ' plantas') + linea('ag', '💧', 'Tuberías de agua', f(st.km.ag || 0) + ' km · ' + (st.plantas.ag || 0) + ' bombas/torres') + linea('al', '🚰', 'Alcantarillado', f(st.km.al || 0) + ' km · ' + (st.plantas.al || 0) + ' depuradoras') +
      linea('metro', '🚇', 'Metro', j.transporte.lineas.filter((l) => l.tipo === 'metro').length + ' líneas') + linea('vial', '🚗', 'Túneles viales', st.vial ? 'sí' : 'ninguno') + linea('fant', '🏠', 'Calles y edificios (fantasma)', (st.lotes || 0) + ' edificios') +
      `<small class="sl">Gris = sin fuente · rojo = con déficit${st.sin ? ' · <b>' + st.sin + ' edificios sin servicio</b> (contorno rojo)' : ''}</small>`; p.style.display = S.on ? '' : 'none';
  }

  /* ---------- activar / desactivar ---------- */
  function permitido(j, c) { return c.isLight || c === j.mundo.mesh || c === j.mundo.water || c === j.mundo.skirt || c === S.g || c === j.transporte.gSub || c.userData.gente || (j.sun && c === j.sun.target); }
  function entrar(j) {
    S.on = true; if (!S.g) { S.g = new T.Group(); S.g.renderOrder = 5; j.scene.add(S.g); } S.g.visible = true; S.key = ''; const m = j.mundo.mesh;
    S.ter = { mat: m.material }; m.material = S.matSuelo || (S.matSuelo = new T.MeshLambertMaterial({ color: V3.PAL.c_2a2018, transparent: true, opacity: 0.2, depthWrite: false })); m.castShadow = false;
    S.bg = { bg: j.scene.background.clone(), fog: j.scene.fog }; j.transporte.gSub.visible = S.capas.metro; if (j.vista) { j.vista = null; } const sh = j.sun && j.sun.castShadow; S.sombra = sh; if (j.sun) j.sun.castShadow = false;
  }
  function salir(j) {
    S.on = false; for (const c of S.ocultos) c.visible = true; S.ocultos.clear(); if (S.g) { S.g.visible = false; limpiar(); } if (S.ter && j.mundo.mesh) { j.mundo.mesh.material = S.ter.mat; j.mundo.mesh.castShadow = false; } S.ter = null; if (j.sun) j.sun.castShadow = !!S.sombra; S.bg = null;
    const p = $('panelSubte'); if (p) p.style.display = 'none';
  }
  /* se llama antes de cada dibujo: mantiene oculta la superficie y el fondo oscuro de tierra */
  function frame(j) {
    const act = !!j.transporte && j.transporte.vistaActual() === 'subte'; /* sin !! daba undefined al arrancar y salir() apagaba las sombras del sol */ if (act !== S.on) { if (act) entrar(j); else salir(j); }
    if (!S.on) return;
    for (const c of j.scene.children) { if (c.visible && !permitido(j, c)) { c.visible = false; S.ocultos.add(c); } }
    j.transporte.gSub.visible = S.capas.metro; if (j.transporte.g) j.transporte.g.visible = false;
    j.scene.background.setHex(V3.PAL.c_1b1712); if (j.scene.fog) { j.scene.fog.near = 1e6; j.scene.fog.far = 2e6; }
    const now = performance.now(); if (now - S.t > 900 || !S.key) { S.t = now; if (!S.g.children.length || S.key !== firma(j)) construir(j); }
  }
  V3.Subsuelo = { frame, S, activa: () => S.on };
})();
