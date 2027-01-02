/* Vallesol v3 — calendario: semanas, meses y años de duración elegible, estaciones propias de cada lugar (cuatro estaciones, lluvias y secas, monzones; al revés en el sur),
   salida y puesta del sol según la latitud, tiempo previsto por días, fiestas que la ciudad puede organizar y el color del pasto y de los árboles.
   Un día son 200 s de simulación. Un mes dura 1, 2 o 4 semanas, así que siempre empieza en lunes. El tiempo de cada día sale de la semilla del mapa: por eso se puede prever. */
(function () {
  'use strict';
  const V3 = window.V3, cl = V3.clamp, F = (n) => V3.fmtNum(Math.round(n)), PI2 = Math.PI * 2;
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], SEM = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const VERDE = '#7fbf6a', AMAR = '#f0b840', NARA = '#e07f3a', AZUL = '#7cc0ea', AGUA = '#3f93c9', ARENA = '#d9b26a';
  const CUATRO = [[2, 'Primavera', VERDE], [5, 'Verano', AMAR], [8, 'Otoño', NARA], [11, 'Invierno', AZUL]];
  const NAV = [12, 25, 'Navidad', 1], ANO = [1, 1, 'Año Nuevo'], RAM = [3, 20, 'Fin del Ramadán', 0, 1]; /* mes, día (de 30), nombre, luces todo el mes, y si se adelanta cada año */
  /* lat: latitud · ll: parte de los días de cada mes en que llueve · cad: cuántos árboles pierden la hoja · flor: meses de floración [desde, hasta] · est: estaciones [mes en que empieza, nombre, color] · fi: fiestas */
  const L = {
    norte: { lat: 42, ll: [.3, .3, .35, .4, .4, .35, .3, .3, .3, .3, .35, .35], cad: 1, flor: [2.6, 4.4], est: CUATRO, fi: [ANO, [7, 4, 'Fiestas de julio'], [10, 30, 'Halloween'], [11, 25, 'Acción de Gracias'], NAV] },
    europa: { lat: 50, ll: [.5, .45, .45, .45, .45, .4, .35, .35, .4, .5, .5, .5], cad: 1, flor: [2.5, 4.4], est: CUATRO, fi: [ANO, [2, 18, 'Carnaval'], [6, 21, 'Día de la Música'], [7, 14, 'Fiesta nacional'], NAV] },
    mediterraneo: { lat: 40, ll: [.25, .25, .25, .28, .22, .12, .06, .1, .25, .32, .3, .28], cad: .6, flor: [1.6, 4], est: CUATRO, fi: [ANO, [3, 19, 'Fallas'], [6, 24, 'San Juan'], [9, 19, 'San Genaro'], NAV] },
    plata: { lat: -35, ll: [.3, .3, .3, .3, .25, .25, .25, .25, .3, .35, .3, .3], cad: .75, flor: [3.4, 5.6], est: [[2, 'Otoño', NARA], [5, 'Invierno', AZUL], [8, 'Primavera', VERDE], [11, 'Verano', AMAR]], fi: [ANO, [2, 20, 'Carnaval'], [5, 25, 'Fiesta de Mayo'], [9, 21, 'Día de la Primavera'], NAV] },
    mexico: { lat: 19, ll: [.05, .05, .08, .18, .4, .65, .7, .7, .65, .35, .1, .05], cad: .1, flor: [1, 3.6], est: [[4, 'Temporada de lluvias', AGUA], [10, 'Temporada seca', ARENA]], fi: [ANO, [9, 15, 'Noche del Grito'], [11, 2, 'Día de Muertos'], NAV] },
    caribe: { lat: 18, ll: [.25, .2, .2, .3, .5, .5, .5, .55, .6, .6, .45, .3], cad: 0, flor: [3, 6.5], est: [[4, 'Temporada de lluvias', AGUA], [11, 'Temporada seca', AMAR]], fi: [[1, 6, 'Día de Reyes'], [2, 26, 'Carnaval'], [6, 24, 'San Juan'], NAV] },
    andes: { lat: 3, ll: [.3, .35, .5, .65, .6, .35, .3, .3, .4, .65, .6, .4], cad: 0, flor: [6, 9], est: [[2, 'Primeras lluvias', AGUA], [5, 'Meses secos', ARENA], [8, 'Segundas lluvias', AGUA], [11, 'Meses secos', ARENA]], fi: [ANO, [7, 20, 'Fiestas patrias'], [12, 7, 'Noche de las Velitas'], NAV] },
    marruecos: { lat: 33, ll: [.25, .25, .22, .2, .1, .03, .01, .02, .06, .16, .25, .28], cad: .25, flor: [1.6, 4], est: CUATRO, fi: [[1, 13, 'Yennayer'], RAM, [5, 12, 'Fiesta de las Rosas'], [7, 29, 'Fiesta del Trono']] },
    levante: { lat: 33, ll: [.45, .4, .3, .15, .06, 0, 0, 0, .02, .12, .28, .4], cad: .4, flor: [1.6, 4], est: CUATRO, fi: [ANO, RAM, [7, 22, 'Festival de verano'], NAV] },
    golfo: { lat: 25, ll: [.06, .08, .08, .04, .01, 0, 0, 0, 0, 0, .02, .05], cad: 0, flor: [0, 3], est: [[3, 'Meses de calor', NARA], [10, 'Meses frescos', VERDE]], fi: [[1, 10, 'Festival de compras'], RAM, [12, 2, 'Día Nacional']] },
    ghana: { lat: 6, ll: [.06, .1, .25, .35, .5, .65, .35, .25, .4, .4, .15, .06], cad: .1, flor: [2, 5], est: [[3, 'Lluvias grandes', AGUA], [7, 'Pausa seca', ARENA], [8, 'Lluvias cortas', AGUA], [11, 'Harmatán', ARENA]], fi: [[3, 6, 'Día de la Independencia'], [8, 15, 'Homowo'], NAV] },
    india: { lat: 20, ll: [.01, .01, .01, .02, .08, .6, .85, .8, .6, .15, .04, .01], cad: .15, flor: [2, 5], est: [[2, 'Verano', NARA], [5, 'Monzón', AGUA], [9, 'Después del monzón', VERDE], [11, 'Invierno suave', AMAR]], fi: [[1, 14, 'Fiesta de las cometas'], [3, 12, 'Holi'], [9, 5, 'Ganesh Chaturthi'], [11, 1, 'Diwali', 1]] },
    china: { lat: 31, ll: [.3, .32, .4, .4, .4, .55, .4, .4, .35, .25, .25, .25], cad: .9, flor: [2.4, 4], est: CUATRO, fi: [[2, 3, 'Año Nuevo chino', 1], [6, 12, 'Barcos Dragón'], [9, 22, 'Medio Otoño'], [10, 1, 'Día Nacional']] },
    japon: { lat: 35, ll: [.2, .25, .35, .38, .4, .55, .5, .35, .5, .4, .28, .2], cad: 1, flor: [2.6, 4], est: [[2, 'Primavera', VERDE], [5, 'Lluvias de junio', AGUA], [6, 'Verano', AMAR], [8, 'Otoño', NARA], [11, 'Invierno', AZUL]], fi: [ANO, [4, 1, 'Hanami'], [7, 7, 'Tanabata'], [8, 14, 'Obon'], [11, 15, 'Shichi-Go-San']] },
    singapur: { lat: 1.3, ll: [.55, .4, .5, .55, .5, .45, .45, .45, .5, .55, .7, .7], cad: 0, flor: [3, 7], est: [[2, 'Entre monzones', VERDE], [5, 'Monzón del suroeste', AMAR], [9, 'Entre monzones', VERDE], [10, 'Monzón del noreste', AGUA]], fi: [[2, 3, 'Año Nuevo chino', 1], RAM, [8, 9, 'Día Nacional'], [10, 28, 'Deepavali'], NAV] },
  };
  /* ---------- dibujos del tiempo ---------- */
  const sv = (h) => `<svg viewBox="0 0 32 32" aria-hidden="true">${h}</svg>`, SOL = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><g stroke="${c}" stroke-width="2" stroke-linecap="round">${[...Array(8)].map((_, i) => { const a = i / 8 * PI2, q = Math.cos(a), w = Math.sin(a); return `<path d="M${(x + q * (r + 3)).toFixed(1)} ${(y + w * (r + 3)).toFixed(1)}L${(x + q * (r + 5.5)).toFixed(1)} ${(y + w * (r + 5.5)).toFixed(1)}"/>`; }).join('')}</g>`;
  const NUBE = (c, y) => `<path transform="translate(0 ${y || 0})" d="M9 21a5 5 0 0 1 .6-9.9A7 7 0 0 1 23 12.4 4.4 4.4 0 0 1 23 21z" fill="${c}"/>`;
  const DIB = [sv(SOL(16, 16, 6, '#ffc83d')), sv(SOL(21, 11, 4.4, '#ffc83d') + NUBE('#dbe3ea', 3)), sv(NUBE('#aebccb', -3) + '<g stroke="#4fb0ec" stroke-width="2.2" stroke-linecap="round"><path d="M11 21.5l-1.6 4.5M16.5 21.5l-1.6 4.5M22 21.5l-1.6 4.5"/></g>'), sv(SOL(16, 16, 7, '#ff7a3d')), sv('<g stroke="#8fd0f0" stroke-width="2.2" stroke-linecap="round"><path d="M16 5v22M6.5 10.5l19 11M25.5 10.5l-19 11M13 7l3 3 3-3M13 25l3-3 3 3"/></g>'), sv(NUBE('#c4cfda', -3) + '<g fill="#fff"><circle cx="11" cy="23" r="1.8"/><circle cx="16.5" cy="26" r="1.8"/><circle cx="22" cy="23" r="1.8"/></g>')];
  const D_FI = sv('<path d="M6 27l6-15 8 8z" fill="#ffc83d"/><path d="M9.4 18.6l5 5M7.7 22.8l2.7 2.7" stroke="#c9713a" stroke-width="2"/><g fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M15 10c0-3 2-4 1-7" stroke="#ff6f6f"/><path d="M21 17c3 0 4-2 7-1" stroke="#6cc3e8"/><path d="M18.5 13.5l6-6" stroke="#8fd07a"/></g>'), D_EL = sv('<path d="M5 15h22v12H5z" fill="#8d6bd0"/><path d="M11 15V5h10v10z" fill="#fff"/><path d="M13.5 9.5l2 2 3.5-4" stroke="#3a8f5a" stroke-width="2" fill="none"/><path d="M9 15h14" stroke="#2b2140" stroke-width="2.4"/>');
  const NOM = ['Sol', 'Nubes', 'Lluvia', 'Mucho calor', 'Mucho frío', 'Nieve'];
  const h2 = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 73856093) ^ Math.imul((b | 0) + 7919, 19349663); h = Math.imul(h ^ (h >>> 15), 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const rampa = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, dur = (s) => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };

  const Cal = (V3.Cal = {
    dm: 7, off: null, org: {}, auto: false, eco: 0, pag: 0, MES, SEM, DIB,
    reset() { Object.assign(this, { dm: 7, off: null, org: {}, auto: false, eco: 0, pag: 0, _d: null, _e: null, _av: null, _s: null, _v: null, _u: null }); },
    toSave() { return { m: this.dm, o: this.off == null ? undefined : this.off, g: Object.keys(this.org).length ? this.org : undefined, a: this.auto ? 1 : undefined, e: this.eco > 0.05 ? +this.eco.toFixed(2) : undefined }; },
    fromSave(d) { this.reset(); if (!d || typeof d !== 'object') return; if ([7, 14, 28].includes(d.m)) this.dm = d.m; if (Number.isInteger(d.o)) this.off = d.o; if (d.g && typeof d.g === 'object') for (const k in d.g) if (Number.isInteger(d.g[k])) this.org[k] = d.g[k]; this.auto = !!d.a; this.eco = cl(+d.e || 0, 0, 1); },
    lugar(j) { return L[(j.reg && j.reg.estilo) || 'norte'] || L.norte; },
    /* ---------- fecha ---------- */
    /* días desde el 1 de enero del año 1, con la hora en los decimales. Una ciudad nueva empieza en primavera */
    abs(j) { return (j.sim ? j.sim.fecha : 0) / 200 + 14 / 24 + (this.off == null ? (this.lugar(j).lat < 0 ? 9 : 3) * this.dm : this.off); },
    fecha(j, D) { const d = Math.floor(D == null ? this.abs(j) : D), m = Math.floor(d / this.dm); return { d, sem: ((d % 7) + 7) % 7, n: d - m * this.dm + 1, mes: ((m % 12) + 12) % 12, anio: Math.floor(m / 12) + 1 }; },
    /* lugar en el año, 0-360 */
    pos(j, D) { const a = 12 * this.dm; return ((((D == null ? this.abs(j) : D) / a) % 1) + 1) % 1 * 360; },
    /* mes con decimales contado desde el invierno: en el sur, julio cuenta como enero */
    fase(j, D) { return (this.pos(j, D) / 30 + (this.lugar(j).lat < 0 ? 6 : 0)) % 12; },
    diaCorto(f) { const T = V3.Idioma.t, s = T(SEM[f.sem]).slice(0, 3), m = T(MES[f.mes]).slice(0, 3); return V3.Idioma.lang === 'en' ? `${s}, ${m} ${f.n}` : `${s} ${f.n} ${m}`; },
    texto(j) { const f = this.fecha(j); return `${this.diaCorto(f)} · año ${f.anio}`; },
    corto(j) { const f = this.fecha(j); return `${this.diaCorto(f)}<span class="esN">, ${this.estacion(j)[1].toLowerCase()}</span>`; },
    finde(j) { return this.fecha(j).sem > 4; },
    estMes(j, m) { const E = this.lugar(j).est; let e = E[E.length - 1]; for (const q of E) if (m >= q[0]) e = q; return e; },
    estacion(j) { return this.estMes(j, this.fecha(j).mes); },
    /* cambia lo que dura un mes sin mover el mes, el día de la semana ni la hora */
    durar(j, dm) {
      if (dm === this.dm) return; const f = this.fecha(j), n = f.n - 1, s = Math.min(dm / 7 - 1, Math.floor(n / this.dm * dm / 7)), base = Math.floor((j.sim.fecha / 200) + 14 / 24);
      this.off = ((f.anio - 1) * 12 + f.mes) * dm + s * 7 + f.sem - base; this.dm = dm; this.pag = 0; this._d = this._s = this._v = this._av = null;
    },
    /* ---------- sol ---------- */
    /* el: altura del sol −1 a 1 (0 = horizonte) · ang: giro · y: qué tan alto pasa a mediodía · lado: de qué lado cae la sombra */
    dia(j, D) { const lat = this.lugar(j).lat, dec = 23.44 * Math.sin((this.pos(j, D) - 80) / 360 * PI2), R = Math.PI / 180, L = 24 / Math.PI * Math.acos(cl(-Math.tan(lat * R) * Math.tan(dec * R), -0.95, 0.95)); return { L, sale: 12 - L / 2, pone: 12 + L / 2, y: Math.sin((90 - Math.abs(lat - dec)) * R), lado: cl((lat - dec) / 20, -1, 1) }; },
    sol(j) {
      const k = Math.floor(this.abs(j)) + ((j.reg && j.reg.estilo) || '') + this.dm; if (!this._s || this._s.k !== k) this._s = Object.assign(this.dia(j, Math.floor(this.abs(j))), { k }); const s = this._s, h = j.hora == null ? 12 : j.hora;
      s.ang = h >= s.sale && h <= s.pone ? Math.PI * (h - s.sale) / s.L : Math.PI + Math.PI * (((h - s.pone) + 24) % 24) / (24 - s.L); s.el = Math.sin(s.ang); return s;
    },
    /* ---------- tiempo ---------- */
    lluvia(j, D) { const p = this.pos(j, D) / 30 - 0.5, i = Math.floor(p), f = p - i, A = this.lugar(j).ll; return A[(i + 12) % 12] * (1 - f) + A[(i + 13) % 12] * f; },
    /* lo que hará el día D: c = tiempo principal, de h0 a h1 si es lluvia o nieve. Los días de lluvia vienen seguidos */
    prev(j, D) {
      D = Math.floor(D); const s = (j.reg && j.reg.seed) || 1, r = this.lluvia(j, D), b = V3.Inv.base(j, D), w = cl(0.6 * r / Math.max(0.05, 0.8 - 0.4 * r), 0, 1), moja = h2(s + 11, Math.floor((D + (s % 3)) / 3)) < w, ll = h2(s + 23, D) < (moja ? 0.8 : r * 0.4), a = h2(s + 37, D), e = h2(s + 41, D);
      if (V3.Inv.modo === 'si') return { c: a < 0.6 ? 5 : 1, h0: 0, h1: 24, a };
      if (ll) { const nieva = V3.Inv.modo !== 'no' && (b < 3 || (b < 6 && e < (6 - b) / 3)); if (nieva) return { c: 5, h0: a * 8, h1: a * 8 + 9 + e * 8, a }; const trop = Math.abs(this.lugar(j).lat) < 24, h0 = trop && r < 0.8 ? 12 + a * 4 : a * 10; return { c: 2, h0, h1: h0 + (trop ? 4 + e * 6 : 6 + e * 9) + (r > 0.75 ? 6 : 0), a }; }
      const x = h2(s + 53, Math.floor(D / 3)); if (b > 19 && x < 0.13) return { c: 3, a }; if (b < 8 && x < 0.16) return { c: 4, a }; return { c: a < 0.3 + r * 0.6 ? 1 : 0, a };
    },
    /* el que hace ahora mismo */
    clima(j) { const D = this.abs(j), h = (D % 1) * 24, q = this.prev(j, D); if (q.c === 2 || q.c === 5) return h >= q.h0 && h < q.h1 ? q.c : h >= q.h0 - 3 && h < q.h1 + 2 ? 1 : q.a < 0.5 ? 1 : 0; return q.c; },
    minmax(j, D) { const q = this.prev(j, D), b = V3.Inv.base(j, D + 0.5) + [1, -0.5, -1.5, 8, -8, -4][q.c]; return [Math.round(b - 5), Math.round(b)]; },
    /* 0-1: cuánto llevan sin agua el pasto y los ríos (mira el mes y medio anterior) */
    seca(j) { const a = this.abs(j), m = this.dm, r = (this.lluvia(j, a) + this.lluvia(j, a - m * 0.7) + this.lluvia(j, a - m * 1.4)) / 3; return cl((0.27 - r) / 0.2, 0, 1) * cl((V3.Inv.base(j) - 9) / 7, 0, 1); },
    rio(j) { return cl(0.78 + 0.75 * this.lluvia(j) - 0.12 * this.seca(j), 0.7, 1.25); },
    /* ---------- fiestas ---------- */
    fiestas(j) { return this.lugar(j).fi.map((f, i) => ({ i, k: 'f' + i, m: f[0] - 1, d: f[1], n: f[2], luz: !!f[3], mov: !!f[4] })); },
    /* día en que cae cada fiesta en un año; las del calendario lunar se adelantan unos once días al año */
    cae(f, anio) { let m = f.m, d = f.d; if (f.mov) { const x = (((f.m + f.d / 30 - 0.36 * (anio - 1)) % 12) + 12) % 12; m = Math.floor(x); d = Math.max(1, Math.round((x - m) * 30)); } return ((anio - 1) * 12 + m) * this.dm + cl(Math.ceil(d / 30 * this.dm), 1, this.dm) - 1; },
    proximas(j) { const f = this.fecha(j), O = []; for (const q of this.fiestas(j)) for (const a of [f.anio, f.anio + 1]) { const d = this.cae(q, a); if (d >= f.d) { O.push({ ...q, D: d, anio: a, lista: this.org[q.k] === a }); break; } } return O.sort((a, b) => a.D - b.D); },
    hoy(j) { const d = this.fecha(j).d, k = d + ':' + this.dm + JSON.stringify(this.org); if (!this._hoy || this._hoy.k !== k || this._hoy.e !== j.reg) this._hoy = { k, e: j.reg, ...this._dia(j, d) }; return this._hoy.L; },
    _dia(j, d) { const P = this.proximas(j), L = P.filter((q) => q.D === d); return { L, luz: L.length > 0 || P.some((q) => q.luz && q.D - d <= this.dm) }; },
    fuerza(j) { let v = 0; for (const q of this.hoy(j)) v = Math.max(v, q.lista ? 1 : 0.4); return v; },
    costo(j) { return Math.max(300, Math.round((300 + (j.sim.pop || 0) * 0.3) / 50) * 50); },
    organizar(j, k, solo) { const q = this.proximas(j).find((x) => x.k === k), c = this.costo(j); if (!q || q.lista) return false; if (!j.sim.puede(c)) { if (!solo) j.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(c) + ')'); return false; } j.sim.gasto(c); this.org[k] = q.anio; if (V3.Audio && !solo) V3.Audio.sfx('moneda'); j.aviso(`${q.n}: la ciudad pone música, puestos y fuegos artificiales`); return true; },
    /* luces de colores en los aleros: la noche de la fiesta o, si es de luces, desde un mes antes */
    luces(j) { this.hoy(j); return this._hoy.luz; },
    fuegos(j) { return this.hoy(j).some((q) => q.lista) && j.hora >= 20 && j.hora < 23.6; },
    /* ---------- efectos ---------- */
    comercio(j) { return (this.finde(j) ? 1.1 : 0.96) * (1 + 0.3 * this.fuerza(j)); },
    turismo(j) { const t = V3.Inv.base(j), g = t < 21 ? cl((t + 2) / 20, 0, 1) : cl(1 - (t - 30) / 12, 0, 1); return (0.76 + 0.4 * g - 0.4 * Math.max(0, this.lluvia(j) - 0.35)) * (this.finde(j) ? 1.12 : 0.95) * (1 + 0.6 * this.fuerza(j)); },
    playa(j) { return cl((V3.Inv.base(j) - 10) / 13, 0.12, 1.1); },
    aire(j) { return 1 + 0.15 * cl((V3.Inv.temp(j) - 27) / 9, 0, 1); },
    agua(j) { return 1 + 0.12 * this.seca(j); },
    felicidad(add) { if (this.eco > 0.05) add('Fiestas', 4 * this.eco); },
    /* una vez por día de juego */
    _pasa(j, d) {
      if (this._d != null) this.eco *= Math.pow(0.72, Math.min(9, Math.max(0, d - this._d))); this._d = d; const pop = j.sim.pop || 0, P = this.proximas(j), E = this.estacion(j);
      if (this._e && this._e !== E[1]) this._cambia(j, E); this._e = E[1]; if (pop < 200) return;
      for (const q of P) { const f = q.D - d; if (f > 2) break; if (!q.lista && this.auto && this.organizar(j, q.k, true)) q.lista = true; const id = q.k + q.anio + (f ? 'a' : 'b'); if (this._av === id) continue; if (f === 0) { this._av = id; this._hoy = null; this.eco = Math.max(this.eco, q.lista ? 1 : 0.35); j.aviso(q.lista ? `Hoy es ${q.n}: esta noche hay fuegos artificiales` : `Hoy es ${q.n}`); } else if (!q.lista) { this._av = id; j.aviso(`${f === 1 ? 'Mañana' : 'En dos días'} es ${q.n}. Puedes organizar la fiesta tocando la fecha`); } }
    },
    _cambia(j, E) { const X = { Otoño: 'los árboles cambian de color y se acortan los días', Invierno: 'hace falta más luz para calentar las casas', Primavera: 'todo florece y vuelven los paseos', Verano: 'llegan más turistas y se gasta más agua' }[E[2] === NARA && E[1] === 'Verano' ? '' : E[1]] || (E[2] === NARA ? 'aprieta el calor y se gasta más agua y más luz' : E[2] === AGUA ? 'llena los embalses y complica las calles' : E[2] === ARENA ? 'el pasto se seca y los ríos bajan' : ''); j.aviso(`Empieza: ${E[1].toLowerCase()}${X ? '. ' + X[0].toUpperCase() + X.slice(1) : ''}`); },
    /* cada cuadro */
    cuadro(j) { const d = Math.floor(this.abs(j)); if (d !== this._d && j.sim && !document.getElementById('hud').classList.contains('oculto')) this._pasa(j, d); this.verde(j); },
    /* color del campo: x otoño, y sin usar, z flor, w sin hojas; y tono del pasto */
    verde(j) {
      const k = Math.floor(this.abs(j) * 6) + ((j.reg && j.reg.estilo) || '') + this.dm; if (k === this._v) return; this._v = k; const g = this.lugar(j), p = this.fase(j), U = V3.UR, u = U.uVe.value, a = U.uPa.value, seca = this.seca(j), b = V3.Inv.base(j);
      u.x = g.cad * rampa(8.5, 10, p) * (p > 6 ? 1 : 0); u.w = 0.95 * Math.min(1, g.cad * 1.1) * (p > 6 ? rampa(10.3, 11.6, p) : 1 - rampa(1.7, 2.9, p)) * (g.cad > 0.3 ? 1 : 0); u.z = rampa(g.flor[0] - 0.5, g.flor[0] + 0.1, p) * (1 - rampa(g.flor[1], g.flor[1] + 0.6, p));
      const inv = cl((11 - b) / 9, 0, 1), pri = rampa(2, 3, p) * (1 - rampa(4.6, 6, p)) * (1 - seca), S = [1.42, 1.08, 0.44], I = [1.1, 0.98, 0.58], P = [0.6, 1.26, 0.32], n = seca * 0.85 + inv * 0.6 + pri * 0.35 + 1e-4, mez = (i) => (S[i] * seca * 0.85 + I[i] * inv * 0.6 + P[i] * pri * 0.35) / n; a.x = mez(0); a.y = mez(1); a.z = mez(2); a.w = Math.min(0.85, n);
      this.veg = { otono: u.x, flor: u.z, desnudo: u.w, seca };
    },
    /* ---------- panel (Ciudad → Calendario) ---------- */
    panel(j, G) {
      G._pines([]); const f = this.fecha(j), E = this.estacion(j), s = this.dia(j, f.d), hh = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; }, k = (v, a) => `<div><b>${v}</b><small>${a}</small></div>`, P = this.proximas(j), el = V3.Elec, dEl = el.on && el.sig > 0 && (j.sim.pop || 0) >= 500 ? Math.floor(this.abs(j) + el.dias(j)) : -1;
      let h = `<div class="calH" style="--ce:${E[2]}"><b>${SEM[f.sem][0].toUpperCase() + SEM[f.sem].slice(1)} ${f.n} de ${MES[f.mes]}</b><span>${E[1]}, año ${f.anio}</span></div>`;
      h += `<div class="gbK">${k(Math.round(V3.Inv.temp(j)) + ' °C', NOM[j.ambiente ? j.ambiente.clima : 0].toLowerCase())}${k(hh(s.sale), 'sale el sol')}${k(hh(s.pone), 'se pone')}</div>`;
      h += `<h4>Próximos días</h4><div class="calP">${[0, 1, 2, 3, 4].map((i) => { const q = this.prev(j, f.d + i), t = this.minmax(j, f.d + i); return `<div title="${NOM[q.c]}"><small>${i ? SEM[(f.sem + i) % 7].slice(0, 3) : 'hoy'}</small>${DIB[q.c]}<b>${t[1]}°</b><small>${t[0]}°</small></div>`; }).join('')}</div>`;
      /* cuatro semanas por página: 4, 2 o 1 mes */
      const pp = 28 / this.dm, abs = Math.floor(f.d / this.dm), m0 = (Math.floor(abs / pp) + this.pag) * pp, FD = new Map(); for (const a of [Math.floor(m0 / 12) + 1]) for (const q of this.fiestas(j)) FD.set(this.cae(q, a), q.n); const M = [...Array(pp)].map((_, i) => m0 + i), an = Math.floor(m0 / 12) + 1;
      h += `<div class="calN"><button data-cal="-1" aria-label="Antes"${m0 <= 0 ? ' disabled' : ''}>‹</button><b>${pp === 1 ? MES[m0 % 12] : MES[m0 % 12] + ' a ' + MES[(m0 + pp - 1) % 12]}, año ${an}</b><button data-cal="1" aria-label="Después">›</button></div><div class="calG${pp > 1 ? ' con' : ''}">${pp > 1 ? '<i></i>' : ''}${SEM.map((d) => `<i>${d[0].toUpperCase()}</i>`).join('')}`;
      for (const m of M) for (let w = 0; w < this.dm / 7; w++) { const e = this.estMes(j, m % 12); if (pp > 1) h += `<i class="me" style="--ce:${e[2]}">${w ? '' : MES[m % 12].slice(0, 3)}</i>`; for (let d = 0; d < 7; d++) { const D = m * this.dm + w * 7 + d, fi = FD.get(D), vo = D === dEl, t = fi || (vo ? 'Elecciones' : ''); h += `<div class="${D === f.d ? 'hoy' : D < f.d ? 'ya' : ''}${d > 4 ? ' fin' : ''}" style="--ce:${e[2]}"${t ? ` title="${t}"` : ''}><span>${w * 7 + d + 1}</span>${fi ? D_FI : vo ? D_EL : D >= f.d && D < f.d + 5 ? DIB[this.prev(j, D).c] : ''}</div>`; } }
      h += '</div>'; const c = this.costo(j), falta = (D) => { const n = D - f.d; return n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'en ' + n + ' días'; }, FI = P.map((q) => ({ D: q.D, h: `<div class="calF">${D_FI}<span>${q.n}<small>${this.fecha(j, q.D).n} de ${MES[this.fecha(j, q.D).mes]}, ${falta(q.D)}</small></span>${q.lista ? '<em>Organizada</em>' : `<button data-fie="${q.k}">Organizar por Ⓥ ${F(c)}</button>`}</div>` })); if (dEl >= f.d) FI.push({ D: dEl, h: `<div class="calF">${D_EL}<span>Elecciones<small>${falta(dEl)}</small></span><button data-t="alcalde">Ver</button></div>` });
      h += `<h4>Lo que viene</h4>${FI.sort((a, b) => a.D - b.D).slice(0, 4).map((q) => q.h).join('')}<label class="calA"><input type="checkbox" data-aut${this.auto ? ' checked' : ''}> Organizar todas las fiestas mientras haya dinero</label><p class="gbA">Una fiesta organizada sube el ánimo varios días y trae turistas y ventas. Si no la organizas, se nota mucho menos.</p>`;
      const co = MES.map((_, i) => V3.Inv.media(j, i)), lo = Math.min(...co, 8) - 3, hi = Math.max(...co, 18) + 1, ll = this.lugar(j).ll;
      h += `<h4>El año aquí</h4><div class="calY">${co.map((v, i) => { const e = this.estMes(j, i); return `<div class="${i === f.mes ? 'on' : ''}" title="${MES[i]}: ${Math.round(v)} °C, llueve ${Math.round(ll[i] * 100)} % de los días"><b>${Math.round(v)}°</b><i style="height:${Math.round(8 + 40 * (v - lo) / (hi - lo))}px;background:${e[2]}"></i><u><s style="height:${Math.round(ll[i] * 100)}%"></s></u><small>${MES[i][0].toUpperCase()}</small></div>`; }).join('')}</div><div class="gbLy">${[...new Map(this.lugar(j).est.map((e) => [e[1], e[2]]))].map(([n, q]) => `<span><i style="background:${q}"></i>${n}</span>`).join('')}<span><i style="background:#4fb0ec"></i>Días de lluvia</span></div>`;
      const an1 = 12 * this.dm * 200; h += `<h4>Cuánto dura un mes</h4><div class="gbT sub">${[[7, '1 semana'], [14, '2 semanas'], [28, '4 semanas']].map((q) => `<button class="pest${this.dm === q[0] ? ' on' : ''}" data-dur="${q[0]}">${q[1]}</button>`).join('')}</div><p class="calE">El año entero son ${12 * this.dm} días: ${dur(an1)} a velocidad normal y ${dur(an1 / 4)} a la máxima.</p>`; return h;
    },
    enlazar(j, G, el) {
      el.querySelectorAll('[data-cal]').forEach((b) => { b.onclick = () => { this.pag += +b.dataset.cal; G.pintar(); }; }); el.querySelectorAll('[data-dur]').forEach((b) => { b.onclick = () => { this.durar(j, +b.dataset.dur); G.pintar(); }; });
      el.querySelectorAll('[data-fie]').forEach((b) => { b.onclick = () => { this.organizar(j, b.dataset.fie); G.pintar(); }; }); const a = el.querySelector('[data-aut]'); if (a) a.onchange = () => { this.auto = a.checked; };
    },
  });
  V3.Guardado.registrar('ca', Cal);
})();
