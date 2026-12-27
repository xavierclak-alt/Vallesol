/* Vallesol v3 — emergencias: tornado, inundación, terremoto, gran incendio, meteorito y apagón. Los lanza el jugador (modo dios o Gobierno → Emergencias)
   o llegan solos. Antes del golpe hay un aviso: corto sin sirenas, largo con ellas; quien tiene un refugio cerca se salva. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, S = V3.Servicios, C = (h) => new T.Color(h), F = (n) => V3.fmtNum(Math.round(n)), cl = V3.clamp, $ = (i) => document.getElementById(i);
  const AVISO = 6, AVISO_SIRENA = 24, R_SIRENA = 900, R_BOMBEO = 480, BAJA = 2.2, LIMPIEZA = 400; /* s de aviso sin y con sirena · alcance de una sirena y de un bombeo (m) · m que baja el agua cerca de un bombeo · Ⓥ por edificio caído, ya descontada la ayuda del Estado */
  S.COB.ref = 'Refugios'; S.CAP.e_refugio = 6000;
  S.registrar({ id: 'e_refugio', cat: 'em', n: 'Refugio', ic: '🛡️', w: 30, d: 26, costo: 12000, mant: 60, cob: 'ref', r: 380, m: 'refugio' });
  S.registrar({ id: 'e_sirena', cat: 'em', n: 'Torre de sirena', ic: '📢', w: 10, d: 10, costo: 4000, mant: 25, m: 'sirena', desc: 'Avisa con mucho más tiempo en 900 m a la redonda: la gente alcanza a llegar al refugio.' });
  S.registrar({ id: 'e_bombeo', cat: 'em', n: 'Estación de bombeo', ic: '🌀', w: 26, d: 22, costo: 16000, mant: 110, m: 'bombeo', desc: 'Saca el agua de las inundaciones: baja 2 metros el nivel en 480 m a la redonda.' });
  { const o = { id: 'antisismo', g: 'Barrios', ic: '🧱', n: 'Código antisísmico', d: 'Las obras se refuerzan: los terremotos derriban la mitad de edificios.', c: 0.05, e: { sismo: 0.5 } }; V3.Ord.LISTA.push(o); V3.Ord.X[o.id] = o; }
  const pl = (n, a, b) => F(n) + ' ' + (Math.round(n) === 1 ? a : b);
  const TIPOS = {
    tornado: { ic: '🌪️', n: 'Tornado', d: 'Cruza la ciudad y arranca lo que encuentra. Los edificios bajos sufren más.', dur: 44, lluvia: 1 },
    inundacion: { ic: '🌊', n: 'Inundación', d: 'El río o el mar suben y entran en las calles bajas.', dur: 80, lluvia: 1 },
    terremoto: { ic: '🌋', n: 'Terremoto', d: 'Tiembla el suelo, caen edificios y se agrietan las calles.', dur: 9 },
    incendio: { ic: '🔥', n: 'Gran incendio', d: 'Arden varios edificios a la vez. Los bomberos tienen que llegar.', dur: 60 },
    meteorito: { ic: '☄️', n: 'Meteorito', d: 'Cae del cielo y arrasa una manzana.', dur: 9 },
    apagon: { ic: '⚡', n: 'Apagón', d: 'Una tormenta corta la luz un minuto.', dur: 60, lluvia: 1 },
  };
  /* ---------- polvo, humo, agua y escombros: un solo dibujo para todos ---------- */
  class Polvo {
    constructor(esc) {
      /* el paquete de three no trae puntos: cada partícula es un cuadro que mira a la cámara (cuatro vértices con los mismos datos) */
      const n = (this.n = 1400), cor = new Float32Array(n * 8), idx = []; this.L = []; this.P = new Float32Array(n * 12); this.K = new Float32Array(n * 16); this.Z = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { cor.set([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5], i * 8); const v = i * 4; idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('kol', new T.BufferAttribute(this.K, 4)); g.setAttribute('tam', new T.BufferAttribute(this.Z, 1)); g.setAttribute('cor', new T.BufferAttribute(cor, 2)); g.setIndex(idx); g.setDrawRange(0, 0);
      this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uL: { value: 1 } }, vertexShader: 'attribute vec4 kol; attribute float tam; attribute vec2 cor; varying vec4 vK; varying vec2 vC; void main(){ vK = kol; vC = cor; vec4 p = modelViewMatrix * vec4(position, 1.0); p.xy += cor * tam; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec4 vK; varying vec2 vC; uniform float uL; void main(){ float d = length(vC); float a = vK.a * smoothstep(0.5, 0.12, d); if (a < 0.01) discard; gl_FragColor = vec4(vK.rgb * uL * (0.8 + 0.4 * (0.5 + vC.y)), a); }' }));
      this.m.frustumCulled = false; this.m.renderOrder = 9; esc.add(this.m);
    }
    /* vida (s), tamaño inicial y final (m), color, opacidad, gravedad */
    echa(x, y, z, vx, vy, vz, o) { if (this.L.length >= this.n) this.L.shift(); this.L.push({ x, y, z, vx, vy, vz, t: 0, v: o.v || 2, a: o.a || 3, b: o.b || 8, c: o.c, op: o.op == null ? 0.5 : o.op, g: o.g || 0, piso: o.g ? y - 200 : -1e9 }); }
    nube(x, y, z, r, n, c, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, k = 2 + Math.random() * (o.k || 5); this.echa(x + Math.cos(a) * q, y + Math.random() * (o.h || 3), z + Math.sin(a) * q, Math.cos(a) * k, 1 + Math.random() * (o.s || 3), Math.sin(a) * k, { v: 2 + Math.random() * 3, a: 4 + Math.random() * 4, b: 12 + Math.random() * 12, c, op: 0.45, ...o }); } }
    paso(dt, luz) {
      const L = this.L; let k = 0; for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; if (p.t >= p.v) continue; p.vy -= p.g * dt; const f = Math.exp(-dt * (p.g ? 0.1 : 0.7)); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; L[k++] = p; } L.length = k;
      for (let i = 0; i < k; i++) { const p = L[i], u = p.t / p.v, a = p.op * Math.min(1, u * 8) * (1 - u); const z = p.a + (p.b - p.a) * u; for (let q = i * 4; q < i * 4 + 4; q++) { this.P[q * 3] = p.x; this.P[q * 3 + 1] = p.y; this.P[q * 3 + 2] = p.z; this.K[q * 4] = p.c.r; this.K[q * 4 + 1] = p.c.g; this.K[q * 4 + 2] = p.c.b; this.K[q * 4 + 3] = a; this.Z[q] = z; } }
      const g = this.m.geometry; g.setDrawRange(0, k * 6); this.m.visible = k > 0; if (k) { g.attributes.position.needsUpdate = g.attributes.kol.needsUpdate = g.attributes.tam.needsUpdate = true; } this.m.material.uniforms.uL.value = luz;
    }
  }
  /* embudo del tornado: tubo que se tuerce y gira en el sombreador */
  function embudo() {
    const g = new T.Group(), H = 230, mk = (k, op) => {
      const ge = new T.CylinderGeometry(1, 1, 1, 40, 36, true); ge.translate(0, 0.5, 0);
      const m = new T.Mesh(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uF: { value: 0 }, uL: { value: 1 }, uK: { value: k }, uO: { value: op } },
        vertexShader: 'uniform float uT, uF, uK; varying vec3 vQ; varying vec3 vN2; varying vec3 vV; void main(){ float h = position.y; float r = (5.0 + pow(h, 2.2) * 62.0 + 5.0 * exp(-h * 22.0)) * uK * (0.35 + 0.65 * uF); vec3 p = vec3(position.x * r, h * ' + H.toFixed(1) + ', position.z * r); p.x += sin(h * 5.0 + uT * 1.3) * 16.0 * h; p.z += cos(h * 4.0 + uT * 1.05) * 14.0 * h; vQ = vec3(atan(position.z, position.x), h, 0.0); vN2 = normalize(normalMatrix * vec3(position.x, -0.35 * h, position.z)); vec4 q = modelViewMatrix * vec4(p, 1.0); vV = normalize(-q.xyz); gl_Position = projectionMatrix * q; }',
        fragmentShader: 'uniform float uT, uF, uL, uK, uO; varying vec3 vQ; varying vec3 vN2; varying vec3 vV; float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p, float w){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float x0 = mod(i.x, w), x1 = mod(i.x + 1.0, w); return mix(mix(h1(vec2(x0, i.y)), h1(vec2(x1, i.y)), f.x), mix(h1(vec2(x0, i.y + 1.0)), h1(vec2(x1, i.y + 1.0)), f.x), f.y); } void main(){ float a = vQ.x / 6.2832 + 0.5; float g = uT * 0.55 / (0.35 + vQ.y); float s = n2(vec2((a + g + vQ.y * 0.9) * 8.0, vQ.y * 16.0 - uT * 2.0), 8.0) * 0.6 + n2(vec2((a + g * 1.4 + vQ.y * 1.6) * 20.0, vQ.y * 34.0 - uT * 3.0), 20.0) * 0.4; float bo = pow(abs(dot(normalize(vN2), vV)), 0.7); float al = uO * uF * (0.35 + 0.85 * s) * (0.25 + 0.75 * bo) * smoothstep(1.0, 0.72, vQ.y) * smoothstep(0.0, 0.03, vQ.y + 0.01); vec3 c = mix(vec3(0.09, 0.085, 0.08), vec3(0.42, 0.40, 0.38), s * 0.85 + vQ.y * 0.2); gl_FragColor = vec4(c * uL, clamp(al, 0.0, 0.97)); }' }));
      m.frustumCulled = false; m.renderOrder = 8; g.add(m); return m; };
    g.capas = [mk(0.62, 1.25), mk(1, 0.75)]; const n = 46, me = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0xffffff }), n), col = [0x7a4a34, 0x8f8a80, 0x4b5a3a, 0xb8b0a0, 0x5a4636]; for (let i = 0; i < n; i++) me.setColorAt(i, C(col[i % 5])); me.frustumCulled = false; g.add(me); g.trozos = me; return g;
  }
  const Des = {
    TIPOS, act: [], hist: [], pena: 0, alarmaT: 0, res: null,
    reset() { for (const a of this.act) this._quita(a); this.act = []; this.hist = []; this.pena = 0; this.alarmaT = 0; this._sac = 0; this._f = null; this.res = null; if (this.g && this.g.parent) this.g.parent.remove(this.g); this.g = null; this.po = null; this._banner(); },
    toSave() { return this.hist.length || this.pena > 0.3 ? { h: this.hist.slice(0, 8), p: +this.pena.toFixed(1) } : undefined; },
    fromSave(d) { this.hist = []; this.pena = 0; if (!d || typeof d !== 'object') return; if (Array.isArray(d.h)) this.hist = d.h.filter((h) => h && TIPOS[h.t]).slice(0, 8).map((h) => ({ t: h.t, f: +h.f || 0, x: +h.x || 0, z: +h.z || 0, n: +h.n || 0, s: +h.s || 0, h: +h.h || 0, m: +h.m || 0, g: +h.g || 0, w: +h.w || undefined })); this.pena = cl(+d.p || 0, 0, 12); },
    _grupo(j) { if (!this.g) { this.g = new T.Group(); j.scene.add(this.g); this.po = new Polvo(this.g); } return this.g; },
    sirena(j, x, z) { return j.servicios.items.some((i) => i.id === 'e_sirena' && Math.hypot(i.x - x, i.z - z) < R_SIRENA); },
    alarma() { return this.alarmaT > 0; },
    /* parte de la gente de un edificio que llega a un refugio */
    protegida(l, avisada) { const v = (l.srv && l.srv.ref) || 0; return v * (this.alarma() ? 0.95 : avisada ? 0.85 : 0.3); },
    /* ---------- lanzar ---------- */
    lanzar(j, t, x, z, solo) {
      const D = TIPOS[t]; if (!D || !j.mundo) return false; if (this.act.length >= 3) { j.aviso('Ya hay tres desastres a la vez'); return false; }
      const a = { t, x, z, e: 0, f: 0, n: 0, sin: 0, her: 0, mue: 0, salv: 0, gasto: 0, hechos: new Set(), solo };
      if (t === 'tornado') { const an = Math.random() * 6.283, lg = 560 + Math.random() * 260; a.dx = Math.cos(an); a.dz = Math.sin(an); a.lg = lg; a.gi = Math.random() * 6; a.x0 = x - a.dx * lg * 0.5; a.z0 = z - a.dz * lg * 0.5; }
      if (t === 'terremoto') a.r = 170 + Math.random() * 150; if (t === 'inundacion' && !this._cuenca(j, a)) { if (!solo) j.aviso('Aquí no hay agua cerca que pueda llegar a los edificios: toca más cerca de un río o del mar'); return false; }
      a.sir = this.sirena(j, a.x, a.z); a.espera = t === 'apagon' ? 0.1 : t === 'terremoto' ? (a.sir ? 9 : 2) : a.sir ? AVISO_SIRENA : AVISO; this._grupo(j); this.act.push(a); this.j = j;
      if (D.lluvia && j.ambiente) { j.ambiente.clima = 2; j.ambiente.climaT = 0; } if (a.sir && V3.Audio && V3.Audio.sirenaCiudad) V3.Audio.sirenaCiudad(Math.min(14, a.espera)); else if (V3.Audio) V3.Audio.sfx('alerta');
      if (solo) j.aviso(D.ic + ' ' + D.n + ' en camino: ' + Math.round(a.espera) + ' s'); this._banner(); return true;
    },
    /* desastres que llegan solos: cada clase una vez cada 70 días de media; el tornado, fuera del frío; la inundación, con lluvia */
    azar(sim, dt) {
      const j = sim.j; if (this.act.length) return; const p = dt / 14000, L = [...j.edificios.lotes.values()].filter((l) => l.estado === 'listo' && l.info); if (!L.length) return; const q = () => L[(Math.random() * L.length) | 0], fr = V3.Inv ? V3.Inv.temp(j) : 20;
      for (const [t, k] of [['terremoto', 1.3], ['tornado', fr > 12 ? 1.4 : 0], ['incendio', 1.2], ['inundacion', j.ambiente && j.ambiente.clima === 2 ? 5 : 0]]) if (k && Math.random() < p * k) { const l = q(); if (this.lanzar(j, t, l.cx, l.cz, true)) j.irA(this.act[0].x, this.act[0].z); return; }
    },
    darAlarma(j) { if (this.alarma()) { this.alarmaT = 0; j.aviso('Fin de la alarma: la gente vuelve a casa'); return; } this.alarmaT = 60; if (V3.Audio && V3.Audio.sirenaCiudad) V3.Audio.sirenaCiudad(10); j.aviso('📢 Alarma: la gente va a los refugios. Mientras dura, la ciudad cobra la mitad de impuestos.'); },
    /* ---------- daños ---------- */
    _cae(j, l, a, k) {
      if (a.hechos.has(l.id) || !l.info || !j.edificios.lotes.has(l.id)) return false; a.hechos.add(l.id); if (Math.random() > k) return false; const p = l.info.pop || 0, e = (l.info.emp || 0) * 0.5, g = p + e, pr = this.protegida(l, a.sir), x = l.cx, z = l.cz, y = l.y0 == null ? j.mundo.heightAt(x, z) : l.y0, h = l.info.h || 8;
      try { j.edificios.demoler(l); } catch (er) { return false; } a.n++; a.sin += p; a.salv += g * pr; const he = g * (1 - pr) * 0.3; a.her += he; a.mue += he * 0.06; this.po.nube(x, y, z, 9, Math.min(26, 10 + h * 0.4), C(0xa89c8c), { h: Math.min(40, h), k: 9 }); for (let i = 0; i < 6; i++) this.po.echa(x, y + h * 0.5, z, (Math.random() - 0.5) * 18, 6 + Math.random() * 10, (Math.random() - 0.5) * 18, { v: 1.6, a: 1.6, b: 1.2, c: C(0x6a5a4c), op: 1, g: 18 }); return true;
    },
    _lotes(j) { return [...j.edificios.lotes.values()].filter((l) => l.info && !l.especial && l.estado !== 'obra'); },
    _tiembla(k) { this._sac = Math.max(this._sac || 0, k); },
    /* zonas bajas unidas al agua: hasta dónde llegaría la crecida y qué edificios moja */
    _cuenca(j, a) {
      const m = j.mundo, WL = V3.CFG.WL, Q = 10, N = Math.floor(V3.CFG.SZ / Q), H = new Float32Array(N * N), est = this._lotes(j), bom = j.servicios.items.filter((i) => i.id === 'e_bombeo');
      const cx = a.x / Q, cz = a.z / Q, R2 = 90 * 90, ini = [], cer = new Uint8Array(N * N); /* solo el agua y las casillas a menos de 900 m de donde se toca */ for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) { const h = m.heightAt((c + 0.5) * Q, (b + 0.5) * Q), i = b * N + c; H[i] = h; if ((c - cx) * (c - cx) + (b - cz) * (b - cz) > R2) continue; cer[i] = 1; if (h < WL - 0.3) ini.push(i); } if (!ini.length) return false;
      const llena = (al) => { const V = new Uint8Array(N * N), P = ini.slice(); for (const i of P) V[i] = 1; while (P.length) { const i = P.pop(), c = i % N; for (const o of [c > 0 ? i - 1 : -1, c < N - 1 ? i + 1 : -1, i - N, i + N]) if (o >= 0 && o < N * N && cer[o] && !V[o] && H[o] < WL + al) { V[o] = 1; P.push(o); } } return V; };
      let V = null, al = 0, M = []; for (al = 1.6; al <= 6.5; al += 0.8) { V = llena(al); M = est.filter((l) => { const c = Math.floor(l.cx / Q), b = Math.floor(l.cz / Q); return c >= 0 && b >= 0 && c < N && b < N && V[b * N + c]; }); if (M.length >= Math.max(12, Math.min(60, est.length * 0.02))) break; } if (M.length < 3) return false; al = Math.min(al, 6.5);
      const seca = (x, z) => bom.some((q) => Math.hypot(q.x - x, q.z - z) < R_BOMBEO); a.al = al; a.moj = M.map((l) => ({ l, p: WL + al - (l.y0 == null ? m.heightAt(l.cx, l.cz) : l.y0) - (seca(l.cx, l.cz) ? BAJA : 0) })).filter((q) => q.p > 0.2);
      let sx = 0, sz = 0; for (const q of a.moj) { sx += q.l.cx; sz += q.l.cz; } if (a.moj.length) { const mx = sx / a.moj.length, mz = sz / a.moj.length, c = a.moj.reduce((o, q) => (Math.hypot(q.l.cx - mx, q.l.cz - mz) < Math.hypot(o.l.cx - mx, o.l.cz - mz) ? q : o)).l; a.x = c.cx; a.z = c.cz; }
      /* lámina de agua: tiras de casillas seguidas */
      const pos = [], idx = [], W = new Uint8Array(N * N); for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) { const i = b * N + c; if (!V[i] || (H[i] > WL && H[i] > WL + al - BAJA && seca((c + 0.5) * Q, (b + 0.5) * Q))) continue; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const o = (b + p) * N + c + q; if (b + p >= 0 && b + p < N && c + q >= 0 && c + q < N) W[o] = 1; } }
      for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) if (W[b * N + c]) { let e = c; while (e < N && W[b * N + e]) e++; const v = pos.length / 3; pos.push(c * Q, 0, b * Q, e * Q, 0, b * Q, e * Q, 0, (b + 1) * Q, c * Q, 0, (b + 1) * Q); idx.push(v, v + 2, v + 1, v, v + 3, v + 2); c = e; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
      const mt = this._mAgua || (this._mAgua = V3.detalle(new T.MeshLambertMaterial({ color: 0x6f7f74, transparent: true, depthWrite: false, side: T.DoubleSide }), { agua: true, alfa: 0.84 })); a.agua = new T.Mesh(g, mt); a.agua.frustumCulled = false; a.agua.renderOrder = 4; a.agua.position.y = WL - 0.4; this._grupo(j).add(a.agua); return true;
    },
    _quita(a) { for (const k of ['fun', 'agua', 'bola']) if (a[k]) { if (a[k].parent) a[k].parent.remove(a[k]); a[k].traverse((o) => { if (o.geometry) o.geometry.dispose(); }); a[k] = null; } },
    /* ---------- cada paso de simulación ---------- */
    update(j, dt) {
      this.j = j; if (this.alarmaT > 0) { this.alarmaT = Math.max(0, this.alarmaT - dt); if (!this.alarmaT) j.aviso('Fin de la alarma: la gente vuelve a casa'); }
      if (!this.act.length) { if (this.po && (this.po.L.length || this.po.m.visible)) this.po.paso(dt, this._luz()); if (this._ban && !this.alarmaT) this._banner(); return; }
      for (const a of [...this.act]) { if (a.e < a.espera) { a.e += dt; if (a.e >= a.espera) this._empieza(j, a); } else { a.f += dt; this['_' + a.t](j, a, dt); if (a.f >= TIPOS[a.t].dur) this._acaba(j, a); } }
      this.po.paso(dt, this._luz()); if ((this._bT = (this._bT || 0) + dt) > 0.4) { this._bT = 0; this._banner(); }
    },
    _luz() { return 1 - 0.72 * (V3.nightK || 0); },
    _empieza(j, a) {
      if (a.t === 'terremoto') { a.L = this._lotes(j).map((l) => ({ l, d: Math.hypot(l.cx - a.x, l.cz - a.z) })).filter((q) => q.d < a.r).sort((p, q) => p.d - q.d); for (const ch of j.calles.chains) { const p = ch.pts[ch.pts.length >> 1], d = Math.hypot(p.x - a.x, p.z - a.z); if (d < a.r && ch.tp && ch.tp.carriles > 0) { ch.ds = Math.min(1, (ch.ds == null ? 0.15 : ch.ds) + 0.65 * (1 - d / a.r)); ch._dg = null; a.vias = 1; } } if (V3.Audio) V3.Audio.sfx('demoler'); }
      if (a.t === 'incendio') { const L = this._lotes(j).filter((l) => l.estado === 'listo' && !l.fuego).map((l) => [Math.hypot(l.cx - a.x, l.cz - a.z), l]).sort((p, q) => p[0] - q[0]).slice(0, 7).filter((q) => q[0] < 170); const av = j.aviso; j.aviso = () => {}; try { for (const q of L) if (j.vida.incendio(q[1])) a.n0 = (a.n0 || 0) + 1; } finally { j.aviso = av; } a.fu = L.map((q) => q[1]); }
      if (a.t === 'apagon') j.servicios.apagon = TIPOS.apagon.dur; if (a.t === 'meteorito') { const g = new T.Group(), r = new T.Mesh(new T.SphereGeometry(7, 7, 5), new T.MeshBasicMaterial({ color: 0xffb060 })), h = new T.Mesh(new T.SphereGeometry(11, 16, 12), new T.MeshBasicMaterial({ color: 0xff6a1e, transparent: true, opacity: 0.45, depthWrite: false })); g.add(r, h); a.bola = g; this.g.add(g); }
    },
    _tornado(j, a, dt) {
      const D = TIPOS.tornado.dur, u = a.f / D, s = a.lg * u, on = Math.sin(u * 9 + a.gi) * 42; a.px = a.x0 + a.dx * s - a.dz * on; a.pz = a.z0 + a.dz * s + a.dx * on; const y = Math.max(j.mundo.heightAt(a.px, a.pz), V3.CFG.WL), fz = cl(Math.min(a.f / 5, (D - a.f) / 6), 0, 1); a.x = a.px; a.z = a.pz;
      if (!a.fun) { a.fun = embudo(); this.g.add(a.fun); } a.fun.position.set(a.px, y - 1, a.pz); for (const c of a.fun.capas) { c.material.uniforms.uT.value = a.f; c.material.uniforms.uF.value = fz; c.material.uniforms.uL.value = this._luz(); }
      const M = this._mx || (this._mx = new T.Matrix4()), Eu = this._eu || (this._eu = new T.Euler()), q = this._q || (this._q = new T.Quaternion()), p = this._p || (this._p = new T.Vector3()), e = this._e || (this._e = new T.Vector3()); for (let i = 0; i < 46; i++) { const h = ((i * 0.137 + a.f * (0.10 + (i % 7) * 0.012)) % 1), an = i * 2.4 + a.f * (4.6 - h * 2.4), r = 9 + Math.pow(h, 1.6) * 52 + (i % 5) * 2.4; p.set(Math.cos(an) * r, 2 + h * 120, Math.sin(an) * r); q.setFromEuler(Eu.set(a.f * 3 + i, a.f * 2.2 + i * 2, i)); const z = (0.7 + (i % 4) * 0.55) * fz * (1 - h * 0.6); e.set(z * (1 + (i % 3)), z * 0.4, z * 1.3); a.fun.trozos.setMatrixAt(i, M.compose(p, q, e)); } a.fun.trozos.instanceMatrix.needsUpdate = true;
      a.pv = (a.pv || 0) + dt * 60 * fz; while (a.pv > 1) { a.pv--; const an = Math.random() * 6.283, r = 6 + Math.random() * 16, k = 16 + Math.random() * 12; this.po.echa(a.px + Math.cos(an) * r, y + Math.random() * 4, a.pz + Math.sin(an) * r, -Math.sin(an) * k, 2 + Math.random() * 7, Math.cos(an) * k, { v: 1.4 + Math.random() * 1.6, a: 6, b: 16 + Math.random() * 10, c: C(0x9a8a74), op: 0.42 }); }
      if (fz > 0.5) { for (const l of j.edificios.lotes.values()) { if (Math.abs(l.cx - a.px) > 30 || Math.abs(l.cz - a.pz) > 30 || a.hechos.has(l.id) || !l.info || l.especial) continue; const pi = l.info.pisos || 3; this._cae(j, l, a, pi <= 4 ? 0.8 : pi <= 10 ? 0.5 : 0.22); } a.ar = (a.ar || 0) + dt; if (a.ar > 2.2) { a.ar = 0; if (j.arboles.removeInCircle(a.px, a.pz, 24, false)) j.arboles.dirty = true; } }
      const cd = Math.hypot(j.camTarget.x - a.px, j.camTarget.z - a.pz); if (cd < 260) this._tiembla(0.35 * fz * (1 - cd / 260)); a.vi = (a.vi || 0) - dt; if (a.vi < 0 && V3.Audio && V3.Audio.en3d) { a.vi = 0.9; V3.Audio.en3d(a.px, y + 20, a.pz, (d, t) => V3.Audio._rafaga(d, t, 1.4, 'lowpass', 420, 260, 1.1 * fz + 0.01, 0.6)); }
    },
    _inundacion(j, a, dt) {
      const D = TIPOS.inundacion.dur, WL = V3.CFG.WL, u = a.f < 26 ? V3.smoothstep(0, 26, a.f) : a.f < 54 ? 1 : 1 - V3.smoothstep(54, D, a.f); a.niv = u * a.al; a.agua.position.y = WL - 0.4 + (a.al + 0.4) * u + Math.sin(a.f * 0.9) * 0.05 * u;
      if (!a.golpe && a.f > 24) { a.golpe = 1; for (const q of a.moj) { a.mojados = (a.mojados || 0) + 1; const pi = (q.l.info && q.l.info.pisos) || 3, k = cl((q.p - 0.5) * 0.17, 0, 0.62) * (pi <= 3 ? 1 : pi <= 8 ? 0.35 : 0.06); this._cae(j, q.l, a, k); a.gasto += q.p * 60; } }
      a.sp = (a.sp || 0) + dt * 14 * u; while (a.sp > 1 && a.moj.length) { a.sp--; const q = a.moj[(Math.random() * a.moj.length) | 0].l; this.po.echa(q.cx + (Math.random() - 0.5) * 30, a.agua.position.y + 0.4, q.cz + (Math.random() - 0.5) * 30, 2, 0.4, 1, { v: 2.4, a: 1.5, b: 5, c: C(0xe6eeea), op: 0.4 }); }
    },
    _terremoto(j, a, dt) {
      const u = a.f / TIPOS.terremoto.dur, on = a.f * 60, k = V3.Ord.k(j.sim, 'sismo'); this._tiembla(3.2 * Math.sin(Math.min(1, u * 1.3) * Math.PI)); a.i = a.i || 0;
      while (a.i < a.L.length && a.L[a.i].d < on) { const q = a.L[a.i++], pi = (q.l.info && q.l.info.pisos) || 3, p = (1 - q.d / a.r) * 0.42 * (1 + Math.min(0.8, pi / 30)) * k; this._cae(j, q.l, a, p); if (Math.random() < 0.3) this.po.nube(q.l.cx, q.l.y0 || 0, q.l.cz, 8, 3, C(0xa89c8c)); }
      a.so = (a.so || 0) - dt; if (a.so < 0 && V3.Audio && V3.Audio.ctx) { a.so = 0.7; try { V3.Audio._rafaga(V3.Audio.bSfx, V3.Audio.ctx.currentTime + 0.01, 1.1, 'lowpass', 160, 60, 1.2, 0.7); } catch (e) { /* sin sonido */ } }
    },
    _incendio() {},
    _apagon() {},
    _meteorito(j, a, dt) {
      const y = j.mundo.heightAt(a.x, a.z), CA = 3.2, u = a.f / CA; if (a.f < CA) { const q = 1 - u; a.bola.position.set(a.x + q * 520, y + q * 760, a.z - q * 300); a.bola.rotation.x += dt * 4; a.hu = (a.hu || 0) + dt * 130; const b = a.bola.position; while (a.hu > 1) { a.hu--; const f = Math.random() * dt / CA; this.po.echa(b.x + f * 520 + (Math.random() - 0.5) * 6, b.y + f * 760 + (Math.random() - 0.5) * 6, b.z - f * 300, 0, 3, 0, { v: 1.3 + Math.random(), a: 13, b: 26, c: C(Math.random() < 0.5 ? 0xff9a3a : 0x6a5f58), op: 0.6 }); } return; }
      if (!a.imp) { a.imp = 1; this._quita(a); this._tiembla(5); if (V3.Audio) V3.Audio.sfx('demoler'); for (let i = 0; i < 150; i++) { const an = Math.random() * 6.283, k = 10 + Math.random() * 45; this.po.echa(a.x, y + 3, a.z, Math.cos(an) * k, 6 + Math.random() * 40, Math.sin(an) * k, { v: 1.6 + Math.random() * 2.6, a: 9, b: 28, c: C([0xff8a2a, 0xffc050, 0x5e544c, 0x8a7a68][i % 4]), op: 0.75, g: i % 4 < 2 ? 6 : 0 }); }
        const L = this._lotes(j).map((l) => [Math.hypot(l.cx - a.x, l.cz - a.z), l]).filter((q) => q[0] < 95).sort((p, q) => p[0] - q[0]); for (const [d, l] of L) this._cae(j, l, a, d < 45 ? 1 : 0.75 * (1 - (d - 45) / 60)); const av = j.aviso; j.aviso = () => {}; let n = 0; try { for (const [, l] of L) if (n < 3 && j.edificios.lotes.has(l.id) && l.estado === 'listo' && j.vida.incendio(l)) n++; } finally { j.aviso = av; } if (j.arboles.removeInCircle(a.x, a.z, 60, false)) j.arboles.dirty = true; }
      if (a.f < 7.5 && Math.random() < dt * 14) this.po.nube(a.x, y, a.z, 18, 2, C(0x4e4640), { s: 7, k: 2 });
    },
    _acaba(j, a) {
      const D = TIPOS[a.t]; this._quita(a); this.act = this.act.filter((q) => q !== a); const sim = j.sim; if (a.t === 'incendio') a.n = (a.fu || []).filter((l) => !j.edificios.lotes.has(l.id) || l.estado === 'abandonado').length, a.ar = (a.fu || []).filter((l) => l.fuego).length;
      a.gasto += a.n * LIMPIEZA; if (a.gasto) sim.gasto(Math.round(a.gasto)); a.mue = Math.round(a.mue); const pop = Math.max(500, sim.pop || 0), afe = a.sin + a.her * 2; this.pena = Math.min(12, this.pena + cl(afe / pop * 90, a.n ? 0.4 : 0, 8));
      if (a.mue && V3.Muertes) { const L = this._lotes(j).filter((l) => l.info.pop > 0 && Math.hypot(l.cx - a.x, l.cz - a.z) < 500); for (let i = 0; i < Math.min(40, a.mue) && L.length; i++) { const l = L[(Math.random() * L.length) | 0]; l.mu = (l.mu || 0) + a.mue / Math.min(40, a.mue); } }
      if (a.t !== 'apagon') { const r = { t: a.t, f: Math.round(sim.fecha), x: Math.round(a.x), z: Math.round(a.z), n: a.n, s: Math.round(a.salv), h: Math.round(a.her), m: a.mue, g: Math.round(a.gasto), w: a.mojados || undefined, k: a.t === 'incendio' ? a.ar : undefined }; this.hist.unshift(r); this.hist.length = Math.min(8, this.hist.length); j.aviso(D.ic + ' ' + this.resumen(r)); } j.edificios.dirtyOverlay = true; this._banner(); if (V3.Gob) V3.Gob.refrescar();
    },
    resumen(r) { const D = TIPOS[r.t]; if (r.t === 'incendio') return 'Gran incendio: ' + (r.n ? pl(r.n, 'edificio perdido', 'edificios perdidos') + (r.k ? ' y ' + r.k + ' en llamas' : '') : r.k ? pl(r.k, 'edificio sigue', 'edificios siguen') + ' en llamas' : 'los bomberos lo apagaron'); return D.n + ': ' + (r.n ? pl(r.n, 'edificio caído', 'edificios caídos') + (r.w ? ', ' + pl(r.w, 'inundado', 'inundados') : '') + (r.h ? ', ' + pl(r.h, 'herido', 'heridos') : '') + (r.m ? ', ' + pl(r.m, 'muerto', 'muertos') : '') + (r.s ? ' y ' + F(r.s) + ' a salvo en refugios' : '') : r.w ? pl(r.w, 'edificio inundado', 'edificios inundados') + ', ninguno se cayó' : 'no cayó ningún edificio'); },
    /* la cámara tiembla (se llama tras colocarla) */
    camara(j, dt) { const k = this._sac || 0; if (k < 0.02) return; this._sac = k * Math.exp(-dt * 3); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t = performance.now() / 1000, e = Math.min(1.4, j.camDist / 320) * k; j.cam.position.x += Math.sin(t * 47) * e; j.cam.position.y += Math.sin(t * 61 + 2) * e * 0.7; j.cam.position.z += Math.cos(t * 53) * e; },
    /* ---------- cuentas ---------- */
    calcular(j, L, r, pop) {
      const f = j.sim.fecha, dd = this._f == null ? 0 : cl((f - this._f) / 200, 0, 1); this._f = f; this.pena *= Math.exp(-dd / 4); if (this.pena < 0.15) this.pena = 0; if (this.alarma()) r.ingreso *= 0.5;
      let g = 0, s = 0, av = 0; const si = j.servicios.items.filter((i) => i.id === 'e_sirena'); for (const l of L) { const q = (l.info.pop || 0) + (l.info.emp || 0) * 0.5; if (!q) continue; g += q; s += q * ((l.srv && l.srv.ref) || 0); if (si.some((i) => Math.hypot(i.x - l.cx, i.z - l.cz) < R_SIRENA)) av += q; } this.res = { ref: g ? s / g : 0, av: g ? av / g : 0, gente: g, sir: si.length, refs: j.servicios.items.filter((i) => i.id === 'e_refugio').length, bom: j.servicios.items.filter((i) => i.id === 'e_bombeo').length }; return this.res;
    },
    felicidad(add) { if (this.pena > 0.2) add('Desastre reciente', -this.pena); const r = this.res; if (r && r.refs) add('Refugios', r.ref * 1.2); },
    /* ---------- aviso en pantalla ---------- */
    _banner() {
      let e = $('desBanner'); const a = this.act[0]; if (!a && !(this.alarmaT > 0)) { this._ban = 0; if (e) e.classList.remove('on'); return; } this._ban = 1; if (!e) { e = document.createElement('button'); e.id = 'desBanner'; document.body.appendChild(e); e.onclick = () => { const q = this.act[0]; if (q && this.j) this.j.irA(q.x, q.z); }; } e.classList.add('on');
      const f = Math.max(0, a ? Math.ceil(a.espera - a.e) : 0), D = a && TIPOS[a.t], t = !a ? `📢 <b>Alarma</b> · la gente está en los refugios · ${Math.ceil(this.alarmaT)} s` : f > 0 ? `${D.ic} <b>${D.n} en ${f} s</b>${this.res ? ` · ${Math.round(100 * this.res.ref)} % con refugio` : ''}${a.sir ? '' : ' · sin sirena'}` : `${D.ic} <b>${D.n}</b>${a.t === 'inundacion' ? ` · el agua sube ${(a.niv || 0).toFixed(1).replace('.', ',')} m` : ''}${a.n ? ` · ${pl(a.n, 'edificio caído', 'edificios caídos')}` : ''}`; if (this._bt !== t) { this._bt = t; e.innerHTML = t; } e.classList.toggle('va', !!a && f <= 0);
    },
    problemas() { const r = this.res, P = []; if (r && r.gente > 12000 && !r.refs && this.hist.some((h) => h.n > 0)) P.push({ ic: '🛡️', t: 'Tras el último desastre los vecinos piden refugios', g: 1 }); return P; },
    filas(it, fila) { if (it.id === 'e_sirena') return fila('Avisa a', R_SIRENA + ' m a la redonda') + fila('Aviso antes del golpe', AVISO_SIRENA + ' s en vez de ' + AVISO); if (it.id === 'e_bombeo') return fila('Baja el agua', '2,2 m en ' + R_BOMBEO + ' m a la redonda'); const r = this.res; return r ? fila('Gente con refugio cerca', Math.round(100 * r.ref) + ' %') : ''; },
    /* ---------- pestaña de Gobierno ---------- */
    panel(j, G) {
      const r = this.res || { ref: 0, av: 0, sir: 0, refs: 0 }, si = j.servicios.items.filter((i) => i.def.cat === 'em'); G._pines(si.slice(0, 14).map((i) => ({ x: i.x, z: i.z, h: i.id === 'e_sirena' ? 26 : 12, t: `${i.def.ic} ${i.def.n}` })));
      const k = (v, t, c) => `<div><b class="${c || ''}">${v}</b><small>${t}</small></div>`; let h = `<div class="gbK">${k(Math.round(100 * r.ref) + ' %', 'con refugio cerca', r.ref > 0.6 ? 'pos' : r.ref < 0.2 ? 'neg' : '')}${k(Math.round(100 * r.av) + ' %', 'oye la sirena', r.av > 0.6 ? 'pos' : r.av < 0.2 ? 'neg' : '')}${k(r.av > 0.5 ? AVISO_SIRENA + ' s' : AVISO + ' s', 'de aviso')}</div>`;
      h += `<div class="gbBs"><button class="gbP" data-pon="e_refugio">🛡️ Refugio</button><button class="gbP seg" data-pon="e_sirena">📢 Sirena</button><button class="gbP seg" data-pon="e_bombeo">🌀 Bombeo</button></div>`;
      h += `<button class="gbP seg" id="desAl">${this.alarma() ? 'Quitar la alarma' : '📢 Dar la alarma ahora'}</button><h4>Provocar un desastre</h4><div class="desG">${Object.keys(TIPOS).map((t) => `<button data-des="${t}" title="${TIPOS[t].d}"><i class="desI">${V3.Ico.iso('x_' + t)}</i>${TIPOS[t].n}</button>`).join('')}</div><p class="gbA">Elige uno y toca el mapa donde quieres que empiece. No se puede deshacer: guarda antes si te importa la ciudad.</p>`;
      h += `<label class="hitD"><input type="checkbox" id="desAuto" ${j.sim.desastres === 0 ? '' : 'checked'}> Que también lleguen solos</label>`; if (this.hist.length) h += `<h4>Los últimos</h4>${this.hist.map((q) => `<button class="gbB" data-ir="${q.x},${q.z}"><span>${TIPOS[q.t].ic} ${this.resumen(q)}</span><b class="${q.g ? 'neg' : ''}">${q.g ? '−Ⓥ ' + F(q.g) : ''}</b></button>`).join('')}`; return h;
    },
    enlazar(j, G, el) {
      el.querySelectorAll('[data-des]').forEach((b) => { b.onclick = () => { V3.UI.cerrar(); this.elegir(j, b.dataset.des); }; }); const a = el.querySelector('#desAl'), c = el.querySelector('#desAuto'); if (a) a.onclick = () => { this.darAlarma(j); this._banner(); G.pintar(); }; if (c) c.onchange = () => { j.sim.desastres = c.checked ? 1 : 0; };
    },
    elegir(j, t) { if (t === 'apagon') { this.lanzar(j, t, j.camTarget.x, j.camTarget.z); return; } j.setTool({ k: 'desastre', t }); j.aviso(TIPOS[t].ic + ' Toca el mapa donde quieres el ' + TIPOS[t].n.toLowerCase().replace('inundación', 'desborde')); },
    clic(j, t, x, z) { if (this.lanzar(j, t, x, z)) setTimeout(() => { if (j.tool && j.tool.k === 'desastre') j.setTool(null); }, 0); /* al terminar el toque, que aún usa la herramienta */ },
    menu() { return [{ icon: '🌪️', nombre: 'Desastres', items: Object.keys(TIPOS).map((t) => ({ id: 'x_' + t, icon: TIPOS[t].ic, nombre: TIPOS[t].n, desc: TIPOS[t].d + ' No se puede deshacer.', tool: { k: 'desastre', t } })) }]; },
  };
  V3.Des = Des;
  if (V3.Audio) V3.Audio.sirenaCiudad = function (s) { const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime + 0.02, g = c.createGain(), f = c.createBiquadFilter(), o = c.createOscillator(), p = c.createOscillator(); o.type = 'sawtooth'; p.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1300; for (const q of [o, p]) { const k = q === p ? 1.5 : 1; q.frequency.setValueAtTime(150 * k, t); for (let i = 0; i * 5 < s; i++) { q.frequency.linearRampToValueAtTime(470 * k, t + i * 5 + 2.2); q.frequency.linearRampToValueAtTime(230 * k, t + i * 5 + 5); } q.connect(f); q.start(t); q.stop(t + s + 0.6); } g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 1.2); g.gain.setValueAtTime(0.1, t + s - 0.8); g.gain.linearRampToValueAtTime(0.0001, t + s + 0.5); f.connect(g); g.connect(this.bSfx); };

  /* ---------- modelos ---------- */
  const M = (V3.ModelosServ = V3.ModelosServ || {}), HO = () => V3.tint('concreto', 0.05), AM = C(0xf2b71e), NE = C(0x23272b);
  M.refugio = (E, def, SV, H) => { /* búnker bajo tierra vegetal, rampa y puerta blindada */
    const hw = SV.w / 2, hd = SV.d / 2, W = V3.PiezasServ(E, H); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('concreto', 0.18));
    for (let i = 0; i < 5; i++) W.caja(-hw + 3 + i * 0.9, hw - 3 - i * 0.9, -hd + 9 + i * 0.35, hd - 2 - i * 0.9, i * 0.95, (i + 1) * 0.95, V3.tint('hojaClara', -0.12 + i * 0.03)); W.caja(-7, 7, -hd + 6.4, -hd + 10.4, 0, 5.2, HO()); W.caja(-7.5, 7.5, -hd + 6, -hd + 10.6, 5.2, 5.7, V3.tint('concreto', -0.08));
    for (const u of [-4, 4]) { W.caja(u - 2, u + 2, -hd + 6.2, -hd + 6.42, 0, 3.5, C(0x4d5a52)); for (let k = 0; k < 4; k++) W.caja(u - 2, u + 2, -hd + 6.12, -hd + 6.22, 0.3 + k * 0.85, 0.5 + k * 0.85, k % 2 ? AM : NE); W.caja(u - 0.12, u + 0.12, -hd + 6, -hd + 6.2, 1.6, 2.1, AM); }
    W.caja(-1.3, 1.3, -hd + 6.15, -hd + 6.42, 1.9, 4.5, C(0x1f6fb5)); W.caja(-0.8, 0.8, -hd + 6.05, -hd + 6.16, 2.3, 3.3, C(0xffffff)); W.tubo([-1, -hd + 6.08, 3.3], [0, -hd + 6.08, 4.15], 0.12, C(0xffffff)); W.tubo([1, -hd + 6.08, 3.3], [0, -hd + 6.08, 4.15], 0.12, C(0xffffff));
    for (const [u, v] of [[-6, 4], [6, 4], [0, 7]]) { W.cil(u, v, 0.5, 4.2, 2.4, C(0xb8bec4)); W.cil(u, v, 0.9, 6.4, 0.35, C(0x8a9097)); } for (let i = 0; i < 6; i++) W.caja(-hw + 2 + i * 1.1, -hw + 2.9 + i * 1.1, -hd + 2, -hd + 3, 0, 0.6 + (i % 2) * 0.35, C(0xc4ad7c)); W.caja(hw - 5.4, hw - 2.2, -hd + 2, -hd + 4.2, 0, 2.1, C(0x5a7a68)); W.arbol(-hw + 2, hd - 2, 0.7); W.arbol(hw - 2, -hd + 7, 0.7);
  };
  M.sirena = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = V3.PiezasServ(E, H); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('grava', 0)); W.caja(-1.1, 1.1, -1.1, 1.1, 0, 0.5, HO()); W.cil(0, 0, 0.32, 0.5, 19.5, C(0xb8bec4), 0.2); for (let i = 0; i < 9; i++) W.caja(0.3, 0.8, -0.05, 0.05, 2 + i * 1.8, 2.08 + i * 1.8, C(0x8a9097));
    W.cil(0, 0, 1.3, 19.6, 0.25, C(0x8a9097)); for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const a = i * 1.5708 + k * 0.785, y = 20.6 + k * 1.5; W.tubo([Math.cos(a) * 0.3, Math.sin(a) * 0.3, y], [Math.cos(a) * 1.1, Math.sin(a) * 1.1, y], 0.3, AM); W.tubo([Math.cos(a) * 1.1, Math.sin(a) * 1.1, y], [Math.cos(a) * 1.7, Math.sin(a) * 1.7, y], 0.58, AM); W.tubo([Math.cos(a) * 1.7, Math.sin(a) * 1.7, y], [Math.cos(a) * 1.74, Math.sin(a) * 1.74, y], 0.48, NE); } W.cil(0, 0, 0.9, 22.9, 0.3, C(0xd23a2c)); W.caja(-0.7, 0.7, 1.3, 2.1, 0.1, 1.9, C(0x6a8a78)); W.tubo([0, 1.4, 1.9], [0, 0.3, 3], 0.05, NE);
  };
  M.bombeo = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = V3.PiezasServ(E, H), AZ = C(0x2c6fa8); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('concreto', 0.12)); const a = H.R(-hw + 2, 1, -hd + 5, hd - 2); E.block(a, H.y0, H.y0 + 6.5, { fac: 'ladrillo', tint: C(0xe9dcc8), floorH: 6.5, roof: C(0x6a7a84) }); E.base(a, H.y0); W.puerta(a, 0.5, { w: 3, h: 3.4 }); W.caja(-hw + 1.8, 1.2, -hd + 4.8, -hd + 5.02, 4.6, 5.5, AZ);
    W.caja(3, hw - 1.4, 1.5, hd - 1.6, 0, 1.4, HO()); W.caja(3.5, hw - 1.9, 2, hd - 2.1, 1.38, 1.46, C(0x3f7f96)); for (let i = 0; i < 3; i++) { const u = 4 + i * 3; W.tubo([u, -hd + 6, 1], [u, 2.6, 1], 0.55, AZ); W.tubo([u, 2.6, 1], [u, 2.6, 2.6], 0.55, AZ); W.tubo([u, 2.6, 2.4], [u, 4.2, 2.4], 0.55, AZ); W.cil(u, -hd + 5.4, 0.95, 0, 2.5, C(0x3f8f5a)); W.cil(u, -hd + 5.4, 0.5, 2.5, 0.7, C(0x2a3038)); W.cil(u, -1, 0.75, 0.2, 1.7, C(0xd23a2c)); } W.tubo([1, -hd + 7.2, 1], [hw - 2, -hd + 7.2, 1], 0.4, AZ); W.arbol(-hw + 1.8, -hd + 2.2, 0.7); W.arbol(-hw + 7, -hd + 2.2, 0.65);
  };
})();
