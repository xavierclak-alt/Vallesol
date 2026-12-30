/* Vallesol v3 — ambiente y distritos: contaminación, ruido, acuífero, mercancías, clima y distritos con políticas. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, CELL = 32;
  const POL = [['limpia', '🏭 Industria limpia', 'La industria del distrito contamina la mitad'], ['ahorro', '💡 Ahorro de energía', 'Los edificios del distrito gastan 15 % menos luz'], ['recicla', '♻️ Reciclaje obligatorio', 'Genera 30 % menos basura'], ['tranquilo', '🤫 Zona tranquila', 'El ruido del distrito baja a la mitad']];
  const DCOL = [V3.PAL.c_e0553a, V3.PAL.c_3a8fe0, V3.PAL.c_e0b43a, V3.PAL.c_4ad06a, V3.PAL.c_b05ae0, V3.PAL.c_3ad0c8];
  const CLIMAS = [['sol', '☀️', 'Soleado'], ['nube', '⛅', 'Nublado'], ['lluvia', '🌧️', 'Lluvia'], ['calor', '🥵', 'Ola de calor'], ['frio', '🥶', 'Ola de frío'], ['nieve', '🌨️', 'Nieve']];
  const SELLOS = [], nucleo = (rc) => { const K = []; for (let a = -rc; a <= rc; a++) for (let b = -rc; b <= rc; b++) { const d = Math.hypot(a, b) / (rc + 0.5); if (d < 1) K.push(a, b, 1 - d); } return K; }; /* peso de cada casilla alrededor de un foco: se calcula una vez por radio */
  class Ambiente {
    constructor(j) {
      this.j = j; const SZ = V3.CFG.SZ; this.N = Math.ceil(SZ / CELL) + 1; this.poll = new Float32Array(this.N * this.N); this.ruido = new Float32Array(this.N * this.N);
      this.mp = 0; this.mr = 0; this.dist = new Map(); this.pol = {}; this.verDistritos = false; this.acu = null; this.acuMax = 1; this.clima = 0; this.climaT = 99; this.kEn = 1; this.kAg = 1; this.merc = { prod: 0, dem: 0 };
      this.dg = new T.Group(); j.scene.add(this.dg); this.dm = null; this.lluvia = null; this.llT = 0;
    }
    /* ---------- distritos ---------- */
    _k(x, z) { return Math.floor(x / CELL) + ',' + Math.floor(z / CELL); }
    distritoEn(x, z) { return this.dist.size === 0 ? 0 : this.dist.get(this._k(x, z)) || 0; }
    pintar(x, z, r, id) { if (!this.j.mundo.propia) return; for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++) for (let b = Math.floor((z - r) / CELL); b <= Math.floor((z + r) / CELL); b++) { const cx = (a + 0.5) * CELL, cz = (b + 0.5) * CELL; if (Math.hypot(cx - x, cz - z) > r + 8 || !this.j.mundo.propia(cx, cz)) continue; if (id) this.dist.set(a + ',' + b, id); else this.dist.delete(a + ',' + b); } this.distV++; this._malla(); }
    distV = 0; /* cambia al pintar */
    politicas(d) { return this.pol[d] || (this.pol[d] = { limpia: false, ahorro: false, recicla: false, tranquilo: false }); }
    _malla() {
      if (this.dm) { this.dg.remove(this.dm); this.dm.geometry.dispose(); this.dm = null; } if (!this.verDistritos || !this.dist.size) return; const pos = [], col = [], idx = [], m = this.j.mundo;
      for (const [k, id] of this.dist) { const [a, b] = k.split(',').map(Number), c = new T.Color(DCOL[(id - 1) % DCOL.length]), v0 = pos.length / 3, q = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]]; for (const [i, jj] of q) { const x = i * CELL, z = jj * CELL; pos.push(x, Math.max(m.heightAt(x, z), V3.CFG.WL) + 1.3, z); col.push(c.r, c.g, c.b, 0.42); } idx.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx); this.dm = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false })); this.dm.renderOrder = 6; this.dm.frustumCulled = false; this.dg.add(this.dm);
    }
    mostrarDistritos(v) { if (this.verDistritos === v) return; this.verDistritos = v; this._malla(); }
    /* ---------- contaminación y ruido ---------- */
    _sello(g, x, z, rc, f) { const N = this.N, ci = Math.floor(x / CELL), cj = Math.floor(z / CELL), K = SELLOS[rc] || (SELLOS[rc] = nucleo(rc)); for (let i = 0; i < K.length; i += 3) { const a = ci + K[i], b = cj + K[i + 1]; if (a >= 0 && b >= 0 && a < N && b < N) g[b * N + a] += f * K[i + 2]; } }
    _en(g, x, z) { const N = this.N, fx = x / CELL - 0.5, fz = z / CELL - 0.5, a = Math.floor(fx), b = Math.floor(fz); if (a < 0 || b < 0 || a >= N - 1 || b >= N - 1) return 0; const tx = fx - a, tz = fz - b; return (g[b * N + a] * (1 - tx) + g[b * N + a + 1] * tx) * (1 - tz) + (g[(b + 1) * N + a] * (1 - tx) + g[(b + 1) * N + a + 1] * tx) * tz; }
    calcular(L, r, pop) {
      const J = this.j, S = J.servicios, N = this.N; this.poll.fill(0); this.ruido.fill(0); let prod = 0, dem = 0;
      const fp = (x, z) => { const d = this.distritoEn(x, z); return d ? this.politicas(d) : null; };
      for (const l of L) { const i = l.info, z = i.zona, e = i.emp || 0, po = fp(l.cx, l.cz);
        if (z === 3 && l.estado !== 'abandonado') { const f = (i.dens === 1 ? 0.3 : 1) * Math.min(6, e / 60) * (po && po.limpia ? 0.5 : 1) * V3.Ord.k(J.sim, 'poll'); this._sello(this.poll, l.cx, l.cz, 4, f); this._sello(this.ruido, l.cx, l.cz, 3, f * 0.6 * (po && po.tranquilo ? 0.5 : 1)); prod += e * (i.dens === 1 ? 1.3 : 1.0); }
        if (z === 2) dem += e * 0.8; dem += (i.pop || 0) * 0.04; }
      for (const it of S.items) { const id = it.id, f = { carbon: 4, petroleo: 3.5, gas: 2, vertedero: 3 }[id]; if (f) this._sello(this.poll, it.x, it.z, 5, f); if (it.def.hum) { this._sello(this.poll, it.x, it.z, 5, it.def.hum * V3.Ord.k(J.sim, 'poll')); this._sello(this.ruido, it.x, it.z, 3, it.def.hum * 0.4); } if (it.def.crem) this._sello(this.poll, it.x, it.z, 3, 0.8); if (it.def.cat === 'en' && it.def.en > 100 && !it.def.limpia) this._sello(this.ruido, it.x, it.z, 3, 1.2); if (id === 'n_bar' && it.abierto !== false) this._sello(this.ruido, it.x, it.z, 2, 0.8); if (it.def.cat === 'pa') this._sello(this.poll, it.x, it.z, 3, -0.8); }
      if (S.G) for (const ch of S.G.chs) { const n = ch.pts.length, c = Math.max(1, ch.tp.carriles || 1); const carga = 0.4 + Math.min(2, ch._rat || 0); for (let k = 0; k < n; k += Math.max(1, Math.round(CELL / Math.max(6, ch.len / n)))) { const p = ch.pts[k], po = fp(p.x, p.z); this._sello(this.ruido, p.x, p.z, c >= 4 ? 3 : 2, 0.35 * c * carga * V3.ruidoVia(ch) * (po && po.tranquilo ? 0.5 : 1)); } }
      const nn = (v, k) => Math.max(0, Math.min(1, v / k));
      const oR = V3.Ord.k(J.sim, 'ruido'); let tp = 0, tr = 0, w = 0; for (const l of L) { const pv = nn(this._en(this.poll, l.cx, l.cz) - 0.05 * Math.sqrt(Math.max(0, (S.res && S.res.cob && S.res.cob.par) || 0)), 4), rv = nn(this._en(this.ruido, l.cx, l.cz) * oR, 4); const pd = fp(l.cx, l.cz); l.poll = pd && pd.verde ? pv * 0.8 : pv; l.ruido = pd && pd.ocio ? Math.min(1, rv * 1.3 + 0.05) : rv; const q = (l.info.pop || 0) + 1; tp += pv * q; tr += rv * q; w += q; }
      this.mp = w ? tp / w : 0; this.mr = w ? tr / w : 0;
      /* mercancías: la industria produce, el comercio y los hogares consumen; la diferencia se exporta o se importa */
      this.merc = { prod, dem }; const dif = prod - dem; r.merc = { prod, dem, ing: dif > 0 ? dif * 0.3 : dif * 0.5 }; r.ingreso += r.merc.ing;
      /* acuífero: las bombas lo vacían; llueve y el agua tratada lo recarga */
      const sm = J.sim; if (this.acu == null) { this.acuMax = 250000 * Math.pow(V3.CFG.KP || 1, 2) + 150000; this.acu = this.acuMax * 0.8; }
      const dd = this._f == null ? 0 : Math.max(0, (sm.fecha - this._f) / 200); this._f = sm.fecha;
      const bombas = S.items.filter((i) => i.def.id === 'bomba'); let cap = 0; for (const b of bombas) cap += b.def.ag * S.fprod(b);
      const uso = Math.min(cap, r.ag.dem * 0.8), rec = this.acuMax * 0.01 * (this.clima === 2 ? 3 : 1) + (r.al.prod > 0 ? Math.min(r.al.prod, r.al.dem) * 0.5 : 0) - this.mp * this.acuMax * 0.004;
      this.acu = Math.max(0, Math.min(this.acuMax, this.acu + (rec - uso) * dd)); this.acuK = this.acu / this.acuMax; this.usoAcu = uso;
    }
    /* ---------- clima ---------- */
    update(dt) {
      const J = this.j; this.climaT += dt; { const c = V3.Cal.clima(J); if (this.climaT > 90 && c !== this.clima) { this.clima = c; if (c > 2) J.aviso(CLIMAS[c][2]); } } /* sigue la previsión; quien lo cambie a mano (desastres, foto) pone climaT a 0 y manda 90 s */
      this.kEn = V3.Cal.aire(J) * V3.Inv.k(J); this.kAg = (this.clima === 3 ? 1.2 : this.clima === 2 ? 0.9 : 1) * V3.Cal.agua(J);
      const ll = this.clima === 2; if (ll && !this.lluvia) this._lluvia(); if (this.lluvia) { this.lluvia.visible = ll; if (ll) { const c = J.camTarget, P = this.lluvia.geometry.attributes.position, A = P.array, h = 120; this.llT += dt; const sp = 220 * dt; for (let i = 0; i < A.length; i += 6) { A[i + 1] -= sp; A[i + 4] -= sp; if (A[i + 1] < c.y - 5) { const dx = (Math.random() - 0.5) * 420, dz = (Math.random() - 0.5) * 420, y = c.y + h * (0.5 + Math.random()); const l = A[i + 4] - A[i + 1]; A[i] = c.x + dx; A[i + 3] = A[i] - l * 0.16; A[i + 2] = A[i + 5] = c.z + dz; A[i + 1] = y; A[i + 4] = y + l; } else { A[i] += sp * 0.16; A[i + 3] += sp * 0.16; } } P.needsUpdate = true; } }
    }
    _lluvia() { /* rayas finas, inclinadas por el viento, que se apagan en las puntas y a lo lejos */
      const n = 2600, A = new Float32Array(n * 6), B = new Float32Array(n * 2), c = this.j.camTarget; for (let i = 0; i < n; i++) { const x = c.x + (Math.random() - 0.5) * 420, z = c.z + (Math.random() - 0.5) * 420, y = c.y + Math.random() * 140, l = 3 + Math.random() * 5; A.set([x, y, z, x - l * 0.16, y + l, z], i * 6); B[i * 2] = 0.35 + Math.random() * 0.65; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('luz', new T.BufferAttribute(B, 1));
      this.lluvia = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float luz; varying float vA; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vA = luz * clamp(1.15 + p.z / 700.0, 0.12, 1.0); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(0.86, 0.92, 0.97, vA * 0.85); }' })); this.lluvia.frustumCulled = false; this.dg.add(this.lluvia); }
    chip() { const c = CLIMAS[this.clima], a = this.acuK == null ? 1 : this.acuK; return `<span class="chip" title="Clima: ${c[2]}">${c[1]}</span>${V3.Inv.chip(this.j)}<span class="chip${a < 0.25 ? ' mal' : ''}" title="Acuífero: ${Math.round(a * 100)} % (las bombas lo vacían, la lluvia y el agua tratada lo recargan)">🌊 ${Math.round(a * 100)}%</span><span class="chip${this.mp > 0.5 ? ' mal' : ''}" title="Contaminación media ${Math.round(this.mp * 100)} % · ruido medio ${Math.round(this.mr * 100)} %">🏭 ${Math.round(this.mp * 100)}%</span>`; }
    /* vista de contaminación o ruido por casillas */
    malla(tipo) { const g = tipo === 'cont' ? this.poll : this.ruido, pos = [], col = [], idx = [], N = this.N, m = this.j.mundo, C = tipo === 'cont' ? [0.55, 0.35, 0.1] : [0.6, 0.3, 0.8];
      for (let b = 0; b < N - 1; b++) for (let a = 0; a < N - 1; a++) { const v = Math.min(1, g[b * N + a] / 4); if (v < 0.04) continue; const v0 = pos.length / 3; for (const [i, jj] of [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]]) { const x = i * CELL, z = jj * CELL; pos.push(x, Math.max(m.heightAt(x, z), V3.CFG.WL) + 1.2, z); col.push(C[0], C[1], C[2], 0.6 * v); } idx.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2); }
      if (!idx.length) return null; const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(col, 4)); ge.setIndex(idx); return ge; }
    toSave() { const cells = []; for (const [k, id] of this.dist) { const [a, b] = k.split(',').map(Number); cells.push([(a + 0.5) * CELL, (b + 0.5) * CELL, id]); } return { cells, pol: this.pol, nom: this.nomD && Object.keys(this.nomD).length ? this.nomD : undefined, acu: this.acu == null ? undefined : Math.round(this.acu), clima: this.clima }; }
    fromSave(d) { if (!d) return; this.distV++; if (d.nom && typeof d.nom === 'object') { this.nomD = {}; for (const k in d.nom) if (/^[1-6]$/.test(k)) this.nomD[k] = String(d.nom[k]).slice(0, 24); } if (Array.isArray(d.cells)) for (const [x, z, id] of d.cells) this.dist.set(this._k(x, z), id); if (d.pol) this.pol = d.pol; if (Number.isFinite(d.acu)) { this.acuMax = 250000 * Math.pow(V3.CFG.KP || 1, 2) + 150000; this.acu = Math.min(d.acu, this.acuMax); } if (Number.isFinite(d.clima)) this.clima = d.clima; }
  }
  Ambiente.POL = POL; Ambiente.DCOL = DCOL; Ambiente.CLIMAS = CLIMAS; V3.Ambiente = Ambiente;
})();
