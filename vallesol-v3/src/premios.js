/* Vallesol v3 — premios: edificios que la ciudad regala. Al fundarla da el ayuntamiento y cada hito da otro.
   Quedan guardados en sim.regalos ({ id: cuántos }) hasta que el jugador los coloca; no cuestan nada y se pueden poner aunque el edificio siga bloqueado. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id), li = V3.Ico.li, F = (n) => V3.fmtNum(Math.round(n));
  const def = (id) => V3.Servicios.DEFS.find((d) => d.id === id);
  const P = (V3.Premios = {
    cola: [],
    /* regalos que se pueden colocar ahora: [[id, cuántos]] */
    lista(j) { const R = (j.sim && j.sim.regalos) || {}; return Object.keys(R).filter((id) => R[id] > 0 && !this._sobra(j, id)).map((id) => [id, R[id]]); },
    _sobra(j, id) { const d = def(id); return !d || !!d.unico && j.servicios.items.some((i) => i.id === id); },
    tiene(j, id) { return !!j.sim && j.sim.regalos[id] > 0 && !this._sobra(j, id); },
    costo(j, d) { return this.tiene(j, d.id) ? 0 : d.costo; },
    suma(j, id, n) { const R = j.sim.regalos; R[id] = Math.max(0, (R[id] || 0) + n); if (!R[id]) delete R[id]; },
    /* un edificio del que solo cabe uno y ya está hecho (o ya regalado) se paga en dinero */
    dar(j, id) { const d = def(id); if (d.unico && (this._sobra(j, id) || j.sim.regalos[id])) { j.sim.cobra(d.costo); return d.costo; } this.suma(j, id, 1); return 0; },
    /* ---------- tarjeta ---------- */
    funda(j) { this.cola = []; this._quita(); this.anuncia({ t: 'Nace ' + j.nombre, x: 'Tu primer premio es el ayuntamiento, gratis. Ponlo junto a una calle: desde ahí se atiende a los vecinos.', id: 'ayuntamiento' }); },
    hito(j, h) {
      const plata = this.dar(j, h.da), D = V3.Desbloqueo, L = []; if (!j.sim.ilimitado) L.push('Ⓥ ' + F(h.premio + plata)); if (D.abre(h.id) && !D.abierto(j)) L.push('Se abren ' + D.resumen(h.id));
      const priv = !!(def(h.da) && def(h.da).neg); if (priv && !plata) L.push('Una empresa privada quiere abrir ' + def(h.da).n.toLowerCase() + ': paga la obra y da empleos'); this.anuncia({ t: h.t, x: L.join(' · '), id: plata ? null : h.da, priv }); if (V3.Audio) V3.Audio.sfx('fin');
    },
    anuncia(o) { this.cola.push(o); if (!$('premioC')) this._muestra(); },
    _quita() { const e = $('premioC'); if (e) e.remove(); },
    _sig() { this._quita(); this._muestra(); },
    /* el tutorial enseña a colocarlo: la tarjeta sobra, el regalo sigue en su botón */
    callar() { this.cola = []; this._quita(); },
    _muestra() {
      const o = this.cola.shift(), j = window.vallesol; if (!o) return; const d = o.id && def(o.id), e = document.createElement('div'); e.id = 'premioC'; e.setAttribute('role', 'status');
      e.innerHTML = `${d ? '<div class="prI"></div>' : ''}<div class="prT"><h4></h4><p></p>${d ? `<p class="prR">${li('regalo', 18)}<span>${o.priv ? 'Inversión privada' : 'Regalo'}: <b>${d.n}</b></span></p>` : ''}<div class="prB">${d ? '<button class="si">Colocar</button><button class="no">Después</button>' : '<button class="si">Seguir</button>'}</div></div>`;
      e.querySelector('h4').textContent = o.t; const p = e.querySelector('p'); if (o.x) p.textContent = o.x; else p.remove(); $('hud').appendChild(e); if (d) this.foto(e.querySelector('.prI'), o.id);
      e.querySelector('.si').onclick = () => { this._sig(); if (d) this.colocar(j, o.id); }; if (d) e.querySelector('.no').onclick = () => { this._sig(); j.aviso('Lo tienes guardado en el botón de regalo, arriba'); };
    },
    foto(el, id) { const d = def(id); el.innerHTML = V3.Ico.hay(id) ? V3.Ico.iso(id) : ''; setTimeout(() => { if (!el.isConnected) return; const h = V3.Guia.imagen(V3.Servicios.items(d.cat).find((q) => q.id === id)); if (h && h.trim()) el.innerHTML = h; }, 60); },
    /* ---------- colocar ---------- */
    colocar(j, id) {
      if (!this.tiene(j, id)) return; const d = def(id), it = V3.Servicios.items(d.cat).find((q) => q.id === id); V3.Tablero.alternar(false); V3.UI.cerrar();
      if (!j.calles.chains.some((c) => c.cls === 'via' && !c.nivel)) { j.aviso('Primero traza una calle: ' + d.n.toLowerCase() + ' va junto a ella'); return; }
      j.setTool(it.tool); V3.UI._chip(it); j.aviso('Toca junto a una calle para colocar: ' + d.n.toLowerCase());
    },
    boton(j) { const L = this.lista(j); if (L.length === 1) this.colocar(j, L[0][0]); else V3.NX.ciudad('hit'); },
    /* ---------- partes del panel ---------- */
    pinta(j) { const L = this.lista(j); return L.length ? `<div class="prL"><h4>Por colocar</h4>${L.map(([id, n]) => `<div><i class="prI" data-id="${id}"></i><b>${def(id).n}${n > 1 ? ' × ' + n : ''}</b><button data-col="${id}">Colocar</button></div>`).join('')}</div>` : ''; },
    enlaza(j, el) { el.querySelectorAll('[data-col]').forEach((b) => { b.onclick = () => this.colocar(j, b.dataset.col); }); el.querySelectorAll('.prI[data-id]').forEach((i) => this.foto(i, i.dataset.id)); },
    privado: (id) => !!(def(id) && def(id).neg),
    nombre: (id) => def(id).n,
  });
})();
