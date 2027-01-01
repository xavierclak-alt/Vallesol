/* Vallesol v3 — desbloqueo por hitos: el jugador empieza con lo básico y los hitos de población abren el resto.
   En modo dios y en partidas de dinero ilimitado (juego libre) todo está abierto. */
(function () {
  'use strict';
  const V3 = window.V3;
  /* hito que abre cada ficha del menú (por id); lo que no aparece, o está en NIVEL0, está libre desde el inicio */
  const REQ = {
    p0: ['polideportivo', 'aerodromo', 'embarcadero', 'carrilbus', 'taller', 'via-calle-ciclo', 'via-bulevar', 'via-malecon', 'via-avenida-malecon', 'petroleo', 'carbon', 'depuradora', 'transferencia', 'secundaria', 'clinica', 'transito', 'forestal', 'n_merc', 'n_bar', 'n_rest', 'n_gas', 'bibliotecaP', 'playa2', 'sombrillas', 'malecon', 'cementerio', 'i_mina', 'i_alimentos', 'i_muebles', 'c_antena'],
    p1: ['peaje', 'ferry', 'tele', 'via-tranvia', 'tram', 'autopista', 'ic_diamante', 'disenar', 'lineas', 'rail', 'reciclaje', 'bateria', 'hospital', 'cuartel', 'rescate', 'central', 'museo', 'galeria', 'teatro', 'cine', 'auditorio', 'oficinaMuni', 'juzgado', 'n_super', 'n_hotel', 'n_cine', 'n_autos', 'cp_libre_c', 'cp_libre_e', 'cp_area', 'cp_quitar', 'crematorio', 'i_pozo', 'i_fundicion', 'i_refineria', 'c_centro', 'c_fibra', 'geotermica'],
    p2: ['incineradora', 'represa', 'mono', 'universidad', 'tren', 'carga', 'met', 'met_sup', 'ic_trebol', 'ic_trompeta', 'ic_turbina', 'ic_apilado', 'nuclear', 'centroCultural', 'embajada', 'monumento', 'centroPolitico', 'n_mall', 'estadio'],
    p3: ['puerto', 'aeropuerto', 'uasd', 'torreV', 'congreso', 'plazaCultura', 'palacio'],
  };
  const MAPA = {}; for (const h in REQ) for (const id of REQ[h]) MAPA[id] = h;
  const NOMBRE = { p0: 'Primer barrio (200 habitantes)', p1: 'Aldea (1.000 habitantes)', p2: 'Pueblo (5.000 habitantes)', p3: 'Ciudad (20.000 habitantes)' };
  const Desb = {
    REQ, NOMBRE,
    /* hito que pide una ficha del menú, o null si es libre */
    hito(it) { if (!it) return null; if (MAPA[it.id]) return MAPA[it.id]; if (/^cp_/.test(it.id)) return 'p2'; if (/^pk_/.test(it.id)) return 'p0'; return null; },
    abierto(j) { return !!(j.modoDios || (j.sim && j.sim.ilimitado)); },
    /* texto de por qué está bloqueada, o null si se puede usar */
    bloqueo(j, it) { const h = this.hito(it); if (!h || this.abierto(j)) return null; const hs = (j.sim && j.sim.hitos) || []; if (hs.includes(h) || V3.Premios.tiene(j, it.id) || V3.Conexion.abierta(it.id)) return null; return 'Bloqueado: se abre con el hito «' + NOMBRE[h] + '»'; },
    /* ¿se puede construir ya esa ficha (por id)? Lo que la ciudad pide o aconseja solo debe nombrar cosas que el jugador ya tiene abiertas */
    ok(j, id) { return !id || !this.bloqueo(j, { id }); },
    /* ¿hay algún edificio que dé esa cobertura (pol, edu, cul…) ya desbloqueado? Si no, la ciudad no lo pide. El transporte público cuenta si hay alguna línea abierta */
    okCob(j, k) {
      if (this.abierto(j)) return true; const L = k === 'bus' ? ['bus', 'tram', 'met', 'tren'] : (V3.Servicios ? V3.Servicios.DEFS.filter((d) => d.cob === k).map((d) => d.id) : []);
      return !L.length || L.some((id) => this.ok(j, id));
    },
    /* fichas que abre un hito, para el panel de hitos y el aviso */
    abre(h) { return (REQ[h] || []).length; },
    resumen(h) { const n = []; const ids = new Set(REQ[h] || []); const cuenta = { via: 0, srv: 0, tr: 0 }; for (const id of ids) { if (/^via-|^ic_|^autopista|^disenar/.test(id)) cuenta.via++; else if (/^(tram|met|met_sup|tren|carga|rail|puerto|aeropuerto|lineas|ferry|mono|tele)$/.test(id)) cuenta.tr++; else cuenta.srv++; } if (cuenta.srv) n.push(cuenta.srv + ' edificios y servicios'); if (cuenta.via) n.push(cuenta.via + ' tipos de vía'); if (cuenta.tr) n.push(cuenta.tr + ' de transporte'); return n.join(', '); },
  };
  V3.Desbloqueo = Desb;
})();
