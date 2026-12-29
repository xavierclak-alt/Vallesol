/* Valletrópolis — red de seguridad de las optimizaciones.
   1) Cada truco de velocidad tiene su interruptor (Calidad gráfica → Trucos de velocidad) y se apaga solo si falla 3 veces.
   2) Presupuesto: mide los milisegundos de cada sistema por cuadro (se ve al tocar el medidor de FPS).
   3) Recuperación: si falta memoria (JS o de vídeo), baja la calidad un nivel y guarda la partida. */
(function () {
  'use strict';
  const V3 = window.V3;
  const TRUCOS = [
    { id: 'recorte', n: 'Dibujar solo lo que se ve', d: 'Autos, gente y árboles fuera de la pantalla no se dibujan ni se mueven al detalle.' },
    { id: 'sombras', n: 'Sombras a ritmo propio', d: 'El mapa de sombras no se rehace en cada cuadro.' },
    { id: 'repartido', n: 'Cuentas sin tirones', d: 'Si un cuadro va lento, las cuentas de servicios y dinero esperan al siguiente en vez de sumarse a él.' },
    { id: 'menudo', n: 'Ocultar detalles lejanos', d: 'Piezas pequeñas de servicios lejanos se esconden.' },
  ];
  const PRESUPUESTO = { servicios: 25, sim: 6, edificios: 4, dibujo: 14 }; /* ms por cuadro que no conviene pasar */
  const S = V3.Seguro = {
    TRUCOS, f: {}, _err: {}, _t: {}, _mem: 0, _bajo: 0,
    on(id) { return this.f[id] !== false; },
    poner(id, v) { this.f[id] = !!v; this._err[id] = 0; V3.Pref.pon('vs3_t_' + id, v ? '1' : '0'); if (V3.Calidad) V3.Calidad._mv = null; },
    /* ejecuta un truco; si lanza error 3 veces, lo apaga y lo avisa. Devuelve false si el truco no corrió bien */
    prueba(id, fn) {
      if (this.f[id] === false) return false;
      try { fn(); return true; } catch (e) {
        console.error('[Vallesol] truco ' + id, e);
        if ((this._err[id] = (this._err[id] || 0) + 1) >= 3) { this.f[id] = false; const t = TRUCOS.find((x) => x.id === id); if (window.vallesol && window.vallesol.aviso) window.vallesol.aviso('Se apagó «' + (t ? t.n : id) + '» porque fallaba. Puedes volver a encenderlo en Calidad gráfica.'); }
        return false;
      }
    },
    /* presupuesto: S.t('sim', () => ...) suma lo que tarda; el promedio sale en el medidor */
    t(nombre, fn) { const t0 = performance.now(); try { return fn(); } finally { const d = performance.now() - t0, a = this._t[nombre] || (this._t[nombre] = { m: 0, max: 0 }); a.m += (d - a.m) * 0.05; a.max = Math.max(a.max * 0.98, d); } },
    texto() {
      const L = []; for (const k in this._t) { const a = this._t[k], p = PRESUPUESTO[k]; L.push(`${p && a.m > p ? '⚠ ' : ''}${k} ${a.m.toFixed(1).replace('.', ',')} ms`); }
      return L.join('<br>');
    },
    /* cada cuadro: vigila la memoria. Pasa del 85 % del tope de JavaScript → baja un nivel de calidad y guarda */
    cuadro(j, dt, real) {
      this.lento = (real || dt) > 0.045; /* el cuadro anterior tardó más de 45 ms */
      if ((this._mem += dt) < 5) return; this._mem = 0; const m = performance.memory; if (!m || !m.jsHeapSizeLimit) return;
      if (m.usedJSHeapSize > m.jsHeapSizeLimit * 0.85) this.recupera(j, 'Poca memoria');
    },
    recupera(j, motivo) {
      if (this._bajo && performance.now() - this._bajo < 60000) return; this._bajo = performance.now();
      try { if (V3.Inicio && V3.Inicio.guardar && j.mundo && j.sim && j.sim.pop > 0) V3.Inicio.guardar().catch(() => {}); } catch (_) {}
      const C = V3.Calidad; if (C && C.nivel > 0) { C.aplicar(j, C.nivel - 1, true); j.aviso(motivo + ': bajé la calidad gráfica a «' + C.NIV[C.nivel].n + '» y guardé la partida.'); }
      else j.aviso(motivo + ': ya estás en calidad Baja. La partida se guardó; si va lento, cierra otras aplicaciones.');
    },
  };
  for (const t of TRUCOS) S.f[t.id] = V3.Pref.lee('vs3_t_' + t.id, '1') !== '0';
})();
