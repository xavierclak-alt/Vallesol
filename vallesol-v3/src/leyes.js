/* Vallesol v3 — leyes de toda la ciudad (con costo o ingreso diario y efectos reales) y turismo (visitantes, hoteles y gasto).
   Los efectos se leen con V3.Ord.k(sim, clave): factor multiplicador, 1 si ninguna ley activa lo toca. */
(function () {
  'use strict';
  const V3 = window.V3, F = (n) => V3.fmtNum(Math.round(n));
  /* c = Ⓥ por habitante y día (negativo = ingreso) · e = factores · cob = suma a la cobertura que ya llega a cada edificio (0-1) · fel = puntos de felicidad · dem = cambio en la demanda por zona */
  const LISTA = [
    { id: 'ahorroLuz', g: 'Ambiente', ic: '💡', n: 'Ahorro de energía', d: 'Bombillas y electrodomésticos eficientes: la ciudad gasta 12 % menos luz.', c: 0.05, e: { en: 0.88 } },
    { id: 'ahorroAgua', g: 'Ambiente', ic: '🚿', n: 'Ahorro de agua', d: 'Medidores y grifos eficientes: 12 % menos agua y alcantarillado.', c: 0.04, e: { ag: 0.88 } },
    { id: 'separar', g: 'Ambiente', ic: '♻️', n: 'Separar la basura', d: 'La ciudad genera 20 % menos basura.', c: 0.05, e: { ba: 0.8 } },
    { id: 'filtros', g: 'Ambiente', ic: '🏭', n: 'Filtros en las fábricas', d: 'La industria contamina 30 % menos, pero a las fábricas les gusta menos la ciudad.', c: 0.03, e: { poll: 0.7 }, dem: { 3: -0.08 } },
    { id: 'silencio', g: 'Ambiente', ic: '🌙', n: 'Silencio nocturno', d: 'El ruido baja 25 %. Los comercios venden 5 % menos.', c: 0.01, e: { ruido: 0.75, com: 0.95 } },
    { id: 'vigilancia', g: 'Barrios', ic: '👀', n: 'Vigilancia vecinal', d: 'Menos crimen en los barrios que ya tienen policía.', c: 0.03, cob: { pol: 0.12 } },
    { id: 'detectores', g: 'Barrios', ic: '🧯', n: 'Detectores de humo', d: 'Mejora la protección de los barrios con bomberos y evita incendios.', c: 0.03, cob: { bom: 0.15 } },
    { id: 'lectura', g: 'Barrios', ic: '📖', n: 'Campaña de lectura', d: 'Las escuelas rinden más en los barrios a los que llegan.', c: 0.04, cob: { edu: 0.12 } },
    { id: 'salud', g: 'Barrios', ic: '🩺', n: 'Chequeos gratuitos', d: 'La atención médica rinde más en los barrios a los que llega.', c: 0.06, cob: { sal: 0.12 } },
    { id: 'compartir', g: 'Transporte', ic: '🚗', n: 'Compartir el auto', d: 'Hay 8 % menos autos en la calle.', c: 0.03, e: { auto: 0.92 } },
    { id: 'pasaje', g: 'Transporte', ic: '🎫', n: 'Pasaje gratis', d: 'El transporte público no cobra: más gente lo usa y salen menos autos de los barrios con parada. Pierdes los pasajes.', c: 0, e: { pasaje: 0, viajeros: 1.35 }, fel: 2 },
    { id: 'radares', g: 'Transporte', ic: '📸', n: 'Radares de velocidad', d: 'Las multas dan ingresos y hay 20 % menos accidentes, pero a nadie le gustan.', c: -0.08, e: { ruido: 0.95, choques: 0.8 }, fel: -2 },
    { id: 'casinos', g: 'Economía', ic: '🎰', n: 'Casinos legales', d: 'Dan impuestos y atraen turistas, pero suben el crimen.', c: -0.14, e: { tur: 1.1, cri: 1.25 }, cob: { pol: -0.12 }, fel: -1.5 },
    { id: 'promo', g: 'Economía', ic: '🧳', n: 'Promoción turística', d: 'Campaña en otras ciudades: 30 % más turistas.', c: 0.06, e: { tur: 1.3 } },
    { id: 'emprende', g: 'Economía', ic: '🏪', n: 'Ayuda a pequeños negocios', d: 'Sube la demanda de comercio.', c: 0.05, dem: { 2: 0.08 } },
  ];
  const X = {}; for (const o of LISTA) X[o.id] = o;
  const acts = (S) => (S && S.ord) || [];
  const Ord = {
    LISTA, X,
    activa(S, id) { return acts(S).includes(id); },
    poner(S, id, v) { S.ord = acts(S).filter((q) => q !== id); if (v && X[id]) S.ord.push(id); },
    k(S, clave) { let v = 1; for (const id of acts(S)) { const e = X[id].e; if (e && e[clave] != null) v *= e[clave]; } return v; },
    fel(S) { let v = 0; for (const id of acts(S)) v += X[id].fel || 0; return v; },
    dem(S, z) { let v = 0; for (const id of acts(S)) { const d = X[id].dem; if (d && d[z]) v += d[z]; } return v; },
    /* solo mejora donde el servicio ya llega: una ley no sustituye a la comisaría */
    cob(S, clave, v) { if (v <= 0) return v; let b = 0; for (const id of acts(S)) { const c = X[id].cob; if (c && c[clave]) b += c[clave]; } return b ? Math.max(0, Math.min(1, v + b * Math.min(1, v * 2))) : v; },
    costo(S, id, pop) { return X[id].c * pop; },
    /* { gasto, ingreso } por día */
    cuentas(S, pop) { let gasto = 0, ingreso = 0; for (const id of acts(S)) { const c = X[id].c * pop; if (c > 0) gasto += c; else ingreso -= c; } return { gasto, ingreso }; },
    _pasajes(j) { const r = j.servicios.res; return (r && r.pasajesPleno) || 0; },
  };
  V3.Ord = Ord;

  /* ---------- turismo ---------- */
  /* visitantes al día que atrae cada lugar; el segundo ejemplar del mismo tipo atrae la mitad, el tercero un tercio… */
  const ATR = { museo: 260, galeria: 110, teatro: 170, auditorio: 200, centroCultural: 150, bibliotecaP: 20, monumento: 130, plazaCultura: 480, palacio: 260, congreso: 180, centroPolitico: 60, ayuntamiento: 50, polideportivo: 110, estadio: 420, torreV: 520, uasd: 90, universidad: 70, jardin: 60, parque: 18, plaza: 10, n_mall: 160, n_cine: 25, n_rest: 14, n_bar: 12, n_cafe: 6 };
  const CAMAS = 140, DIA = 2.6, NOCHE = 9; /* camas por hotel · Ⓥ que deja a la ciudad un visitante de día y uno que duerme */
  const Turismo = {
    ATR, res: null, DIA, NOCHE,
    calcular(j, r) {
      const S = j.servicios, sim = j.sim, n = {}, por = []; let hoteles = 0, sum = 0;
      const pon = (t, v, it) => { if (v > 0) { sum += v; por.push([t, v, it]); } };
      const cat = {}; for (const it of S.items) { if (it.id === 'n_hotel') { if (it.abierto !== false) hoteles++; continue; } const a = it.id === 'parqueLibre' ? 25 * ((it.st && it.st.nivel) || 1) : ATR[it.id]; if (!a || it.abierto === false) continue; const k = (n[it.id] = (n[it.id] || 0) + 1); const o = cat[it.id] || (cat[it.id] = [it.def.ic + ' ' + it.def.n, 0, it]); o[1] += a / k; }
      for (const k in cat) pon(cat[k][0], cat[k][1], cat[k][2]);
      const ar = j.mundo && j.mundo.arena ? j.mundo.arena.size : 0; pon('🏖️ Playas', Math.min(600, ar * 1.2) * V3.Cal.playa(j)); /* una casilla de arena ≈ 64 m² */
      { const tl = (j.transporte && j.transporte.lineas) || [], n1 = tl.filter((l) => l.tipo === 'tele').length, n2 = tl.filter((l) => l.tipo === 'ferry').length; pon('🚡 Teleférico', Math.min(2, n1) * 90); pon('⛴️ Paseo en ferry', Math.min(2, n2) * 55); }
      const tiene = (id) => S.items.some((i) => i.id === id), acc = 0.5 + 0.4 * ((j.vecinos && j.vecinos.factor) || 0) + (tiene('aeropuerto') ? 0.6 : tiene('aerodromo') ? 0.25 : 0) + (tiene('puerto') ? 0.15 : tiene('embarcadero') ? 0.06 : 0) + (V3.Vecindad.res ? 0.2 * Math.min(1, V3.Vecindad.res.tot.pop / 80000) : 0);
      const fama = Math.min(1.6, 0.5 + Math.sqrt((sim.pop || 0) / 20000) * 0.5), am = j.ambiente, malo = 1 - 0.5 * Math.min(1, (am && am.mp) || 0), cli = am && am.clima === 2 ? 0.8 : 1, seg = 1 - 0.4 * ((V3.Crimen.res && V3.Crimen.res.indice) || 0);
      const k = acc * fama * malo * cli * seg * V3.Cal.turismo(j) * V3.Civ.kTur() * Ord.k(sim, 'tur'), vis = (sim.pop || 0) < 200 ? 0 : sum * k, camas = hoteles * CAMAS, noche = Math.min(camas, vis * 0.35);
      const ing = (vis - noche) * DIA + noche * NOCHE; por.sort((a, b) => b[1] - a[1]);
      return (this.res = { vis, noche, camas, hoteles, quieren: vis * 0.35, ing, acc, top: por.slice(0, 6).map((a) => [a[0], a[1] * k, a[2]]), otros: por.slice(6).reduce((a, b) => a + b[1] * k, 0) });
    },
    consejo(j) {
      const t = this.res; if (!t || t.vis < 1) return 'Todavía no llegan turistas: museos, teatros, monumentos, playas, el estadio o la Torre Valletrópolis los atraen.';
      if (t.quieren > t.camas * 1.15) return `Faltan camas: ${F(t.quieren - t.camas)} visitantes querrían quedarse a dormir. Un hotel (Comercio e industria → Ocio y comida) tiene ${CAMAS} y cada huésped gasta más del triple.`;
      if (t.acc < 1) return 'Llegarían más con un aeropuerto o más carreteras y trenes hacia los mapas vecinos.';
      return 'Más museos, monumentos y playas atraen más visitantes. La contaminación y el crimen los espantan.';
    },
  };
  V3.Turismo = Turismo;
})();
