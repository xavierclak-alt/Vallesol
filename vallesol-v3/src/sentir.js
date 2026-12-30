/* Vallesol v3 — «game feel» de edificios y parques: rebote al terminar la obra, polvo, derrumbe al demoler, destello al subir de nivel,
   monedas Ⓥ, humo y vapor en casas/azoteas, banderas, letreros abierto/cerrado, luces de portal y TV, camiones de reparto, incendios con llamas,
   estaciones (hojas, luces de diciembre), chispas de obra, torres con baliza y helicóptero, sonido de barrio y vida en los parques
   (gente que camina, aves, mariposas, luciérnagas, chorros de fuentes). Todo se calcula solo cerca de la cámara y con pocos objetos (tablet). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, R = Math.random, cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const S = (V3.Sentir = { J: null, t: 0, P: [], reb: [], ghosts: [], rings: [], mej: [], lv: new Map(), sv: new Map(), apr: [], reg: [], near: [], tor: [], camiones: [], heli: null, walkers: [], aves: [], pk: [], nShown: 0, nNext: 0, dinero: null, sonT: 0, on: true });
  const col = (h) => new T.Color(h);

  const m4 = new T.Matrix4(), vP = new T.Vector3(), vS = new T.Vector3();

  /* ---------- partículas (particulas.js): humo, polvo, fuego, chispas y hojas ---------- */
  function emit(o) { if (S.P.length > 1500) return; o.L = o.l; o.c = o.c instanceof T.Color ? o.c : col(o.c || 0xffffff); o.gi = R() * 6.283; o.w = (R() - 0.5) * 0.7; o.k = (R() * 8) | 0; o.m = o.fuego ? 1 : o.add ? 2 : o.r0 === o.r1 ? 3 : 0; S.P.push(o); }
  function particulas(J, dt) {
    if (!S.pt || S.pt.m.parent !== J.scene) S.pt = new V3.Particulas(J.scene, 1500); const q = S.pt; q.empieza();
    for (let i = S.P.length - 1; i >= 0; i--) {
      const p = S.P[i]; p.l -= dt; if (p.l <= 0) { S.P[i] = S.P[S.P.length - 1]; S.P.pop(); continue; }
      p.vy -= (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vz *= d; if (p.g === 0) p.vy *= d; }
      const k = 1 - p.l / p.L, r = p.r0 + (p.r1 - p.r0) * k, c = p.c; p.gi += p.w * dt * (p.m === 3 ? 6 : 1);
      if (p.m === 0) q.pon(p.x, p.y, p.z, r * 3, c.r, c.g, c.b, (p.op || 0.5) * Math.min(1, k * 7) * (1 - k), 0, p.gi, p.k);
      else if (p.m === 1) q.pon(p.x, p.y, p.z, r * 3, 1.15 - 0.75 * k, 0, 0, 0.95 * Math.min(1, k * 8) * (1 - k * k), 1, p.gi, p.k);
      else if (p.m === 2) q.pon(p.x, p.y, p.z, r * 4, c.r, c.g, c.b, 1 - k * k, 2);
      else q.pon(p.x, p.y, p.z, r * 3, c.r, c.g, c.b, Math.min(1, p.l * 2), 3, p.gi);
    }
    q.acaba(J.cam.position);
  }
  const humo = (x, y, z, c, r, v, op) => emit({ x, y, z, vx: 1.2 + R() * 0.8, vy: (v || 1.6) + R() * 0.6, vz: 0.5 * (R() - 0.5), l: 4.5 + R() * 3, r0: r || 0.5, r1: (r || 0.5) * 4.5, c: c || 0xdadada, drag: 0.1, g: 0, op });
  const polvo = (x, y, z, n, f) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, v = (f || 1) * (1.5 + R() * 3); emit({ x, y, z, vx: Math.cos(a) * v, vy: 0.6 + R() * 1.6, vz: Math.sin(a) * v, l: 1.2 + R() * 1.4, r0: 0.8, r1: 3.4 + R() * 2, c: 0xcdbfa8, drag: 1.6, g: 0, op: 0.55 }); } };
  const chispa = (x, y, z, n, c) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, v = 2 + R() * 4; emit({ x, y, z, vx: Math.cos(a) * v, vy: 2 + R() * 4, vz: Math.sin(a) * v, l: 0.35 + R() * 0.3, r0: 0.18, r1: 0.05, c: c || 0xffd060, g: 14, add: true }); } };

  /* ---------- iconos flotantes (sprites con textura de canvas) ---------- */
  const TEX = {};
  function tex(txt, bg, fg, w) {
    const k = txt + bg + fg; if (TEX[k]) return TEX[k]; const c = document.createElement('canvas'); c.width = w || 64; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = bg; const r = 14; g.beginPath(); g.moveTo(r, 4); g.arcTo(c.width - 4, 4, c.width - 4, 60, r); g.arcTo(c.width - 4, 60, 4, 60, r); g.arcTo(4, 60, 4, 4, r); g.arcTo(4, 4, c.width - 4, 4, r); g.fill();
    g.fillStyle = fg; g.font = 'bold ' + (txt.length > 3 ? 20 : 34) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, c.width / 2, 34); const t = new T.CanvasTexture(c); TEX[k] = t; return t;
  }
  function glowTex() { if (TEX.glow) return TEX.glow; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (TEX.glow = new T.CanvasTexture(c)); }
  const sprite = (J, t, w, h, o) => { const m = new T.SpriteMaterial(Object.assign({ map: t, transparent: true, depthWrite: false, fog: false }, o || {})), s = new T.Sprite(m); s.scale.set(w, h, 1); s.frustumCulled = false; J.scene.add(s); return s; };
  const kill = (s) => { if (s.parent) s.parent.remove(s); if (s.material) s.material.dispose(); };
  S.flot = [];
  const flotar = (J, x, y, z, txt, bg, fg, w, h, vida, v) => { if (S.flot.length > 40) return; const s = sprite(J, tex(txt, bg, fg), w, h); s.position.set(x, y, z); S.flot.push({ s, t: 0, L: vida || 2, v: v == null ? 4 : v, y }); };

  function cam(J) { return J.cam ? J.cam.position : J.camTarget; }
  const dist2 = (J, x, z) => { const c = J.camTarget; return (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z); };
  const centro = (l) => { if (l._cc) return l._cc; let x = 0, z = 0; for (const q of l.poly) { x += q[0]; z += q[1]; } return (l._cc = [x / l.poly.length, z / l.poly.length]); };
  const techo = (l) => (l.y0 || 0) + ((l.info && l.info.h) || 6);
  const zonaDe = (l) => (l.zona != null ? l.zona : l.info && l.info.zona), densDe = (l) => (l.dens != null ? l.dens : (l.info && l.info.dens) || 1);
  const sfx = (J, n, x, z) => { try { if (V3.Audio && V3.Audio.ctx && dist2(J, x, z) < 500 * 500) V3.Audio.sfx(n); } catch (e) {} };

  /* ---------- ganchos de edificios.js y sim.js ---------- */
  /* una mejora de nivel: se recuerda dónde, para que el edificio que reemplaza al viejo llegue con destello */
  S.mejora = (l) => { S.mej.push({ x: l.cx, z: l.cz, t: S.t }); if (S.mej.length > 40) S.mej.shift(); };
  /* al terminar la obra: polvo, sonido y, si fue una mejora, destello ▲ (sin deformar el edificio) */
  S.rebote = (J, l, o) => {
    if (!S.on || !l.E || S.reb.length > 10 || dist2(J, l.cx, l.cz) > 520 * 520) return false;
    const c = centro(l), y0 = o.y0 != null ? o.y0 : l.y0, ix = S.mej.findIndex((q) => S.t - q.t < 400 && Math.hypot(q.x - l.cx, q.z - l.cz) < 40), lev = ix >= 0; if (lev) S.mej.splice(ix, 1);
    const h = (l.info && l.info.h) || 6;
    polvo(c[0], y0 + 0.5, c[1], Math.min(26, 8 + Math.round(h / 3)), 1 + Math.min(1.5, Math.sqrt(l.area || 400) / 25));
    sfx(J, lev ? 'listo' : 'servicio', c[0], c[1]);
    if (lev) { flotar(J, c[0], techo(l) + 6, c[1], '▲', '#ffd34d', '#5a3b00', 7, 7, 2.6, 5); for (let i = 0; i < 18; i++) { const a = R() * 6.283; emit({ x: c[0], y: techo(l) * 0.5, z: c[1], vx: Math.cos(a) * 4, vy: 3 + R() * 5, vz: Math.sin(a) * 4, l: 1.1, r0: 0.5, r1: 0.1, c: 0xffd34d, add: true, g: 3 }); } S.rings.push({ x: c[0], y: y0 + 0.4, z: c[1], r: 8, t: 0 }); }
    return false; /* el edificio no se deforma: la obra ya tiene sus fases y andamios */
  };
  /* demolición: una copia del edificio tiembla, se hunde por pisos y suelta una nube de escombros */
  S.derrumbe = (J, l, MATS) => {
    if (!S.on || !l.E || l.estado === 'obra' || S.ghosts.length > 6 || dist2(J, l.cx, l.cz) > 450 * 450) return;
    const g = new T.Group(), c = centro(l), y0 = l.y0 || 0; let n = 0;
    try { for (const [k, mb] of Object.entries(l.E.mbs)) { if (!mb || mb.empty) continue; const me = new T.Mesh(mb.geometry ? mb.geometry() : V3.geoDeCompacto(mb), MATS(k)); me.castShadow = me.receiveShadow = true; g.add(me); n++; } } catch (e) { for (const m of g.children) m.geometry.dispose(); return; }
    if (!n) return; J.scene.add(g); S.ghosts.push({ g, t: 0, y0, c, h: (l.info && l.info.h) || 8, polvoT: 0, J, poly: l.poly });
    sfx(J, 'demoler', c[0], c[1]);
  };
  /* tocar un edificio: anillo que se abre, polvito y «tic» */
  S.tocar = (J, l) => { if (!S.on || !l.poly) return false; S.rings.push({ poly: l.poly, y: (l.y0 || 0) + 0.6, t: 0 }); const c = centro(l); polvo(c[0], (l.y0 || 0) + 0.5, c[1], 5, 0.6); sfx(J, 'clic', c[0], c[1]); if (l.fuego) flotar(J, c[0], techo(l) + 4, c[1], '🔥', '#7a1a10', '#fff', 6, 6, 1.5, 3); return false; };

  function actReb(J, dt) {
    for (let i = S.reb.length - 1; i >= 0; i--) {
      const r = S.reb[i]; r.t += dt; const k = r.t / 0.8, o = r.o;
      if (k >= 1 || !o.group.parent) { if (o.group.parent) o.group.parent.remove(o.group); for (const me of o.meshes) me.geometry.dispose(); S.reb.splice(i, 1); continue; }
      const sy = 1 + 0.07 * Math.sin(k * Math.PI * 3.2) * Math.exp(-k * 3.2); for (const me of o.meshes) { me.scale.y = sy; me.position.y = r.y0 * (1 - sy); }
    }
  }
  function actGhost(J, dt) {
    for (let i = S.ghosts.length - 1; i >= 0; i--) {
      const q = S.ghosts[i]; q.t += dt; const k = q.t, c = q.c;
      if (k > 1.3) { J.scene.remove(q.g); for (const me of q.g.children) me.geometry.dispose(); S.ghosts.splice(i, 1); continue; }
      const s = k < 0.3 ? 1 : Math.max(0.03, 1 - ss(0.3, 1.25, k) * 0.97); q.g.position.x = k < 0.35 ? Math.sin(k * 90) * 0.35 : 0; q.g.position.z = k < 0.35 ? Math.cos(k * 77) * 0.25 : 0;
      for (const me of q.g.children) { me.scale.y = s; me.position.y = q.y0 * (1 - s); }
      if (k > 0.25 && (q.polvoT -= dt) < 0) { q.polvoT = 0.07; const p = q.poly[(R() * q.poly.length) | 0]; polvo(p[0], q.y0 + 1, p[1], 2, 1); chispa(c[0], q.y0 + q.h * s * 0.5, c[1], 0, 0); emit({ x: p[0], y: q.y0 + q.h * s, z: p[1], vx: 0, vy: 1, vz: 0, l: 1.5, r0: 1, r1: 5, c: 0xb8aa94, g: 0, drag: 0.8 }); }
    }
  }
  const aro = new Map();
  function actRings(J, dt) {
    for (let i = S.rings.length - 1; i >= 0; i--) {
      const r = S.rings[i]; r.t += dt; const k = r.t / 0.8;
      if (k >= 1) { if (r.m) { J.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); } S.rings.splice(i, 1); continue; }
      if (!r.m) { const pts = []; if (r.poly) { for (const q of r.poly) pts.push(new T.Vector3(q[0], r.y, q[1])); } else for (let a = 0; a < 40; a++) pts.push(new T.Vector3(Math.cos(a / 40 * 6.283), 0, Math.sin(a / 40 * 6.283)));
        pts.push(pts[0].clone()); r.m = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: r.poly ? 0xffffff : 0xffd34d, transparent: true, depthTest: false, fog: false })); r.m.frustumCulled = false; r.m.renderOrder = 9; if (!r.poly) { r.m.position.set(r.x, r.y, r.z); } J.scene.add(r.m); }
      r.m.material.opacity = 1 - k; if (!r.poly) r.m.scale.setScalar(2 + r.r * k * 3);
    }
  }
  function actFlot(J, dt) { for (let i = S.flot.length - 1; i >= 0; i--) { const f = S.flot[i]; f.t += dt; if (f.t > f.L) { kill(f.s); S.flot.splice(i, 1); continue; } f.s.position.y = f.y + f.v * f.t * (1 - f.t / f.L * 0.4); f.s.material.opacity = 1 - ss(0.6, 1, f.t / f.L); } }

  /* ---------- ventanas que se encienden por tandas ---------- */
  const setN0 = V3.setNight;
  V3.setNight = function (n) {
    const J = S.J; if (!J || !S.on) { S.nShown = n; return setN0.call(this, n); }
    const t = performance.now() / 1000;
    if (Math.abs(n - S.nShown) < 0.03) S.nShown = n; else if (t > S.nNext) { S.nNext = t + 0.5 + R() * 1.1; S.nShown = n > S.nShown ? Math.min(n, S.nShown + 0.07 + R() * 0.1) : Math.max(n, S.nShown - 0.12 - R() * 0.1); }
    return setN0.call(this, cl(S.nShown + (n > 0.15 && n < 0.9 && R() < 0.05 ? -0.1 : 0), 0, 1));
  };

  /* ---------- edificios cercanos: banderas, letreros, luces de portal, camiones, humo, torres ---------- */
  function escanear(J) {
    S.near = []; S.tor = []; const c = J.camTarget, cam2 = (J.camDist || 400), R2 = Math.max(220, Math.min(420, cam2 * 0.9)) ** 2;
    for (const l of J.edificios.lotes.values()) {
      if (!l.info) continue; const dx = l.cx - c.x, dz = l.cz - c.z, d = dx * dx + dz * dz;
      if (l.info.h > 45 && d < 900 * 900 && l.estado === 'listo') S.tor.push(l);
      if (d < R2 && S.near.length < 140) S.near.push(l);
    }
    S.tor.sort((a, b) => b.info.h - a.info.h); S.tor.length = Math.min(S.tor.length, 14);
    /* limpiar lo que ya no está cerca */
    const ids = new Set(S.near.map((l) => l.id)); for (const [id, v] of S.lv) if (!ids.has(id) || !J.edificios.lotes.has(id)) { J.scene.remove(v.g); v.g.traverse((o) => { if (o.material) o.material.dispose(); if (o.geometry) o.geometry.dispose(); }); S.lv.delete(id); }
    let nf = 0; for (const v of S.lv.values()) if (v.flag) nf++;
    for (const l of S.near) {
      if (S.lv.has(l.id) || l.estado !== 'listo' || S.lv.size > 70) continue; const z = zonaDe(l), d = densDe(l), puerta = l.E && l.E.puertas && l.E.puertas.find((p) => !p.garaje) || null, c0 = centro(l), g = new T.Group(), v = { g, l, puerta, tareas: [] };
      /* bandera en el techo de edificios comerciales/civiles altos */
      if ((z === 2 && l.info.h > 16 && l.id % 3 === 0 || l.especial) && nf < 14) { v.flag = true; nf++; const mast = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 8, 5), V3.mat.plain); mast.position.set(c0[0], techo(l) + 4, c0[1]); const cols = [0xc8372d, 0x3a6fc0, 0xf0c030, 0x2f9e5a, 0xffffff], bm = new T.Mesh(new T.PlaneGeometry(3.2, 1.9, 8, 1), new T.MeshBasicMaterial({ color: cols[l.id % cols.length], side: T.DoubleSide })); bm.position.set(c0[0] + 1.6, techo(l) + 7, c0[1]); g.add(mast, bm);
        const p1 = bm.geometry.attributes.position, base = Float32Array.from(p1.array), ph = l.id; v.tareas.push((t) => { for (let i = 0; i < p1.count; i++) { const x = base[i * 3], k = (x + 1.6) / 3.2; p1.array[i * 3 + 2] = Math.sin(x * 2.2 - t * 5 + ph) * 0.4 * k; } p1.needsUpdate = true; }); }
      /* letrero abierto/cerrado, junto a la puerta de las tiendas */
      if (z === 2 && puerta && l.info.h < 40) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex('ABIERTO', '#1f7a3a', '#fff', 128), transparent: true, depthWrite: false, fog: false })); s.scale.set(1.9, 0.95, 1); s.position.set(puerta.x + puerta.nx * 0.7, (l.y0 || 0) + 2.5, puerta.z + puerta.nz * 0.7); g.add(s); v.sign = s; }
      /* luz de portal y TV de noche en las casas */
      if ((z === 1 && d === 1) && puerta) { const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: 0xffc070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); gl.scale.set(3, 3, 1); gl.position.set(puerta.x + puerta.nx * 0.5, (l.y0 || 0) + 2.4, puerta.z + puerta.nz * 0.5); g.add(gl); v.luz = gl; if (l.id % 3 === 0) { const tv = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: 0x70a8ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); tv.scale.set(2.2, 2.2, 1); tv.position.set(puerta.x + puerta.nx * 0.5 - puerta.nz * 2.2, (l.y0 || 0) + 1.6, puerta.z + puerta.nz * 0.5 + puerta.nx * 2.2); g.add(tv); v.tv = tv; } }
      J.scene.add(g); S.lv.set(l.id, v);
    }
  }

  function ambiente(J, dt) {
    const t = S.t, hora = J.hora, noche = (V3.nightK || 0) > 0.5, Cal = V3.Cal, ve = Cal.veg || { otono: 0, flor: 0, desnudo: 0 }, frio = V3.Inv.nieve > 0.05 || V3.Inv.base(J) < 9, abierto = hora >= 7 && hora < 21;
    for (const v of S.lv.values()) {
      for (const f of v.tareas) f(t); const l = v.l;
      if (v.sign && v.sign._ab !== abierto) { v.sign._ab = abierto; v.sign.material.map = abierto ? tex('ABIERTO', '#1f7a3a', '#fff', 128) : tex('CERRADO', '#9a2a22', '#fff', 128); v.sign.material.needsUpdate = true; }
      if (v.luz) { v.luz.visible = noche; if (noche) v.luz.material.opacity = 0.75 + 0.15 * Math.sin(t * 2 + l.id); }
      if (v.tv) { v.tv.visible = noche && hora < 23.5; if (v.tv.visible) { v.tv.material.opacity = 0.45 + 0.5 * Math.abs(Math.sin(t * 7 + l.id * 3) * Math.sin(t * 1.3 + l.id)); } }
    }
    /* humo de chimeneas de casas (frío o mañana/tarde) y vapor en azoteas */
    for (const l of S.near) {
      if (l.estado !== 'listo' || !l.info) continue; const z = zonaDe(l), d = densDe(l), c = centro(l);
      if (z === 1 && d === 1 && l.id % 3 === 1 && (frio || hora < 9 || hora > 18) && R() < dt * 1.7) humo(c[0] + 1.2, techo(l) + 0.5, c[1] - 1, 0xe2e2e2, 0.35, 1.4, 0.4);
      else if ((z === 3 && l.id % 2 === 0 || z === 2 && l.info.h > 14 && l.id % 4 === 0) && R() < dt * 1.4) humo(c[0] - 1, techo(l) + 1, c[1] + 1, 0xf4f4f4, 0.5, 2.2, 0.4);
      else if (z === 3 && l.id % 5 === 0 && abierto && R() < dt * 0.15) { chispa(c[0], (l.y0 || 0) + 3, c[1], 3, 0xffa040); }
    }
    /* obras: chispas de soldadura y polvo */
    for (const l of S.near) if (l.estado === 'obra' && l.info) { const ph = V3.Obras ? V3.Obras.fase(l) : ''; const c = centro(l); if (R() < dt * 2) { if (/Estruct|Muros/.test(ph)) chispa(c[0] + (R() - 0.5) * 8, (l.y0 || 0) + 2 + R() * l.info.h * (l.progreso || 0.5), c[1] + (R() - 0.5) * 8, 4, 0xffe080); else polvo(c[0] + (R() - 0.5) * 10, (l.y0 || 0) + 0.4, c[1] + (R() - 0.5) * 10, 1, 0.5); } }
    /* incendios: llamas, humo negro */
    if (J.vida && J.vida.fuegos) for (const l of J.vida.fuegos) { if (!l.fuego || dist2(J, l.cx, l.cz) > 1500 * 1500) continue; const c = centro(l), h = (l.info && l.info.h) || 8;
      for (let i = 0; i < 2; i++) if (R() < dt * 26) { const te = R() < 0.6; emit({ x: c[0] + (R() - 0.5) * 11, y: te ? techo(l) + R() : (l.y0 || 0) + R() * h, z: c[1] + (R() - 0.5) * 11, vx: 0.5, vy: 2.5 + R() * 3.5, vz: 0, l: 0.7 + R() * 0.6, r0: 0.9 + R() * 0.8, r1: 1.8 + R() * 1.2, c: 0xffffff, fuego: true, g: -2 }); }
      if (R() < dt * 5) emit({ x: c[0] + (R() - 0.5) * 8, y: techo(l), z: c[1] + (R() - 0.5) * 8, vx: 1 + R() * 2, vy: 5 + R() * 5, vz: R() - 0.5, l: 1.6 + R(), r0: 0.12, r1: 0.05, c: 0xffa040, add: true, g: 1 }); /* pavesas */
      if (R() < dt * 11) humo(c[0] + (R() - 0.5) * 7, techo(l) + 1.5, c[1] + (R() - 0.5) * 7, 0x35302d, 1.6, 4, 0.62);
      if (R() < dt * 3) emit({ x: c[0] + (R() - 0.5) * 6, y: techo(l) + 1, z: c[1] + (R() - 0.5) * 6, vx: 0, vy: 0.5, vz: 0, l: 0.9 + R() * 0.5, r0: 6, r1: 9, c: noche ? 0x7a2c08 : 0x3a1604, add: true, g: 0 }); /* resplandor */
      if (l.fuego.llego && R() < dt * 5) humo(c[0] + (R() - 0.5) * 7, techo(l), c[1] + (R() - 0.5) * 7, 0xd8d8d8, 1.4, 2.6, 0.5); /* vapor del agua */ }
    /* estaciones: hojas en otoño, pétalos en primavera donde hay árboles en flor; luces de fiesta en los aleros y fuegos artificiales */
    const ct = J.camTarget, cae = ve.otono > 0.35 && ve.desnudo < 0.9 ? 14 * ve.otono : ve.flor > 0.4 && J.reg && J.reg.estilo === 'japon' ? 12 * ve.flor : 0;
    if (cae && J.camDist < 500 && V3.Inv.nieve < 0.05 && R() < dt * cae) { const a = R() * 6.283, r = R() * Math.min(180, J.camDist * 0.5), y0 = J.mundo ? J.mundo.heightAt(ct.x, ct.z) : 0; emit({ x: ct.x + Math.cos(a) * r, y: y0 + 9 + R() * 12, z: ct.z + Math.sin(a) * r, vx: 2, vy: -1.2, vz: R() - 0.5, l: 9, r0: 0.18, r1: 0.18, c: (ve.otono > 0.35 ? [0xd2842a, 0xb8501e, 0xe0b030] : [0xf6c9d6, 0xf2bccb, 0xffe3ea])[(R() * 3) | 0], g: 0.15, drag: 0.1 }); }
    if (noche && S.near.length && Cal.luces(J)) for (let i = 0; i < 6; i++) { const l = S.near[(R() * S.near.length) | 0]; if (l.estado !== 'listo' || densDe(l) > 2 || !l.poly) continue; const p = l.poly[(R() * l.poly.length) | 0]; if (dist2(J, p[0], p[1]) < 200 * 200) emit({ x: p[0], y: (l.y0 || 0) + Math.min(l.info.h, 3.6), z: p[1], vx: 0, vy: 0, vz: 0, l: 1.2 + R(), r0: 0.28, r1: 0.28, c: [0xff3030, 0x30ff60, 0xffd040, 0x4090ff][(R() * 4) | 0], add: true, g: 0 }); }
    if (noche && J.camDist < 2200 && Cal.fuegos(J) && (S.fuT = (S.fuT || 0) - dt) < 0) { S.fuT = 0.3 + R() * 0.8; /* delante de la cámara, por encima de los tejados */
      const cp = J.cam.position, dl = Math.hypot(ct.x - cp.x, ct.z - cp.z) || 1, ux = (ct.x - cp.x) / dl, uz = (ct.z - cp.z) / dl, D = Math.min(900, J.camDist), av = D * (R() * 0.55 - 0.1), la = D * (R() - 0.5) * 0.75, x = ct.x + ux * av - uz * la, z = ct.z + uz * av + ux * la, k = cl(D / 330, 0.6, 2.4), y = (J.mundo ? J.mundo.heightAt(x, z) : 0) + 38 + 14 * k + R() * 16 * k;
      const c = [0xff4040, 0xffb52a, 0x40e070, 0x4aa0ff, 0xe060ff, 0xffe9c0][(R() * 6) | 0], c2 = R() < 0.4 ? 0xffffff : c, v = (27 + R() * 13) * k; for (let i = 0; i < 90; i++) { const u = R() * 2 - 1, b = R() * 6.283, q = Math.sqrt(1 - u * u), w = v * (i % 3 ? 1 : 0.55) * (0.92 + R() * 0.12); emit({ x, y, z, vx: Math.cos(b) * q * w, vy: u * w + 2, vz: Math.sin(b) * q * w, l: 1.1 + R() * 0.8, r0: 0.8 * k, r1: 0.15, c: i % 3 ? c : c2, add: true, g: 5, drag: 0.9 }); } }
  }


  /* ---------- puertas animadas: la hoja aparece sobre la puerta fija y se abre cuando alguien se acerca ---------- */
  const matPuerta = {}; const mp = (c, vid) => matPuerta[c + vid] || (matPuerta[c + vid] = new T.MeshLambertMaterial({ color: c, transparent: !!vid, opacity: vid ? 0.55 : 1 }));
  function crearPuertas(J, lista, g) {
    const out = []; if (!lista) return out;
    for (const d of lista.slice(0, 4)) {
      if (!d.h || d.y == null) continue; const th = Math.atan2(-d.nx * 0 - d.nz * 0, 1), tx = d.nz, tz = -d.nx, rot = Math.atan2(-tz, tx), w = d.w, h = d.h, y = d.y, base = new T.Group();
      base.position.set(d.x + d.nx * 0.09, y, d.z + d.nz * 0.09); base.rotation.y = rot; void th;
      let tipo, hoja = [];
      if (d.garaje) { tipo = 'garaje'; const m = new T.Mesh(new T.BoxGeometry(w, h, 0.05), mp(0xb8bcc0)); m.position.set(0, h / 2, 0); base.add(m); hoja.push(m);
        const ls = new T.Mesh(new T.BoxGeometry(w, 0.04, 0.06), mp(0x7a7e82)); for (let i = 1; i < 6; i++) { const q = ls.clone(); q.position.set(0, h * i / 6, 0); m.add(q); q.position.y = h * i / 6 - h / 2; } }
      else if (d.vidrio) { tipo = 'vidrio'; for (const sd of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(w / 2 - 0.04, h - 0.1, 0.04), mp(0x8fc4e0, true)); m.position.set(sd * w / 4, h / 2, 0); m.userData.x0 = sd * w / 4; base.add(m); hoja.push(m); } }
      else { tipo = 'giro'; const piv = new T.Group(); piv.position.set(-w / 2, 0, 0); const m = new T.Mesh(new T.BoxGeometry(w - 0.06, h - 0.05, 0.05), mp(d.col && d.col.getHex ? d.col.getHex() : 0x6a4a34)); m.position.set(w / 2, h / 2, 0); piv.add(m); base.add(piv); hoja.push(piv); }
      g.add(base); out.push({ d, tipo, hoja, base, a: 0, obj: 0, w, h, esp: R() * 20 });
    }
    return out;
  }
  function animarPuertas(lista, mira, peds, cars, dt) {
    for (const q of lista) {
        if (mira) { const r2 = q.tipo === 'garaje' ? 49 : 9; let hay = false; if (q.tipo === 'garaje') { for (const c of cars) { const dx = c.x - q.d.x, dz = c.z - q.d.z; if (dx * dx + dz * dz < r2 && (c.v == null || c.v < 3)) { hay = true; break; } } } else { for (const p of peds) { const dx = p.x - q.d.x, dz = p.z - q.d.z; if (dx * dx + dz * dz < r2) { hay = true; break; } } }
          q.esp -= 0.12; if (!hay && q.esp < 0) { q.esp = 25 + R() * 50; q.pulso = 2.2; } q.obj = hay || q.pulso > 0 ? 1 : 0; if (q.pulso > 0) q.pulso -= 0.12; }
        const k = q.obj ? 1 : 0; q.a += (k - q.a) * Math.min(1, dt * (q.tipo === 'garaje' ? 3 : 5)); if (Math.abs(q.a - k) < 0.003) q.a = k;
        const e = q.a * q.a * (3 - 2 * q.a);
        if (q.tipo === 'garaje') { const m = q.hoja[0], hh = Math.max(0.04, q.h * (1 - e * 0.97)); m.scale.y = hh / q.h; m.position.y = q.h - hh / 2; }
        else if (q.tipo === 'vidrio') for (const m of q.hoja) { const Wl = q.w / 2 - 0.04, sc = 1 - 0.65 * e; m.scale.x = sc; m.position.x = Math.sign(m.userData.x0) * (q.w / 2 - 0.02 - Wl * sc / 2); }
        else q.hoja[0].rotation.y = -e * 1.7;
        q.base.visible = true;
      }
  }
  function puertas(J, dt) {
    S.pT = (S.pT || 0) - dt; const mira = S.pT <= 0; if (mira) S.pT = 0.12;
    const peds = J.trafico && J.trafico.peds || [], cars = J.trafico && J.trafico.cars || [];
    for (const v of S.lv.values()) {
      if (!v.pu) { v.pu = crearPuertas(J, v.l.E && v.l.E.puertas, v.g); if (v.pu.length && !v.g.parent) J.scene.add(v.g); }
      animarPuertas(v.pu, mira, peds, cars, dt);
    }
    /* servicios colocados (hospital, escuela, estación…) */
    const sv = J.servicios && J.servicios.items || [], c0 = J.camTarget, vivos = new Set();
    for (const it of sv) { if (!it.puertas || !it.puertas.length) continue; const dx = it.x - c0.x, dz = it.z - c0.z; if (dx * dx + dz * dz > 350 * 350) continue; vivos.add(it.uid); let r = S.sv.get(it.uid); if (!r) { const g = new T.Group(); J.scene.add(g); r = { g, pu: crearPuertas(J, it.puertas, g) }; S.sv.set(it.uid, r); } animarPuertas(r.pu, mira, peds, cars, dt); }
    for (const [id, r] of S.sv) if (!vivos.has(id)) { J.scene.remove(r.g); r.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); S.sv.delete(id); }
  }


  /* autos estacionados: de vez en cuando se abre la puerta del lado de la acera (hoja del color del auto que gira sobre la bisagra) */
  function autosPuertas(J, dt) {
    const tr = J.trafico, L = tr && tr.aparc; if (!L || !L.length) return; S.apT = (S.apT || 0) - dt;
    if (S.apT <= 0 && S.apr.length < 3) { S.apT = 1.5 + R() * 2.5; const c0 = J.camTarget; for (let n = 0; n < 12; n++) { const a = L[(R() * L.length) | 0]; if (!a || a.h) continue; const dx = a[0] - c0.x, dz = a[2] - c0.z; if (dx * dx + dz * dz > 90 * 90 || S.apr.some((q) => q.a === a)) continue;
      const hx = a[3], hz = a[4], pv = new T.Group(), p2 = new T.Group(), mt = new T.MeshLambertMaterial({ color: new T.Color(a[6]) }), m = new T.Mesh(new T.BoxGeometry(1.05, 0.8, 0.05), mt); m.position.set(0.52, 0, 0); p2.add(m); pv.add(p2);
      pv.position.set(a[0] + hz * 0.93 + hx * 0.55, a[1] + 0.82, a[2] - hx * 0.93 + hz * 0.55); pv.rotation.y = Math.atan2(hz, -hx); J.scene.add(pv); S.apr.push({ a, pv, p2, t: 0, mt }); sfx(J, 'clic', a[0], a[2]); break; } }
    for (let i = S.apr.length - 1; i >= 0; i--) { const q = S.apr[i]; q.t += dt; const k = q.t < 0.5 ? q.t / 0.5 : q.t < 3.4 ? 1 : 1 - (q.t - 3.4) / 0.5; if (q.t > 3.9) { J.scene.remove(q.pv); q.mt.dispose(); q.pv.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); S.apr.splice(i, 1); continue; } const e = cl(k, 0, 1); q.p2.rotation.y = -1.15 * e * e * (3 - 2 * e); }
  }

  /* torres: baliza roja en secuencia y helicóptero que aterriza en la más alta */
  const balizas = [];
  function torres(J, dt) {
    for (let i = 0; i < S.tor.length; i++) { const l = S.tor[i]; let b = balizas[i]; if (!b) { b = balizas[i] = sprite(J, glowTex(), 7, 7, { color: 0xff2a1a, blending: T.AdditiveBlending }); } if (!b.parent) J.scene.add(b); const c = centro(l); b.position.set(c[0], techo(l) + 2, c[1]); b.visible = (Math.sin(S.t * 2.2 - i * 0.7) > 0.3); }
    for (let i = S.tor.length; i < balizas.length; i++) balizas[i].visible = false;
    let h = S.heli; const alta = S.tor.find((l) => l.info.h > 70 && l.estado === 'listo');
    if (!h && alta && R() < dt * 0.02 && V3.Audio !== undefined) { const g = new T.Group(), cuerpo = new T.Mesh(new T.BoxGeometry(4.2, 1.5, 1.8), new T.MeshLambertMaterial({ color: 0xd8dde2 })), cola = new T.Mesh(new T.BoxGeometry(4, 0.35, 0.35), new T.MeshLambertMaterial({ color: 0xd8dde2 })), rotor = new T.Group(), disco = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 0.04, 20), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false })), asp = new T.Mesh(new T.BoxGeometry(6.8, 0.06, 0.25), new T.MeshLambertMaterial({ color: 0x222222 })); cola.position.x = -3.4; rotor.position.y = 1; rotor.add(disco, asp); const rl = new T.Mesh(new T.SphereGeometry(0.2, 5, 4), new T.MeshBasicMaterial({ color: 0xff2020 })); rl.position.set(-5.4, 0.2, 0); g.add(cuerpo, cola, rotor, rl); g.scale.setScalar(1.3); J.scene.add(g); S.heli = h = { g, rotor, l: alta, t: 0, a: R() * 6.283 }; }
    if (h) {
      h.t += dt; const l = h.l, c = centro(l), top = techo(l), T1 = 9, T2 = 14, T3 = 22, a = h.a, out = (k) => [c[0] + Math.cos(a) * 420 * (1 - k), c[1] + Math.sin(a) * 420 * (1 - k)];
      let x, y, z; if (h.t < T1) { const k = ss(0, 1, h.t / T1), p = out(k); x = p[0]; z = p[1]; y = top + 60 - 52 * k; } else if (h.t < T2) { const k = (h.t - T1) / (T2 - T1); x = c[0]; z = c[1]; y = top + 8 - 6.6 * ss(0, 1, k); } else if (h.t < T3 - 6) { x = c[0]; z = c[1]; y = top + 1.4; } else { const k = ss(0, 1, (h.t - (T3 - 6)) / 6), p = out(-k * 1); x = c[0] + (p[0] - c[0]) * 0 + Math.cos(a + 3) * 420 * k; z = c[1] + Math.sin(a + 3) * 420 * k; y = top + 1.4 + 60 * k; }
      h.g.position.set(x, y, z); h.g.rotation.y = -Math.atan2(z - (h.pz == null ? z : h.pz), x - (h.px == null ? x : h.px)) || h.g.rotation.y; h.px = x; h.pz = z; h.rotor.rotation.y += dt * (y > top + 2 ? 40 : 30); if (h.t > T3 || !J.edificios.lotes.has(l.id)) { J.scene.remove(h.g); S.heli = null; }
    }
  }

  /* camiones de reparto que descargan junto a las tiendas */
  function camiones(J, dt) {
    S.camT = (S.camT || 8) - dt; if (S.camT < 0 && S.camiones.length < 3 && J.hora > 7 && J.hora < 19) { S.camT = 18 + R() * 25; const c = [...S.lv.values()].filter((v) => v.puerta && zonaDe(v.l) === 2 && dist2(J, v.l.cx, v.l.cz) < 220 * 220); if (c.length) { const v = c[(R() * c.length) | 0], p = v.puerta, g = new T.Group(), mk = (w, h, d, col, x, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: col })); m.position.set(x, y, 0); m.castShadow = true; g.add(m); }; mk(4.6, 2.5, 2.2, 0xf2f2ee, -0.6, 1.75); mk(1.8, 1.9, 2.1, [0x2f6fd0, 0xc8372d, 0x2f9e5a][(R() * 3) | 0], 2.6, 1.4); mk(6.8, 0.3, 2.1, 0x333333, 0.3, 0.45); const tx = -p.nz, tz = p.nx; g.rotation.y = -Math.atan2(tz, tx); g.position.set(p.x + p.nx * 5.5, (v.l.y0 || 0), p.z + p.nz * 5.5); g.scale.setScalar(0.01); J.scene.add(g); S.camiones.push({ g, t: 0, p }); sfx(J, 'servicio', p.x, p.z); } }
    for (let i = S.camiones.length - 1; i >= 0; i--) { const q = S.camiones[i]; q.t += dt; const s = q.t < 0.8 ? ss(0, 1, q.t / 0.8) : q.t > 9.2 ? 1 - ss(0, 1, (q.t - 9.2) / 0.8) : 1; q.g.scale.setScalar(Math.max(0.01, s)); if (q.t > 10) { J.scene.remove(q.g); q.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); S.camiones.splice(i, 1); } }
  }

  /* monedas Ⓥ sobre los edificios cuando entra dinero */
  function monedas(J, dt) {
    const d = J.sim ? J.sim.dinero : 0; if (S.dinero == null) S.dinero = d; const dd = d - S.dinero; S.dinero = d;
    if (dd > 1 && J.vel > 0 && S.near.length) { const n = Math.min(8, 2 + Math.floor(Math.log10(dd + 1))); for (let i = 0; i < n; i++) { const l = S.near[(R() * S.near.length) | 0]; if (!l || l.estado !== 'listo' || !l.info || !(l.info.pop || l.info.emp)) continue; const c = centro(l), grande = l.info.h > 30; setTimeout(() => { try { flotar(J, c[0], techo(l) + 3, c[1], 'Ⓥ', '#f0b020', '#6a4200', grande ? 8 : 5, grande ? 8 : 5, 1.8, 6); } catch (e) {} }, i * 140); } }
    /* las alertas de main.js laten para llamar la atención */
    if (J._alM) { const k = 1 + 0.14 * Math.sin(S.t * 6); for (const s of J._alM.children) { if (s.isSprite) { if (s._b == null) s._b = s.scale.x; s.scale.setScalar(s._b * k); } } }
  }

  /* sonidos de barrio, solo con la cámara baja */
  function sonidos(J, dt) {
    S.sonT -= dt; if (S.sonT > 0 || !V3.Audio || !V3.Audio.ctx || J.camDist > 260 || !S.near.length) return; S.sonT = 2 + R() * 3.5;
    const l = S.near[(R() * S.near.length) | 0]; if (!l || l.estado !== 'listo' || !l.info) return; const c = centro(l), y = techo(l) * 0.4, z = zonaDe(l), A = V3.Audio; const suena = (n, v, r) => A.en(c[0], y, c[1], n, v, r);
    if (z === 1) { if (R() < 0.45) suena('perro', 0.45, 0.85 + R() * 0.45); else suena('puerta', 0.4, 0.9 + R() * 0.2); }
    else if (z === 2) suena('campana', 0.22, 1);
    else if (z === 3 && l.info.h < 25) suena('herr', 0.4, 0.9 + R() * 0.2);
    else if (l.especial) suena('campana', 0.3, 0.45);
  }

  /* ---------- parques: gente que camina, aves, mariposas, luciérnagas y fuentes ---------- */
  const usos = (it, w) => V3.Usos.elegir(it.pk && it.pk.props || [], w);
  function parques(J, dt) {
    const sv = J.servicios; if (!sv || !sv.items) return; S.pkT = (S.pkT || 0) - dt;
    if (S.pkT <= 0) { S.pkT = 1.5; S.pk = sv.items.filter((it) => (it.def.libre || it.def.cob === 'par' || /^parque|jardin|plaza/.test(it.def.id || '')) && it.group && it.group.parent && dist2(J, it.x, it.z) < 260 * 260).slice(0, 8); }
    const noche = (V3.nightK || 0) > 0.5, ct = J.camTarget;
    /* peatones: los mismos articulados de gente.js (se dibujan en S.gente, llamado desde autos.js entre Gente.ini y Gente.fin) */
    S.walkers = S.walkers.filter((w) => S.pk.includes(w.it));
    for (const it of S.pk) { const n = S.walkers.filter((w) => w.it === it).length, want = Math.min(5, 1 + Math.floor((it.w * it.d) / 700)); if (n < want && S.walkers.length < 40 && !noche) { const hayJ = it.pk && it.pk.props && it.pk.props.some((q) => q.e === 'infantil'), g = V3.Gente.nuevo(false, hayJ && R() < 0.5 ? 'nino' : undefined); Object.assign(g, { it, st: 'p', pu: (R() - 0.5) * it.w * 0.6, pv: (R() - 0.5) * it.d * 0.6, tu: 0, tv: 0, x: it.x, y: 0, z: it.z, hx: 1, hz: 0, esp: 0 }); S.walkers.push(g); } }
    for (const w of S.walkers) {
      const it = w.it, cs = Math.cos(it.rot), sn = Math.sin(it.rot); w.esp -= dt; const dx = w.tu - w.pu, dz = w.tv - w.pv, d = Math.hypot(dx, dz), sp = Math.min(w.v, 1.5) * w.esc;
      if (d < 0.6 && w.uso && !w.llego) { w.llego = 1; w.esp = w.uso.t[0] + R() * w.uso.t[1]; } if (d < 0.6) { w.st = 'p'; if (w.esp <= 0 && R() < 0.4) w.esp = 2 + R() * 4; if (w.esp <= 0) { const P = it.pk && it.pk.paths && it.pk.paths.length ? it.pk.paths[(R() * it.pk.paths.length) | 0].pts : null; w.uso = null; w.pose = null; const U = usos(it, w); if (U && R() < 0.55) { w.uso = U; w.tu = U.u + (U.dx || 0); w.tv = U.v + (U.dv || 0); w.esp = U.t[0] + R() * U.t[1]; w.llego = 0; } else if (P && R() < 0.8) { const q = P[(R() * P.length) | 0]; w.tu = q[0]; w.tv = q[1]; } else { w.tu = (R() - 0.5) * it.w * 0.8; w.tv = (R() - 0.5) * it.d * 0.8; } } }
      else if (w.esp <= 0) { w.st = 'w'; w.pu += dx / d * sp * dt; w.pv += dz / d * sp * dt; const hu = dx / d, hv = dz / d; w.hx = cs * hu - sn * hv; w.hz = sn * hu + cs * hv; } else w.st = 'p';
      w.x = it.x + cs * w.pu - sn * w.pv; w.z = it.z + sn * w.pu + cs * w.pv; w.y = J.mundo.heightAt(w.x, w.z); V3.Gente.avanza(w, dt, sp);
      if (w.uso && w.llego && d < 0.6 && w.esp > 0) { const U = w.uso; if (U.k === 'sent') { w.y -= 0.34; w.mv = 0; w.pose = 'sentado'; const a = it.rot + (U.a || 0); w.hx = Math.sin(a); w.hz = Math.cos(a); } else if (U.k === 'jugar') { w.y += Math.abs(Math.sin(w.ph * 1.6)) * 0.25; w.mv = 1; w.ph += dt * 6; w.hx = Math.cos(w.ph * 0.5); w.hz = Math.sin(w.ph * 0.5); } }
    }
    /* aves en círculo, mariposas de día, luciérnagas de noche, chorros de fuentes */
    for (const it of S.pk) {
      const cs = Math.cos(it.rot), sn = Math.sin(it.rot), W = (u, v) => [it.x + cs * u - sn * v, it.z + sn * u + cs * v];
      if (!noche && R() < dt * 0.9) { const p = W((R() - 0.5) * it.w * 0.8, (R() - 0.5) * it.d * 0.8); emit({ x: p[0], y: J.mundo.heightAt(p[0], p[1]) + 1.5 + R() * 2, z: p[1], vx: 1.2 * (R() - 0.5), vy: 0.2, vz: 1.2 * (R() - 0.5), l: 6, r0: 0.14, r1: 0.14, c: [0xffd040, 0xf08030, 0xffffff][(R() * 3) | 0], g: 0 }); }
      if (noche && R() < dt * 2.2) { const p = W((R() - 0.5) * it.w * 0.9, (R() - 0.5) * it.d * 0.9); emit({ x: p[0], y: J.mundo.heightAt(p[0], p[1]) + 0.8 + R() * 2, z: p[1], vx: 0.6 * (R() - 0.5), vy: 0.15, vz: 0.6 * (R() - 0.5), l: 3 + R() * 2, r0: 0.1, r1: 0.1, c: 0xd8ff60, add: true, g: 0 }); }
      const fu = (it.pk && it.pk.props || []).filter((q) => /fuente/.test(q.e)); if (it.def.id === 'fuente') fu.push({ u: 0, v: 0 });
      for (const f of fu) if (R() < dt * 30) { const p = W(f.u, f.v), a = R() * 6.283; emit({ x: p[0], y: J.mundo.heightAt(p[0], p[1]) + 2.6, z: p[1], vx: Math.cos(a) * 0.9, vy: 5.2 + R(), vz: Math.sin(a) * 0.9, l: 0.9, r0: 0.16, r1: 0.1, c: 0xbfe8ff, g: 9 }); }
    }
    /* aves: instanciadas por parque (2 por parque, máx. 12) */
    if (!S.avesM || !S.avesM.parent) { S.avesM = new T.InstancedMesh(new T.BoxGeometry(0.9, 0.06, 0.28), new T.MeshBasicMaterial({ color: 0x25282c }), 16); S.avesM.frustumCulled = false; S.avesM.count = 0; J.scene.add(S.avesM); }
    let na = 0; if (!noche) for (const it of S.pk) for (let k = 0; k < 2 && na < 16; k++) { const a = S.t * (0.35 + k * 0.1) + it.x * 0.01 + k * 3, r = 18 + k * 10, x = it.x + Math.cos(a) * r, z = it.z + Math.sin(a) * r, y = J.mundo.heightAt(it.x, it.z) + 22 + k * 5 + Math.sin(S.t * 0.8 + k) * 2; q4.setFromAxisAngle(UP, -a - 1.57); vP.set(x, y, z); vS.set(1, 1 + Math.sin(S.t * 14 + k) * 0.6, 1); m4.compose(vP, q4, vS); S.avesM.setMatrixAt(na++, m4); }
    S.avesM.count = na; S.avesM.instanceMatrix.needsUpdate = true;
  }
  const q4 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);

  /* dibuja a los visitantes de los parques con el sistema de gente del juego */
  S.gente = (G, cam) => { for (const w of S.walkers) { const dx = w.x - cam.x, dz = w.z - cam.z; const d = dx * dx + dz * dz; if (d < 360000) G.fig(w, d + cam.y * cam.y > 14400); } };
  /* animaciones de piezas que viven en otros módulos: fn(t, dt, J) mientras el grupo g esté en la escena */
  S.anim = (g, fn) => { S.reg.push({ g, fn, visto: false }); };
  const enEscena = (g, J) => { for (let o = g; o; o = o.parent) if (o === J.scene) return true; return false; };
  S.update = (J, dt) => {
    if (!S.on || !J.edificios || !J.mundo) return; dt = Math.min(dt, 0.1); S.J = J; S.t += dt;
    try {
      S.esc = (S.esc || 0) - dt; if (S.esc <= 0) { S.esc = 1.5; escanear(J); }
      actReb(J, dt); actGhost(J, dt); actRings(J, dt); actFlot(J, dt); ambiente(J, dt); torres(J, dt); camiones(J, dt); puertas(J, dt); autosPuertas(J, dt); for (let i = S.reg.length - 1; i >= 0; i--) { const r = S.reg[i]; if (enEscena(r.g, J)) { r.visto = true; r.fn(S.t, dt, J); } else if (r.visto) S.reg.splice(i, 1); else if (S.reg.length > 400) S.reg.splice(i, 1); } monedas(J, dt); sonidos(J, dt); parques(J, dt); particulas(J, dt);
    } catch (e) { S.err = (S.err || 0) + 1; if (S.err < 4) console.warn('Sentir', e); if (S.err > 30) S.on = false; }
  };
  /* al cambiar de ciudad: soltar todo */
  S.reiniciar = () => { for (const q of S.apr) if (q.pv.parent) q.pv.parent.remove(q.pv); S.apr.length = 0; for (const r of S.sv.values()) if (r.g.parent) r.g.parent.remove(r.g); S.sv.clear(); for (const v of S.lv.values()) if (v.g.parent) v.g.parent.remove(v.g); S.P.length = 0; S.reb.length = 0; S.ghosts.length = 0; S.rings.length = 0; S.flot.length = 0; S.lv.clear(); S.near = []; S.tor = []; S.camiones.length = 0; S.heli = null; S.walkers = []; S.pk = []; S.pa = S.pn = null; S.avesM = null; balizas.length = 0; S.dinero = null; };
})();
