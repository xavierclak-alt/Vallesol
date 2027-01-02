/* Valletrópolis v3 — objetos de parque: ya no dibuja nada por su cuenta. Cada elemento del parque se pide al catálogo común (props.js),
   el mismo que usan las calles, las plazas y las estaciones. Aquí solo se dice qué piezas lleva cada elemento y dónde.
   d = { E, y0, Q, th } ; devuelve true si dibujó el elemento (parques.js lo llama al inicio de dibujarElemento). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, PI = Math.PI;
  V3.ParqueObj = {
    dibujar(e, d) {
      const { E, y0, Q, th } = d, mb = E.mb('plain');
      const pp = (id, u, v, phi, o) => { const q = Q(u, v); V3.Props.poner(mb, id, q[0], y0, q[1], -th + (phi || 0), o); };
      switch (e) {
        case 'banca': pp('banca', 0, 0, PI); return true;
        case 'farola': case 'papelera': case 'mesa': case 'fuente': case 'estatua': case 'glorieta': case 'pergola': case 'quiosco': case 'flores': case 'seto': case 'estanque': case 'noria': case 'carrusel': case 'barcopirata': case 'tazas': case 'chocones': case 'torrecaida': pp(e, 0, 0, 0); return true;
        case 'infantil': /* arenero, columpios, tobogán, balancín y caballito */
          pp('arenero', 0, 0, 0); for (const v of [-1.1, 1.1]) pp('columpio', -2.8, v, PI / 2); pp('tobogan', 3.0, 1.6, PI / 2); pp('balancin', 0, -3.0, 0); pp('caballito', 0.2, 2.7, 0); return true;
        default: return false;
      }
    },
  };
})();
