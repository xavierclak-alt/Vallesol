/* Vallesol v3 — Mover y Girar edificios.
   Servicios y edificios únicos: se levantan y se sueltan en cualquier sitio válido con el ángulo que se quiera (R / Mayús+R, o los botones).
   Edificios de un lote: se mueven a otra parcela libre de su misma zona; «Girar» pasa el frente al siguiente lado que da a una calle. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, $ = (i) => document.getElementById(i);
  const PASO = Math.PI / 12; /* 15° */
  const M = {
    mv: null, mesh: null, bar: null,

    /* ---------- utilidades ---------- */
    _poly(j, pts, rgb, a) {
      if (!this.mesh) { this.mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, side: T.DoubleSide })); this.mesh.renderOrder = 29; this.mesh.frustumCulled = false; j.scene.add(this.mesh); }
      if (!pts) { this.mesh.visible = false; return; }
      const pos = [], col = [], idx = [], m = j.mundo; let cx = 0, cz = 0; for (const q of pts) { cx += q[0]; cz += q[1]; } cx /= pts.length; cz /= pts.length;
      pos.push(cx, m.heightAt(cx, cz) + 1.2, cz); col.push(rgb[0], rgb[1], rgb[2], a); for (const q of pts) { pos.push(q[0], m.heightAt(q[0], q[1]) + 1.2, q[1]); col.push(rgb[0], rgb[1], rgb[2], a); }
      for (let i = 0; i < pts.length; i++) idx.push(0, 1 + i, 1 + (i + 1) % pts.length);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx);
      this.mesh.geometry.dispose(); this.mesh.geometry = g; this.mesh.visible = true;
    },
    _circ(x, z, r) { const a = []; for (let i = 0; i < 20; i++) a.push([x + Math.cos(i / 20 * 6.2832) * r, z + Math.sin(i / 20 * 6.2832) * r]); return a; },
    _loteUnico(j, l) { return l && l.parcelas && l.parcelas.length === 1 && !l.manzanaCompleta && l.estado !== 'obra'; },
    _alCalle(j, x, z) { return !!j.calles.cercano(x, z, 60, (c) => c.cls === 'via' && !c.nivel); },
    /* ¿cabe el servicio con este sitio y ángulo? */
    _sitio(j, it, x, z, rot) {
      const S0 = j.servicios, def = it.def, S = { x, z, rot, w: it.w, d: it.d, padre: it, def };
      S.y0 = j.mundo.heightAt(x, z) + 0.2; const near = j.calles.cercano(x, z, 60, (c) => c.cls === 'via' && !c.nivel); if (near && Math.abs(near.p.y - S.y0) < 4) S.y0 = near.p.y + 0.2;
      let razon = S0._motivo(S, def); if (!razon && !def.libre && !this._alCalle(j, x, z)) razon = 'Debe estar cerca de una calle';
      S.ok = !razon; S.razon = razon; return S;
    },
    _quitarServicio(j, it) { const S0 = j.servicios, i = S0.items.indexOf(it); const spec = S0.toSave()[i]; S0.demoler(it); return spec; },
    _ponerServicio(j, spec) { const S0 = j.servicios, n0 = S0.items.length; S0.fromSave([spec]); return S0.items.length > n0 ? S0.items[S0.items.length - 1] : null; },
    _mover(j, it, S) {
      const S0 = j.servicios, spec = this._quitarServicio(j, it), viejo = { ...spec };
      if (S.derriba) j._quitarZona(0, 0, 0, S.derriba.parcelas);
      S0._nivelar(S, it.def);
      const nuevo = this._ponerServicio(j, { ...spec, x: +S.x.toFixed(2), z: +S.z.toFixed(2), r: +S.rot.toFixed(4), y: +S.y0.toFixed(2), L: S.L || spec.L, ac: S.ac || undefined });
      if (!nuevo) { this._ponerServicio(j, viejo); j.aviso('No se pudo mover: se quedó donde estaba'); return false; }
      j.manz.recalc(); j.edificios.dirtyOverlay = true; if (S0.vista) S0._vistaMalla(); if (S0.calcular && it.pk) S0.calcular(j.sim.pop, j.sim.empleos);
      j._undoPush && j._undoPush('mover ' + it.def.n, () => { const cur = S0.items.find((o) => o.id === nuevo.id && Math.abs(o.x - nuevo.x) < 0.05 && Math.abs(o.z - nuevo.z) < 0.05); if (cur) this._quitarServicio(j, cur); this._ponerServicio(j, viejo); j.manz.recalc(); j.edificios.dirtyOverlay = true; if (S0.vista) S0._vistaMalla(); });
      return true;
    },
    _rotulo(j, txt) { j.aviso && j.aviso(txt); },

    /* ---------- barra ---------- */
    _barra(j, on) {
      if (!this.bar) {
        const b = document.createElement('div'); b.id = 'mvBar'; b.className = 'oculto';
        b.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:60;display:flex;gap:8px;align-items:center;background:rgba(24,28,34,.92);border:1px solid #4a5560;border-radius:12px;padding:8px 12px;color:#e8eef4;font:13px system-ui;box-shadow:0 4px 18px #0008';
        b.innerHTML = '<span id="mvTxt" style="margin-right:6px"></span><button data-a="izq">⟲</button><button data-a="der">⟳</button><button data-a="calle">🛣️ A la calle</button><button data-a="ok">✓ Soltar</button><button data-a="no">✕</button>';
        b.querySelectorAll('button').forEach((x) => { x.style.cssText = 'background:#2f3944;color:#fff;border:1px solid #55626f;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit'; x.onmousedown = (e) => e.stopPropagation(); x.onpointerdown = (e) => e.stopPropagation(); x.onclick = (e) => { e.stopPropagation(); this._accion(x.dataset.a); }; });
        document.body.appendChild(b); this.bar = b;
      }
      this.bar.classList.toggle('oculto', !on); this.bar.style.display = on ? 'flex' : 'none';
    },
    _accion(a) {
      const j = this.j; if (!j || !this.mv) return; const mv = this.mv;
      if (a === 'izq' || a === 'der') { mv.rot += (a === 'der' ? 1 : -1) * (mv.t === 's' ? PASO : Math.PI / 2); this.cursor(j, j.tool, j.hoverPt); }
      else if (a === 'calle' && mv.t === 's') { const h = j.hoverPt || { x: mv.it.x, z: mv.it.z }, S = j.servicios.colocacion(h.x, h.z, mv.it.def); if (S && S.rot != null) { mv.rot = S.rot; mv.ax = S.x; mv.az = S.z; mv.pegado = true; this.cursor(j, j.tool, j.hoverPt); } }
      else if (a === 'ok') { if (j.hoverPt) this.clic(j, j.hoverPt, true); }
      else if (a === 'no') this.cancelar(j);
    },
    cancelar(j) { this.mv = null; this._barra(j, false); this._poly(j, null); if (j.servicios) j.servicios.ocultarFantasma(); },

    /* ---------- entrada ---------- */
    teclas(j) {
      if (this._tk) return; this._tk = true; this.j = j;
      V3.Entrada.cierra('mover', () => { const t = this.j.tool; return !!(t && t.k === 'mover' && this.mv); }, () => this.cancelar(this.j), 0);
      addEventListener('keydown', (e) => {
        const t = this.j.tool; if (!t || t.k !== 'mover' || !this.mv) return;
        if (e.key === 'r' || e.key === 'R') { this._accion(e.shiftKey ? 'izq' : 'der'); e.preventDefault(); }
        else if (e.key === 'Enter') { this._accion('ok'); e.preventDefault(); }
      });
    },
    /* clic con la herramienta */
    clic(j, h, first) {
      if (!first) return; this.teclas(j); this.j = j; const t = j.tool, girar = t.m === 'girar'; if (this.mv && this.mv.m !== t.m) this.cancelar(j);
      if (!this.mv) {
        const it = j.servicios.en(h.x, h.z, 0.5), l = it ? null : j._loteEn(h.x, h.z), lote = l && l.poly && V3.insidePoly(l.poly, h.x, h.z) ? l : null;
        if (it) {
          if (!girar) { this.mv = { t: 's', it, rot: it.rot, m: t.m }; this._barra(j, true); for (const b of this.bar.querySelectorAll('button')) b.style.display = b.dataset.a === 'calle' && it.def.libre ? 'none' : ''; $('mvTxt').textContent = it.def.n + ' · mueve el cursor y suelta · R gira · Esc cancela'; this.cursor(j, t, h); return; }
          const S = this._sitio(j, it, it.x, it.z, it.rot + Math.PI / 2); if (!S.ok) { j.aviso('No se puede girar aquí: ' + S.razon.toLowerCase()); return; }
          if (this._mover(j, it, S)) j.aviso(it.def.n + ' girado 90°'); return;
        }
        const pa = j.transporte ? this._paradaEn(j, h.x, h.z) : null;
        if (pa && !lote) {
          if (girar) { this._paradaGirar(j, pa); return; }
          if (j.transporte.cur) { j.aviso('Termina primero la línea que estás trazando'); return; }
          this.mv = { t: 'p', l: pa.l, i: pa.i, m: t.m }; this._barra(j, true); for (const b of this.bar.querySelectorAll('button')) b.style.display = b.dataset.a === 'ok' || b.dataset.a === 'no' ? '' : 'none'; $('mvTxt').textContent = 'Mueve la parada junto a la calle (o la vía) y suelta · Esc cancela'; this.cursor(j, t, h); return;
        }
        if (!lote) { j.aviso('Haz clic en un servicio, una parada o un edificio'); return; }
        if (!this._loteUnico(j, lote)) { j.aviso(lote.estado === 'obra' ? 'Espera a que termine la obra' : 'Solo se mueven o giran edificios de un solo lote (no manzanas ni lotes unidos)'); return; }
        if (girar) { this._girarLote(j, lote); return; }
        this.mv = { t: 'l', lote, p: lote.parcelas[0], rot: 0, m: t.m }; this._barra(j, true); $('mvTxt').textContent = 'Elige otra parcela libre de la misma zona · Esc cancela'; for (const b of this.bar.querySelectorAll('button')) b.style.display = b.dataset.a === 'ok' || b.dataset.a === 'no' ? '' : 'none'; this.cursor(j, t, h); return;
      }
      const mv = this.mv;
      if (mv.t === 'p') { if (this._paradaMover(j, mv.l, mv.i, h.x, h.z)) this.cancelar(j); return; }
      if (mv.t === 's') {
        const S = this._sitio(j, mv.it, mv.pegado && mv.ax != null ? mv.ax : h.x, mv.pegado && mv.az != null ? mv.az : h.z, mv.rot); if (!S.ok) { j.aviso(S.razon); return; }
        if (this._mover(j, mv.it, S)) { j.aviso(mv.it.def.n + ' movido'); this.cancelar(j); }
      } else {
        const p2 = j.manz.parcelaEn(h.x, h.z), mot = this._motivoParcela(j, mv, p2); if (mot) { j.aviso(mot); return; }
        if (this._moverLote(j, mv, p2)) this.cancelar(j);
      }
    },
    _paradaEn(j, x, z) {
      let best = null, bd = 7; for (const l of j.transporte.lineas) l.paradas.forEach((q, i) => { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = { l, i }; } }); return best;
    },
    /* mueve una parada reutilizando la colocación normal (que la pega a la calle o a la vía) sobre una línea provisional */
    _paradaMover(j, l, i, x, z) {
      const TR = j.transporte, old = l.paradas[i], tipo = l.tipo || 'bus', dinero0 = j.sim.dinero; if (!old) return false;
      if (l.paradas.some((q, k) => k !== i && Math.hypot(q.x - x, q.z - z) < 30)) { j.aviso('Las paradas de una línea van separadas al menos 30 m'); return false; }
      TR.cur = { id: -1, tipo, c: l.c, paradas: [] }; let ok = false; j._sinTramo = 1; try { ok = TR.clic(x, z, tipo); } finally { j._sinTramo = 0; var tmp = TR.cur; TR.cur = null; }
      const nq = tmp && tmp.paradas[0]; if (!ok || !nq) { j.sim.dinero = dinero0; return false; }
      const otra = l.paradas.find((q, k) => k !== i); if ((tipo === 'tren' || tipo === 'carga') && otra && otra.ch !== nq.ch) { V3.Estaciones.quitar(j, nq); j.sim.dinero = dinero0; j.aviso('Las estaciones de una línea de tren van sobre la misma vía'); return false; }
      if (l.paradas.some((q, k) => k !== i && Math.hypot(q.x - nq.x, q.z - nq.z) < 30)) { V3.Estaciones.quitar(j, nq); j.sim.dinero = dinero0; j.aviso('Las paradas de una línea van separadas al menos 30 m'); return false; }
      V3.Estaciones.quitar(j, old); j.sim.dinero = dinero0; nq.nombre = old.nombre; nq.espera = old.espera;
      if (old.sup) { V3.Estaciones.quitar(j, nq); nq.sup = true; TR._parada(l, nq); } else V3.Estaciones.marcador(j, l, nq);
      l.paradas[i] = nq; if (nq.sup === undefined && old.sup) nq.sup = true; TR._ruta(l); if (l.sinRuta && V3.Elev.es(tipo)) { V3.Estaciones.quitar(j, nq); l.paradas[i] = old; TR._parada(l, old); TR._ruta(l); j.aviso(V3.Elev.porque[tipo] + ': la estación vuelve a su sitio'); return false; } if (tipo === 'tele') j.manz.recalc(); TR._cambio(); j.aviso('Parada movida'); return true;
    },
    _paradaGirar(j, pa) {
      if (V3.Elev.es(pa.l.tipo)) { j.aviso('Esta estación se orienta sola según su línea'); return; }
      const q = pa.l.paradas[pa.i], c = j.calles.cercano(q.x, q.z, 40, (ch) => ch.cls === (['tren', 'carga'].includes(pa.l.tipo || 'bus') ? 'rail' : 'via')); if (!c) { j.aviso('No encuentro la calle de esta parada'); return; }
      const sg = (q.x - c.p.x) * -c.p.tz + (q.z - c.p.z) * c.p.tx, off = Math.abs(sg) || 4, nx = -c.p.tz * (sg >= 0 ? 1 : -1), nz = c.p.tx * (sg >= 0 ? 1 : -1);
      if (this._paradaMover(j, pa.l, pa.i, c.p.x - nx * off, c.p.z - nz * off)) j.aviso('Parada pasada al otro lado de la calle');
    },
    _motivoParcela(j, mv, p2) {
      const p = mv.p; if (!p2 || p2 === p) return 'Elige otra parcela libre'; if (p2.estado !== 'vacio') return 'Esa parcela ya está ocupada';
      if (!p2.zona) return 'Esa parcela no tiene zona: zonifícala antes'; if (p2.sinAcceso) return 'Esa parcela no llega a ninguna calle';
      if (p2.zona !== p.zona) return 'Debe ser una parcela de la misma zona (' + ((V3.TIPOS_ZONA && 0) || 'misma categoría') + ')';
      return '';
    },
    _moverLote(j, mv, p2) {
      const l = mv.lote, p = mv.p, f = j._ficha(l), pers = p.pers ? { ...p.pers } : null;
      j._apuntar && 0; j.edificios.demoler(l);
      p2.pers = pers; const f2 = { ...f, c: [[+p2.cx.toFixed(2), +p2.cz.toFixed(2)]], v: undefined, y: undefined, q: pers || undefined };
      const N0 = j.edificios.lotes.size; j._restaurarEdificios([f2]);
      if (j.edificios.lotes.size === N0) { p2.pers = null; j._restaurarEdificios([f]); j.aviso('No cabe ahí: se quedó donde estaba'); return false; }
      p.pers = null; j.edificios.dirtyOverlay = true;
      j._undoPush && j._undoPush('mover edificio', () => { const nl = p2.lote; if (nl) j.edificios.demoler(nl); p2.pers = null; p.pers = pers; j._restaurarEdificios([f]); j.edificios.dirtyOverlay = true; });
      j.aviso('Edificio movido'); return true;
    },
    _girarLote(j, l) {
      const p = l.parcelas[0], poly = p.poly, n = poly.length, M0 = j.manz; let hecho = null;
      for (let k = 1; k < n && !hecho; k++) {
        const P = poly.slice(k).concat(poly.slice(0, k)), a = P[0], b = P[1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) continue;
        const c = j.calles.cercano((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 40, V3.viaFrente); if (!c || c.borde > 14) continue;
        const r = M0._parcelaManual(P, true, true); if (r.p) hecho = { r: r.p, P, k };
      }
      if (!hecho) { j.aviso('Este edificio solo da a una calle: no hay otro lado hacia donde girarlo'); return; }
      const f = j._ficha(l), vieja = {}; const K = ['front', 'rear', 'poly', 'nA', 'nB', 'tA', 'tB', 'd', 'nM', 'tM', 'dalta', 'frente']; for (const k of K) vieja[k] = p[k];
      const pers = p.pers ? { ...p.pers } : null, rec = p.rec && p.rec.poly ? p.rec.poly : null;
      const aplicar = (src, polyRec) => { j.edificios.demoler(l); for (const k of K) p[k] = src[k]; if (p.rec && polyRec) p.rec.poly = polyRec.map((q) => [+q[0].toFixed(2), +q[1].toFixed(2)]); p.pers = pers; const N0 = j.edificios.lotes.size; j._restaurarEdificios([{ ...f, q: pers || undefined, v: undefined, y: undefined }]); return j.edificios.lotes.size > N0; };
      if (!aplicar(hecho.r, hecho.P)) { aplicar(vieja, rec || poly); j.aviso('No se pudo girar: se quedó como estaba'); return; }
      j.edificios.dirtyOverlay = true; j.aviso('Edificio girado: ahora mira a otra calle');
      j._undoPush && j._undoPush('girar edificio', () => { const nl = p.lote; if (nl) { const g = nl; j.edificios.demoler(g); } for (const k of K) p[k] = vieja[k]; if (p.rec && rec) p.rec.poly = rec; p.pers = pers; j._restaurarEdificios([{ ...f, q: pers || undefined, v: undefined, y: undefined }]); j.edificios.dirtyOverlay = true; });
    },

    /* ---------- vista previa (la llama main._cursor) ---------- */
    cursor(j, t, h) {
      if (!t || t.k !== 'mover') { if (this.mv) this.cancelar(j); else if (this.mesh && this.mesh.visible) this._poly(j, null); return false; }
      this.teclas(j); this.j = j; if (this.mv && this.mv.m !== t.m) this.cancelar(j); const mv = this.mv;
      if (j.cur) j.cur.visible = false; if (j.anillos) j.anillos.visible = false;
      if (!h) { this._poly(j, null); if (j.servicios) j.servicios.ocultarFantasma(); return true; }
      if (!mv) {
        if (j.servicios) j.servicios.ocultarFantasma();
        const it = j.servicios.en(h.x, h.z, 0.5), pa = !it && j.transporte ? this._paradaEn(j, h.x, h.z) : null;
        if (pa) { const q = pa.l.paradas[pa.i]; this._poly(j, this._circ(q.x, q.z, 4), [0.4, 0.75, 1], 0.5); return true; }
        if (it) { this._poly(j, V3.obbCorners(it, 0.6), [0.4, 0.75, 1], 0.45); return true; }
        const l = j._loteEn(h.x, h.z); if (l && l.poly && V3.insidePoly(l.poly, h.x, h.z)) this._poly(j, l.poly, this._loteUnico(j, l) ? [0.4, 0.75, 1] : [1, 0.6, 0.3], 0.45); else this._poly(j, null);
        return true;
      }
      if (mv.t === 'p') { if (j.servicios) j.servicios.ocultarFantasma(); this._poly(j, this._circ(h.x, h.z, 4), [0.42, 0.88, 0.54], 0.55); return true; }
      if (mv.t === 's') {
        this._poly(j, null); const S = this._sitio(j, mv.it, mv.pegado && mv.ax != null ? mv.ax : h.x, mv.pegado && mv.az != null ? mv.az : h.z, mv.rot);
        if (mv.pegado && (Math.hypot(h.x - mv.ax, h.z - mv.az) > 25)) mv.pegado = false;
        j.servicios.mostrarFantasma(h, mv.it.def, S);
      } else {
        if (j.servicios) j.servicios.ocultarFantasma(); const p2 = j.manz.parcelaEn(h.x, h.z), mot = this._motivoParcela(j, mv, p2);
        if (p2 && p2 !== mv.p) this._poly(j, p2.poly, mot ? [1, 0.4, 0.35] : [0.42, 0.88, 0.54], 0.5); else this._poly(j, mv.lote.poly, [0.4, 0.75, 1], 0.4);
      }
      return true;
    },
  };
  V3.Mover = M;
})();
