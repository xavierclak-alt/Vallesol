/* Vallesol v3 — ficha de un cruce: se toca una intersección y salen sus opciones, cada una con lo que cuesta y lo llena que quedaría.
   n.sem: 0 = automático (semáforo si llega una avenida o un tranvía; si no, altos), 1 = semáforo, 2 = alto en todas las calles, 3 y 4 = tiene preferencia una de las dos calles que siguen de largo. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id), F = (n) => V3.fmtNum(Math.round(n)), esc = (s) => String(s).replace(/[<>&"]/g, '');
  const ALTOS = 200, CENTRO = 1500, sv = (h) => `<svg viewBox="0 0 40 40" aria-hidden="true">${h}</svg>`;
  const VIA = '<path d="M15 0h10v40H15zM0 15h40v10H0z" fill="#59636c"/>', OCT = (x, y, r) => `<path d="M${[...Array(8)].map((_, i) => { const a = (i + 0.5) * Math.PI / 4; return (x + Math.cos(a) * r).toFixed(1) + ' ' + (y + Math.sin(a) * r).toFixed(1); }).join('L')}z" fill="#d8382e" stroke="#fff" stroke-width="1"/>`;
  const DIB = {
    sem: sv(VIA + '<rect x="13" y="6" width="14" height="28" rx="4" fill="#1b2126" stroke="#dfe5ea"/><circle cx="20" cy="12" r="3.2" fill="#ff5a4d"/><circle cx="20" cy="20" r="3.2" fill="#ffc83d"/><circle cx="20" cy="28" r="3.2" fill="#58d068"/>'),
    todas: sv(VIA + OCT(20, 7, 4.6) + OCT(20, 33, 4.6) + OCT(7, 20, 4.6) + OCT(33, 20, 4.6)),
    pref: sv(VIA + '<path d="M3 20h32M29 14l6 6-6 6" stroke="#58d068" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' + OCT(20, 6.5, 4.6) + OCT(20, 33.5, 4.6)),
    rot: sv(VIA + '<circle cx="20" cy="20" r="14" fill="#59636c"/><circle cx="20" cy="20" r="6" fill="#6fae52"/><path d="M29 20a9 9 0 1 1-3-6.7" stroke="#fff" stroke-width="1.8" fill="none"/>'),
    cruz: sv(VIA + '<path d="M20 2v36M2 20h36" stroke="#e9c94a" stroke-width="1.4" stroke-dasharray="4 3"/>'),
    isl: sv(VIA + '<rect x="0" y="18.2" width="40" height="3.6" rx="1.8" fill="#6fae52"/>'), arbol: sv('<circle cx="20" cy="20" r="17" fill="#6fae52"/><path d="M19 20h2v12h-2z" fill="#7a5233"/><circle cx="20" cy="16" r="8" fill="#3f7d34"/>'), obel: sv('<circle cx="20" cy="20" r="17" fill="#6fae52"/><path d="M14 31h12v3H14zM17 31l1.2-20L20 7l1.8 4L23 31z" fill="#efe9dc"/>'),
    mover: sv(VIA + '<path d="M20 7v26M7 20h26M16 11l4-4 4 4M16 29l4 4 4-4M11 16l-4 4 4 4M29 16l4 4-4 4" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  };
  /* parejas de brazos que siguen de largo, siempre en el mismo orden. arms: [{ch, a} o {ch, dx, dz}] */
  const parejas = (n, arms) => {
    const D = arms.map((m) => (m.dx != null ? [m.dx, m.dz] : [Math.cos(m.a), Math.sin(m.a)])), id = arms.map((m) => Math.min(...m.ch.segs.filter((q) => n.segs.has(q)))), O = [];
    for (let i = 0; i < arms.length; i++) for (let k = i + 1; k < arms.length; k++) { const c = D[i][0] * D[k][0] + D[i][1] * D[k][1]; if (c < -0.7) O.push({ p: [i, k], c, id: Math.min(id[i], id[k]) }); }
    O.sort((a, b) => a.c - b.c); const L = []; for (const o of O) if (!L.some((q) => q.p.some((x) => o.p.includes(x)))) L.push(o); return L.sort((a, b) => a.id - b.id).slice(0, 2).map((o) => o.p);
  };
  /* brazos que pasan sin parar en un cruce con altos, según lo que eligió el jugador */
  V3.prefCruce = (n, arms) => {
    const s = n ? n.sem | 0 : 0; if (s < 2) return V3.prioridadAlto(arms); if (s === 2 || arms.length < 3 || arms.some((m) => m.ch.cls !== 'via' || m.ch.rot || m.ch.tipo === 'rampa')) return new Set(); return new Set(parejas(n, arms)[s - 3] || []);
  };

  const X = (V3.Cruce = {
    /* cruce bajo el punto: {n} o, en una rotonda, {r} */
    en(j, x, z) {
      const C = j.calles; for (const r of C.rotondas) if (Math.hypot(x - r.x, z - r.z) < r.r + 6) return { r };
      const c = C.cercano(x, z, 14, (ch) => ch.cls === 'via'); if (!c || c.borde > 1) return null; let b = null, d0 = 1e9;
      for (const id of [c.ch.na, c.ch.nb]) { const n = C.nodes.get(id); if (!n || n.segs.size < 3) continue; const A = this.brazos(C, n), d = Math.hypot(n.x - x, n.z - z); if (A.length < 3 || (C.entradas && C.entradas.has(id))) continue; if (d < Math.max(9, Math.max(...A.map((m) => m.ch.tp.hw)) + 3) && d < d0) { b = n; d0 = d; } } return b ? { n: b } : null;
    },
    brazos(C, n) { const A = []; for (const ch of C.chains) { if (ch.cls === 'rail' || ch.pts.length < 2) continue; for (const end of [0, 1]) if ((end ? ch.nb : ch.na) === n.id) { const q = end ? ch.pts[ch.pts.length - 1] : ch.pts[0]; A.push({ ch, end, dx: end ? -q.tx : q.tx, dz: end ? -q.tz : q.tz, key: ch.id + ':' + end }); } } return A; },
    nombre(j, ms) { for (const m of ms) for (const id of m.ch.segs) { const s = j.calles.segs.get(id); if (s && s.nom) return s.nom; const r = j.nombres && (j.nombres.calles || []).find((q) => q.segs.includes(s)); if (r && r.nom) return r.nom; } const m = ms[0]; return Math.abs(m.dx) > Math.abs(m.dz) ? 'la de este a oeste' : 'la de norte a sur'; },
    /* lo más llena que va (o iría con la obra ob) alguna de las entradas; null si aún no hay tráfico calculado */
    carga(j, ids, ob) { const co = j.transporte.corredores, G = (co.G = j.transporte.grafoVias()); if (!G.k) return null; let m = 0, hay = false; for (const id of ids) { const N = G.nod[G.ix.get(id)]; if (N) for (const e of N.ent) { if (e.ch.rot) continue; if (e.fq > 0) hay = true; m = Math.max(m, co.carga(e, ob ? ob(G.ix.get(id)) : null).cruce); } } return hay ? m : null; },
    /* qué se puede hacer en un cruce: [{k, t, d, dib, on, costo, no, carga}] */
    opciones(j, n) {
      const C = j.calles, A = this.brazos(C, n), F1 = V3.flujoCruce, ids = [n.id], sem = C.semNodes.has(n.id), P = parejas(n, A), L = [], ob = (o) => (i) => o(i);
      const libre = A.some((m) => m.ch.cls !== 'via' || m.ch.tipo === 'rampa'), pegado = [...C.nodes.values()].some((o) => o !== n && o.segs.size >= 3 && Math.hypot(o.x - n.x, o.z - n.z) < 24), art = A.some((m) => m.ch.tp.carriles >= 4), tran = A.some((m) => m.ch.tp.tranvia);
      if (libre) return []; const pr = V3.prefCruce(n, A), igual = (p) => !sem && pr.size === 2 && p.every((i) => pr.has(i)), noAlto = tran ? 'Por aquí pasa un tranvía: necesita semáforo' : pegado ? 'Está pegado a otro cruce' : '';
      const pS = sem || (art && !pegado) ? { ok: true } : C.planSemaforo(n.id); L.push({ k: 's1', t: 'Semáforo', d: 'Las calles se turnan', dib: 'sem', on: sem, costo: art ? 0 : pS.costo || 1200, no: pS.ok ? '' : pS.razon, carga: this.carga(j, ids, (i) => ({ sem: new Set([i]) })) });
      L.push({ k: 's2', t: 'Alto en todas', d: 'Todos paran y pasan por orden', dib: 'todas', on: !sem && !pr.size, costo: ALTOS, no: noAlto, carga: this.carga(j, ids, (i) => ({ pref: new Map([[i, new Set()]]) })) });
      P.forEach((p, i) => L.push({ k: 's' + (3 + i), t: 'Pasa primero ' + this.nombre(j, p.map((q) => A[q])), d: 'Las demás paran y esperan un hueco', dib: 'pref', on: igual(p), costo: ALTOS, no: noAlto, carga: this.carga(j, ids, (x) => ({ pref: new Map([[x, new Set(p.map((q) => A[q].key))]]) })) }));
      { const pl = C.planConvertir(n.id), de = pl.ok ? j._derribarPorVia(pl, 'callado') : 0; L.push({ k: 'rot', t: 'Rotonda', d: de > 0 ? `Derriba ${de} ${de === 1 ? 'edificio' : 'edificios'}` : 'Se entra cuando hay hueco', dib: 'rot', costo: pl.costo, no: !pl.ok ? pl.razon : de < 0 ? 'Hay un edificio de servicio en el camino' : '', carga: pl.ok ? this.carga(j, ids, (i) => ({ rot: new Map([[i, pl.tipo === 'anillo2' ? 2 : 1]]) })) : null }); }
      if (C.ejeIsleta(n)) { const c = C.isletas.has(n.id); L.push({ k: 'isl', t: c ? 'Abrir la isleta' : 'Cerrar la isleta', d: c ? 'Se podrá doblar hacia los dos lados' : 'Cada calle se une solo a los carriles de su lado', dib: 'isl', costo: 0 }); }
      L.push({ k: 'mover', t: 'Mover el cruce', d: 'Arrástralo; las calles lo siguen', dib: 'mover' }); return L;
    },
    opcionesRot(j, r) {
      const p = j.calles.planDeshacer(r); return [{ k: 'cruz', t: 'Volver a cruce', d: 'Quita el anillo y une las calles en el centro', dib: 'cruz', costo: p.costo, no: p.ok ? '' : p.razon }, { k: 'm', t: 'Árbol en el centro', d: 'Césped y una palma', dib: 'arbol', on: !r.monu, costo: CENTRO }, { k: 'mobelisco', t: 'Obelisco en el centro', d: 'Se ve desde lejos', dib: 'obel', on: r.monu === 'obelisco', costo: CENTRO }];
    },
    abrir(j, q) {
      const C = j.calles, r = q.r, n = q.n, S = n ? C.semNodes.has(n.id) : false, A = n ? this.brazos(C, n) : [], L = n ? this.opciones(j, n) : this.opcionesRot(j, r), pct = (v) => Math.round(Math.min(9.99, v) * 100) + ' %', c0 = this.carga(j, n ? [n.id] : [...C.nodes.values()].filter((o) => Math.abs(Math.hypot(o.x - r.x, o.z - r.z) - r.r) < 4 && o.segs.size > 2).map((o) => o.id));
      const noms = []; for (const m of A) { const t = this.nombre(j, [m]); if (!/^la de (este|norte) a/.test(t) && !noms.includes(t)) noms.push(t); } const tit = r ? 'Rotonda' : 'Cruce', sub = r ? `${Math.round(r.r)} m de radio` : noms.slice(0, 3).join(' con ');
      let el = $('inspector'); if (!el) { el = document.createElement('div'); el.id = 'inspector'; document.body.appendChild(el); } const y = this.q && (this.q.n === n && this.q.r === r) ? el.scrollTop : 0; this.q = q;
      const est = r ? 'Rotonda' : (L.find((o) => o.on && o.k[0] === 's') || { t: S ? 'Semáforo' : 'Paso libre' }).t, cl = (v) => (v > 1 ? 'mal' : v > 0.8 ? 'me' : 'bi');
      el.innerHTML = `<button class="x" title="Cerrar">×</button><h4>${tit}</h4>${sub ? `<p class="cxS">${esc(sub)}</p>` : ''}<div class="cxC">${c0 == null ? '<span>Aún no hay datos de tráfico aquí</span>' : `<span>Ahora: <b class="${cl(c0)}">${pct(c0)} lleno</b></span><u><i class="${cl(c0)}" style="width:${Math.min(100, c0 * 100)}%"></i></u>`}</div>`
        + (L.length ? `<div class="cxO">${L.map((o) => `<button data-cr="${o.k}" class="${o.on ? 'on' : ''}"${o.on ? ' aria-pressed="true"' : ''}${o.no ? ' disabled' : ''}>${DIB[o.dib]}<span><b>${esc(o.t)}</b><small>${esc(o.no || o.d)}</small></span><em>${o.on ? 'Así está' : o.no ? '' : (o.costo ? 'Ⓥ ' + F(o.costo) : o.k === 'mover' ? '' : 'Gratis') + (c0 != null && o.carga != null ? `<small class="${cl(o.carga)}">${pct(o.carga)} lleno</small>` : '')}</em></button>`).join('')}</div>` : '<p class="cxS">Aquí llega una autopista o una rampa: el tráfico pasa sin parar y no lleva control.</p>');
      { const m = document.createElement('div'); m.className = 'insMin'; m.innerHTML = `<p><b>${tit}</b><small>${esc(est)}</small></p>`; el.appendChild(m); }
      const R = r ? r.r + 6 : Math.max(9, ...A.map((m) => m.ch.tp.hw + 4)), o = r || n; j._marcaSel([...Array(28)].map((_, i) => { const a = i / 28 * Math.PI * 2; return [o.x + Math.cos(a) * R, o.z + Math.sin(a) * R, (n && A[0] ? (A[0].end ? A[0].ch.pts[A[0].ch.pts.length - 1] : A[0].ch.pts[0]).y : j.mundo.heightAt(o.x + Math.cos(a) * R, o.z + Math.sin(a) * R))]; }));
      el.classList.add('on', 'mas'); el.scrollTop = y; el.querySelector('.x').onclick = () => el.classList.remove('on'); el.querySelectorAll('[data-cr]').forEach((b) => { b.onclick = () => this.hacer(j, q, L.find((v) => v.k === b.dataset.cr)); }); setTimeout(() => { V3.NX._pos(); this._asoma(j, el, o); }, 0);
    },
    /* si la ficha tapa el cruce (teléfono), la cámara se corre hasta que se vea en el hueco libre */
    _asoma(j, el, o) {
      const c = j.renderer.domElement.getBoundingClientRect(), y = j.mundo.heightAt(o.x, o.z), v = new THREE.Vector3(o.x, y, o.z).project(j.cam), x = c.x + (v.x + 1) / 2 * c.width, w = c.y + (1 - v.y) / 2 * c.height, e = el.getBoundingClientRect(); if (x < e.left - 20 || x > e.right || w < e.top || w > e.bottom + 20) return;
      const ancha = e.width > c.width * 0.6, rl = $('riel').getBoundingClientRect(), arr = e.top - c.top, aba = (rl.top > e.bottom ? rl.top : c.bottom) - e.bottom, p = { x: ancha ? c.x + c.width / 2 : c.x + (e.left - c.x) / 2, y: ancha ? (arr > aba ? e.top - arr / 2 : e.bottom + aba / 2) : w }, h = j._pick(p); if (h) { j.camTarget.x += o.x - h.x; j.camTarget.z += o.z - h.z; }
    },
    hacer(j, q, o) {
      const C = j.calles, n = q.n, k = o.k; if (o.on || o.no) return; if (k === 'mover') { $('inspector').classList.remove('on', 'mas'); j._marcaSel(null); j.setTool({ k: 'via', tipo: this.brazos(C, n)[0].ch.tipo }); j.setModoVia('mover'); j.aviso('Arrastra el cruce hasta su sitio nuevo'); return; }
      if (o.costo && !j.sim.puede(o.costo)) { j.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(o.costo) + ')'); return; }
      if (k === 'rot') { const pl = C.planConvertir(n.id), v = C.rotondas.length, x = pl.x, z = pl.z; j.nivelVia = 0; j._rotondaHacer({ x, z }, pl.R, pl.tipo); const r = C.rotondas[C.rotondas.length - 1]; if (C.rotondas.length > v || (r && r.x === x)) this.abrir(j, { r }); return; }
      const foto = j._foto(o.costo || 0); if (o.costo) j.sim.gasto(o.costo);
      if (k === 'cruz') { const c = C.deshacerRotonda(q.r); j.manz.recalc(); j.edificios.dirtyOverlay = true; j._obraLista('cruce', foto); j.aviso('Rotonda convertida en cruce'); if (C.nodes.has(c)) this.abrir(j, { n: C.nodes.get(c) }); return; }
      if (k[0] === 'm') { q.r.monu = k.slice(1); C.rebuild(); j._obraLista('centro de la rotonda', foto); this.abrir(j, q); return; }
      if (k === 'isl') { n.isl = C.isletas.has(n.id) ? 1 : 2; C.rebuild(); j._obraLista('isleta', foto); } else { const s = +k[1]; C.semaforo(n.id, s === 1 && this.brazos(C, n).some((m) => m.ch.tp.carriles >= 4 || m.ch.tp.tranvia) ? 0 : s); j._obraLista('control del cruce', foto); }
      if (V3.Audio) V3.Audio.sfx('moneda'); this.abrir(j, { n: C.nodes.get(n.id) });
    },
  });
})();
