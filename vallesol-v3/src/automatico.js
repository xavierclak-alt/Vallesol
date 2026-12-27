/* Vallesol v3 — vista de seguimiento automática: la cámara baja a la calle y va saltando sola de una persona a un auto, un autobús, un tren o un barco, con tomas distintas,
   como una película de la ciudad. La interfaz sigue a la vista; abajo hay una barra con a quién se sigue y los botones (qué seguir, duración, quedarse, siguiente y salir). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, $ = (i) => document.getElementById(i), cl = V3.clamp, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), uno = (L) => L[(Math.random() * L.length) | 0], esc = (s) => String(s).replace(/[<>&"]/g, '');
  /* tomas: dy = giro respecto a la marcha (π = desde delante) · d = distancia · h = altura · g = giro lento (rad/s) */
  const TOMAS = [{ y: 0, d: 1, h: 0.34 }, { y: 0.75, d: 1.05, h: 0.3 }, { y: -0.75, d: 1.05, h: 0.3 }, { y: 1.5, d: 1.1, h: 0.22 }, { y: 2.6, d: 1.15, h: 0.24 }, { y: -2.6, d: 1.15, h: 0.24 }, { y: 0.4, d: 2.3, h: 1.35, g: 0.05 }, { y: 0.5, d: 1.5, h: 0.6, g: 0.1 }];
  const QUE = [['todo', 'Todo'], ['gente', 'Personas'], ['veh', 'Vehículos']], DUR = [10, 20, 40], IC = { bus: ['🚌', 'Autobús'], tranvia: ['🚋', 'Tranvía'], tren: ['🚆', 'Tren'], carga: ['🚂', 'Tren de carga'], ferry: ['⛴️', 'Ferry'], mono: ['🚝', 'Monorriel'], cable: ['🚡', 'Teleférico'] };
  const A = {
    on: false, que: 'todo', dur: 20,
    abrir(j, persona) {
      if (this.on || !j.mundo || j.cargando) return; if (V3.Manejo.on) V3.Manejo.salir(true); if (V3.Foto.on) V3.Foto.cerrar(); j.setTool(null); V3.UI.cerrar(); this.j = j; this.on = true; this.quieto = false; this.ult = ''; this.e = null; this.ox = 0; this.oy = 0; this.zo = 1; this.na = 0; this.pu = null;
      this.ant = { d: j.camDist, p: j.camPitch, y: j.camYaw, fov: j.cam.fov, near: j.cam.near, vel: j.vel }; if (j.vel !== 1) j.setVel(1); document.body.classList.add('auto'); this._ui(); this.siguiente(persona);
    },
    salir(callado, deja) {
      if (!this.on) return; const j = this.j, a = this.ant, C = V3.Ciud, per = this.e && this.e.per; this.on = false; document.body.classList.remove('auto'); const e = $('autoV'); if (e) e.remove(); const c = j.cam; c.fov = a.fov; c.near = a.near; c.updateProjectionMatrix(); j.camDist = cl(a.d, 160, 420); j.camPitch = cl(a.p, 0.25, 1.45); j.camYaw = a.y; if (!per || (callado && !deja)) C.cerrar(); this.e = null; if (!callado && j.vel !== a.vel) j.setVel(a.vel);
    },
    /* ---------- a quién seguir ---------- */
    _gente() {
      const j = this.j, C = V3.Ciud, L = [...j.edificios.lotes.values()].filter((l) => l.info && l.info.pop > 0 && l.estado === 'listo'), pie = this.ap = !this.ap; /* uno a pie, uno en auto */ for (let i = 0; i < 18 && L.length; i++) { const p = C.persona(j, uno(L), (Math.random() * 40) | 0), t = C.toca(p, j.hora).a, a = t === 'casa' || (pie && i % 2) ? (p.oci ? 'oci' : 'tra') : t; if (!C._obj(p, a)) continue; const o = C._obj(p, a), d = Math.hypot(C._x(o) - p.casa.cx, C._z(o) - p.casa.cz); if (pie && i < 14 && d > 380) continue; C.aPie = pie; const e = this._persona(p, a); C.aPie = false; if (e && (!pie || e.L < 2 || i > 14)) return e; } C.cerrar(); return null;
    },
    _persona(p, a) {
      const C = V3.Ciud; if (!(p === C.p && p.est === 'viaje')) { C.poner(p); p.x = p.casa.cx; p.z = p.casa.cz; if (!C._sale(p, a) || !p.viaje || p.viaje.len < 45) return null; if (p.viaje.pie) { p.viaje.v = p.et === 4 ? 1.2 : 1.6; /* de cerca camina a paso normal */ } C.update(p.j, 0.05); } C.sigue = false; const ex = !p.viaje.pie; let yv = p.ry || 0; if (p.x == null) return null;
      return { per: p, L: ex ? 4.5 : 1.7, H: ex ? 1.5 : 1.7, ic: ex ? '🚗' : '🚶', n: p.nom + ' ' + p.ape, sub: () => p.edad + ' años · ' + C.ahora(p).replace(/^\S+ /, ''), pos: () => { if (C.p !== p || p.est !== 'viaje') return null; yv = p.ry; return { x: p.x, y: p.y, z: p.z, h: yv }; } };
    },
    _auto() {
      const j = this.j, t = j.trafico, L = t ? t.cars.filter((c) => c.st === 'ch' && !c.tun && !c.dead && c.v > 2) : []; if (!L.length) return null; const c = uno(L), m = V3.Veh.L[c.kind] || {}; let yv = Math.atan2(c.hx, c.hz);
      return { L: c.L, H: m.H || 1.6, ic: m.ic || '🚗', n: m.n || 'Auto', sub: () => { const v = c.viaje; return v && v.m ? 'Viaje: ' + String(v.m).toLowerCase() : Math.round(c.v * 3.6) + ' km/h'; }, pos: () => { if (c.dead || c.tun || !t.cars.includes(c)) return null; const l = (c.ap || 0) * 0.9 + (c.lat || 0) + (c.esq || 0); yv = Math.atan2(c.hx, c.hz); return { x: c.x - c.hz * l, y: c.y, z: c.z + c.hx * l, h: yv, v: c.v }; } };
    },
    _linea() {
      const j = this.j, L = []; for (const l of (j.transporte && j.transporte.lineas) || []) { if (l.tipo === 'metro' || l.sinRuta) continue; for (const b of l.buses || []) { const m = b.mesh; if (m && m.position && (m.position.x || m.position.z)) L.push([l, b]); } } if (!L.length) return null; const [l, b] = uno(L), m = b.mesh, t = IC[l.tipo || 'bus'] || IC.bus, gr = l.tipo && l.tipo !== 'bus', q = new T.Vector3(), d = new T.Vector3(); let u = null, h = null;
      return { L: Math.min(gr ? 17 : 11, 17), H: 3.2, ic: t[0], n: l.nombre || t[1], sub: () => (b.wait > 0 ? 'En la parada' : t[1] + ' en camino'), pos: () => { if (!j.transporte.lineas.includes(l) || !l.buses.includes(b) || !m.parent) return null; m.updateWorldMatrix(true, false); m.getWorldPosition(q); if (l.tipo !== 'mono' && l.tipo !== 'cable' && q.y < j.mundo.heightAt(q.x, q.z) - 3) return null; /* bajo tierra */ if (h == null) { d.set(0, 0, 1).applyQuaternion(m.quaternion); h = Math.atan2(d.x, d.z); } if (u) { const s = Math.hypot(q.x - u.x, q.z - u.z); if (s > 40) return null; if (s > 0.05) h = Math.atan2(q.x - u.x, q.z - u.z); } if (!u || Math.hypot(q.x - u.x, q.z - u.z) > 0.05) u = { x: q.x, z: q.z }; return { x: q.x, y: q.y, z: q.z, h }; } };
    },
    _servicio() {
      const j = this.j, L = (j.vida ? j.vida.movs : []).filter((m) => !m.dead && m.mesh && m.mesh.userData.veh && m.wait <= 0 && m.len > 120); if (!L.length) return null; const m = L.find((q) => q.sirena) || uno(L), v = m.mesh.userData.veh, N = { patrulla: ['🚓', 'Patrulla'], ambulancia: ['🚑', 'Ambulancia'], bomberos: ['🚒', 'Bomberos'], basura: ['🚛', 'Camión de basura'], escolar: ['🚌', 'Autobús escolar'], funebre: ['⚰️', 'Carro fúnebre'], furgon: ['🚐', 'Furgoneta'] }[v.id] || ['🚚', 'Vehículo de servicio'];
      return { L: v.L, H: v.H, ic: N[0], n: N[1], sub: () => (m.sirena ? 'Va a una emergencia' : m.wait > 0 ? 'Trabajando' : 'De servicio'), pos: () => { if (m.dead || !j.vida.movs.includes(m)) return null; const p = m.mesh.position; return { x: p.x, y: p.y, z: p.z, h: m.mesh.rotation.y }; } };
    },
    siguiente(persona) {
      if (!this.on) return; let e = null; if (persona && persona.casa) { const C = V3.Ciud, t = C.toca(persona, this.j.hora).a; e = this._persona(persona, t === 'casa' ? (persona.oci ? 'oci' : 'tra') : t); } const F = this.que === 'gente' ? ['_gente'] : this.que === 'veh' ? ['_linea', '_auto', '_servicio'] : ['_gente', '_auto', '_gente', '_linea', '_servicio'], n = this.na++;
      for (let i = 0; !e && i < F.length; i++) { const k = F[(n + i) % F.length]; e = this[k](); if (e && k !== '_gente') { V3.Ciud.cerrar(); } if (e && !e.pos()) e = null; } this.t = 0; this.ox = 0; this.oy = 0; this.pu = null; this.e = e; this.reint = 0; if (!e) { this._txt(); return; }
      const p = e.pos(), S = TOMAS.filter((q) => q !== this.to); this.to = uno(S); this.h = p.h; this.k = 1; this.cp = null; this.giro = 0; for (let i = 0; i < 6 && this._tapa(p); i++) this.to = uno(S); this._txt();
    },
    _donde(p) { const o = this.to, e = this.e, b = e.L > 9 ? 9 + e.L * 0.75 : e.L < 2 ? 4.6 : 7.4 + e.L * 0.25, a = this.h + o.y + this.ox + this.giro, d = b * o.d * this.zo; return { x: p.x - Math.sin(a) * d, z: p.z - Math.cos(a) * d, y: p.y + e.H * 0.6 + Math.max(0.2, b * o.h * this.zo + this.oy * d) }; },
    /* algo tapa la vista: la cámara, o la mitad del camino, cae dentro de un edificio */
    _tapa(p) { const c = this._donde(p), dentro = (k) => { const x = p.x + (c.x - p.x) * k, z = p.z + (c.z - p.z) * k, l = this._lote(x, z); return !!l && p.y + (c.y - p.y) * k < (l.y0 || 0) + l.info.h + 1; }; return dentro(1) || dentro(0.55); },
    _lote(x, z) { const j = this.j; if (!this._ce || this._ce.n !== j.edificios.lotes.size) { const m = new Map(); for (const l of j.edificios.lotes.values()) { if (!l.info || !l.poly) continue; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of l.poly) { const X = q.x == null ? q[0] : q.x, Z = q.z == null ? q[1] : q.z; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Z); d = Math.max(d, Z); } for (let i = Math.floor(a / 40); i <= Math.floor(b / 40); i++) for (let k = Math.floor(c / 40); k <= Math.floor(d / 40); k++) { const g = i * 8192 + k; let L = m.get(g); if (!L) m.set(g, (L = [])); L.push(l); } } this._ce = { n: j.edificios.lotes.size, m }; } for (const l of this._ce.m.get(Math.floor(x / 40) * 8192 + Math.floor(z / 40)) || []) if (j.edificios.lotes.has(l.id) && V3.insidePoly(l.poly, x, z)) return l; return null; },
    /* ---------- cada cuadro ---------- */
    camara(j, dt) {
      if (!this.on) return; if (this.j !== j) { this.salir(true); return; } if (j.tool) { this.salir(true); return; } this._mano(j); let e = this.e, p = e && e.pos(); if (e && !p) { this.siguiente(); e = this.e; p = e && e.pos(); } if (!p) { if ((this.reint += dt) > 2) this.siguiente(); return; }
      if (j.vel) this.t += dt; if (!this.quieto && this.t > this.dur) { this.siguiente(); e = this.e; p = e && e.pos(); if (!p) return; } this.h += ang(p.h - this.h) * Math.min(1, dt * 2.2); this.giro += (this.to.g || 0) * dt; const q = this._donde(p), ta = this._tapa(p); this.k += ((ta ? 0.42 : 1) - this.k) * Math.min(1, dt * (ta ? 9 : 2)); const k = this.k; let x = p.x + (q.x - p.x) * k, z = p.z + (q.z - p.z) * k, y = q.y + (1 - k) * 2.2; y = Math.max(y, j.mundo.heightAt(x, z) + 0.9);
      const c = j.cam, s = this.cp ? Math.min(1, dt * 7) : 1; this.cp = this.cp || { y }; this.cp.y += (y - this.cp.y) * s; c.position.set(x, this.cp.y, z); c.lookAt(p.x, p.y + e.H * 0.62, p.z); const fv = e.L < 2 ? 42 : 48; if (c.fov !== fv || c.near !== 0.6) { c.fov = fv; c.near = 0.6; c.updateProjectionMatrix(); } j.camTarget.set(p.x, p.y, p.z); j.camDist = 105; j.camYaw = Math.atan2(x - p.x, z - p.z); j.camPitch = 0.6; this.pu = { x: p.x, z: p.z, y: j.camYaw }; if ((this._tt = (this._tt || 0) - dt) < 0) { this._tt = 0.5; this._txt(); }
    },
    /* si el jugador arrastra o acerca el mapa, gira y acerca la toma sin soltar a quien se sigue */
    _mano(j) { const u = this.pu; if (!u) return; const c = j.camTarget, w = ang(j.camYaw - u.y), r = (c.x - u.x) * Math.cos(u.y) - (c.z - u.z) * Math.sin(u.y); this.ox += w + cl(r, -40, 40) * 0.04; this.oy = cl(this.oy + (j.camPitch - 0.6), -0.4, 1.4); this.zo = cl(this.zo * j.camDist / 105, 0.55, 5); if (Math.abs(w) + Math.abs(r) + Math.abs(j.camDist - 105) > 0.02) this.t = Math.min(this.t, this.dur - 4); },
    /* ---------- pantalla ---------- */
    _ui() {
      const e = document.createElement('div'); e.id = 'autoV'; e.innerHTML = `<div id="auTx"></div><div id="auBo"><button data-u="que" title="Qué seguir"></button><button data-u="dur" title="Cuánto dura cada uno"></button><button data-u="qui" title="Quedarse con este"></button><button data-u="sig" title="Siguiente (N)">⏭</button><button data-u="x" title="Salir (Esc)">✕</button></div>`; document.body.appendChild(e); this._bot(); e.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => this._hace(b.dataset.u); });
    },
    _hace(k) { if (k === 'x') { this.salir(); return; } if (k === 'sig') this.siguiente(); else if (k === 'qui') { this.quieto = !this.quieto; this.t = 0; } else if (k === 'dur') { this.dur = DUR[(DUR.indexOf(this.dur) + 1) % DUR.length]; this.t = 0; } else if (k === 'que') { this.que = QUE[(QUE.findIndex((q) => q[0] === this.que) + 1) % QUE.length][0]; this.na = 0; this.siguiente(); } this._bot(); },
    _bot() { const e = $('auBo'); if (!e) return; const b = (k) => e.querySelector(`[data-u=${k}]`); b('que').textContent = QUE.find((q) => q[0] === this.que)[1]; b('dur').textContent = this.dur + ' s'; b('qui').textContent = this.quieto ? '🔓 Soltar' : '📌 Quedarse'; b('qui').classList.toggle('on', this.quieto); },
    _txt() { const e = $('auTx'); if (!e) return; const q = this.e, h = q ? `<span>${q.ic}</span><div><b>${esc(q.n)}</b><small>${esc(q.sub())}</small></div>` : '<div><b>Buscando a quién seguir</b><small>Hace falta gente o tráfico en la ciudad</small></div>'; if (h !== this.ult || !e.firstChild) { this.ult = h; e.innerHTML = h; } },
  };
  addEventListener('keydown', (e) => { if (!A.on || e.ctrlKey || e.metaKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return; const k = String(e.key || '').toLowerCase(); if (k === 'escape') { e.stopImmediatePropagation(); A.salir(); } else if (k === 'n') { e.stopImmediatePropagation(); A._hace('sig'); } }, true);
  V3.Auto = A;
})();
