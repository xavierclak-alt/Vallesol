/* Vallesol v3 — corredores saturados: junta los tramos seguidos que van llenos, dice si el freno es la calle o un cruce y propone una obra.
   El efecto de cada obra se calcula con el tráfico de ahora (flujo.js); después de hacerla, parte de los autos puede cambiar de ruta. */
(function () {
  'use strict';
  const V3 = window.V3, TIPOS = V3.TIPOS_VIA, TAU = Math.PI * 2, LLENO = 0.9, SIGUE = 0.75;
  const edif = (n) => n + (n === 1 ? ' edificio' : ' edificios');
  const otro = (e, tipo) => (tipo ? { ch: { tp: TIPOS[tipo], tipo, cls: 'via', rot: 0 }, carr: V3.Trafico.util.lanesFor({ tp: TIPOS[tipo] }, e.dir).length } : e);
  const capDe = (e, tipo) => { if (!tipo) return e.cap; const o = otro(e, tipo); return o.carr * V3.porCarril(o.ch); };

  class Corredores {
    constructor(tr) { this.tr = tr; this.j = tr.j; }
    /* carga de un arco con el flujo suavizado; `ob` = obra hipotética {tipos: Map(cadena → perfil), rot: Map(nodo → carriles del anillo), sem: Set(nodo), pref: Map(nodo → brazos que no paran, con altos)} */
    carga(e, ob) {
      const F = V3.flujoCruce, G = this.G, k = G.k || 1, tipo = ob && ob.tipos && ob.tipos.get(e.ch), tramo = (e.fq || 0) / (capDe(e, tipo) * k); return { tramo, cruce: (e.fq || 0) > 0 ? this._cruce(e, ob, F) / k : 0 };
    }
    _cruce(e, ob, F) {
      const N = this.G.nod[e.b]; if (ob && ob.rot && ob.rot.has(e.b)) return this._comoRotonda(e, N, ob.rot.get(e.b));
      let t = N.t; const ent = N.ent.map((x) => { const tp = ob && ob.tipos && ob.tipos.get(x.ch); return { e: x, q: x.fq || 0, carr: tp ? otro(x, tp).carr : x.carr, hw: tp ? TIPOS[tp].hw : x.ch.hw }; });
      if (ob && ob.sem && ob.sem.has(e.b)) t = F.SEM; if (ob && ob.pref && ob.pref.has(e.b)) { t = F.ALTO; return F.X({ pref: ob.pref.get(e.b) }, t, ent, e, 0); }
      if (t === F.ALTO && ob && ob.tipos && ent.some((x) => x.carr >= 2)) t = F.SEM; /* al ensanchar, el cruce pasa a tener semáforo */
      return F.X(N, t, ent, e, t === F.ROT ? V3.saleAnillo(N, 'fq') : 0);
    }
    /* cruce convertido: lo que entra por cada brazo cede al que ya da la vuelta. El reparto de giros se estima con lo que sale por cada brazo */
    _comoRotonda(e, N, carr) {
      const B = new Map(); for (const x of N.ent) { const b = B.get(x.ch) || { a: Math.atan2(-x.ez, -x.ex), en: 0, sa: 0 }; b.en += x.fq || 0; B.set(x.ch, b); } for (const x of N.sal) { const b = B.get(x.ch) || { a: Math.atan2(x.sz, x.sx), en: 0, sa: 0 }; b.sa += x.fq || 0; B.set(x.ch, b); }
      const yo = B.get(e.ch), L = [...B.values()], av = (p, q) => (q.a - p.a + TAU) % TAU; let circ = 0;
      for (const o of L) { if (o === yo || !o.en) continue; const T = L.reduce((s, d) => s + (d === o ? 0 : d.sa), 0) || 1; for (const d of L) if (d !== o && d !== yo && av(o, d) > av(o, yo)) circ += o.en * d.sa / T; }
      return (e.fq || 0) / V3.flujoCruce.rotonda(circ, Math.min(e.carr, carr));
    }
    _arcos(ch) { return (this.G.de.get(ch.id) || []).filter(Boolean); }
    _max(chs, ob) { let m = 0; for (const ch of chs) for (const e of this._arcos(ch)) { const c = this.carga(e, ob); m = Math.max(m, c.tramo, c.cruce); } return m; }

    lista() {
      const tr = this.tr, C = this.j.calles, G = this.G = tr.grafoVias(); if (!G.k || !G.arcos.some((e) => e.fq > 0)) return null; /* aún sin calcular tras un cambio de calles */
      if (this._v === G.pasada && this._G === G) return this._L; this._v = G.pasada; this._G = G;
      const R = new Map(); for (const ch of C.chains) { const A = this._arcos(ch); if (!A.length) continue; let m = 0; for (const e of A) { const c = this.carga(e); m = Math.max(m, c.tramo, c.cruce); } R.set(ch, m); }
      const usado = new Set(), out = [], pares = new Map(); for (const ch of R.keys()) for (const n of [ch.na, ch.nb]) { if (!pares.has(n)) pares.set(n, []); pares.get(n).push(ch); }
      const dirEn = (ch, n) => { const p = ch.pts, i = ch.na === n ? [0, 1] : [p.length - 1, p.length - 2], dx = p[i[1]].x - p[i[0]].x, dz = p[i[1]].z - p[i[0]].z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
      for (const [ini, r0] of [...R].sort((a, b) => b[1] - a[1])) {
        if (r0 <= LLENO || out.length >= 8) break; if (usado.has(ini)) continue; usado.add(ini); const chs = [ini];
        if (!ini.rot && !ini.tp.rampa) for (const lado of [ini.nb, ini.na]) { let ch = ini, n = lado, tope = 60;
          while (tope--) { const u = dirEn(ch, n); let mej = null, md = 0.85; for (const o of pares.get(n) || []) { if (o === ch || usado.has(o) || o.cls !== ini.cls || o.rot || o.tp.rampa || R.get(o) < SIGUE) continue; const w = dirEn(o, n), d = -(u[0] * w[0] + u[1] * w[1]); if (d > md) { md = d; mej = o; } } if (!mej) break; usado.add(mej); if (lado === ini.nb) chs.push(mej); else chs.unshift(mej); n = mej.na === n ? mej.nb : mej.na; ch = mej; } }
        out.push(this._describe(chs, r0));
      }
      return this._L = out;
    }
    _describe(chs, r) {
      const C = this.j.calles; let peor = null; for (const ch of chs) for (const e of this._arcos(ch)) { const c = this.carga(e), m = Math.max(c.tramo, c.cruce); if (!peor || m > peor.m) peor = { m, e, enCruce: c.cruce > c.tramo }; }
      const N = this.G.nod[peor.e.b], n = C.nodes.get(N.id), m = peor.e.ch.pts[peor.e.ch.pts.length >> 1], F = V3.flujoCruce, noms = new Map(); let largo = 0; for (const ch of chs) { largo += ch.len; for (const q of ch.segs) { const s = C.segs.get(q); if (s && s.nom) noms.set(s.nom, (noms.get(s.nom) || 0) + 1); } }
      const nom = [...noms].sort((a, b) => b[1] - a[1])[0], causa = !peor.enCruce ? 'La calle lleva más autos de los que caben' : N.t === F.SEM ? 'El semáforo no da abasto' : N.t === F.ROT ? 'La rotonda está llena' : 'El cruce con altos no da abasto';
      return { chs, nombre: nom ? nom[0] : (chs[0].tp.nombre || 'Calle'), largo, max: r, causa, enCruce: peor.enCruce, nodo: N, x: peor.enCruce && n ? n.x : m.x, z: peor.enCruce && n ? n.z : m.z };
    }

    /* obras posibles, ordenadas por cuánto alivian */
    opciones(co) {
      if (co.ops) return co.ops; const C = this.j.calles, J = this.j, out = [], motivos = [], añade = (o) => { if (o.despues < co.max - 0.05) out.push(o); };
      { const base = co.chs[0].cls !== 'via' ? 'Una autopista no se ensancha' : co.chs.some((c) => c.rot || c.tp.rampa) ? 'Una rotonda o una rampa no se ensancha' : ''; if (base) motivos.push(base);
        else { let elegida = null, fallo = ''; for (const mas of [2, 4]) { const p = this._planAncho(co, mas); if (!p.ok) { fallo = fallo || p.razon; continue; } const d = this._max(co.chs, { tipos: p.tipos }); if (!elegida || d < elegida.despues - 0.05) elegida = { k: 'ancho', t: 'Ensanchar a ' + p.n + ' carriles', plan: p, despues: d }; if (d <= LLENO) break; } if (elegida) añade(elegida); else motivos.push(fallo); } }
      if (co.enCruce && co.nodo.t !== V3.flujoCruce.ROT) { const p = C.planConvertir(co.nodo.id); if (p.ok) añade({ k: 'rotonda', t: 'Convertir el cruce en rotonda', plan: p, despues: this._max(co.chs, { rot: new Map([[this.G.ix.get(co.nodo.id), p.tipo === 'anillo2' ? 2 : 1]]) }) }); else motivos.push('Rotonda: ' + p.razon.toLowerCase()); }
      if (co.enCruce && co.nodo.t === V3.flujoCruce.ALTO) { const p = C.planSemaforo(co.nodo.id); if (p.ok) añade({ k: 'semaforo', t: 'Poner semáforo', plan: p, despues: this._max(co.chs, { sem: new Set([this.G.ix.get(co.nodo.id)]) }) }); else motivos.push('Semáforo: ' + p.razon.toLowerCase()); }
      for (const o of out) { o.derriba = o.k === 'semaforo' ? 0 : J._derribarPorVia(o.plan, 'callado'); if (o.derriba < 0) motivos.push(o.t + ': hay un edificio de servicio en el camino'); }
      co.motivos = [...new Set(motivos.filter(Boolean))]; return co.ops = out.filter((o) => o.derriba >= 0).sort((a, b) => (a.despues > LLENO) - (b.despues > LLENO) || (a.despues <= LLENO && b.despues <= LLENO ? a.plan.costo - b.plan.costo : a.despues - b.despues));
    }
    _planAncho(co, mas) {
      const C = this.j.calles, res = { ok: false, razon: '', piezas: [], guia: [], costo: 0, nivel: 0, puente: false, tipos: new Map(), segs: [], n: 0 }; let hw = 0;
      for (const ch of co.chs) {
        const n = ch.tp.carriles + mas; if (n > 8 || ch.tp.carriles % 2) { res.razon = 'Ya no se puede ensanchar más'; return res; } const id = V3.perfilCarriles(ch.tipo, n); if (!TIPOS[id] || TIPOS[id].carriles !== n) { res.razon = 'Ese tipo de calle no se ensancha'; return res; }
        res.tipos.set(ch, id); res.n = Math.max(res.n, n);
        for (const q of ch.segs) { const s = C.segs.get(q); if (!s) { res.razon = 'No se puede cambiar esta vía'; return res; } const a = C.nodes.get(s.a), b = C.nodes.get(s.b), L = Math.hypot(b.x - a.x, b.z - a.z), tp = TIPOS[id];
          if (!(s.nivel | 0)) { if (L > 14 && Math.abs(this.j.mundo.heightAt(a.x, a.z) - this.j.mundo.heightAt(b.x, b.z)) / L > V3.pendienteTope(id)) { res.razon = 'Demasiado empinada para más carriles'; return res; }
            if (C.bloqueado) for (let k = 0; k <= 4; k++) if (C.bloqueado(a.x + (b.x - a.x) * k / 4, a.z + (b.z - a.z) * k / 4, tp.hw)) { res.razon = 'Hay un edificio de servicio en el camino'; return res; }
            if (C.ensancheBloq && C.ensancheBloq(a, b, tp)) { res.razon = 'Hay edificios pegados a la calle: no caben más carriles'; return res; }
            res.piezas.push({ a: { x: a.x, z: a.z }, b: { x: b.x, z: b.z } }); }
          res.guia.push({ a: { x: a.x, z: a.z }, b: { x: b.x, z: b.z } });
          res.segs.push([q, id]); if (tp.hw > hw) { hw = tp.hw; res.tipo = id; } res.costo += L * tp.costo * ((s.nivel | 0) ? 3 : 1); }
      }
      res.costo = Math.round(res.costo); res.ok = res.segs.length > 0; return res;
    }
    hacer(co, o) {
      const J = this.j, C = J.calles, pl = o.plan; if (!J.sim.puede(pl.costo)) { J.aviso('No tienes Ⓥ suficiente'); return false; }
      if (this.tr.grafoVias() !== this._G || pl.segs && pl.segs.some(([q]) => !C.segs.has(q))) { J.aviso('Las calles cambiaron: espera a que se vuelva a calcular el tráfico'); return false; }
      if (o.k === 'semaforo') { J._semaforoHacer(pl); return true; }
      if (o.k === 'rotonda') { const n = C.rotondas.length; J._rotondaHacer({ x: pl.x, z: pl.z }, pl.R, pl.tipo); return C.rotondas.length > n; }
      if (J._derribarPorVia(pl, true) < 0) return false; const foto = J._foto(pl.costo); J.sim.gasto(pl.costo); J._derribarPorVia(pl);
      for (const [q, id] of pl.segs) { const s = C.segs.get(q); s.tipo = id; s.nuevo = true; } C.rebuild(); J.manz.recalc(); J.edificios.dirtyOverlay = true; J._obraLista('ensanche', foto); J.aviso('Calle ensanchada a ' + pl.n + ' carriles'); return true;
    }

    /* ---------- panel ---------- */
    panel(ver) {
      const P = document.getElementById('panelTraf'), J = this.j, f = V3.fmtMoney, pc = (x) => Math.round(x * 100) + ' %', esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      if (ver === undefined) ver = P.classList.contains('oculto'); P.classList.toggle('oculto', !ver); if (!ver) { this._sel = -1; this._quitaGuia(); return; }
      J.panelEco(false); const L = this.lista(); this._pv = this._firma(); let h = '<h3>Tráfico <button data-x="1" title="Cerrar">✕</button></h3>';
      if (!L) h += '<p class="peAyuda">Calculando el tráfico' + (J.vel === 0 ? ': quita la pausa para que avance' : '…') + '</p>';
      else if (!L.length) h += '<p class="peAyuda">Ninguna calle va llena.</p>';
      else L.forEach((co, i) => {
        const ab = i === this._sel; h += `<div class="corr${co.max > 1.3 ? ' g2' : ''}${ab ? ' ab' : ''}"><button class="cab" data-c="${i}" aria-expanded="${ab}"><b>${esc(co.nombre)}</b><span>${pc(co.max)}</span><small>${co.causa} · ${Math.round(co.largo)} m</small></button>`;
        if (ab) { const O = this.opciones(co); h += O.map((o, k) => `<div class="ob"><span><b>${o.t}</b><small>Pasaría de ${pc(co.max)} a ${pc(o.despues)} · ${f(o.plan.costo)}${o.derriba ? ' · derriba ' + edif(o.derriba) : ''}</small></span>${o.k === 'semaforo' ? '' : `<button data-v="${k}">Ver</button>`}<button data-h="${k}"${J.sim.puede(o.plan.costo) ? '' : ' disabled title="No tienes Ⓥ suficiente"'}>Hacer</button></div>`).join('') + (O.length ? '' : `<p class="peAyuda">No hay una obra sencilla que lo alivie${co.motivos.length ? ' (' + esc(co.motivos.join('; ').toLowerCase()) + ')' : ''}. Abre una calle paralela o pon autobuses.</p>`); }
        h += '</div>'; });
      if (L && L.length) h += '<p class="peAyuda">100 % = llena. El cálculo usa el tráfico de ahora; al mejorar una calle, puede atraer más autos.</p>';
      P.innerHTML = h; P.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; if (d.x) return this.panel(false); if (!L) return;
        if (d.c != null) { const i = +d.c; this._quitaGuia(); this._sel = this._sel === i ? -1 : i; if (this._sel === i) J.irA(L[i].x, L[i].z); return this.panel(true); }
        const co = L[this._sel], o = co && co.ops && co.ops[+(d.v != null ? d.v : d.h)]; if (!o) return;
        if (d.v != null) { J.irA(co.x, co.z); J._ghost(Object.assign({ fantasma: o.plan.tipo }, o.plan, o.plan.guia ? { piezas: o.plan.guia } : {}), { x: co.x, z: co.z, y: J.mundo.heightAt(co.x, co.z) }); this._guia = true; }
        else { this._quitaGuia(); if (this.hacer(co, o)) { this._sel = -1; this.panel(true); } } };
    }
    _quitaGuia() { if (this._guia) { this._guia = false; this.j._hideGhost(); } }
    _firma() { const G = this.tr.grafoVias(); return (G.pasada || 0) + '/' + this.j.calles.version + '/' + (this.j.vel === 0); }
    /* se refresca solo cuando hay números nuevos y no se está mirando una propuesta */
    tic() { const P = document.getElementById('panelTraf'); if (!P || P.classList.contains('oculto') || this._pv === this._firma()) return; if (this._sel >= 0 && this.tr.grafoVias() === this._G) return; this._sel = -1; this._quitaGuia(); this.panel(true); }
  }
  V3.Corredores = Corredores;
  Object.defineProperty(V3.Transporte.prototype, 'corredores', { get() { return this._corr || (this._corr = new Corredores(this)); } });
})();
