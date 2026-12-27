/* Vallesol v3 — invierno: temperatura según la fecha y el estilo de la región, nevadas que cubren suelos, techos y árboles, calefacción (con luz o con una central de calor)
   y quitanieves. Donde nunca hiela (Caribe) no cambia nada. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, S = V3.Servicios, C = (h) => new T.Color(h), F = (n) => V3.fmtNum(Math.round(n)), cl = V3.clamp;
  /* media del año y cuánto sube o baja (°C). El mes más frío es enero */
  const TEMP = { norte: [11, 14], europa: [10, 10], asia: [13, 12], mediterraneo: [16, 8], latino: [20, 4], desierto: [24, 9], caribe: [27, 2] };
  S.COB.cal = 'Calefacción'; S.COB.qn = 'Quitanieves'; Object.assign(S.CAP, { v_calor: 32000, v_nieve: 24000 });
  S.registrar({ id: 'v_calor', cat: 'en', n: 'Central de calor', ic: '♨️', w: 46, d: 34, costo: 26000, mant: 230, cob: 'cal', r: 620, m: 'calor', hum: 0.8, desc: 'Manda agua caliente por tuberías: en los días fríos los edificios no gastan luz en calentarse.' });
  S.registrar({ id: 'v_nieve', cat: 'cl', n: 'Base de quitanieves', ic: '🚜', w: 38, d: 30, costo: 11000, mant: 70, cob: 'qn', r: 620, m: 'nieve', desc: 'Sus camiones limpian las calles cuando nieva: menos accidentes y viajes normales.' });
  const Inv = {
    nieve: 0, modo: 'auto', res: null,
    reset() { this.nieve = 0; this.modo = 'auto'; this.res = null; this._av = {}; if (this.co && this.co.parent) this.co.parent.remove(this.co); this.co = null; },
    toSave() { return this.nieve > 0.02 || this.modo !== 'auto' ? { n: +this.nieve.toFixed(2), m: this.modo === 'auto' ? undefined : this.modo } : undefined; },
    fromSave(d) { this.nieve = 0; this.modo = 'auto'; if (!d || typeof d !== 'object') return; this.nieve = cl(+d.n || 0, 0, 1); if (d.m === 'no' || d.m === 'si') this.modo = d.m; },
    clima(j) { return TEMP[(j.reg && j.reg.estilo) || 'norte'] || TEMP.norte; },
    dia(j) { return ((j.sim ? j.sim.fecha : 0) / 200 + 14 / 24) % 360; },
    base(j) { const q = this.clima(j); return q[0] - q[1] * Math.cos((this.dia(j) - 15) / 360 * Math.PI * 2); },
    temp(j) { const c = j.ambiente ? j.ambiente.clima : 0; let t = this.base(j) + [1, -0.5, -1.5, 8, -8, -4][c] - 2.5 * Math.cos((j.hora - 14) / 24 * Math.PI * 2 + Math.PI) - 2.5; if (this.modo === 'si') t = Math.min(t, c === 4 ? -9 : -2); if (this.modo === 'no') t = Math.max(t, 3); return c === 5 ? Math.min(t, 0) : t; },
    /* ¿puede nevar en esta fecha? */
    puede(j) { return this.modo === 'si' || (this.modo === 'auto' && this.base(j) < 4); },
    /* clima siguiente: más frío y nieve en invierno, calor en verano */
    elige(j, r) { const b = this.modo === 'si' ? -2 : this.base(j); if (this.puede(j)) return r < 0.28 ? 0 : r < 0.52 ? 1 : r < 0.82 ? 5 : r < 0.92 ? 4 : 2; if (b < 9) return r < 0.36 ? 0 : r < 0.68 ? 1 : r < 0.88 ? 2 : 4; if (b > 19) return r < 0.42 ? 0 : r < 0.68 ? 1 : r < 0.84 ? 2 : 3; return r < 0.42 ? 0 : r < 0.72 ? 1 : r < 0.92 ? 2 : r < 0.96 ? 3 : 4; },
    /* 0-1: cuánta calefacción hace falta */
    pide(j) { return cl((15 - this.temp(j)) / 22, 0, 1); },
    k(j) { const r = this.res; return 1 + 0.2 * this.pide(j) * (1 - ((r && r.cal) || 0)); },
    /* nieve que queda en la calzada, 0-1 */
    calle() { const r = this.res; return this.nieve * (1 - 0.92 * ((r && r.qn) || 0)); },
    update(j, dt) {
      const c = j.ambiente ? j.ambiente.clima : 0, t = this.temp(j), n0 = this.nieve; if (c === 5) this.nieve = Math.min(1, this.nieve + dt / 55); else if (this.nieve > 0) this.nieve = Math.max(0, this.nieve - dt * (t > 6 ? 1 / 60 : t > 0 ? 1 / 170 : 1 / 700) * (c === 0 ? 1.5 : 1)); if (this.modo === 'si') this.nieve = Math.max(this.nieve, Math.min(1, n0 + dt / 30)); if (this.modo === 'no') this.nieve = Math.max(0, n0 - dt / 12);
    },
    /* cada cuadro: uniformes y copos */
    cuadro(j, dt) {
      const U = V3.UR, u = U.uUpV.value; const w = U.uNv.value; w.x = u.x; w.y = u.y; w.z = u.z; w.w = this.nieve; U.uNvC.value = this.calle(); const on = j.ambiente && j.ambiente.clima === 5; if (!on) { if (this.co) this.co.visible = false; return; }
      const c = j.camTarget, R = cl(j.camDist * 0.9, 120, 620);
      if (!this.co) { /* 1.600 copos: cuadros que mueve el propio sombreador */
        const n = 1600, A = new Float32Array(n * 12), K = new Float32Array(n * 8), Q = new Float32Array(n * 8), idx = []; for (let i = 0; i < n; i++) { const p = [Math.random(), Math.random(), Math.random()], a = Math.random(), b = Math.random(); for (let q = 0; q < 4; q++) { A.set(p, (i * 4 + q) * 3); Q.set([a, b], (i * 4 + q) * 2); } K.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); const v = i * 4; idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('cor', new T.BufferAttribute(K, 2)); g.setAttribute('az', new T.BufferAttribute(Q, 2)); g.setIndex(idx);
        this.co = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: V3.uTime, uR: { value: 300 }, uO: { value: 0 }, uP: { value: 0.003 }, uA: { value: 1.6 }, uL: { value: 1 }, uC: { value: { x: 0, y: 0 } } }, vertexShader: 'attribute vec2 cor, az; uniform float uT, uR, uP, uA; uniform vec2 uC; varying vec2 vC; void main(){ vC = cor; vec3 q = position; q.y = fract(q.y - uT * (9.0 + 8.0 * az.x) / (uR * 0.8)); q.x += sin(uT * 0.8 + az.y * 6.28) * 0.012 + uT * 5.0 / (uR * 1.7); q.x = fract(q.x - uC.x) - 0.5; q.z = fract(q.z - uC.y) - 0.5; vec4 p = projectionMatrix * modelViewMatrix * vec4(q.x * uR * 1.7, q.y * uR * 0.8, q.z * uR * 1.7, 1.0); float s = uP * (0.6 + az.x); p.xy += cor * vec2(s / uA, s) * p.w; gl_Position = p; }', fragmentShader: 'varying vec2 vC; uniform float uO, uL; void main(){ float a = uO * smoothstep(1.0, 0.45, length(vC)); if (a < 0.02) discard; gl_FragColor = vec4(vec3(uL), a); }' })); this.co.frustumCulled = false; this.co.renderOrder = 10; }
      if (this.co.parent !== j.scene) j.scene.add(this.co); this.co.visible = true; this.co.position.set(c.x, c.y - 4, c.z); const M = this.co.material.uniforms; M.uR.value = R; M.uO.value = Math.min(0.9, M.uO.value + dt); M.uA.value = j.cam.aspect; M.uL.value = 1 - 0.55 * (V3.nightK || 0); M.uC.value.x = c.x / (R * 1.7); M.uC.value.y = c.z / (R * 1.7);
    },
    /* ---------- cuentas ---------- */
    calcular(j, L, r, pop) {
      let g = 0, c = 0, q = 0; for (const l of L) { const n = (l.info.pop || 0) + (l.info.emp || 0); if (!n || !l.srv) continue; g += n; c += n * (l.srv.cal || 0); q += n * (l.srv.qn || 0); } const cal = g ? c / g : 0, qn = g ? q / g : 0, P = this.pide(j), luz = r.en && r.en.dem > 0 ? Math.min(1, r.en.prod / r.en.dem) : 1;
      this.res = r.inv = { cal, qn, gente: g, pide: P, luz, mw: r.en ? r.en.dem * 0.2 * P * (1 - cal) / (1 + 0.2 * P * (1 - cal)) : 0, frio: pop > 200 ? P * (1 - cal) * (1 - (j.red ? 1 : luz)) : 0, pop }; const av = this._av || (this._av = {});
      if (this.nieve > 0.5 && pop > 3000 && qn < 0.05 && !av.q && j.aviso) { av.q = 1; j.aviso('❄️ La nieve tapa las calles: una base de quitanieves las limpia (Transporte → Reparar)'); } return this.res;
    },
    accidentes() { return 1 + 0.9 * this.calle(); },
    lento() { return 1 - 0.3 * this.calle(); },
    felicidad(add) { const r = this.res; if (!r) return; if (r.frio > 0.03) add('Frío en casa', -Math.min(7, r.frio * 9)); if (r.pide > 0.35 && r.cal > 0.02) add('Calefacción', 1.6 * r.cal); const n = this.calle(); if (n > 0.15 && r.pop > 1500) add('Nieve en las calles', -2.6 * n); },
    problemas() { const r = this.res, P = []; if (!r) return P; if (r.frio > 0.12) P.push({ ic: '🥶', t: 'Hay casas sin calefacción: falta luz o una central de calor', g: 2 }); if (this.calle() > 0.55 && r.pop > 3000) P.push({ ic: '❄️', t: 'Las calles están tapadas de nieve: faltan quitanieves', g: 1 }); return P; },
    filas(it, fila, j) { const r = this.res; if (!r) return ''; return it.id === 'v_calor' ? fila('Temperatura', Math.round(this.temp(j)) + ' °C') + fila('Gente con calor por tubería', Math.round(100 * r.cal) + ' %') : fila('Nieve en el suelo', Math.round(this.nieve * 25) + ' cm') + fila('Calles que limpia', Math.round(100 * r.qn) + ' % de la ciudad'); },
    chip(j) { const t = Math.round(this.temp(j)); return `<span class="chip${t < -4 ? ' mal' : ''}" title="Temperatura${this.nieve > 0.05 ? ' · nieve en el suelo: ' + Math.round(this.nieve * 25) + ' cm' : ''}">🌡️ ${t}°</span>`; },
    panel(j, G) {
      const r = this.res || { cal: 0, qn: 0, pide: 0, mw: 0 }, M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], t = this.temp(j), its = j.servicios.items.filter((i) => i.id === 'v_calor' || i.id === 'v_nieve'), k = (v, a, c) => `<div><b class="${c || ''}">${v}</b><small>${a}</small></div>`;
      G._pines(its.slice(0, 12).map((i) => ({ x: i.x, z: i.z, h: 18, t: `${i.def.ic} ${Math.round(100 * (i.usado || 0) / Math.max(1, i.cap || 1))} % ocupada` })));
      let h = `<div class="gbK">${k(Math.round(t) + ' °C', M[Math.floor(this.dia(j) / 30) % 12], t < 0 ? 'neg' : '')}${k(Math.round(this.nieve * 25) + ' cm', 'de nieve en el suelo')}${k(Math.round(100 * this.calle()) + ' %', 'de calle con nieve', this.calle() > 0.4 ? 'neg' : '')}</div>`;
      const fi = (n, v, c) => `<div class="gbF"><span>${n}</span><em><u style="width:${Math.round(100 * v)}%;background:${c}"></u></em><b>${Math.round(100 * v)} %</b></div>`; h += `<h4>Preparada para el frío</h4>${fi('♨️ Calor por tubería', r.cal, '#e8894a')}${fi('🚜 Quitanieves', r.qn, '#6cc3e8')}`;
      if (r.mw >= 1) h += `<div class="gbR"><span>Luz que se va en calentar casas</span><b>${F(r.mw)} MW</b></div>`; const co = [...Array(12)].map((_, i) => { const q = this.clima(j); return q[0] - q[1] * Math.cos((i * 30) / 360 * Math.PI * 2); }), lo = Math.min(...co) - 2, hi = Math.max(...co, 12) + 2;
      h += `<h4>El año aquí</h4><div class="invA">${co.map((v, i) => `<div class="${i === Math.floor(this.dia(j) / 30) % 12 ? 'on' : ''}" title="${M[i]}: ${Math.round(v)} °C"><i style="height:${Math.round(8 + 44 * (v - lo) / (hi - lo))}px;background:${v < 4 ? '#8fd0f0' : v < 14 ? '#8fc98a' : '#e8a04a'}"></i><small>${M[i][0].toUpperCase()}</small></div>`).join('')}</div><p class="gbA">${co[0] < 4 ? 'Los meses celestes traen nevadas. Los edificios gastan más luz en calentarse, salvo que les llegue una central de calor.' : 'En esta región no nieva. Puedes activar la nieve igualmente.'}</p>`;
      h += `<h4>Nieve</h4><div class="gbT sub">${[['auto', 'Según el mes'], ['si', 'Siempre'], ['no', 'Nunca']].map((m) => `<button class="pest${this.modo === m[0] ? ' on' : ''}" data-nie="${m[0]}">${m[1]}</button>`).join('')}</div><div class="gbBs"><button class="gbP" data-pon="v_calor">♨️ Central de calor</button><button class="gbP seg" data-pon="v_nieve">🚜 Quitanieves</button></div>`; return h;
    },
    enlazar(j, G, el) { el.querySelectorAll('[data-nie]').forEach((b) => { b.onclick = () => { this.modo = b.dataset.nie; if (j.ambiente) { if (this.modo === 'si') { j.ambiente.clima = 5; j.ambiente.climaT = 0; } else if (j.ambiente.clima === 5 && !this.puede(j)) j.ambiente.clima = 1; } G.pintar(); }; }); },
  };
  V3.Inv = Inv;
  { const m = S.MODULOS, P = S.PLAN_MOD, V = S.VEHICULOS; P.v_calor = [{ ...m.caldera, prod: 0, cap: 12000, n: 'Más calderas', ic: '♨️', costo: 9000, mant: 70 }]; P.v_nieve = [m.cochera]; V.v_nieve = { n: 'Quitanieves', uno: 'quitanieves', ic: '🚜', base: 3, costo: 2400, mant: 16, r: 25, col: 0xf09a1e, t: 'qn' }; }

  /* ---------- modelos ---------- */
  const M = (V3.ModelosServ = V3.ModelosServ || {}), NA = C(0xe8742a), GR = C(0x8a9097), NE = C(0x23272b);
  M.calor = (E, def, SV, H) => { /* nave de calderas, dos chimeneas, acumulador grande y tuberías de ida y vuelta */
    const hw = SV.w / 2, hd = SV.d / 2, W = V3.PiezasServ(E, H); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('concreto', 0.12)); const a = H.R(-hw + 2, 3, -hd + 9, hd - 2), b = H.R(-hw + 2, -hw + 14, -hd + 4, -hd + 9.2); E.block(a, H.y0, H.y0 + 13, { fac: 'ladrillo', tint: C(0xe6c9b4), floorH: 6.5, roof: C(0x6f6a64) }); E.base(a, H.y0); E.block(b, H.y0, H.y0 + 5, { fac: 'vidrio', tint: C(0xcfe2e8), floorH: 5, roof: C(0x8a857c) }); E.base(b, H.y0); W.puerta(b, 0.5, { w: 2.6, h: 2.8, vidrio: true, marquesina: true, techo: NA });
    W.caja(-hw + 1.8, 3.2, -hd + 8.8, -hd + 9.02, 10.6, 11.6, NA); W.caja(-4, 0, -hd + 8.75, -hd + 9.02, 0, 5.4, C(0x4d565c)); for (let y = 0.7; y < 5.4; y += 0.8) W.caja(-4, 0, -hd + 8.7, -hd + 8.8, y, y + 0.1, GR);
    for (const u of [-hw + 8, -hw + 15]) { W.cil(u, hd - 6, 1.5, 13, 17, C(0xd9d4c8), 1.15); W.cil(u, hd - 6, 1.32, 25, 1.4, NA, 1.28); W.cil(u, hd - 6, 1.22, 28.4, 1.2, NA, 1.18); }
    W.cil(13, 6.5, 6.4, 0, 14, C(0xeef0ee)); W.cil(13, 6.5, 6.5, 9.4, 1.3, NA); W.cil(13, 6.5, 6.4, 14, 1.5, C(0xd6dad8), 1.2); for (let i = 0; i < 12; i++) { const an = -2.4 + i * 0.16; W.tubo([13 + Math.cos(an) * 6.9, 6.5 + Math.sin(an) * 6.9, i * 1.15], [13 + Math.cos(an + 0.16) * 6.9, 6.5 + Math.sin(an + 0.16) * 6.9, (i + 1) * 1.15], 0.16, GR); }
    for (const [v, k] of [[-3.4, C(0xd23a2c)], [-5, C(0x2c6fa8)]]) { W.tubo([3, v, 2.2], [hw - 2, v, 2.2], 0.45, k); W.tubo([hw - 2, v, 2.65], [hw - 2, v, 0], 0.45, k); for (const u of [6, 11, 16]) W.caja(u - 0.15, u + 0.15, v - 0.3, v + 0.3, 0, 1.8, GR); } W.tubo([13, -3.4, 2.2], [13, 0.4, 2.2], 0.4, C(0xd23a2c)); for (let i = 0; i < 3; i++) W.caja(-hw + 5 + i * 6, -hw + 8.4 + i * 6, -1, 3, 13, 14.6, V3.tint('metal', 0.1)); W.arbol(hw - 3, -hd + 4, 0.8); W.arbol(hw - 9, -hd + 3.4, 0.7);
  };
  M.nieve = (E, def, SV, H) => { /* cochera de cuatro puertas, domo de sal y camiones con pala */
    const hw = SV.w / 2, hd = SV.d / 2, W = V3.PiezasServ(E, H); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('asfalto', 0.06)); const a = H.R(-hw + 2, 5, 1, hd - 2); E.block(a, H.y0, H.y0 + 7, { fac: 'metal', tint: C(0x5f8fb0), floorH: 7, roof: C(0xd6dde0) }); E.base(a, H.y0); W.caja(-hw + 1.8, 5.2, 0.78, 1.02, 5.7, 6.5, C(0xf09a1e));
    for (let i = 0; i < 4; i++) { const u = -hw + 5 + i * 5; W.caja(u - 1.9, u + 1.9, 0.7, 1, 0, 4.8, C(0xeceee9)); for (let y = 0.9; y < 4.8; y += 0.9) W.caja(u - 1.9, u + 1.9, 0.62, 0.72, y, y + 0.08, GR); }
    W.cil(12, 7, 5.6, 0, 2.6, V3.tint('concreto', 0)); W.cil(12, 7, 5.9, 2.6, 2.2, C(0x8a5a3a), 4.6); W.cil(12, 7, 4.6, 4.8, 2, C(0x8a5a3a), 2.4); W.cil(12, 7, 2.4, 6.8, 1.1, C(0x8a5a3a), 0.2); W.caja(10.2, 13.8, 1.1, 1.8, 0, 3.4, NE); W.cil(6.4, -5, 2.1, 0.05, 1.5, C(0xf4f4f0), 0.2);
    for (const u of [-13, -7]) { W.caja(u - 1.2, u + 1.2, -9, -4.2, 1, 3, C(0xf09a1e)); W.caja(u - 1.15, u + 1.15, -12, -9.2, 0.7, 3.1, C(0xf2f0ea)); W.caja(u - 1, u + 1, -12.1, -11.9, 1.9, 2.8, C(0x2b3a4a)); W.caja(u - 1.7, u + 1.7, -13.1, -12.7, 0.15, 1.35, C(0xf09a1e)); W.caja(u - 1.72, u + 1.72, -13.15, -12.65, 0.1, 0.35, NE); W.caja(u - 0.25, u + 0.25, -10.8, -10.4, 3.1, 3.4, C(0xffb020)); for (const v of [-11, -7.4, -5.4]) for (const s of [-1.15, 1.15]) W.caja(u + s - 0.18, u + s + 0.18, v - 0.5, v + 0.5, 0, 1, NE); }
    W.caja(hw - 7, hw - 2, -hd + 3, -hd + 8, 0, 3.4, C(0xdfe3e2)); W.caja(hw - 7.2, hw - 1.8, -hd + 2.8, -hd + 8.2, 3.4, 3.7, C(0x5f8fb0)); W.caja(hw - 5.4, hw - 3.6, -hd + 2.9, -hd + 3.02, 1.2, 2.5, C(0x2b3a4a)); W.arbol(hw - 2, -1, 0.65);
  };
})();
