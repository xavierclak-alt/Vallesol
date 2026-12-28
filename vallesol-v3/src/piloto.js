/* Vallesol v3 — piloto automático del modo Manejar: el vehículo del jugador entra en el tráfico como un auto más (carriles, semáforos, altos, trenes, obras)
   y va hacia su encargo o de paseo. Al tocar las flechas o los pedales el jugador toma el control; si los suelta un rato, vuelve a ir solo. */
(function () {
  'use strict';
  const V3 = window.V3, M = V3.Manejo, $ = (i) => document.getElementById(i), cl = V3.clamp, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), uno = (a) => a[(Math.random() * a.length) | 0], VUELVE = 6;
  const P = {
    c: null, fijo: false, /* c = su auto dentro del tráfico (null = maneja el jugador) · fijo = el jugador pidió manejar siempre él */
    empieza() { this.c = null; this.fijo = false; this.qui = 0; this.esp = 4; this.no = false; this.mal = 0; this.malK = ''; this.entra(); },
    /* mete el vehículo en el carril más cercano que vaya hacia donde mira */
    entra(sinEsta) {
      const j = M.j, t = j.trafico, U = V3.Trafico.util, p = M.p; if (!t || !j.calles) return false; if (t.ref !== j.calles.chains) t._grafo(); this.sale(); let b = null; const hx = Math.sin(p.h), hz = Math.cos(p.h);
      for (const ch of t.chV) {
        if (ch.len < 14) continue; let k = -1, bd = 70 + ch.hw; for (let i = 0; i < ch.pts.length; i++) { const q = ch.pts[i], d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 6; if (d < bd) { bd = d; k = i; } } if (k < 0) continue; const q = ch.pts[k], s0 = q.s + (p.x - q.x) * q.tx + (p.z - q.z) * q.tz;
        for (const dir of [1, -1]) { if (sinEsta === ch.id + '|' + dir) continue; const A = dir > 0 ? ch.cutA : ch.cutB, B = ch.len - (dir > 0 ? ch.cutB : ch.cutA), l = M.L / 2; if (B - A < 8) continue; const d = cl(dir > 0 ? s0 : ch.len - s0, A + 1, Math.max(A + 1, B - l - 1.5));
          for (const c of U.lanesFor(ch, dir)) { const o = U.pose(ch, dir, c, d, 0.1), e = Math.hypot(o.x - p.x, o.z - p.z) + Math.abs(o.y - p.y) * 6 + (1 - (o.hx * hx + o.hz * hz)) * 9; if (!b || e < b.e) b = { e, ch, dir, c, d, o }; } } }
      if (!b) return false; const X = M.X, c = { jug: 1, id: t.cid++, kind: 0, L: M.L, lat: 0, col: M.ex.mesh.userData.col, st: 'ch', v: cl(M.v, 0, 14), wait: 0, stuck: 0, hasOcc: false, pitch: 0, vf: cl(M.D.v / 34, 0.85, 1.2) * (M.sir ? 1.2 : 1), x: b.o.x, y: b.o.y, z: b.o.z, py: b.o.y, hx: b.o.hx, hz: b.o.hz, viaje: null, tun: b.o.tunel, X };
      t._enCadena(c, b.ch, b.dir, b.c, b.d); if (!t._elegir(c)) return sinEsta ? false : this.entra(b.ch.id + '|' + b.dir); t.cars.push(c); this.c = c; const f = Math.hypot(p.x - c.x, p.z - c.z); /* llega a su carril poco a poco */ this.dx = f < 28 ? p.x - c.x : 0; this.dz = f < 28 ? p.z - c.z : 0; this.dh = f < 28 ? ang(p.h - Math.atan2(c.hx, c.hz)) : 0; this.lle = 0; this.des = null; this.pin = null; this.va(); return true;
    },
    sale() { const c = this.c, t = M.j && M.j.trafico; this.c = null; if (!c || !t) return; c.dead = 1; for (const n of t.nodes.values()) { if (n.occ === c) n.occ = null; } t.cars = t.cars.filter((q) => q !== c); },
    /* el jugador toma o devuelve el control */
    toma(fijo) { if (this.c) { M.v = this.c.v; this.sale(); const e = M.enc; if (e) { const R = M._ruta(M.p, e.P[e.i].q); if (R) { M._pinta(R); e.t = Math.max(e.t, R.len / 7.8 + 25); } } } this.fijo = !!fijo; this.qui = 0; M.V = null; this.rotulo(); },
    cambia() { if (this.c) this.toma(true); else { this.fijo = false; this.no = false; M.keys = {}; if (!this.entra()) M.j.aviso('Desde aquí no puede seguir solo: acércalo a una calle'); this.rotulo(); } },
    /* ---------- a dónde va ---------- */
    va() {
      const c = this.c, j = M.j, t = j.trafico; if (!c) return; this.lle = 0; c.meta = null; c.viaje = null; const e = M.enc; let d = null;
      if (e) { const q = e.P[e.i].q, k = j.calles.cercano(q.x, q.z, 60, (h) => h.cls === 'via' && h.tp.carriles > 0 && h.len > 14); if (k) d = { ch: k.ch, s: k.p.s, x: q.x, z: q.z }; }
      else { const D = t._destinos(), L = D.casa.concat(D.trab, D.tienda).filter((q) => { const r = Math.hypot(q.x - c.x, q.z - c.z); return r > 200 && r < 1800; }); if (L.length) d = uno(L); }
      this.des = d; if (!d) return; d = this.des = { ...d, s: cl(d.s, d.ch.cutA + 4, Math.max(d.ch.cutA + 4, d.ch.len - d.ch.cutB - M.L / 2 - 3)) };
      if (c.st === 'ch' && c.ch === d.ch) { const m = c.dir > 0 ? d.s : c.ch.len - d.s; if (m > c.d + 3 + c.v * c.v / 5) { c.meta = m; this.traza(); return; } }
      c.viaje = { o: null, d, m: '', ruta: null, i: 0 }; if (c.st === 'ch' && !c.hasOcc && c.d1 - c.d > 6 + c.v) { const n = c.next, d1 = c.d1; c.d1 = Math.max(c.d0, c.ch.len - (c.dir > 0 ? c.ch.cutB : c.ch.cutA)); if (!t._elegir(c)) { c.next = n; c.d1 = d1; } }
    },
    /* pinta en la calle el camino que de verdad va a hacer */
    traza() {
      const c = this.c, U = V3.Trafico.util, d = this.des, R = [], sig = (ch, dir, a, b, la) => { const L = U.lanesFor(ch, dir), k = la != null ? la : L.length ? L[L.length >> 1] : 0; for (let s = a; ; s = Math.min(b, s + 9)) { const q = U.pose(ch, dir, k, s, 0); R.push({ x: q.x, y: q.y, z: q.z }); if (s >= b) break; } }; if (!M.enc || !d) return;
      const f = (ch, dir) => ch.len - (dir > 0 ? ch.cutB : ch.cutA); if (c.st === 'ch') sig(c.ch, c.dir, Math.min(c.d, f(c.ch, c.dir)), c.meta != null ? Math.max(c.d, c.meta) : Math.max(c.d, f(c.ch, c.dir)), c.c);
      if (c.meta == null && c.viaje && c.viaje.ruta) { const K = c.viaje.ruta; for (let i = Math.max(0, c.viaje.i - 1); i < K.length; i++) { const [id, en] = K[i].split(':'), ch = M.j.calles.chains.find((q) => String(q.id) === id); if (!ch) return; const dir = en === '0' ? 1 : -1, a = Math.min(dir > 0 ? ch.cutA : ch.cutB, ch.len / 2), u = i === K.length - 1; sig(ch, dir, a, Math.max(a, u ? (dir > 0 ? d.s : ch.len - d.s) : f(ch, dir))); } }
      if (R.length > 1) { R.len = 0; for (let i = 1; i < R.length; i++) R.len += Math.hypot(R[i].x - R[i - 1].x, R[i].z - R[i - 1].z); M._pinta(R); }
    },
    /* ---------- cada cuadro: copia la posición de su auto del tráfico ---------- */
    paso(dt) {
      let c = this.c; const j = M.j, t = j.trafico, p = M.p; if (c.dead || !t.cars.includes(c)) { /* se rehizo la red o la calle se acaba: busca otro carril */ const k = c.ch.id + '|' + c.dir; this.c = null; if (!this.entra(c.dead ? k : null)) { this.fijo = true; M.v = 0; j.aviso('La calle termina aquí: toma tú el control'); this.rotulo(); return; } c = this.c; }
      const k = Math.exp(-dt * 1.5), hc = Math.atan2(c.hx, c.hz), la = ((c.lat || 0) + (c.esq || 0)) * V3.mano, x = c.x - c.hz * la, z = c.z + c.hx * la; this.dx *= k; this.dz *= k; this.dh *= Math.exp(-dt * 2.6); const h0 = p.h, X = x + this.dx, Z = z + this.dz; M.km += Math.min(5, Math.hypot(X - p.x, Z - p.z)); p.x = X; p.z = Z; p.y += (c.y - p.y) * Math.min(1, dt * 14); if (Math.abs(p.y - c.y) > 2.5) p.y = c.y; { const e = ang(hc + this.dh - p.h), m = (0.5 + Math.min(2.6, c.v * 0.55)) * dt; p.h += cl(e * Math.min(1, dt * 14), -m, m); } /* gira como un auto, nunca de golpe */
      const gr = ang(p.h - h0) / dt, ac = c.v - M.v; M.v = c.v; M.st = 0; M.tun = !!c.tun; if (M.tm) M.tm.visible = M.tun; M.pit = (M.pit || 0) + (-c.pitch - (M.pit || 0)) * Math.min(1, dt * 8); M.roll += (cl(gr * c.v * 0.006, -0.05, 0.05) - M.roll) * Math.min(1, dt * 6); M.ex.freno = !!c.fr; M.ex.sir = M.sir ? M : null; c.vf = cl(M.D.v / 34, 0.85, 1.2) * (M.sir ? 1.2 : 1);
      /* el camino calculado se pinta en cuanto lo hay */
      const r = c.viaje && c.viaje.ruta; if (r && r !== this.pin) { this.pin = r; this.traza(); }
      if (this.des && c.meta == null && !c.viaje) { /* desde aquí no hay camino: sigue rodando y lo busca otra vez en la calle siguiente */ this.mal += dt; if (c.st === 'ch' && this.malK !== c.key) { this.malK = c.key; if (this.mal > 0.5) this.va(); } if (this.mal > 45 && M.enc) { this.mal = 0; M._fin(false, 'No hay camino por las calles hasta allí'); } } else { this.mal = 0; this.malK = c.key; }
      if (c.meta != null) { const f = Math.min(c.meta, c.d1 - 1) - c.d, pa = M.enc && M.enc.P[M.enc.i].para; if (!M.enc) { if (f < 30) this.va(); } else if (f < (pa ? 1.6 : 9)) this.lle = 1; }
      if (!M.enc && M.D.en !== 'reloj' && !this.no && (this.esp -= dt) < 0) { this.esp = 14; M.pedir(true); } M._pone(dt); M._encargo(dt); M._suena(ac > 0.02 ? 1 : 0);
    },
    /* cuánto sube la cámara de atrás si otro auto queda entre ella y el vehículo */
    alto(d, al) { const t = M.j.trafico, p = M.p, hx = Math.sin(M.ch0), hz = Math.cos(M.ch0); if (!t || M.tun) return 0; let s = 0; for (const o of t.cars) { if (o.jug || o.tun || Math.abs(o.y - p.y) > 2) continue; const x = o.x - p.x, z = o.z - p.z; if (x * x + z * z > 500) continue; const f = x * hx + z * hz; if (f < 0 && f > -d - o.L / 2 - 1 && Math.abs(-x * hz + z * hx) < 1.7) s = Math.max(s, (t.mod[o.kind].H || 1.6) + 1.3 - al); } return s; },
    /* mientras maneja el jugador: si suelta todo un rato, el vehículo sigue solo */
    suelto(dt, toca) { if (this.fijo) return; this.qui = toca ? 0 : this.qui + dt; if (this.qui > VUELVE) { this.qui = 0; if (!this.entra()) this.fijo = true; this.rotulo(); } },
    rotulo() { const e = $('mjM'), b = $('manejo') && $('manejo').querySelector('[data-m="aut"]'); if (b) b.classList.toggle('on', !!this.c); if (!e) return; const n = Math.ceil(VUELVE - this.qui), t = this.c ? '🤖 Va solo' : this.fijo ? '🎮 Manejas tú' : n < VUELVE ? `🎮 Manejas tú · sigue solo en ${n} s` : '🎮 Manejas tú'; if (t !== e.textContent) e.textContent = t; },
  };
  V3.Piloto = P;
})();
