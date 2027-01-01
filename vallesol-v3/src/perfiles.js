/* Vallesol v3 — catálogo de vías: franjas de cada perfil, diseñador, carriles derivados y pendientes máximas. */
(function () {
  'use strict';
  const V3 = window.V3;
  const TIPOS = {};
  V3.TIPOS_VIA = TIPOS;
  /* altura de la calzada sobre el suelo y separación de muestras de la cinta (m): las comparten la red (calles.js) y su dibujo (viasdibujo.js) */
  const LIFT = { calle: 0.1, carretera: 0.12, autopista: 0.14, rail: 0.22 };
  V3.VIA = { LIFT, SP: 3 };
  /* Perfiles de vía: lista de franjas de izquierda a derecha (según el sentido del trazo). Tipos de franja:
     carril (dir 'f' = mismo sentido que el trazo, 'b' = contrario), estac, ciclo, acera, paseo, arbol, mediana, tranvia */
  const PRECIO = { carril: 1.7, estac: 1.0, ciclo: 1.2, acera: 1.4, paseo: 1.8, arbol: 1.8, mediana: 1.5, tranvia: 6, muro: 5 };
  V3.PERFILES = {};
  /* mano por la que se circula: 1 = derecha, -1 = izquierda. La fija el lugar; carriles, giros, rotondas, rampas y señales salen de aquí */
  V3.mano = 1;
  /* sentido (1 = el del trazo) del carril más cercano a una franja que está a o metros del eje */
  V3.sentidoEn = (tp, o) => { let m = 1e9, d = 1; for (const [L, k] of [[tp.carrilesB, 1], [tp.carrilesF, -1]]) for (const c of L || []) { const e = Math.abs(c - o); if (e < m) { m = e; d = k; } } return d; };
  /* ¿el carril f trae autos hacia el extremo e (0 o 1)? */
  V3.llega = (tp, f, e) => (f.dir === 'f') === ((e === 0) === (tp.unico || V3.mano > 0));
  V3.ponMano = (m) => { V3.mano = m; for (const id in TIPOS) { const t = TIPOS[id]; if ((t.mano || 1) !== m && t.carrilesF.length && t.carrilesB.length) [t.carrilesF, t.carrilesB] = [t.carrilesB, t.carrilesF]; t.mano = m; } };
  V3.definirPerfil = function (id, nombre, franjas, extra) {
    extra = extra || {};
    const w = franjas.reduce((a, f) => a + f.w, 0), hw = w / 2; let x = 0;
    const F = [], B = [], est = [];
    const fr = franjas.map((f) => { const o1 = hw - (x + f.w), o2 = hw - x, c = (o1 + o2) / 2; x += f.w; const r = { ...f, o1, o2, c }; if (f.t === 'carril') (f.dir === 'f' ? F : B).push(c); if (f.t === 'estac') est.push({ o: c, w: f.w, ang: f.ang ? 1 : 0 }); return r; });
    const nC = F.length + B.length, costo = franjas.reduce((a, f) => a + f.w * (PRECIO[f.t] || 1.2), 0);
    const aceras = fr.filter((f) => f.t === 'acera' || f.t === 'paseo');
    const aceraPropia = aceras.length >= 2 || fr.some((f) => f.t === 'paseo' && f.w >= 6);
    const tp = { id, nombre, hw, franjas: fr, ancho: w, cls: 'via', carriles: nC, carrilesF: F, carrilesB: B, estac: est, costo: Math.max(5, costo), mant: 0.0016 * w, vel: nC >= 4 ? 13 : nC >= 1 ? 9.5 : 0, radio: nC >= 4 ? Math.max(80, hw * 3.2) : nC >= 1 ? Math.max(30, hw * 3.2) : Math.max(22, hw * 3.2), lotes: extra.lotes !== false, aceraPropia, tranvia: fr.some((f) => f.t === 'tranvia'), malecon: fr.some((f) => f.t === 'muro'), ciclo: fr.some((f) => f.t === 'ciclo'), custom: !!extra.custom, desc: extra.desc || '' };
    let hc = 0; for (const f of fr) if (!['acera', 'paseo', 'arbol', 'muro'].includes(f.t)) hc = Math.max(hc, Math.abs(f.o1), Math.abs(f.o2));
    tp.hwCalz = hc || hw;
    /* borde de la calzada a cada lado del eje [lado −, lado +]: en perfiles asimétricos (malecón, marginal) no es el mismo */
    { const cz = [0, 0]; for (const f of fr) if (!['acera', 'paseo', 'arbol', 'muro'].includes(f.t)) { cz[0] = Math.max(cz[0], -f.o1); cz[1] = Math.max(cz[1], f.o2); } tp.cz = hc ? cz : [hw, hw]; }
    if (V3.mano < 0 && F.length && B.length) { tp.carrilesF = B; tp.carrilesB = F; } tp.mano = V3.mano;
    TIPOS[id] = tp; V3.PERFILES[id] = tp; return tp;
  };
  const car = (dir, w) => ({ t: 'carril', w: w || 3.4, dir });
  V3.definirPerfil('calle', 'Calle', [{ t: 'acera', w: 3.0 }, car('b', 3.3), car('f', 3.3), { t: 'acera', w: 3.0 }], { desc: 'Dos carriles con aceras a ambos lados.' });
  V3.definirPerfil('calle-estac', 'Calle con estacionamiento', [{ t: 'acera', w: 3.0 }, { t: 'estac', w: 2.3 }, car('b', 3.2), car('f', 3.2), { t: 'estac', w: 2.3 }, { t: 'acera', w: 3.0 }], { desc: 'Autos aparcados a ambos lados y aceras.' });
  V3.definirPerfil('calle-ciclo', 'Calle con ciclovía', [{ t: 'acera', w: 3.0 }, { t: 'ciclo', w: 1.8 }, car('b', 3.2), car('f', 3.2), { t: 'ciclo', w: 1.8 }, { t: 'hombro', w: 0.7 }, { t: 'estac', w: 2.3 }, { t: 'acera', w: 3.0 }], { desc: 'Ciclovía a ambos lados (con 0,7 m de resguardo frente a las puertas de los autos aparcados), parqueo a la derecha y aceras.' });
  V3.definirPerfil('avenida', 'Avenida', [{ t: 'acera', w: 3.0 }, car('b', 3.5), car('b', 3.5), { t: 'mediana', w: 3, arbol: true }, car('f', 3.5), car('f', 3.5), { t: 'acera', w: 3.0 }], { desc: 'Cuatro carriles con mediana arbolada y aceras.' });
  V3.definirPerfil('bulevar', 'Bulevar', [{ t: 'acera', w: 3.4 }, { t: 'arbol', w: 1.4 }, { t: 'estac', w: 2.3 }, { t: 'hombro', w: 0.7 }, { t: 'ciclo', w: 1.8 }, car('b', 3.3), car('b', 3.3), { t: 'mediana', w: 3, arbol: true }, car('f', 3.3), car('f', 3.3), { t: 'ciclo', w: 1.8 }, { t: 'hombro', w: 0.7 }, { t: 'estac', w: 2.3 }, { t: 'arbol', w: 1.4 }, { t: 'acera', w: 3.4 }], { desc: 'Aceras, árboles, parqueo, ciclovía y mediana.' });
  V3.definirPerfil('tranvia', 'Calle con tranvía', [{ t: 'acera', w: 3 }, { t: 'estac', w: 2.3 }, car('b', 3.2), { t: 'tranvia', w: 6.2 }, car('f', 3.2), { t: 'estac', w: 2.3 }, { t: 'acera', w: 3 }], { desc: 'Tranvía central con aceras propias.' });
  V3.definirPerfil('paseo', 'Paseo peatonal', [{ t: 'arbol', w: 1.6 }, { t: 'paseo', w: 8 }, { t: 'arbol', w: 1.6 }], { desc: 'Solo peatones: adoquín y árboles.' });
  V3.definirPerfil('pasaje', 'Pasaje peatonal', [{ t: 'paseo', w: 4.6 }], { desc: 'Callejuela solo para peatones: adoquín fino con canal central, bolardos en las bocas, faroles y bancos.' });
  TIPOS.pasaje.aceraPropia = true;
  V3.definirPerfil('callejon', 'Callejón', [{ t: 'hombro', w: 0.45 }, car('b', 2.7), car('f', 2.7), { t: 'hombro', w: 0.45 }], { desc: 'Callejón de servicio: asfalto remendado con canal de drenaje, tapas, postes con cables, contenedores y faroles de pared. Lento y sin aceras.' });
  TIPOS.callejon.vel = 5;
  V3.definirPerfil('malecon', 'Malecón', [{ t: 'muro', w: 0.9 }, { t: 'paseo', w: 6.5 }, { t: 'arbol', w: 1.8 }], { desc: 'Paseo marítimo con muro de contención, farolas y palmeras. Se orienta solo: el muro queda del lado del agua.' });
  V3.definirPerfil('avenida-malecon', 'Avenida del malecón', [{ t: 'muro', w: 0.9 }, { t: 'paseo', w: 5.6 }, { t: 'arbol', w: 1.8 }, car('b', 3.5), car('b', 3.5), { t: 'mediana', w: 3, arbol: true }, car('f', 3.5), car('f', 3.5), { t: 'acera', w: 3.0 }], { desc: 'Avenida costera de cuatro carriles con paseo, palmeras y muro del lado del agua. Se orienta sola.' });
  /* vías de un solo sentido: se circula del nodo a al b de cada tramo */
  V3.definirPerfil('marginal', 'Marginal de expreso', [{ t: 'acera', w: 2.6 }, car('b', 3.3), car('b', 3.3), { t: 'hombro', w: 0.5 }], { desc: 'Dos carriles de un solo sentido junto a una autopista, con acera del lado de las casas.' });
  V3.definirPerfil('unica', 'Calle de un sentido', [{ t: 'acera', w: 1.6 }, car('b', 3.4), car('b', 3.4), { t: 'acera', w: 1.6 }], { desc: 'Dos carriles hacia donde la trazas. Úsala en pares, como dos puentes gemelos.' });
  TIPOS.marginal.derivado = true; TIPOS.marginal.unico = TIPOS.unica.unico = true;
  /* anillos de rotonda: un solo sentido; los pone hacerRotonda, no salen en el menú */
  V3.definirPerfil('anillo1', 'Rotonda', [{ t: 'acera', w: 2.4 }, car('f', 5), { t: 'acera', w: 2.4 }]); V3.definirPerfil('anillo2', 'Rotonda de dos carriles', [{ t: 'acera', w: 2.4 }, car('f', 3.8), car('f', 3.8), { t: 'acera', w: 2.4 }]); TIPOS.anillo1.derivado = TIPOS.anillo2.derivado = true;
  V3.definirPerfil('carretera', 'Carretera', [{ t: 'acera', w: 0, }].slice(1).concat([{ t: 'estac', w: 2.0 }, car('b', 3.6), car('f', 3.6), { t: 'estac', w: 2.0 }]), { lotes: false, desc: 'Vía rural con hombros.' });
  TIPOS.carretera.radio = 150; /* vía rural a 80 km/h: curvas amplias */ TIPOS.carretera.estac = []; TIPOS.carretera.franjas.forEach((f) => { if (f.t === 'estac') f.t = 'hombro'; });
  Object.assign(TIPOS, {
    /* AASHTO: barrera central 3 m (±1,5), hombro interior 1,2, dos carriles de 3,6 y hombro exterior 3,0 → semiancho 13 m; los carriles van a ±4,5 y ±8,1 */
    autopista: { id: 'autopista', nombre: 'Autopista', hw: 13, radio: 300, costo: 32, mant: 0.042, vel: 24, cls: 'auto', carriles: 4, lotes: false, carrilesF: [-4.5, -8.1], carrilesB: [4.5, 8.1], estac: [] },
    rail: { id: 'rail', nombre: 'Vía de tren (doble vía)', hw: 5.4, radio: 300, costo: 18, mant: 0.02, vel: 20, cls: 'rail', carriles: 0, lotes: false, carrilesF: [], carrilesB: [], estac: [] },
  });
  /* perfil a partir de opciones del diseñador: {carriles 1-3, estac 'ninguno|izq|der|ambos', ciclo, acera 'ninguna|normal|ancha|paseo', arbolado, tranvia, mediana} */
  V3.perfilDeOpciones = function (o) {
    const n = Math.max(1, Math.min(3, o.carriles || 1));
    const borde = (side) => { /* de afuera hacia adentro */
      const r = [];
      if (o.acera === 'paseo') r.push({ t: 'paseo', w: 5.5 }); else if (o.acera === 'normal') r.push({ t: 'acera', w: 2.6 }); else if (o.acera === 'ancha') r.push({ t: 'acera', w: 4.5 });
      if (o.arbolado && r.length) r.push({ t: 'arbol', w: 1.3 });
      if (o.estac === 'ambos' || o.estac === side) r.push({ t: 'estac', w: 2.3 });
      if (o.ciclo === 'ambos' || o.ciclo === side) r.push({ t: 'ciclo', w: 1.8 });
      return r;
    };
    const L = borde('izq'); for (let i = 0; i < n; i++) L.push(car('b', 3.3));
    if (o.tranvia) L.push({ t: 'tranvia', w: 6.2 }); else if (o.mediana) L.push({ t: 'mediana', w: 2.6, arbol: !!o.arbolado });
    for (let i = 0; i < n; i++) L.push(car('f', 3.3));
    return L.concat(borde('der').reverse());
  };
  /* perfil derivado con otro número de carriles (2, 4, 6, 8) manteniendo aceras, parqueo, ciclovía y mediana del perfil base */
  V3.perfilCarriles = function (baseId, n) {
    const root = baseId.replace(/-c\d$/, ''), rb = TIPOS[root] || TIPOS[baseId];
    if (!rb || !rb.franjas || rb.cls !== 'via' || !rb.carriles) return baseId;
    const uno = !!rb.unico || !rb.carrilesB.length || !rb.carrilesF.length; /* calle de un sentido: se puede tener 1, 2, 3 o 4 carriles, todos hacia el mismo lado */
    n = uno ? Math.max(1, Math.min(4, Math.round(n))) : Math.max(2, Math.min(8, Math.round(n / 2) * 2)); if (n === rb.carriles) return rb.id;
    const id = rb.id + '-c' + n; if (TIPOS[id]) return id;
    const fr = rb.franjas.map((f) => { const o = { t: f.t, w: f.w }; if (f.dir) o.dir = f.dir; if (f.arbol) o.arbol = true; if (f.ang) o.ang = f.ang; return o; });
    const iC = fr.findIndex((f) => f.t === 'carril'); if (iC < 0) return baseId;
    const w = fr[iC].w; let fl;
    if (uno) { const dir = fr[iC].dir, ult = fr.map((f) => f.t).lastIndexOf('carril'); fl = [...fr.slice(0, iC)]; for (let i = 0; i < n; i++) fl.push({ t: 'carril', w, dir }); fl.push(...fr.slice(ult + 1)); }
    else {
      let lastB = -1, firstF = -1, lastF = -1; fr.forEach((f, i) => { if (f.t !== 'carril') return; if (f.dir === 'b') lastB = i; else { if (firstF < 0) firstF = i; lastF = i; } });
      if (lastB < 0 || firstF < 0) return baseId;
      const left = fr.slice(0, iC), centro = fr.slice(lastB + 1, firstF), right = fr.slice(lastF + 1);
      if (n >= 6 && !centro.length) centro.push({ t: 'mediana', w: 1.8 });
      fl = [...left]; for (let i = 0; i < n / 2; i++) fl.push({ t: 'carril', w, dir: 'b' }); fl.push(...centro); for (let i = 0; i < n / 2; i++) fl.push({ t: 'carril', w, dir: 'f' }); fl.push(...right);
    }
    const tp = V3.definirPerfil(id, rb.nombre + ' · ' + n + (n === 1 ? ' carril' : ' carriles'), fl, { lotes: rb.lotes, desc: n + (n === 1 ? ' carril' : ' carriles') + ' sobre «' + rb.nombre + '».' });
    if (uno) tp.unico = true;
    tp.derivado = true; tp.base = rb.id; return id;
  };
  /* calle a medida: cada parte se elige por separado. op = {L, R: {ac 0 nada, 1 normal, 2 ancha, 3 paseo; ar; pk 0, 1 en línea, 2 en ángulo; ci}, nb, nf (carriles por sentido), ce 0 nada, 1 isleta, 2 tranvía}.
     El propio nombre del perfil («mz-1010.1.0.1.1010») lleva las opciones, así las partidas guardadas lo rehacen solas */
  V3.MEDIDA = {
    leer(tp) {
      const F = tp && tp.franjas; if (!F || F.some((f) => f.t === 'muro') || /^(carretera|callejon|marginal|anillo)/.test(tp.id)) return null; const i0 = F.findIndex((f) => f.t === 'carril'); if (i0 < 0) return null; let i1 = i0; F.forEach((f, i) => { if (f.t === 'carril') i1 = i; });
      const lado = (A) => { const de = (t) => A.find((f) => f.t === t), ac = de('acera'), pk = de('estac'); return { ac: de('paseo') ? 3 : ac ? (ac.w > 3.9 * V3.URB[V3.medidaLugar].via[1] / 3 ? 2 : 1) : 0, ar: de('arbol') ? 1 : 0, pk: pk ? (pk.ang ? 2 : 1) : 0, ci: de('ciclo') ? 1 : 0 }; }, C = F.slice(i0, i1 + 1);
      return { L: lado(F.slice(0, i0)), R: lado(F.slice(i1 + 1)), nb: C.filter((f) => f.t === 'carril' && f.dir === 'b').length, nf: C.filter((f) => f.t === 'carril' && f.dir === 'f').length, ce: C.some((f) => f.t === 'tranvia') ? 2 : C.some((f) => f.t === 'mediana') ? 1 : 0 };
    },
    id(o) { const l = (s) => '' + s.ac + s.ar + s.pk + s.ci; return ['mz-' + l(o.L), o.nb, o.ce, o.nf, l(o.R)].join('.'); },
    deId(id) { const m = /^mz-(\d)(\d)(\d)(\d)\.(\d)\.(\d)\.(\d)\.(\d)(\d)(\d)(\d)$/.exec(id); if (!m) return null; const n = m.slice(1).map(Number); return { L: { ac: n[0], ar: n[1], pk: n[2], ci: n[3] }, nb: n[4], ce: n[5], nf: n[6], R: { ac: n[7], ar: n[8], pk: n[9], ci: n[10] } }; },
    nombre(o) { const x = [], h = (k, v) => o.L[k] === v || o.R[k] === v; if (o.ce === 2) x.push('tranvía'); if (h('pk', 2)) x.push('parqueo en ángulo'); else if (h('pk', 1)) x.push('parqueo'); if (h('ci', 1)) x.push('ciclovía'); if (h('ar', 1)) x.push('árboles'); return (o.nb + o.nf >= 4 ? 'Avenida' : 'Calle') + (!o.nb || !o.nf ? ' de un sentido' : '') + (x.length ? ' con ' + (x.length > 1 ? x.slice(0, -1).join(', ') + ' y ' + x[x.length - 1] : x[0]) : ' a medida'); },
    lado(s) { const f = []; if (s.ac) f.push(s.ac === 3 ? { t: 'paseo', w: 5.5 } : { t: 'acera', w: s.ac === 2 ? 4.6 : 3 }); if (s.ar) f.push({ t: 'arbol', w: 1.4 }); if (s.pk) f.push(s.pk === 2 ? { t: 'estac', w: 4.8, ang: 1 } : { t: 'estac', w: 2.3 }); if (s.pk && s.ci) f.push({ t: 'hombro', w: 0.7 }); if (s.ci) f.push({ t: 'ciclo', w: 1.8 }); return f; },
    crear(o) {
      const id = this.id(o); if (TIPOS[id]) return id; const w = o.nb + o.nf >= 4 ? 3.4 : 3.2, F = this.lado(o.L); for (let i = 0; i < o.nb; i++) F.push(car('b', w)); if (o.nb && o.nf && o.ce) F.push(o.ce === 2 ? { t: 'tranvia', w: 6.2 } : { t: 'mediana', w: 3, arbol: true }); for (let i = 0; i < o.nf; i++) F.push(car('f', w)); F.push(...this.lado(o.R).reverse());
      const tp = V3.definirPerfil(id, this.nombre(o), V3.anchoLugar(F), { desc: 'Calle hecha a tu medida.' }); tp.derivado = true; tp.medida = true; if (!o.nb || !o.nf) tp.unico = true; return id;
    },
  };
  V3.resolverPerfil = function (id) { const oz = V3.MEDIDA.deId(id); if (oz) return V3.MEDIDA.crear(oz); const m = /^(.*)-c(\d)$/.exec(id); if (m && TIPOS[m[1]]) return V3.perfilCarriles(m[1], +m[2]); return null; };
  /* cruce con señales de alto: índices de los brazos con preferencia. En una T manda la calle que sigue de largo; en uno de cuatro, la vía con más carriles (o la carretera).
     Si todas son iguales no hay preferencia y paran todas (MUTCD 2B.07). arms: [{ch, a (ángulo)} o {ch, dx, dz}] */
  V3.prioridadAlto = (arms) => {
    const R = new Set(), n = arms.length; if (n < 3 || n > 4 || arms.some((m) => m.ch.cls !== 'via' || m.ch.rot || m.ch.tipo === 'rampa')) return R; const D = arms.map((m) => (m.dx != null ? [m.dx, m.dz] : [Math.cos(m.a), Math.sin(m.a)])), g = (m) => (m.ch.tp.carriles || 0) * 2 + (m.ch.tipo === 'carretera' ? 1 : /^callejon/.test(m.ch.tipo) ? -1 : 0);
    let b = null; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const c = D[i][0] * D[j][0] + D[i][1] * D[j][1]; if (c > -0.86) continue; const k = Math.min(g(arms[i]), g(arms[j])), o = arms.reduce((x, m, q) => (q === i || q === j ? x : Math.max(x, g(m))), -9); if (n === 3 ? k >= o : k > o) if (!b || c < b.c) b = { c, i, j }; }
    if (b) { R.add(b.i); R.add(b.j); } return R;
  };
  /* pendiente máxima al trazar (metro por metro); la que se admite entre extremos es algo mayor */
  /* pendiente de la norma (metro por metro): autopista 5 % (AASHTO), vías de 4+ carriles 8 %, carretera 8 %, tren 3 %, calle local 15 %. Es la que se exige al TRAZAR (con 35 % de holgura entre extremos). */
  V3.pendienteNorma = (tipo) => { const t = TIPOS[tipo] || {}; return t.cls === 'rail' ? 0.03 : t.cls === 'auto' ? 0.05 : (t.carriles || 2) >= 4 ? 0.08 : tipo === 'carretera' ? 0.08 : 0.15; };
  /* el ajuste de alturas de la red y del generador de regiones usa la norma con 25 % de holgura (con la norma exacta, los cruces fijos de la montaña quedaban con cortes de 66 %) */
  V3.pendiente = (tipo) => V3.pendienteNorma(tipo) * 1.25;
  V3.pendienteTope = (tipo) => V3.pendienteNorma(tipo) * 1.35;
})();
