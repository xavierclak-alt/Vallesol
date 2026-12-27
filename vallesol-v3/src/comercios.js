/* Vallesol v3 — negocios con terreno y demanda propios: gasolinera, bar, supermercado, centro comercial…
   No salen solos en la zona comercial: el jugador elige dónde. Los abre un particular (solo pagas el permiso y el terreno); si hay clientes
   da empleos e impuestos, si no los hay cierra. Se apoya en Servicios (terreno, fantasma, guardado, demolición). */
(function () {
  'use strict';
  const V3 = window.V3, S = V3.Servicios, P = S.prototype, F = (n) => Math.round(n).toLocaleString('es');
  /* por: habitantes que sostienen el primer local (en ciudades grandes cada local atiende a más gente: exponente 0,75) · min: población desde la que se pide · r: alcance en metros · emp: empleos · imp: impuesto diario por empleo */
  const NEG = [
    { id: 'n_tienda', t: 'esquina', n: 'Tienda de barrio', ic: '🏪', w: 18, d: 24, costo: 1200, por: 350, min: 0, r: 220, emp: 5, imp: 1.6, q: 'Compras del día. Pequeña y muy cerca de las casas.' },
    { id: 'n_bar', t: 'bar', n: 'Bar', ic: '🍺', w: 18, d: 24, costo: 1800, por: 600, min: 100, r: 340, emp: 7, imp: 2.4, q: 'Vida nocturna. Hace ruido: mejor cerca de otros comercios que de las casas.' },
    { id: 'n_cafe', t: 'cafe', n: 'Cafetería', ic: '☕', w: 18, d: 24, costo: 1500, por: 550, min: 60, r: 300, emp: 6, imp: 1.8, q: 'Funciona bien junto a oficinas, escuelas y plazas.' },
    { id: 'n_rest', t: 'restaurante', n: 'Restaurante', ic: '🍽️', w: 24, d: 32, costo: 3000, por: 800, min: 150, r: 420, emp: 12, imp: 2.1, q: 'Sala con terraza y parqueo.' },
    { id: 'n_gas', t: 'gasolinera', n: 'Gasolinera', ic: '⛽', w: 28, d: 30, costo: 4500, por: 1100, min: 120, r: 560, emp: 8, imp: 3.6, q: 'Vive del tráfico: ponla en una avenida o cerca de la carretera.' },
    { id: 'n_garaje', t: 'garaje', n: 'Garaje de parqueo', ic: '🅿️', w: 36, d: 34, costo: 9000, por: 1800, min: 400, r: 520, emp: 6, imp: 2.2, q: 'Edificio de 4 plantas con plazas para cientos de autos. Ponlo en el centro, junto a comercios y oficinas.' },
    { id: 'n_merc', t: 'mercado', n: 'Mercado', ic: '🥕', w: 30, d: 30, costo: 3500, por: 1600, min: 200, r: 480, emp: 18, imp: 1.4, q: 'Puestos al aire libre de productos del campo.' },
    { id: 'n_super', t: 'supermercado', n: 'Supermercado', ic: '🛒', w: 46, d: 44, costo: 14000, por: 2600, min: 500, r: 620, emp: 45, imp: 2.0, q: 'Compra semanal. Pide parqueo y una calle con buen acceso.' },
    { id: 'n_autos', t: 'concesionario', n: 'Concesionario', ic: '🚗', w: 34, d: 36, costo: 12000, por: 5500, min: 1200, r: 900, emp: 20, imp: 3.6, q: 'Vende autos a toda la ciudad.' },
    { id: 'n_cine', t: 'cineDeco', n: 'Cine', ic: '🎬', w: 26, d: 36, costo: 16000, por: 5000, min: 1000, r: 800, emp: 24, imp: 2.8, q: 'Ocio para varios barrios a la vez.' },
    { id: 'n_hotel', t: 'hotel', n: 'Hotel', ic: '🏨', w: 40, d: 36, costo: 26000, por: 6000, min: 1500, r: 1200, emp: 60, imp: 2.6, q: 'Atrae visitantes. Rinde más en ciudades con estadio, torre o parques grandes.' },
    { id: 'n_mall', t: 'mall', n: 'Centro comercial', ic: '🛍️', w: 64, d: 58, costo: 60000, por: 9000, min: 3000, r: 1100, emp: 180, imp: 2.4, q: 'Muchas tiendas bajo un techo. Necesita mucha gente y mucho terreno.' },
  ];
  const X = {}; for (const e of NEG) { X[e.id] = e; S.registrar({ id: e.id, cat: 'co', n: e.n, ic: e.ic, w: e.w, d: e.d, costo: e.costo, mant: 0, r: e.r, neg: e.t, m: 'negocio', desc: e.q }); }
  const N = (V3.Negocios = { LISTA: NEG, X });
  Object.assign(P, {
    /* clientes que pide la ciudad entera para un tipo, en locales */
    negDemanda(id) {
      const e = X[id], j = this.j, pop = j.sim.pop || 0; let pide = pop < e.min ? 0 : Math.pow(pop / e.por, 0.75); if (id === 'n_gas') pide += (j.sim.empleos || 0) / 4000; if (id === 'n_hotel') { const t = V3.Turismo.res; if (t) pide += t.quieren / 180; } /* los turistas que quieren dormir llenan hoteles */
      let hay = 0; for (const i of this.items) if (i.id === id) hay++; const falta = pide - hay;
      const nivel = pop < e.min && !hay ? 'aún no' : falta >= 1 ? 'alta' : falta >= 0.4 ? 'media' : falta > -0.35 ? 'cubierta' : 'sobra'; return { pide, hay, falta, nivel, min: e.min };
    },
    /* vecinos al alcance de un punto (en línea recta, rápido: para la vista previa) y cuántos ya tienen el servicio cerca */
    vecinosEn(x, z, r, k) { let tot = 0, sin = 0; for (const l of this.j.edificios.lotes.values()) { if (!l.info || !l.info.pop) continue; if (Math.hypot(l.cx - x, l.cz - z) > r) continue; tot += l.info.pop; if (k && !(l.srv && l.srv[k] > 0.25)) sin += l.info.pop; } return { tot, sin }; },
    /* clientes que llenan un local */
    negLleno(id) { const e = X[id], pop = this.j.sim.pop || 0; return pop > e.por ? 0.8 * pop / Math.pow(pop / e.por, 0.75) : 0.8 * e.por; },
    /* pronóstico de ocupación si se abre un local en (x, z) */
    negPronostico(id, x, z) {
      const e = X[id], pop = this.j.sim.pop || 0; if (pop < e.min) return { o: 0, vecinos: this.vecinosEn(x, z, e.r).tot, bajo: true }; let cl = 0, vec = 0; const comp = this.items.filter((i) => i.id === id);
      for (const l of this.j.edificios.lotes.values()) { const p = l.info && l.info.pop; if (!p) continue; const w = 1 - Math.hypot(l.cx - x, l.cz - z) / e.r; if (w <= 0) continue; vec += p; let o = 0; for (const c of comp) o += Math.max(0, 1 - Math.hypot(l.cx - c.x, l.cz - c.z) / e.r); cl += p * w / (w + o); } return { o: cl / this.negLleno(id), vecinos: vec };
    },
    /* se llama desde calcular(): reparte los clientes entre los locales y anota empleos, impuestos y cobertura */
    calcularNegocios(L, r, kw) {
      const T = (this.j.sim.impuestos[2] || [9])[0] / 9; let ing = 0, emp = 0; const pop = this.j.sim.pop || 0, por = new Map(); for (const i of this.items) if (i.def.neg) { if (!por.has(i.id)) por.set(i.id, []); por.get(i.id).push(i); i._cl = 0; }
      for (const l of L) l.com = 0;
      for (const [id, sv] of por) {
        const e = X[id], lleno = this.negLleno(id); for (const l of L) { const p = l.info.pop || 0, em = (id === 'n_cafe' || id === 'n_gas' ? 0.3 : 0.1) * (l.info.emp || 0); if (!p && !em) continue; if (l._nk !== kw) { l._nk = kw; l._nw = {}; } let ws = l._nw[id]; if (!ws) { ws = l._nw[id] = []; for (const s of sv) { const w = this._llega(s, l.cx, l.cz, l); if (w > 0) ws.push([s, w]); } } let t = 0; for (const q of ws) t += q[1]; if (t <= 0) continue; for (const [s, w] of ws) s._cl += (p + em) * w / t; l.com = Math.min(1, l.com + 0.3); }
        for (const s of sv) { let o = pop < e.min ? 0 : s._cl / lleno; if (id === 'n_hotel') o += 0.3 * this.items.filter((i) => i.id === 'estadio' || i.id === 'torreV').length; s.ocup = s.ocup == null ? o : s.ocup * 0.7 + o * 0.3; s.abierto = s.abierto === false ? s.ocup > 0.35 : s.ocup > 0.2; s.empN = s.abierto ? Math.round(e.emp * Math.min(1, 0.4 + 0.6 * s.ocup)) : 0; s.ingN = s.abierto ? e.emp * Math.min(1.2, s.ocup) * e.imp * T : 0; emp += s.empN; ing += s.ingN; }
      }
      this.negEmp = emp; r.negocios = { ing, emp, n: [...por.values()].reduce((a, b) => a + b.length, 0), cerrados: this.items.filter((i) => i.def.neg && i.abierto === false).length }; r.ingreso += ing;
      let a = 0, b = 0; for (const l of L) { const p = l.info.pop || 0; a += p * (l.com || 0); b += p; } r.cobCom = b ? a / b : 0;
    },
    /* filas del inspector */
    negFilas(s, fila) { const e = X[s.id], o = s.ocup == null ? 0 : s.ocup, d = this.negDemanda(s.id), pc = Math.round(o * 100); return fila('Estado', s.abierto === false ? '<b style="color:#ff9a88">Cerrado: sin clientes</b>' : o >= 0.75 ? 'Lleno, próspero' : o >= 0.4 ? 'Va bien' : 'Flojo') + fila('Clientes', `<span class="barra"><i style="width:${Math.min(100, pc)}%;background:${pc < 35 ? '#e0553a' : pc < 60 ? '#e0c13a' : '#4ad06a'}"></i></span> ${pc} %`) + fila('Empleos', F(s.empN || 0) + ' de ' + e.emp) + fila('Impuestos', 'Ⓥ ' + F(s.ingN || 0) + '/día') + fila('Demanda en la ciudad', N.texto(d)); },
  });
  N.texto = (d) => ({ 'aún no': 'aún no (desde ' + F(d.min) + ' hab.)', alta: 'alta: ' + (Math.floor(d.falta) === 1 ? 'cabe 1' : 'caben ' + Math.floor(d.falta)) + ' más', media: 'media', cubierta: 'cubierta', sobra: 'hay de más' }[d.nivel]);
  N.color = { 'aún no': '#7d8a90', alta: '#4ad06a', media: '#e0c13a', cubierta: '#6fb4d8', sobra: '#e0553a' };
})();
