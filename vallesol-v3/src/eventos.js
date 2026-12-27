/* Vallesol v3 — bus de eventos del juego (V3.Ev). Envuelve, sin tocar main.js, los métodos que construyen, zonifican o demuelen,
   para que el audio y el tutorial reaccionen a lo que hace el jugador. Los parches se reaplican solos al cargar otra ciudad. */
(function () {
  'use strict';
  const V3 = window.V3;
  const Ev = (V3.Ev = {
    cnt: {}, h: {},
    on(n, f) { (this.h[n] || (this.h[n] = [])).push(f); },
    emit(n, d) { this.cnt[n] = (this.cnt[n] || 0) + 1; for (const f of this.h[n] || []) { try { f(d); } catch (e) { console.error('[Vallesol] evento ' + n, e); } } },
  });
  const envolver = (o, m, fn) => {
    if (!o || typeof o[m] !== 'function' || (o['__ev_' + m])) return;
    const orig = o[m]; o['__ev_' + m] = 1;
    o[m] = function () { const r = orig.apply(this, arguments); try { fn.call(this, r, arguments); } catch (e) { console.error('[Vallesol] parche ' + m, e); } return r; };
  };
  function parchear(j) {
    envolver(j, '_trazarMulti', () => Ev.emit('via'));
    envolver(j, '_rotondaHacer', () => Ev.emit('via'));
    envolver(j, '_toolApply', function (r, a) { const t = this.tool; if (t) Ev.emit('tool:' + t.k, { z: t.zona, m: t.m }); });
    envolver(j, 'setTool', function (r, a) { Ev.emit('setTool', a[0]); });
    envolver(j, 'setVel', function (r, a) { Ev.emit('vel', a[0]); });
    envolver(j, 'vistaCobertura', () => Ev.emit('vista'));
    envolver(j, 'panelEco', function (r, a) { if (!a[0]) Ev.emit('eco'); });
    envolver(j, 'ayuda', () => Ev.emit('ayuda'));
    envolver(j, 'deshacer', () => Ev.emit('deshacer'));
    envolver(j, 'aviso', function (r, a) { Ev.emit('aviso', a[0]); });
    if (j.servicios) {
      envolver(j.servicios, 'colocar', function (r, a) { if (r) { const d = j.servicios.items.length ? j.servicios.items[j.servicios.items.length - 1].def : null; Ev.emit('servicio', { id: a[2], cat: d && d.cat }); } });
    }
    if (j.transporte) { for (const m of ['clic']) envolver(j.transporte, m, () => Ev.emit('transporte')); }
  }
  function tick() {
    requestAnimationFrame(tick);
    const j = window.vallesol; if (j) parchear(j);
  }
  requestAnimationFrame(tick);
})();
