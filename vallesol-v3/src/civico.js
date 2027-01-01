/* Valletrópolis — vida cívica: protestas con barra de decisiones, peticiones de vecinos, fiestas, noticias, bandas, huelgas, consejo, famosos,
   referéndum, regalos del presidente, plagas, concurso de barrios y dilemas del alcalde. Todo son «casos» (V3.Civ.st.casos) que se muestran en una
   tarjeta con botones (#civCard) y en Gobierno → Vida cívica. Guardado en sim con la clave 'cv'. El día dura 200 de sim.fecha. */
(function () {
  'use strict';
  const V3 = window.V3, T = window.THREE, cl = (v, a, b) => Math.max(a, Math.min(b, v)), $ = (i) => document.getElementById(i), F = (n) => V3.fmtNum(n), M = (n) => V3.fmtMoney(n);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), pick = (a) => a[(V3.azar() * a.length) | 0], DIA = 200;
  const COB = ['pol', 'bom', 'edu', 'sal', 'par', 'cul'], PESO = { pol: 0.25, edu: 0.2, sal: 0.25, par: 0.15, cul: 0.05, bom: 0.1 };
  /* reclamos: qué pide cada barrio y qué servicios lo resuelven */
  const REC = {
    sal: { ic: '🏥', t: '¡Queremos un médico cerca!', ids: ['consultorio', 'clinica', 'hospital'], n: 'atención médica' },
    edu: { ic: '🎓', t: '¡Nuestros hijos necesitan escuela!', ids: ['primaria', 'secundaria'], n: 'escuelas' },
    pol: { ic: '🚓', t: '¡Queremos seguridad en las calles!', ids: ['policia'], n: 'seguridad' },
    par: { ic: '🌳', t: '¡Necesitamos un parque!', ids: ['plaza', 'parque'], n: 'parques' },
    bom: { ic: '🚒', t: '¡Nos falta protección contra incendios!', ids: ['bomberos'], n: 'bomberos' },
    cul: { ic: '🎭', t: '¡Aquí no hay nada que hacer!', ids: [], n: 'cultura' },
    imp: { ic: '💸', t: '¡Los impuestos son un abuso!', n: 'impuestos' },
    emp: { ic: '💼', t: '¡Queremos trabajo!', n: 'empleo' },
  };
  const PETS = { par: 'un parque', edu: 'una escuela', sal: 'un consultorio', pol: 'una comisaría', bom: 'un cuartel de bomberos' };
  const GENTE = ['Doña Marta', 'Don Felipe', 'Clara', 'Tomás', 'Doña Rosa', 'Lucía', 'Don Aurelio', 'Miguel', 'Inés', 'Don Pablo'];
  const HUELGAS = { basura: ['🗑️', 'los recolectores de basura'], bomberos: ['🚒', 'los bomberos'], transporte: ['🚌', 'los choferes del transporte'], policia: ['🚓', 'los policías'] };
  const CONS = [['🌿', 'Lucía Verde', 'ecologista'], ['💼', 'Marcos Rivas', 'empresario'], ['🤝', 'Rosa Campos', 'sindicalista']];
  const VOTOS = [
    { id: 'verde', ic: '🌳', t: 'Convertir un solar en parque', costo: 5000, w: [25, -10, 10], f(C, j) { C.mod('Más verde', 1.5, 60); } },
    { id: 'empresas', ic: '🏭', t: 'Bajar 2 % los impuestos a comercio e industria', costo: 0, w: [-5, 25, -10], f(C, j) { for (const z of [2, 3]) j.sim.impuestos[z] = j.sim.impuestos[z].map((v) => Math.max(3, v - 2)); } },
    { id: 'comedor', ic: '🍲', t: 'Abrir comedores populares', costo: 6000, w: [0, -5, 25], f(C, j) { C.mod('Comedores populares', 2, 60); } },
    { id: 'turismo', ic: '📣', t: 'Campaña turística en otras ciudades', costo: 4500, w: [-10, 15, 0], f(C, j) { C.mod('Campaña turística', 0, 60, 0.2); } },
  ];
  const VETOS = [['estadio', '🏟️ Estadio', -4], ['aeropuerto', '✈️ Aeropuerto', -14], ['puerto', '⚓ Puerto de carga', -8], ['cementerio', '⚰️ Cementerio', -6], ['vertedero', '🗑️ Vertedero', -16]];
  const FIESTAS = { concierto: ['🎤', 'Concierto', 6000, 2.2, 3, 0.25, 3], feria: ['🎪', 'Feria', 4000, 1.2, 5, 0.35, 4], maraton: ['🏃', 'Maratón', 2500, 0.6, 1, 0.15, 2] }; /* icono, nombre, costo base, Ⓥ por hab., días, turismo, felicidad */
  /* dónde se puede hacer cada actividad y qué se ve y se oye allí */
  const SITIO = { concierto: ['estadio', 'polideportivo', 'parque', 'jardin', 'parqueLibre'], feria: ['plaza', 'parque', 'jardin', 'parqueLibre'], maraton: ['parque', 'jardin', 'parqueLibre', 'estadio', 'polideportivo'] };
  const AVISO = { concierto: (l) => `Los músicos prueban el sonido en ${l}. La gente llega con sus entradas y la banda está por salir al escenario.`, feria: (l) => `Se arman los puestos de comida y juegos en ${l}. Huele a fritos y se oye la música de la feria.`, maraton: (l) => `Los corredores se alinean en la salida en ${l}. Suena el pistoletazo y arranca la carrera.` };
  const OBJ = [
    { k: 'seguro', ic: '🛡️', t: 'Ciudad tranquila: crimen bajo', v: (j) => (V3.Crimen.res ? V3.Crimen.res.indice < 0.12 : false) },
    { k: 'empleo', ic: '💼', t: 'Trabajo para casi todos', v: (j) => j.sim.empleos >= j.sim.pop * 0.42 },
    { k: 'feliz', ic: '😀', t: 'Vecinos felices (75 o más)', v: (j) => (j.servicios.felicidad || 0) >= 75 },
    { k: 'verde', ic: '🌳', t: 'Parques al alcance de casi todos', v: (j) => (V3.Civ.glob ? V3.Civ.glob.par : 0) >= 0.7 },
  ];
  const nuevo = () => ({ on: 1, casos: [], cd: {}, cdb: {}, noticias: [], mods: [], cons: [0, 0, 0], ban: {}, plaga: 0, mascota: 0, obj: null, objCd: 0, popHito: 0, conc: null, concCd: 0, veto: [], fam: null, n: { prot: 0, ok: 0, poli: 0, dis: 0, pet: 0, fie: 0, ref: 0 }, idc: 1, _f: null });

  /* ---------------- multitud: los mismos peatones de gente.js (se dibujan entre Gente.ini y Gente.fin, desde autos.js) ---------------- */
  class Mult {
    constructor(C, c) {
      this.c = c; this.j = C.j; this.fi = c.tp === 'fiesta'; this.n = this.fi ? 24 : cl(16 + Math.round((c.ten || 0) * 0.2), 16, 34); this.d = []; this.r = this.fi ? null : C._camino(this.j, c); this.u = 0; this.dir = 1; this.hold = 6; this.cortes = [];
      const p0 = this.r ? this.r.at(0) : null;
      for (let i = 0; i < this.n; i++) { const p = Object.assign({ st: 'w', x: p0 ? p0.x : c.b.x, y: 0, z: p0 ? p0.z : c.b.z, hx: 1, hz: 0, hecho: new Set() }, V3.Gente.nuevo(false)); if (!this.fi) p.pose = 'protestar'; this.d.push({ p, a: Math.random() * 6.28, r: Math.sqrt(Math.random()) * (this.fi ? 8 : 5), ph: Math.random() * 6.28, sp: 0.7 + Math.random() * 0.6, lon: (Math.random() - 0.5) * 16, lat: (Math.random() - 0.5) * 8 }); }
      /* carteles y conos: props comunes de props.js (V3.Props), una InstancedMesh por parte; la gente los lleva o los tiene cerca */
      this.g = new T.Group(); const mk = (id, n) => { const P = V3.Props, g = P.partes(id), L = []; for (const k in g) { const m = new T.InstancedMesh(g[k], new T.MeshLambertMaterial({ color: P.color(id, k) }), n); m.frustumCulled = false; this.g.add(m); L.push(m); } return L; };
      this.ca = this.fi ? [] : mk('cartel', this.n); this.co = this.fi ? [] : mk('cono', 8); this.o = new T.Object3D(); this.j.scene.add(this.g);
    }
    quitar() { this.d = []; this.cortes = []; this.j.scene.remove(this.g); this.g.traverse((o) => { if (o.material) o.material.dispose(); }); }
    act(C, t, dt) {
      const c = this.c, j = this.j, b = c.b, h = (x, z) => (j.mundo ? j.mundo.heightAt(x, z) : 0); if (this.fi) { this._fiesta(C, t, dt, h); return; }
      const R = this.r, G = V3.Gente; let cx = b.x, cz = b.z;
      if (!R) { this._suelta(C, t, dt, h); return; }
      /* el centro de la marcha va y viene por las calles; al llegar se queda coreando */
      const L = R.L, v = 2.0; if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0 && L > 20) this.dir = -this.dir; } else if (L > 20) { this.u += this.dir * v * dt; if (this.u >= L) { this.u = L; this.hold = 30; } else if (this.u <= 0) { this.u = 0; this.hold = 12; } } else this.hold = 1;
      const q = R.at(this.u), fin = this.hold > 0 && this.u >= L - 0.01 && L > 20; cx = q.x; cz = q.z; c.cx = cx; c.cz = cz;
      for (const e of this.d) {
        const p = e.p; let x, z, yy = q.y;
        if (this.hold > 0) { const fx = fin && R.D ? R.D.x - q.x : q.tx * this.dir, fz = fin && R.D ? R.D.z - q.z : q.tz * this.dir, fl = Math.hypot(fx, fz) || 1; x = q.x + (fx / fl) * 2 + Math.cos(e.a) * e.r * 1.1 + Math.sin(t * e.sp + e.ph) * 0.3; z = q.z + (fz / fl) * 2 + Math.sin(e.a) * e.r * 1.1 + Math.cos(t * e.sp * 0.8 + e.ph) * 0.3; e.fx = fx / fl; e.fz = fz / fl; }
        else { const w = R.at(cl(this.u + e.lon, 0, L)); x = w.x - w.tz * e.lat; z = w.z + w.tx * e.lat; yy = w.y; }
        const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), step = Math.min(d, 3 * dt);
        if (d > 0.08) { p.x += dx / d * step; p.z += dz / d * step; if (d > 0.3) { p.hx += (dx / d - p.hx) * Math.min(1, dt * 6); p.hz += (dz / d - p.hz) * Math.min(1, dt * 6); } }
        const mueve = d > 0.25; p.st = mueve ? 'w' : 'q'; p.y += (yy - p.y) * Math.min(1, dt * 8); /* la calle puede estar más alta que el terreno: se pisa la calle */
        if (!mueve) { p.ph += dt * (5 + e.sp * 1.5); if (this.hold > 0 && e.fx != null) { p.hx += (e.fx - p.hx) * Math.min(1, dt * 4); p.hz += (e.fz - p.hz) * Math.min(1, dt * 4); } } /* coreando: los brazos suben y bajan al ritmo del grito */
        G.avanza(p, dt, mueve ? step / Math.max(dt, 1e-3) : 0);
      }
      /* calles que ocupa la marcha: el tráfico las respeta (autos.js, cortes) */
      const C2 = {}; for (const w of R.pts) if (Math.abs(w.l - this.u) <= 14) { const k = C2[w.id] || (C2[w.id] = { id: w.id, a: w.s, b: w.s }); if (w.s < k.a) k.a = w.s; if (w.s > k.b) k.b = w.s; }
      this.cortes = Object.values(C2).map((k) => ({ id: k.id, a: k.a - 3, b: k.b + 3 }));
      this._props(C, t, h, R, this.u);
    }
    _props(C, t, h, R, u) {
      const o = this.o, alto = this.c.fase === 1; let k = 0;
      this.d.forEach((e, i) => { if (i % 2) return; const p = e.p, hl = Math.hypot(p.hx, p.hz) || 1, fx = p.hx / hl, fz = p.hz / hl; o.position.set(p.x + fx * 0.3 - fz * 0.32, p.y + 0.55, p.z + fz * 0.3 + fx * 0.32); o.rotation.set(0, Math.atan2(fx, fz), Math.sin(p.ph * 0.55 + e.ph) * (alto ? 0.3 : 0.08)); o.scale.set(1, 1, 1); o.updateMatrix(); for (const m of this.ca) m.setMatrixAt(k, o.matrix); k++; });
      for (const m of this.ca) { m.count = k; m.instanceMatrix.needsUpdate = true; }
      /* conos a los dos lados de la marcha, cruzando la calle */
      let n = 0; if (R) for (const l of [u - 17, u + 17]) { const w = R.at(cl(l, 0, R.L)); for (const lat of [-4.5, 0, 4.5]) { const x = w.x - w.tz * lat, z = w.z + w.tx * lat; o.position.set(x, w.y, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); for (const m of this.co) m.setMatrixAt(n, o.matrix); n++; } }
      for (const m of this.co) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    }
    /* sin calles cerca: la gente da vueltas alrededor del barrio */
    _suelta(C, t, dt, h) {
      const b = this.c.b; this.c.cx = b.x; this.c.cz = b.z;
      for (const e of this.d) { const p = e.p, w = t * 0.25 * e.sp, x = b.x + Math.cos(e.a + w) * e.r * 1.5, z = b.z + Math.sin(e.a + w) * e.r * 1.5, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > 0.002) { p.hx = dx; p.hz = dz; } p.x = x; p.z = z; p.y = h(x, z); V3.Gente.avanza(p, dt, cl(d / Math.max(dt, 1e-3), 0.3, 2.2)); }
      this._props(C, t, h, null, 0);
    }
    _fiesta(C, t, dt, h) {
      const b = this.c.b; this.c.cx = b.x; this.c.cz = b.z;
      for (const e of this.d) { const p = e.p, w = t * 0.35 * e.sp, x = b.x + Math.cos(e.a + w) * e.r + Math.sin(t * e.sp + e.ph) * 0.6, z = b.z + Math.sin(e.a + w) * e.r + Math.cos(t * e.sp * 0.8 + e.ph) * 0.6, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > 0.002) { p.hx = dx; p.hz = dz; } p.x = x; p.z = z; p.y = h(x, z); V3.Gente.avanza(p, dt, cl(d / Math.max(dt, 1e-3), 0.3, 2.2)); }
    }
  }

  /* ---------------- dilemas del alcalde: tres salidas, una barra de tiempo ---------------- */
  const DIL = [
    { id: 'soborno', ic: '💼', t: 'Una oferta «especial»', min: 600, ini: (j, p) => ({ a: Math.round(5000 + Math.min(p, 15000) * 2) }), txt: (x) => `Un constructor te ofrece ${M(x.a)} a cambio de un permiso que no cumple las normas.`, op: [
      { t: 'Aceptar el dinero', sub: (x) => `+${M(x.a)} · 35 % de escándalo`, f(C, j, x) { C.din(x.a); if (V3.azar() < 0.35) { C.apr(-12); C.cons(0, -15); C.cons(2, -15); return 'Se filtró el soborno: escándalo en los periódicos'; } C.cons(1, 10); return 'Nadie se enteró… por ahora'; } },
      { t: 'Rechazarlo', sub: () => '+3 aprobación', f(C) { C.apr(3); C.cons(0, 8); C.cons(2, 8); C.cons(1, -5); return 'Rechazaste el soborno'; } },
      { t: 'Investigar', sub: () => `${M(1500)} · 60 % de atrapar al corrupto`, costo: 1500, f(C) { if (V3.azar() < 0.6) { C.apr(5); return 'Atrapaste a un funcionario corrupto'; } return 'La investigación no encontró nada'; } } ] },
    { id: 'sequia', ic: '🏜️', t: 'Sequía', min: 400, ini: (j, p) => ({ c: Math.round(4000 + Math.min(p, 15000) * 2) }), txt: () => 'Lleva semanas sin llover y los tanques de agua bajan.', op: [
      { t: 'Racionar el agua', sub: () => 'Gratis · −4 felicidad 15 días', f(C) { C.mod('Racionamiento', -4, 15); return 'Racionaste el agua'; } },
      { t: 'Traer agua en camiones', sub: (x) => M(x.c), costo: (x) => x.c, f(C) { C.cons(0, -4); return 'Camiones cisterna abastecieron la ciudad'; } },
      { t: 'Esperar a que llueva', sub: () => '50 % de suerte', f(C) { if (V3.azar() < 0.5) return 'Llovió a tiempo'; C.mod('Sequía', -7, 20); C.apr(-3); return 'No llovió: la sequía golpeó a todos'; } } ] },
    { id: 'brote', ic: '🤒', t: 'Brote de gripe', min: 500, ini: (j, p) => ({ c: Math.round(2500 + Math.min(p, 15000) * 1.5) }), txt: () => 'Muchos vecinos están enfermos y los consultorios se llenan.', op: [
      { t: 'Campaña de vacunación', sub: (x) => M(x.c), costo: (x) => x.c, f(C) { C.mod('Vecinos vacunados', 2, 25); C.cons(2, 8); return 'La campaña frenó el brote'; } },
      { t: 'Cuarentena en el barrio', sub: () => 'Gratis · −3 felicidad 10 días', f(C) { C.mod('Cuarentena', -3, 10); C.cons(1, -8); return 'El barrio quedó en cuarentena'; } },
      { t: 'No hacer nada', sub: () => '40 % de epidemia', f(C) { if (V3.azar() < 0.4) { C.mod('Epidemia', -8, 25); C.apr(-6); return 'Se volvió epidemia'; } return 'El brote pasó solo'; } } ] },
    { id: 'hotel', ic: '🏨', t: 'Inversión extranjera', min: 800, ini: (j, p) => ({ c: Math.round(8000 + Math.min(p, 15000) * 2) }), txt: (x) => `Una cadena hotelera construiría resorts si les pagas ${M(x.c)}.`, op: [
      { t: 'Pagar el trato', sub: (x) => M(x.c) + ' · +turismo 60 días', costo: (x) => x.c, f(C) { C.mod('Resorts nuevos', 0, 60, 0.3); C.cons(1, 10); C.cons(0, -8); return 'Los resorts atraen más turistas'; } },
      { t: 'Regatear a la mitad', sub: (x) => M(x.c / 2) + ' · 50 % acepta', costo: (x) => Math.round(x.c / 2), f(C) { if (V3.azar() < 0.5) { C.mod('Resorts nuevos', 0, 45, 0.2); return 'Aceptaron el precio menor'; } return 'Se fueron a otra ciudad'; } },
      { t: 'Rechazarlos', sub: () => 'Sin efecto', f(C) { C.cons(0, 6); return 'Rechazaste la inversión'; } } ] },
    { id: 'rumor', ic: '🗞️', t: 'Rumor en las noticias', min: 500, ini: () => ({}), txt: () => 'Un periódico dice que usas el dinero público para tus gustos. Es falso, pero se está regando.', op: [
      { t: 'Desmentirlo con datos', sub: () => M(1200) + ' · 70 % funciona', costo: 1200, f(C) { if (V3.azar() < 0.7) return 'El desmentido funcionó'; C.apr(-2); return 'Nadie creyó el desmentido'; } },
      { t: 'Ignorarlo', sub: () => '−4 aprobación', f(C) { C.apr(-4); return 'El rumor se regó por la ciudad'; } },
      { t: 'Contraatacar', sub: () => '50 % de ganar 5, 50 % de perder 8', f(C) { if (V3.azar() < 0.5) { C.apr(5); return 'Tu contraataque gustó'; } C.apr(-8); return 'El contraataque salió mal'; } } ] },
    { id: 'ambulantes', ic: '🛒', t: 'Vendedores ambulantes', min: 400, ini: () => ({}), txt: () => 'Decenas de vendedores ocuparon las plazas y los comerciantes se quejan.', op: [
      { t: 'Dejarlos trabajar', sub: () => '+felicidad, −comercio', f(C) { C.mod('Vendedores en la calle', 1, 40); C.cons(1, -10); C.cons(2, 8); return 'Los vendedores se quedaron'; } },
      { t: 'Desalojarlos con policía', sub: () => '−3 aprobación', f(C) { C.apr(-3); C.cons(2, -12); C.cons(1, 8); return 'La policía despejó las plazas'; } },
      { t: 'Crear un mercado', sub: () => M(3000), costo: 3000, f(C) { C.mod('Mercado popular', 2, 40); C.cons(1, 5); C.cons(2, 8); return 'El nuevo mercado dejó contentos a todos'; } } ] },
    { id: 'amenaza', ic: '📨', t: 'Un consejero amenaza con renunciar', min: 800, ini: (j, p, C) => ({ w: C.st.cons.indexOf(Math.min(...C.st.cons)) }), pre: (j, C) => Math.min(...C.st.cons) <= -55, txt: (x) => `${CONS[x.w][0]} ${CONS[x.w][1]} (${CONS[x.w][2]}) está harto de tus decisiones.`, op: [
      { t: 'Escucharlo', sub: () => M(3000), costo: 3000, f(C, j, x) { C.cons(x.w, 45); return 'Llegaron a un acuerdo'; } },
      { t: 'Ignorarlo', sub: () => '−3 aprobación', f(C, j, x) { C.apr(-3); C.cons(x.w, -10); return 'Renunció con un portazo'; } },
      { t: 'Reemplazarlo', sub: () => '−2 aprobación', f(C, j, x) { C.apr(-2); C.st.cons[x.w] = 0; return 'Nombraste a un nuevo consejero'; } } ] },
  ];

  const Civ = {
    st: nuevo(), j: null, bm: [], glob: null, aporte: 0, _t: 0, _mult: new Map(), ver: 0, sel: { barrio: 0, ref: 0 }, REC, FIESTAS, VETOS, CONS, OBJ,
    reset() { this._quitarMult(); this.st = nuevo(); this.bm = []; this.glob = null; this.aporte = 0; this._bt = null; const e = $('civCard'); if (e) e.remove(); },
    toSave() { const s = this.st; if (!s.casos.length && !s.noticias.length && !s.mods.length && !s.veto.length && !s.fam && s.on && !s.n.prot && !s.plaga) return undefined; return JSON.parse(JSON.stringify(s, (k, v) => (k[0] === '_' ? undefined : v))); },
    fromSave(d) { this.reset(); if (!d || typeof d !== 'object') return; const s = nuevo(); for (const k in s) if (d[k] !== undefined && typeof d[k] === typeof s[k]) s[k] = d[k]; if (!Array.isArray(s.cons) || s.cons.length !== 3) s.cons = [0, 0, 0]; for (const k of ['casos', 'noticias', 'mods', 'veto']) if (!Array.isArray(s[k])) s[k] = []; s.casos = s.casos.filter((c) => c && c.tp); s.idc = Math.max(s.idc | 0, ...s.casos.map((c) => c.id | 0), 0) + 1; this.st = s; },
    /* ---------- ayudas ---------- */
    dias(j) { return j.sim.fecha / DIA; },
    apr(v) { const E = V3.Elec; if (E) E.extra = cl((E.extra || 0) + v, -25, 25); },
    din(v) { const S = this.j.sim; if (v > 0) S.cobra(v); else S.gasto(-v); },
    cons(i, v) { this.st.cons[i] = cl(this.st.cons[i] + v, -100, 100); },
    mod(n, v, dias, tk) { const s = this.st; s.mods = s.mods.filter((m) => m.n !== n); s.mods.push({ n, v, h: Math.round(this.j.sim.fecha + dias * DIA), tk: tk || 0 }); },
    nota(ic, t, av) { const s = this.st; s.noticias.unshift({ f: Math.round(this.j.sim.fecha), ic, t }); if (s.noticias.length > 14) s.noticias.length = 14; if (av && this.j.aviso) this.j.aviso(ic + ' ' + t); },
    ayunt() { const it = this.j.servicios.items.find((i) => i.id === 'ayuntamiento' || (i.def && i.def.id === 'ayuntamiento')); return it ? { x: it.x, z: it.z } : null; },
    /* camino de la marcha por las calles del juego: del barrio al ayuntamiento (o a una plaza); si no hay, un tramo de la calle más cercana */
    _camino(j, c) {
      const C = j.calles, U = V3.Trafico && V3.Trafico.util; if (!C || !C.chains || !U) return null;
      const ch = C.chains.filter((q) => q.cls === 'via' && q.tipo !== 'carretera' && q.pts && q.pts.length > 1 && q.len > 6); if (!ch.length) return null;
      const near = (x, z) => { let b = null, bd = 1e12; for (const q of ch) for (const p of q.pts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = { ch: q, s: p.s }; } } return b; };
      /* destino: el ayuntamiento si está a menos de 650 m; si no, la plaza o el parque más cercano */
      const A = this.ayunt(); let D = A && Math.hypot(A.x - c.b.x, A.z - c.b.z) < 650 ? { x: A.x, z: A.z } : null; if (!D) { const P = j.servicios.items.filter((i) => i.def && ['plaza', 'parque', 'jardin'].includes(i.def.id)).map((i) => ({ x: i.x, z: i.z, d: Math.hypot(i.x - c.b.x, i.z - c.b.z) })).filter((q) => q.d > 40 && q.d < 650).sort((p, q) => p.d - q.d)[0]; if (P) D = { x: P.x, z: P.z }; }
      const a = near(c.b.x, c.b.z); if (!a) return null; const b = D ? near(D.x, D.z) : null; let segs = null;
      if (b && a.ch === b.ch) segs = [{ ch: a.ch, s0: a.s, s1: b.s }];
      else if (b && Math.hypot(D.x - c.b.x, D.z - c.b.z) < 650) {
        const ad = new Map(); for (const q of ch) for (const n of [q.na, q.nb]) { if (!ad.has(n)) ad.set(n, []); ad.get(n).push(q); }
        const prev = new Map([[a.ch, null]]), Q = [a.ch]; while (Q.length && !prev.has(b.ch)) { const q = Q.shift(); for (const n of [q.na, q.nb]) for (const w of ad.get(n) || []) if (!prev.has(w)) { prev.set(w, { q, n }); Q.push(w); } }
        if (prev.has(b.ch)) { const seq = []; let w = b.ch; while (w) { const pr = prev.get(w); seq.unshift({ ch: w, entra: pr ? pr.n : null }); w = pr ? pr.q : null; } segs = seq.map((e, i) => { const q = e.ch, sig = seq[i + 1], sale = sig ? sig.entra : null, s0 = i === 0 ? a.s : (e.entra === q.na ? 0 : q.len), s1 = i === seq.length - 1 ? b.s : (sale === q.na ? 0 : q.len); return { ch: q, s0, s1 }; }); }
      }
      if (!segs) { D = null; segs = [{ ch: a.ch, s0: Math.max(0, a.s - 40), s1: Math.min(a.ch.len, a.s + 40) }]; }
      const pts = []; let l = 0;
      for (const sg of segs) { const n = Math.max(1, Math.ceil(Math.abs(sg.s1 - sg.s0) / 3)), sg1 = Math.sign(sg.s1 - sg.s0) || 1; for (let i = 0; i <= n; i++) { const s = sg.s0 + (sg.s1 - sg.s0) * i / n, q = U.samp(sg.ch, s), w = { x: q.x, y: q.y, z: q.z, tx: q.tx * sg1, tz: q.tz * sg1, id: sg.ch.id, s, l: 0 }; if (pts.length) { const z = pts[pts.length - 1]; l += Math.hypot(w.x - z.x, w.z - z.z); } w.l = l; pts.push(w); } }
      if (l > 750) { D = null; const sg = { ch: a.ch, s0: Math.max(0, a.s - 40), s1: Math.min(a.ch.len, a.s + 40) }; pts.length = 0; l = 0; const n = Math.max(1, Math.ceil((sg.s1 - sg.s0) / 3)); for (let i = 0; i <= n; i++) { const s = sg.s0 + (sg.s1 - sg.s0) * i / n, q = U.samp(sg.ch, s), w = { x: q.x, y: q.y, z: q.z, tx: q.tx, tz: q.tz, id: sg.ch.id, s, l: 0 }; if (pts.length) { const z = pts[pts.length - 1]; l += Math.hypot(w.x - z.x, w.z - z.z); } w.l = l; pts.push(w); } }
      return { pts, L: l, D, at(m) { m = cl(m, 0, l); let lo = 0, hi = pts.length - 1; while (lo < hi - 1) { const k = (lo + hi) >> 1; if (pts[k].l <= m) lo = k; else hi = k; } const p0 = pts[lo], p1 = pts[hi], dl = p1.l - p0.l, u = dl > 1e-6 ? (m - p0.l) / dl : 0; return { x: p0.x + (p1.x - p0.x) * u, y: p0.y + (p1.y - p0.y) * u, z: p0.z + (p1.z - p0.z) * u, tx: p0.tx, tz: p0.tz }; } };
    },
    /* cómo se sienten todos: se suma a la felicidad y al turismo de la ciudad */
    felicidad(add) {
      const s = this.st; let tot = 0; const p = (n, v) => { if (Math.abs(v) > 0.05) { add(n, v); tot += v; } };
      for (const c of s.casos) { if (c.tp === 'protesta') p('Protestas en ' + c.b.nom, -Math.min(5, 1 + c.ten / 35)); else if (c.tp === 'huelga') p('Huelga de ' + HUELGAS[c.sec][1], -3 * (c.min ? 0.5 : 1)); else if (c.tp === 'banda') p('Bandas en ' + c.b.nom, -c.niv / 18); else if (c.tp === 'fiesta') p(FIESTAS[c.tipo][1] + ' en curso', FIESTAS[c.tipo][6]); }
      for (const m of s.mods) if (m.v) p(m.n, m.v); if (s.fam) p('Famoso en la ciudad', s.fam.v); if (s.plaga > 25) p('Plaga de ratas', -s.plaga / 28);
      this.aporte = tot;
    },
    kTur() { const s = this.st; let k = 1; for (const m of s.mods) k += m.tk || 0; for (const c of s.casos) { if (c.tp === 'fiesta') k += FIESTAS[c.tipo][5]; if (c.tp === 'huelga' && c.sec === 'transporte') k -= 0.2; } if (s.fam) k += s.fam.t; if (s.plaga > 40) k -= 0.15; return cl(k, 0.3, 2.2); },
    /* ---------- barrios: felicidad estimada, cobertura y crimen ---------- */
    _barrios(j, L) {
      const N = j.nombres, BL = N && N.barrios && N.barrios.length ? N.barrios : null, m = new Map(), G = { w: 0, cri: 0, par: 0, s: {} }; for (const k of COB) G.s[k] = 0;
      for (const l of L) {
        const i = l.info; if (!i) continue; const w = (i.pop || 0) + 0.3 * (i.emp || 0); if (w <= 0) continue; const b = BL ? N.barrioEn(l.cx, l.cz) : null, k = b ? b.id : 0; let o = m.get(k);
        if (!o) { o = { id: k, nom: b ? b.nom : 'La ciudad', x: 0, z: 0, w: 0, pop: 0, cri: 0, s: {} }; for (const q of COB) o.s[q] = 0; m.set(k, o); }
        o.w += w; o.pop += i.pop || 0; o.x += l.cx * w; o.z += l.cz * w; o.cri += (l.cri || 0) * w; G.w += w; G.cri += (l.cri || 0) * w; for (const q of COB) { const v = (l.srv && l.srv[q]) || 0; o.s[q] += v * w; G.s[q] += v * w; }
      }
      if (G.w) { G.cri /= G.w; for (const q of COB) G.s[q] /= G.w; } G.par = G.s.par; this.glob = G; const sv = j.servicios, base = (sv.felicidad == null ? 50 : sv.felicidad) - this.aporte, R = [];
      for (const o of m.values()) {
        o.x /= o.w; o.z /= o.w; o.cri /= o.w; let d = 0; for (const q of COB) { o.s[q] /= o.w; d += PESO[q] * (o.s[q] - G.s[q]); } o.fel = cl(base + 30 * d - 30 * (o.cri - G.cri), 0, 100); o.limpio = 0.5 + 0.5 * (o.s.bom); o.seguro = 1 - o.cri; o.verde = o.s.par; R.push(o);
      }
      return R.sort((a, b) => a.fel - b.fel);
    },
    bar(id) { return this.bm.find((b) => b.id === id); },
    paro(j) { const p = j.sim.pop || 0; return p > 100 ? cl(1 - (j.sim.empleos || 0) / (p * 0.45), 0, 1) : 0; },
    impMedio(j) { const T = j.sim.impuestos[1], a = T.reduce((s, v) => s + v, 0) / T.length; return a; },
    /* qué pide un barrio: lo que más le falta (o los impuestos, o el empleo) */
    _reclamo(j, b) {
      let k = null, g = 0; for (const q of ['sal', 'edu', 'pol', 'par', 'bom']) { if (!this.servicioDe(j, q)) continue; const v = (1 - b.s[q]) * (PESO[q] * 4 + 0.2); if (v > g) { g = v; k = q; } }
      const imp = this.impMedio(j), gi = Math.max(0, (imp - 9) / 6) * 1.2, ge = Math.max(0, this.paro(j) - 0.25) * 2.4; if (gi > g && gi >= ge) return { k: 'imp', base: imp }; if (ge > g) return { k: 'emp', base: this.paro(j) }; if (!k) return gi > 0 || ge > 0 ? (gi >= ge ? { k: 'imp', base: imp } : { k: 'emp', base: this.paro(j) }) : null; return { k, base: b.s[k] };
    },
    _cumple(j, c, b) { const r = REC[c.rec]; if (c.rec === 'imp') return this.impMedio(j) <= Math.min(c.base - 1.5, 8); if (c.rec === 'emp') return this.paro(j) <= Math.max(0.2, c.base - 0.12); return b.s[c.rec] >= Math.min(0.6, c.base + 0.2); },
    /* solo se pide lo que ya está desbloqueado (en juego libre, todo) */
    libre(j, id) { const D = V3.Desbloqueo; if (!D) return true; if (D.ok) return D.ok(j, id); const d = V3.Servicios.DEFS.find((q) => q.id === id), it = d && V3.Servicios.items(d.cat).find((q) => q.id === id); return !!it && !D.bloqueo(j, it); },
    servicioDe(j, rec) { const r = REC[rec]; if (!r || !r.ids || !r.ids.length) return null; const def = V3.Servicios.DEFS.filter((d) => r.ids.includes(d.id) && this.libre(j, d.id)).sort((a, b) => a.costo - b.costo)[0]; return def || null; },
    porCob(j, k) { return V3.Servicios.DEFS.filter((q) => q.cob === k && q.costo > 0 && this.libre(j, q.id)).sort((a, b) => a.costo - b.costo)[0] || null; },
    /* ---------- casos nuevos ---------- */
    _caso(c) { c.id = this.st.idc++; c.f0 = Math.round(this.j.sim.fecha); this.st.casos.push(c); this.ver = this.st.casos.length - 1; this._sig = ''; if (V3.Audio) V3.Audio.sfx('aviso'); return c; },
    _fin(c, r, txt) {
      { const n = this._inc && this._inc.get(c.id); if (n) { V3.Seg.cierra(n, n.lleg != null ? 'ok' : 'perdido'); this._inc.delete(c.id); } }
      const s = this.st, f = this.j.sim.fecha; s.casos = s.casos.filter((q) => q !== c); this.ver = 0; this._sig = '';
      if (c.tp === 'protesta') {
        s.cd.protesta = f + 12 * DIA; s.cdb[c.b.id] = f + 20 * DIA; s.n.prot++;
        if (r === 'cumplido') { s.n.ok++; this.apr(4); this.mod('Reclamo atendido', 1.5, 20); this.cons(2, 6); this.nota('🎉', `${c.b.nom}: se cumplió el reclamo y la protesta terminó`, 1); }
        else if (r === 'contenida') { s.n.poli++; this.apr(-3); this.mod('Mano dura', -1.5, 12); this.cons(2, -8); this.nota('👮', `La policía contuvo la protesta en ${c.b.nom}`, 1); }
        else if (r === 'disuelta') { this.apr(-3); this.nota('✊', `La protesta de ${c.b.nom} se deshizo sin que nadie la atendiera`, 1); }
        else this.nota('🕊️', `${c.b.nom} se calmó y la protesta terminó`, 1);
      } else if (txt) this.nota(c.ic || '📰', txt, 1);
    },
    /* ---------- actualización diaria ---------- */
    calcular(j, L, pop) {
      this.j = j; const s = this.st, f = j.sim.fecha, dd = s._f == null ? 0 : cl((f - s._f) / DIA, 0, 2); s._f = f;
      if (!this._bt || Math.abs(f - this._bt) >= 20 || this.bm.length === 0) { this.bm = this._barrios(j, L); this._bt = f; }
      if (!s.on || pop < 250 || dd <= 0) { this._ui(); return; }
      s.mods = s.mods.filter((m) => m.h > f); if (s.fam && s.fam.h <= f) { this.nota('✈️', `${s.fam.n} se despidió de la ciudad`, 1); s.fam = null; }
      this._casos(j, dd, f); this._nuevos(j, pop, dd, f); this._sistemas(j, pop, dd, f); this._ui();
    },
    _casos(j, dd, f) {
      const s = this.st;
      for (const c of [...s.casos]) {
        const b = c.b && c.bid !== 0 ? this.bar(c.b.id) : null, dias = (f - c.f0) / DIA;
        if (c.tp === 'protesta') {
          if (!b) { this._fin(c, 'calma'); continue; } const fel = b.fel; c.fel = fel; c.b.x = b.x; c.b.z = b.z;
          c.ten = cl(c.ten + dd * ((45 - fel) * 0.25 + 1.5 + (c.fase ? 6 : 0)), 0, 100); c.pac = cl(c.pac - dd * (2.5 + (c.ten > 60 ? 2 : 0)), 0, 100); this.apr(-dd * (c.fase ? 0.8 : 0.3));
          if (this._cumple(j, c, b)) { this._fin(c, 'cumplido'); continue; }
          if (c.fase === 0 && (c.ten >= 100 || c.pac <= 0)) this._disturbio(j, c, b); else if (c.fase === 1) { const n = this._inc && this._inc.get(c.id), ll = n && n.lleg != null; c.dis = (c.dis || 0) + dd * (ll ? 3 : 1); if (c.dis > 6) this._fin(c, ll ? 'contenida' : 'disuelta'); } else if (fel > 58 && c.ten < 20) this._fin(c, 'calma');
        } else if (c.tp === 'dil') { c.t = cl(1 - dias / c.lim, 0, 1); if (dias >= c.lim) this._elegirDil(c, 2, true); }
        else if (c.tp === 'peticion') {
          if (!b) { this._fin(c, 'x'); continue; } if (b.s[c.k] >= Math.min(0.6, c.base + 0.15)) { const r = 1500 + Math.round(b.pop * 4); this.din(r); this.mod('Vecinos agradecidos', 1, 20); this.apr(2); this.st.n.pet++; this.st.cd.peticion = f + 10 * DIA; this._fin(c, 'ok', `${c.quien} recibió ${PETS[c.k]}: ${M(r)} de agradecimiento`); }
          else if (dias >= c.lim) { this.apr(-1); this.st.cd.peticion = f + 10 * DIA; this._fin(c, 'no', `${c.quien} se cansó de esperar ${PETS[c.k]}`); }
        } else if (c.tp === 'fiesta') { c.t = cl(1 - dias / c.dur, 0, 1); if (dias >= c.dur) this._finFiesta(j, c); }
        else if (c.tp === 'banda') {
          if (!b) { this._fin(c, 'x'); continue; } const n = s.ban[c.b.id] || 0; c.niv = n; this.din(-dd * n * 0.01 * Math.max(10, b.pop) * 0.2); this.apr(-dd * 0.4); if (n < 10) { this._fin(c, 'ok', `La banda de ${c.b.nom} se deshizo`); continue; } if (dias >= 30) { this.apr(-3); s.ban[c.b.id] = Math.min(100, n + 10); this._fin(c, 'x', `Las bandas siguen mandando en ${c.b.nom}`); }
        } else if (c.tp === 'huelga') {
          c.d = (c.d || 0) + dd; const k = c.min ? 0.5 : 1; if (c.sec === 'basura') s.plaga = cl(s.plaga + dd * 4 * k, 0, 100); if (c.sec === 'policia') for (const id in s.ban) s.ban[id] = cl(s.ban[id] + dd * 3 * k, 0, 100);
          if (c.sec === 'bomberos' && V3.azar() < dd * 0.05 * k && j.transporte && j.transporte.incendio) { const l = pick([...j.edificios.lotes.values()].filter((q) => q.estado === 'listo' && !q.fuego)); if (l) { j.transporte.incendio(l); this.nota('🔥', 'Un incendio arde sin bomberos por la huelga', 1); } }
          c.t = cl(1 - c.d / 12, 0, 1); if (c.d >= 12) { this.apr(-5); s.cd.huelga = f + 40 * DIA; this._fin(c, 'x', `La huelga de ${HUELGAS[c.sec][1]} se agotó sin acuerdo`); }
        } else if (c.tp === 'voto') { c.t = cl(1 - dias / 15, 0, 1); if (dias >= 15) this._votar(c, false, true); }
        else if (c.tp === 'famoso') { c.t = cl(1 - dias / 15, 0, 1); if (dias >= 15) this._famoso(c, 2); }
        else if (c.tp === 'plaga') { c.niv = s.plaga; if (s.plaga < 12) this._fin(c, 'ok', 'La plaga de ratas desapareció'); if (dias >= 40) this._fin(c, 'x'); }
        else if (c.tp === 'info' && dias >= 12) this._fin(c, 'x');
      }
    },
    _disturbio(j, c, b) {
      const pop2 = (q) => (q.pop > 600 ? 3 : q.pop > 150 ? 2 : 1);
      c.fase = 1; c.dis = 0; c.ten = 100; this.apr(-6); this.mod('Disturbios', -3, 10); const L = [...j.edificios.lotes.values()].filter((l) => l.estado === 'listo' && !l.fuego).map((l) => [Math.hypot(l.cx - b.x, l.cz - b.z), l]).sort((p, q) => p[0] - q[0]).slice(0, 2);
      if (j.transporte && j.transporte.incendio) for (const [, l] of L) j.transporte.incendio(l); const loss = Math.min(Math.max(0, j.sim.dinero) * 0.05, 1500 + b.pop * 4); if (!j.sim.ilimitado && loss > 0) j.sim.gasto(loss); this.st.n.dis++; { const Sg = V3.Seg, n = Sg.abre(j, 'disturbio', '🔥', b.x, b.z, 'Disturbios en ' + b.nom, { auto: false, need: { pol: pop2(b) }, esp: 12, lim: 240 }); this._inc = this._inc || new Map(); this._inc.set(c.id, n); if (!Sg.hay(j, 'pol')) Sg.sinEstacion(j, 'pol'); }
      this.nota('🔥', `¡Disturbios en ${b.nom}! Saqueos (−${M(loss)}) e incendios`, 1); if (V3.Audio) V3.Audio.sfx('error');
    },
    _nuevos(j, pop, dd, f) {
      const s = this.st, act = (tp) => s.casos.filter((c) => c.tp === tp), ok = (k) => !s.cd[k] || f >= s.cd[k], libre = () => s.casos.filter((c) => c.tp !== 'fiesta' && c.tp !== 'info').length < 3;
      /* protesta: el barrio más descontento */
      if (ok('protesta') && act('protesta').length < (pop < 1500 ? 1 : 2) && libre() && V3.azar() < dd * 0.35) { const b = this.bm.find((q) => q.pop >= 40 && q.fel < 40 && !(s.cdb[q.id] > f) && !act('protesta').some((c) => c.b.id === q.id)); const r = b && this._reclamo(j, b); if (b && r) { this._caso({ tp: 'protesta', ic: REC[r.k].ic, b: { id: b.id, nom: b.nom, x: b.x, z: b.z }, rec: r.k, base: r.base, ten: 25, pac: 80, fase: 0, dlg: 0, imp: 0, fel: b.fel }); this.nota('✊', `${b.nom} protesta: ${REC[r.k].t}`, 1); } }
      /* petición de un vecino */
      if (ok('peticion') && !act('peticion').length && libre() && pop >= 300 && V3.azar() < dd * 0.08) { const b = pick(this.bm.filter((q) => q.pop >= 30)); if (b) { const ks = Object.keys(PETS).filter((k) => b.s[k] < 0.5 && this.porCob(j, k)); if (ks.length) { const k = ks.includes('par') && V3.azar() < 0.5 ? 'par' : pick(ks), quien = pick(GENTE); this._caso({ tp: 'peticion', ic: '🙋', b: { id: b.id, nom: b.nom, x: b.x, z: b.z }, k, base: b.s[k], lim: 25, quien }); } } }
      /* dilema del alcalde */
      if (ok('dil') && !act('dil').length && libre() && V3.azar() < dd * 0.07) { const d = pick(DIL.filter((q) => pop >= q.min && (!q.pre || q.pre(j, this)))); if (d) { this._caso({ tp: 'dil', ic: d.ic, d: d.id, x: d.ini(j, pop, this), lim: 20, t: 1 }); s.cd.dil = f + (10 + V3.azar() * 8) * DIA; } }
      /* huelga */
      if (ok('huelga') && pop >= 600 && !act('huelga').length && libre() && V3.azar() < dd * (0.02 + ((j.servicios.felicidad || 50) < 55 ? 0.03 : 0))) { const sec = pick(Object.keys(HUELGAS)); this._caso({ tp: 'huelga', ic: HUELGAS[sec][0], sec, d: 0, t: 1, min: 0 }); this.nota('🪧', `Huelga de ${HUELGAS[sec][1]}`, 1); s.cd.huelga = f + 40 * DIA; }
      /* famoso */
      if (ok('famoso') && pop >= 1500 && !s.fam && !act('famoso').length && libre() && V3.azar() < dd * 0.03) { const p = pick([['Chef Emilio Robles', '👨‍🍳'], ['Atleta Camila Ortiz', '🏃'], ['Artista Tomás Vega', '🎨'], ['Cantante Nora Bell', '🎤'], ['Escritor Luis Paredes', '✍️']]); this._caso({ tp: 'famoso', ic: p[1], n: p[0], t: 1 }); s.cd.famoso = f + 90 * DIA; }
      /* votación del consejo */
      if (ok('voto') && pop >= 800 && !act('voto').length && libre() && V3.azar() < dd * 0.05) { const v = pick(VOTOS); this._caso({ tp: 'voto', ic: v.ic, v: v.id, t: 1 }); s.cd.voto = f + 30 * DIA; }
      /* banda */
      for (const id in s.ban) if (s.ban[id] >= 40 && !act('banda').some((c) => String(c.b.id) === id) && libre()) { const b = this.bar(+id); if (b) this._caso({ tp: 'banda', ic: '🦹', b: { id: b.id, nom: b.nom, x: b.x, z: b.z }, niv: s.ban[id] }); }
      /* plaga */
      if (s.plaga >= 40 && !act('plaga').length && libre()) this._caso({ tp: 'plaga', ic: '🐀', niv: s.plaga });
    },
    /* sistemas que corren solos: bandas, plagas, consejo, concurso, objetivos */
    _sistemas(j, pop, dd, f) {
      const s = this.st, G = this.glob; if (!G) return;
      for (const b of this.bm) { const n = s.ban[b.id] || 0, sube = b.cri > 0.3 ? (b.cri - 0.25) * 14 * (b.s.pol < 0.5 ? 1 : 0.3) : 0, v = cl(n + dd * (sube - 1.5 * b.s.pol - 0.3), 0, 100); if (v > 0.5 || n) s.ban[b.id] = v < 0.5 ? 0 : v; if (!s.ban[b.id]) delete s.ban[b.id]; }
      const ba = j.servicios.res && j.servicios.res.ba, ref = ba && ba.dem > 0 ? Math.min(1, ba.prod / ba.dem) : 1; s.plaga = cl(s.plaga + dd * ((ref < 0.6 ? (0.6 - ref) * 10 : -3) * (s.mascota ? 0.6 : 1)), 0, 100);
      if (s.mascota > 0) s.mascota = Math.max(0, s.mascota - dd / 80);
      /* el consejo se acerca a lo que ve: verde, trabajo e impuestos, felicidad y crimen */
      const fe = j.servicios.felicidad == null ? 50 : j.servicios.felicidad, mp = (j.ambiente && j.ambiente.mp) || 0, tg = [(G.par - 0.5) * 100 - mp * 60, 30 - (this.impMedio(j) - 9) * 12 + ((j.sim.empleos || 0) / Math.max(1, pop) - 0.4) * 100, (fe - 55) * 1.5 - G.cri * 60];
      for (let i = 0; i < 3; i++) s.cons[i] = cl(s.cons[i] + (tg[i] - s.cons[i]) * dd * 0.02, -100, 100); this.apr(dd * (s.cons[0] + s.cons[1] + s.cons[2]) / 900);
      /* concurso de barrios cada 60 días */
      if (!s.conc && f >= s.concCd && this.bm.filter((b) => b.pop >= 40).length >= 3 && pop >= 500) { const cat = pick([['limpio', '🧹', 'Barrio más limpio'], ['seguro', '🛡️', 'Barrio más seguro'], ['verde', '🌳', 'Barrio más verde']]); s.conc = { k: cat[0], ic: cat[1], n: cat[2], h: Math.round(f + 25 * DIA) }; this.nota('🏆', `Concurso: ${cat[2]}. Mejora tus barrios durante 25 días`, 1); }
      else if (s.conc && f >= s.conc.h) this._premiarConcurso(j, f);
      /* objetivos del presidente */
      if (pop >= 400 && !s.obj && f >= s.objCd) { const o = pick(OBJ.filter((q) => !s.objH || true)); s.obj = { k: o.k, d: 0 }; this.nota('🎁', `Objetivo del presidente: ${o.t} durante 20 días`, 1); }
      if (s.obj) { const o = OBJ.find((q) => q.k === s.obj.k); if (o.v(j)) s.obj.d += dd; else s.obj.d = Math.max(0, s.obj.d - dd * 0.5); if (s.obj.d >= 20) { const r = 5000 + Math.round(pop * 3); this.din(r); this.apr(2); this.nota('🎁', `El presidente envía ${M(r)} por cumplir: ${o.t}`, 1); s.obj = null; s.objCd = f + 40 * DIA; } }
      const hit = [1000, 2500, 5000, 10000, 25000].find((h) => pop >= h && s.popHito < h); if (hit) { s.popHito = hit; this.nota('📰', `La ciudad supera los ${F(hit)} habitantes`, 1); }
      if (fe >= 80 && V3.azar() < dd * 0.02) this.nota('📰', 'Encuesta: los vecinos están encantados con su ciudad', 0); else if (G.cri > 0.4 && V3.azar() < dd * 0.02) this.nota('📰', 'Preocupa la ola de delitos en la ciudad', 0);
    },
    _premiarConcurso(j, f) {
      const s = this.st, c = s.conc, R = this.bm.filter((b) => b.pop >= 40).sort((a, b) => b[c.k] - a[c.k]); s.conc = null; s.concCd = f + 35 * DIA; if (R.length < 2) return; const w = R[0], l = R[R.length - 1];
      this.din(2500 + Math.round(w.pop * 2)); this.mod('Barrio campeón', 1, 30); this.nota('🏆', `${w.nom} ganó el concurso «${c.n}» y recibe ${M(2500 + Math.round(w.pop * 2))}`, 1); this.apr(1);
      const k = c.k === 'verde' ? 'par' : c.k === 'seguro' ? 'pol' : 'bom'; if (!this.st.casos.some((q) => q.tp === 'peticion') && this.porCob(j, k)) this._caso({ tp: 'peticion', ic: '🙋', b: { id: l.id, nom: l.nom, x: l.x, z: l.z }, k, base: l.s[k], lim: 25, quien: 'Los vecinos de ' + l.nom });
    },
    /* ---------- acciones del jugador ---------- */
    act(id, k) {
      const j = this.j, c = this.st.casos.find((q) => q.id === id); if (!j || !c) return; const b = c.b ? this.bar(c.b.id) : null;
      if (k === 'mapa') { j.irA(c.cx != null ? c.cx : c.b.x, c.cz != null ? c.cz : c.b.z); return; }
      if (k === 'cerrar') { this._fin(c, 'x'); return; }
      if (k === 'build') { const d = c.rec ? this.servicioDe(j, c.rec) : this.porCob(j, c.k); if (d) { V3.Gob._poner(j, d.id); if (c.b) j.irA(c.b.x, c.b.z); } return; }
      if (c.tp === 'protesta') {
        if (k === 'imp') { if (c.imp) return; c.imp = 1; for (const z of [1, 2, 3]) j.sim.impuestos[z] = j.sim.impuestos[z].map((v) => Math.max(3, v - 2)); c.ten = cl(c.ten - 25, 0, 100); j.sim._demanda(); this.cons(1, 6); j.aviso('Bajaste los impuestos 2 %'); }
        else if (k === 'dlg') { if (c.dlg >= 3) return; c.dlg++; c.ten = cl(c.ten - 8, 0, 100); c.pac = cl(c.pac + 8, 0, 100); j.aviso('Los líderes escucharon, pero quieren hechos'); }
        else if (k === 'pol') { const cost = this._costoPol(b || { pop: 0 }); if (!j.sim.puede(cost)) { j.aviso('No tienes ' + M(cost)); return; } j.sim.gasto(cost); const p = this._probPol(b, c); if (V3.azar() < p) this._fin(c, 'contenida'); else { c.ten = cl(c.ten + 25, 0, 100); c.pac = cl(c.pac - 15, 0, 100); this.apr(-3); j.aviso('La policía no pudo con la multitud'); if (!c.fase) this._disturbio(j, c, b || c.b); } }
      } else if (c.tp === 'dil') this._elegirDil(c, +k);
      else if (c.tp === 'banda') this._banda(c, k, b);
      else if (c.tp === 'huelga') this._huelga(c, k);
      else if (c.tp === 'voto') this._votar(c, k === 'si');
      else if (c.tp === 'famoso') this._famoso(c, +k);
      else if (c.tp === 'plaga') this._plaga(c, k);
      this._sig = ''; this._ui(); if (V3.Gob && V3.Gob.abierto()) V3.Gob.refrescar();
    },
    _costoPol(b) { return Math.min(16000, Math.round(2500 + (b.pop || 0) * 1.2)); },
    _probPol(b, c) { return cl(0.3 + 0.55 * (b ? b.s.pol : 0) - (c.fase ? 0.1 : 0), 0.15, 0.92); },
    _pagar(x) { const j = this.j; if (!x) return true; if (!j.sim.puede(x)) { j.aviso('No tienes ' + M(x)); return false; } j.sim.gasto(x); return true; },
    _elegirDil(c, i, forzado) {
      const d = DIL.find((q) => q.id === c.d), o = d.op[i]; if (!o) return; const cost = typeof o.costo === 'function' ? o.costo(c.x) : o.costo || 0; if (!forzado && !this._pagar(cost)) return; if (forzado && cost && this.j.sim.puede(cost)) this.j.sim.gasto(cost);
      const r = o.f(this, this.j, c.x); this._fin(c, 'ok', (forzado ? 'Se acabó el tiempo. ' : '') + r);
    },
    _banda(c, k, b) {
      const s = this.st, j = this.j, n = s.ban[c.b.id] || 0;
      if (k === 'redada') { const cost = Math.round(3000 + (b ? b.pop : 0) * 2); if (!this._pagar(cost)) return; const p = cl(0.4 + 0.5 * (b ? b.s.pol : 0), 0.3, 0.9); if (V3.azar() < p) { s.ban[c.b.id] = 0; this.apr(3); this._fin(c, 'ok', `La redada desarticuló la banda de ${c.b.nom}`); } else { s.ban[c.b.id] = Math.max(0, n - 15); this.apr(-2); j.aviso('La redada salió mal: solo se fueron unos cuantos'); } }
      else if (k === 'joven') { if (!this._pagar(6000)) return; s.ban[c.b.id] = Math.max(0, n - 40); this.mod('Programa juvenil', 1, 40); this.cons(2, 8); j.aviso('Programa juvenil en marcha'); }
    },
    _huelga(c, k) {
      const j = this.j, pop = j.sim.pop; if (k === 'neg') { const cost = Math.round(3500 + pop * 2.2); if (!this._pagar(cost)) return; this.apr(1); this._fin(c, 'ok', `Acuerdo con ${HUELGAS[c.sec][1]}: la huelga terminó`); this.st.cd.huelga = j.sim.fecha + 40 * DIA; }
      else if (k === 'min') { if (c.min || !this._pagar(1500)) return; if (V3.azar() < 0.35) { this.apr(-5); j.aviso('El decreto de servicios mínimos salió mal: los sindicatos se enojaron'); } else c.min = 1; }
    },
    _votar(c, si, forzado) {
      const v = VOTOS.find((q) => q.id === c.v); if (!si && !forzado) { for (let i = 0; i < 3; i++) this.cons(i, v.w[i] > 0 ? -10 : 5); this._fin(c, 'x', `Rechazaste: ${v.t}`); return; } if (forzado) { this._fin(c, 'x', `El consejo votó sin ti y no se hizo nada: ${v.t}`); return; }
      if (!this._pagar(v.costo)) return; for (let i = 0; i < 3; i++) this.cons(i, v.w[i] * 0.6); v.f(this, this.j); this.apr(1); this._fin(c, 'ok', `Aprobado: ${v.t}`);
    },
    _famoso(c, i) {
      const s = this.st; if (i === 2) { this._fin(c, 'x', `${c.n} se fue a vivir a otra ciudad`); return; } const cost = i === 0 ? 1500 : 4000; if (!this._pagar(cost)) return;
      s.fam = { n: c.n, ic: c.ic, h: Math.round(this.j.sim.fecha + (i === 0 ? 120 : 240) * DIA), t: i === 0 ? 0.25 : 0.4, v: i === 0 ? 1.5 : 2 }; this.apr(2); if (i === 1) { this.cons(0, 8); this.cons(2, 8); } this._fin(c, 'ok', `${c.n} se mudó a la ciudad${i === 1 ? ' y tiene una plaza con su nombre' : ''}`);
    },
    _plaga(c, k) { const s = this.st; if (k === 'fumigar') { const cost = Math.round(2500 + this.j.sim.pop * 1.5); if (!this._pagar(cost)) return; s.plaga = Math.max(0, s.plaga - 60); this.mod('Ciudad fumigada', 0, 20); this.j.aviso('Fumigación lista'); } else if (k === 'gatos') { if (!this._pagar(1800)) return; s.plaga = Math.max(0, s.plaga - 30); s.mascota = 1; this.mod('Gatos y perros adoptados', 1, 60); this.j.aviso('Adoptaste gatos y perros: cazan ratas y alegran a la gente'); } },
    /* fiestas: las organiza el jugador desde el panel */
    /* lugares donde se pueden hacer fiestas: estadios, polideportivos, parques y plazas que ya existen */
    lugares(j) { return j.servicios.items.filter((i) => i.def && ['estadio', 'polideportivo', 'parque', 'jardin', 'plaza', 'parqueLibre'].includes(i.def.id)).map((i, n) => ({ i, id: i.def.id, n, nom: i.nombre || i.def.n, x: i.x, z: i.z })); },
    fiesta(tipo, li) {
      const j = this.j, s = this.st, p = FIESTAS[tipo], L = this.lugares(j).find((q) => q.n === li); if (!p) return; if (!L) { j.aviso('Necesitas un estadio, polideportivo o parque para eso'); return; } if (!SITIO[tipo].includes(L.id)) { j.aviso(`${p[1]}: busca ${SITIO[tipo].includes('estadio') ? 'un estadio o un parque' : 'una plaza o un parque'}`); return; }
      const N = j.nombres, b0 = (N && N.barrios.length ? N.barrioEn(L.x, L.z) : null), b = (b0 && this.bar(b0.id)) || this.bm[0]; if (!b) return; if (s.casos.some((c) => c.tp === 'fiesta')) { j.aviso('Ya hay una fiesta en marcha'); return; }
      const cost = Math.round(p[2] + j.sim.pop * p[3] * 0.5); if (!this._pagar(cost)) return; this._caso({ tp: 'fiesta', ic: p[0], tipo, bid: b.id, lug: L.nom, b: { id: b.id, nom: L.nom, x: L.x, z: L.z }, dur: p[4], t: 1, costo: cost, aviso: AVISO[tipo](L.nom) }); this.nota(p[0], `${p[1]} en ${L.nom}: ¡empezó!`, 1);
    },
    _finFiesta(j, c) {
      const p = FIESTAS[c.tipo], b = this.bar(c.bid != null ? c.bid : c.b.id) || { pop: 0, s: { pol: 0, bom: 0 } }, asis = Math.round(200 + b.pop * 0.6 + j.sim.pop * 0.05), ing = Math.round(asis * (5 + V3.azar() * 4)); this.din(ing); this.st.n.fie++;
      const malo = []; if (b.s.pol < 0.5) { this.din(-2000); this.apr(-2); malo.push('peleas por falta de policía'); } if (b.s.bom < 0.3) { this.mod('Basura de la fiesta', -2, 10); malo.push('calles sucias'); }
      this._fin(c, 'ok', `${p[1]} en ${c.b.nom}: ${F(asis)} asistentes, +${M(ing)}${malo.length ? ' · problemas: ' + malo.join(', ') : ''}`); this.apr(2);
    },
    referendo(tipo, bid) {
      const j = this.j, s = this.st, b = this.bar(bid), v = VETOS.find((q) => q[0] === tipo); if (!b || !v) return; if (!this._pagar(1500)) return;
      const share = cl(42 + (b.fel - 50) * 0.5 + ((V3.Elec && V3.Elec.ap != null ? V3.Elec.ap : 50) - 50) * 0.2 + v[2] * 0.6 + (V3.azar() - 0.5) * 10, 3, 97), si = share >= 50; s.n.ref++;
      if (si) { this.apr(2); this.cons(0, tipo === 'aeropuerto' || tipo === 'vertedero' ? -8 : 0); } else { s.veto = s.veto.filter((q) => !(q.id === tipo && q.b === b.id)); s.veto.push({ id: tipo, b: b.id, x: Math.round(b.x), z: Math.round(b.z), r: 350, h: Math.round(j.sim.fecha + 100 * DIA), nom: b.nom }); this.apr(-1); }
      this._caso({ tp: 'info', ic: '🗳️', titulo: 'Referéndum: ' + v[1] + ' en ' + b.nom, share, si, txt: si ? `Ganó el SÍ: ${v[1].slice(3)} se puede construir en ${b.nom}.` : `Ganó el NO: no se puede construir ${v[1].slice(3).toLowerCase()} cerca de ${b.nom} durante 100 días.` }); this.nota('🗳️', `Referéndum en ${b.nom}: ${si ? 'sí' : 'no'} al ${v[1].slice(3).toLowerCase()} (${Math.round(share)} % a favor)`, 0);
    },
    /* los vetos de un referéndum perdido impiden construir ese servicio cerca */
    _enganchar(j) {
      const S = j.servicios; if (!S || S.__civ) return; S.__civ = 1; const orig = S.colocar.bind(S), C = this;
      S.colocar = function (x, z, id) { const f = j.sim.fecha, v = C.st.veto.find((q) => q.id === id && q.h > f && Math.hypot(q.x - x, q.z - z) < q.r); if (v) { j.aviso('🗳️ Los vecinos de ' + v.nom + ' votaron NO a esto: no se puede construir aquí'); return false; } return orig(x, z, id); };
    },
    /* ---------- dibujo: multitudes ---------- */
    _quitarMult() { for (const m of this._mult.values()) m.quitar(); this._mult.clear(); },
    cuadro(j, dt) {
      this.j = j; this._enganchar(j); this._t += dt; const s = this.st, vivos = new Set();
      if (j.mundo && !j.cargando) for (const c of s.casos) { if (c.tp !== 'protesta' && c.tp !== 'fiesta') continue; vivos.add(c.id); let m = this._mult.get(c.id); if (!m) this._mult.set(c.id, m = new Mult(this, c)); m.act(this, this._t, dt); }
      for (const [id, m] of this._mult) if (!vivos.has(id)) { m.quitar(); this._mult.delete(id); }
      if (j.trafico) { const L = []; for (const m of this._mult.values()) for (const k of m.cortes) L.push(k); j.trafico.cortes = L; } /* el tráfico espera antes de las calles ocupadas por una marcha */
    },
    /* los pasa a dibujar autos.js entre Gente.ini y Gente.fin, igual que a los demás peatones */
    gente(G, cam) { for (const m of this._mult.values()) for (const e of m.d) { const p = e.p, dx = p.x - cam.x, dz = p.z - cam.z, d2 = dx * dx + dz * dz; if (d2 < 360000) { const dd = d2 + cam.y * cam.y; G.fig(p, dd > 8100 ? G.lod(p, dd) : false); } } }, /* a menos de 90 m siempre con el modelo detallado, para que se vean los brazos y el cartel */
    /* ---------- tarjeta de decisiones ---------- */
    _opciones(c) {
      const j = this.j, O = [], b = c.b ? this.bar(c.b.id) : null, pop = j.sim.pop;
      if (c.tp === 'protesta') {
        const d = this.servicioDe(j, c.rec); if (d) O.push({ k: 'build', t: `${d.ic} Construir ${d.n.toLowerCase()}`, sub: M(d.costo) + ' · lo arregla de verdad', ok: 1 });
        O.push({ k: 'imp', t: '💸 Bajar impuestos 2 %', sub: c.imp ? 'Ya lo hiciste' : 'Calma un poco · baja ingresos', off: !!c.imp, ok: 1 }, { k: 'dlg', t: '🗣️ Dialogar', sub: `Gratis · poco efecto (${3 - c.dlg} veces)`, off: c.dlg >= 3, ok: 1 });
        const cost = this._costoPol(b || { pop: 0 }); O.push({ k: 'pol', t: '👮 Reforzar la policía', sub: `${M(cost)} · éxito ~${Math.round(100 * this._probPol(b, c))} %`, cost, bad: 1 });
      } else if (c.tp === 'dil') { const d = DIL.find((q) => q.id === c.d); d.op.forEach((o, i) => { const cost = typeof o.costo === 'function' ? o.costo(c.x) : o.costo || 0; O.push({ k: String(i), t: o.t, sub: o.sub(c.x), cost }); }); }
      else if (c.tp === 'peticion') { const dd = this.porCob(j, c.k); if (dd) O.push({ k: 'build', t: `${dd.ic} Construir ${dd.n.toLowerCase()}`, sub: M(dd.costo) + ` · recompensa ${M(1500 + (b ? Math.round(b.pop * 4) : 0))}`, ok: 1 }); }
      else if (c.tp === 'banda') { O.push({ k: 'redada', t: '👮 Redada', sub: `${M(Math.round(3000 + (b ? b.pop : 0) * 2))} · éxito ~${Math.round(100 * cl(0.4 + 0.5 * (b ? b.s.pol : 0), 0.3, 0.9))} %`, cost: Math.round(3000 + (b ? b.pop : 0) * 2), bad: 1 }, { k: 'joven', t: '⚽ Programa juvenil', sub: M(6000) + ' · baja la banda', cost: 6000 }); }
      else if (c.tp === 'huelga') { O.push({ k: 'neg', t: '🤝 Negociar el sueldo', sub: M(Math.round(3500 + pop * 2.2)) + ' · termina ya', cost: Math.round(3500 + pop * 2.2) }, { k: 'min', t: '📜 Servicios mínimos', sub: c.min ? 'Ya decretados' : M(1500) + ' · mitad de efectos, 35 % sale mal', cost: 1500, off: !!c.min }); }
      else if (c.tp === 'voto') { const v = VOTOS.find((q) => q.id === c.v); O.push({ k: 'si', t: '👍 Aprobar', sub: v.costo ? M(v.costo) : 'Gratis', cost: v.costo }, { k: 'no', t: '👎 Rechazar', sub: 'Sin costo', ok: 1 }); }
      else if (c.tp === 'famoso') O.push({ k: '0', t: '🤝 Darle la bienvenida', sub: M(1500) + ' · se queda 120 días', cost: 1500 }, { k: '1', t: '⛲ Plaza con su nombre', sub: M(4000) + ' · se queda 240 días', cost: 4000 }, { k: '2', t: '🙅 Declinar', sub: 'Se va a otra ciudad', ok: 1 });
      else if (c.tp === 'plaga') O.push({ k: 'fumigar', t: '🧪 Fumigar', sub: M(Math.round(2500 + pop * 1.5)) + ' · baja mucho las ratas', cost: Math.round(2500 + pop * 1.5) }, { k: 'gatos', t: '🐈 Adoptar gatos y perros', sub: M(1800) + ' · efecto duradero', cost: 1800 });
      else if (c.tp === 'info') O.push({ k: 'cerrar', t: 'Entendido', sub: '', ok: 1 });
      return O;
    },
    _cuerpo(c) {
      const j = this.j, b = c.b ? this.bar(c.b.id) : null, g = (p, col, tx) => `<div class="cvG"><small>${tx}</small><em><u style="width:${Math.round(p)}%;background:${col}"></u></em></div>`;
      if (c.tp === 'protesta') return `<p>${c.fase ? '🔥 <b>¡Disturbios!</b> La multitud se descontroló.' : '«' + REC[c.rec].t + '»'}</p>` + g(c.ten, 'linear-gradient(90deg,var(--cv-aviso),var(--cv-mal))', 'Tensión') + g(c.pac, 'var(--cv-azul)', 'Paciencia') + `<small class="cvS">Felicidad del barrio: ${Math.round(b ? b.fel : c.fel || 0)} · si cumples el reclamo, la protesta termina sola</small>`;
      if (c.tp === 'dil') { const d = DIL.find((q) => q.id === c.d); return `<p>${esc(d.txt(c.x))}</p>` + g(c.t * 100, 'var(--cv-ok)', 'Tiempo para decidir'); }
      if (c.tp === 'peticion') return `<p>${esc(c.quien)} (${esc(c.b.nom)}): «¿Podrían hacer ${PETS[c.k]} cerca de casa?»</p>` + g(cl(1 - (j.sim.fecha - c.f0) / DIA / c.lim, 0, 1) * 100, 'var(--cv-ok)', 'Tiempo');
      if (c.tp === 'fiesta') return `<p>${esc(c.aviso || 'Hay fiesta en ' + c.b.nom)}</p><small class="cvS">Para que salga bien necesita policía y limpieza cerca.</small>` + g(c.t * 100, 'var(--cv-aviso)', 'Falta');
      if (c.tp === 'banda') return `<p>Una banda controla ${esc(c.b.nom)} y cobra «protección» a los comercios.</p>` + g(c.niv || 0, 'linear-gradient(90deg,var(--cv-aviso),var(--cv-mal))', 'Poder de la banda');
      if (c.tp === 'huelga') return `<p>${HUELGAS[c.sec][0]} Paran ${HUELGAS[c.sec][1]}. ${{ basura: 'La basura se acumula y llegan las ratas.', bomberos: 'Los incendios no se apagan.', transporte: 'Bajan los turistas y la gente llega tarde.', policia: 'Las bandas crecen sin control.' }[c.sec]}</p>` + g(c.t * 100, 'var(--cv-azul)', 'Paciencia de la ciudad');
      if (c.tp === 'voto') { const v = VOTOS.find((q) => q.id === c.v); return `<p>${v.ic} El consejo propone: <b>${v.t}</b></p><div class="cvC">${CONS.map((q, i) => `<span title="${q[1]}">${q[0]} ${v.w[i] > 0 ? '👍' : v.w[i] < 0 ? '👎' : '😐'}</span>`).join('')}</div>` + g(c.t * 100, 'var(--cv-ok)', 'Tiempo'); }
      if (c.tp === 'famoso') return `<p>${c.ic} <b>${esc(c.n)}</b> quiere mudarse. Atrae turismo, pero pide algo a cambio.</p>` + g(c.t * 100, 'var(--cv-ok)', 'Tiempo');
      if (c.tp === 'plaga') return `<p>Las ratas invaden las calles por la basura acumulada.</p>` + g(c.niv || 0, 'linear-gradient(90deg,var(--cv-aviso),var(--cv-mal))', 'Plaga');
      if (c.tp === 'info') return `<p>${esc(c.txt)}</p><div class="cvR"><div style="width:${Math.round(c.share)}%;background:var(--cv-ok)">SÍ ${Math.round(c.share)} %</div><div style="width:${100 - Math.round(c.share)}%;background:var(--cv-mal)">NO ${100 - Math.round(c.share)} %</div></div>`;
      return '';
    },
    _titulo(c) {
      if (c.tp === 'protesta') return (c.fase ? 'Disturbios en ' : 'Protesta en ') + c.b.nom; if (c.tp === 'dil') return DIL.find((q) => q.id === c.d).t; if (c.tp === 'peticion') return 'Petición en ' + c.b.nom; if (c.tp === 'fiesta') return FIESTAS[c.tipo][1] + ' en ' + c.b.nom;
      if (c.tp === 'banda') return 'Banda en ' + c.b.nom; if (c.tp === 'huelga') return 'Huelga'; if (c.tp === 'voto') return 'Votación del consejo'; if (c.tp === 'famoso') return 'Visitante famoso'; if (c.tp === 'plaga') return 'Plaga de ratas'; return c.titulo || 'Aviso';
    },
    _ui() {
      const j = this.j, s = this.st; let e = $('civCard'); if (!s.casos.length || !j || !j.mundo) { if (e) e.classList.add('oculto'); this._sig = ''; return; }
      if (!e) { e = document.createElement('div'); e.id = 'civCard'; document.body.appendChild(e); e.addEventListener('click', (ev) => { const b = ev.target.closest('[data-cv]'); if (b) { const [a, k] = b.dataset.cv.split('|'); if (a === 'min') { this.min = !this.min; this._sig = ''; this._ui(); } else if (a === 'ver') { this.ver = +k; this._sig = ''; this._ui(); } else this.act(+a, k); } }); }
      if (this.ver >= s.casos.length) this.ver = 0; const c = s.casos[this.ver], O = this._opciones(c), puede = (o) => !o.cost || j.sim.puede(o.cost);
      const sig = [c.id, c.tp, Math.round(c.ten || 0), Math.round(c.pac || 0), Math.round((c.t || 0) * 50), c.fase, c.imp, c.dlg, c.min, Math.round(c.niv || 0), s.casos.length, this.ver, this.min, O.map((o) => o.sub + puede(o)).join('')].join('|'); if (sig === this._sig) return; this._sig = sig;
      const tabs = s.casos.length > 1 ? `<div class="cvT">${s.casos.map((q, i) => `<button class="${i === this.ver ? 'on' : ''}" data-cv="ver|${i}" title="${esc(this._titulo(q))}">${q.ic}</button>`).join('')}</div>` : '';
      e.className = 'cv tp-' + c.tp + (c.fase ? ' fuego' : '') + (this.min ? ' min' : ''); e.innerHTML = `<div class="cvH" data-cv="min|"><span class="cvI">${c.ic}</span><b>${esc(this._titulo(c))}</b>${tabs}<i>${this.min ? '▴' : '▾'}</i></div><div class="cvB">${this._cuerpo(c)}<div class="cvO">${O.map((o) => `<button class="${o.bad ? 'bad' : ''}${o.off || !puede(o) ? ' off' : ''}" data-cv="${c.id}|${o.k}"><b>${o.t}</b><small>${o.sub}</small></button>`).join('')}${c.b && c.tp !== 'info' ? `<button class="mp" data-cv="${c.id}|mapa"><b>📍 Ver en el mapa</b></button>` : ''}</div></div>`;
    },
    /* ---------- Gobierno → Vida cívica ---------- */
    panel(j, G) {
      G._pines(this.st.casos.filter((c) => c.b && c.tp !== 'info').slice(0, 6).map((c) => ({ x: c.cx != null ? c.cx : c.b.x, z: c.cz != null ? c.cz : c.b.z, h: 16, t: `${c.ic} ${esc(this._titulo(c))}`, mal: c.tp === 'protesta' || c.tp === 'banda' })));
      const s = this.st, k = (v, a, c) => `<div><b class="${c || ''}">${v}</b><small>${a}</small></div>`, f = j.sim.fecha, B = this.bm.filter((b) => b.pop >= 30); if (!(j.sim.pop >= 250)) return '<p class="gbA">Los vecinos empiezan a reclamar y a celebrar cuando la ciudad pasa de 250 habitantes.</p>';
      if (!B.find((b) => b.id === this.sel.barrio)) this.sel.barrio = B.length ? B[0].id : 0; const sel = (id, L, v) => `<select data-cvs="${id}">${L.map((o) => `<option value="${o[0]}"${String(o[0]) === String(v) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
      let h = `<div class="gbK">${k(s.casos.length, 'casos abiertos')}${k(s.n.ok + '/' + s.n.prot, 'protestas atendidas', s.n.ok >= s.n.prot ? 'pos' : '')}${k(s.n.poli, 'contenidas con policía')}${k(s.n.dis, 'disturbios', s.n.dis ? 'neg' : '')}</div>`;
      if (s.casos.length) h += `<h4>Casos abiertos</h4>${s.casos.map((c, i) => `<button class="gbB" data-cvv="${i}"><span>${c.ic} ${esc(this._titulo(c))}</span><small>${c.tp}</small></button>`).join('')}`;
      h += `<h4>Consejo de la ciudad</h4>${CONS.map((q, i) => `<div class="gbF"><span>${q[0]} ${q[1]}</span><em><u style="width:${Math.round(50 + s.cons[i] / 2)}%;background:${s.cons[i] >= 0 ? 'var(--cv-ok2)' : 'var(--cv-mal2)'}"></u></em><b>${Math.round(s.cons[i])}</b></div>`).join('')}`;
      if (s.obj) { const o = OBJ.find((q) => q.k === s.obj.k); h += `<h4>Objetivo del presidente</h4><div class="gbF"><span>${o.ic} ${o.t}</span><em><u style="width:${Math.round(5 * s.obj.d)}%;background:var(--cv-aviso)"></u></em><b>${Math.round(s.obj.d)}/20 días</b></div>`; }
      if (s.conc) { const R = B.slice().sort((a, b) => b[s.conc.k] - a[s.conc.k]); h += `<h4>${s.conc.ic} ${s.conc.n} · faltan ${Math.max(1, Math.ceil((s.conc.h - f) / DIA))} días</h4>${R.slice(0, 4).map((b, i) => `<div class="gbR"><span>${i + 1}. ${esc(b.nom)}</span><b>${Math.round(100 * b[s.conc.k])} pts</b></div>`).join('')}`; }
      if (s.plaga > 5 || s.fam || s.mods.length) h += `<h4>Ahora mismo</h4>${s.plaga > 5 ? `<div class="gbR"><span>🐀 Ratas</span><b class="${s.plaga > 40 ? 'neg' : ''}">${Math.round(s.plaga)} %</b></div>` : ''}${s.fam ? `<div class="gbR"><span>${s.fam.ic} ${esc(s.fam.n)}</span><b class="pos">vive aquí</b></div>` : ''}${s.mods.slice(0, 5).map((m) => `<div class="gbR"><span>${esc(m.n)}</span><b>${Math.ceil((m.h - f) / DIA)} días</b></div>`).join('')}`;
      const ct = j.camTarget, LA = this.lugares(j).map((q) => ({ ...q, d: Math.hypot(q.x - ct.x, q.z - ct.z) })).sort((a, b) => a.d - b.d), LG = this.sel.mas ? LA : LA.slice(0, 8); if (!LG.find((q) => q.n === this.sel.lug)) this.sel.lug = LG.length ? LG[0].n : 0;
      h += `<h4>Organizar una fiesta</h4>` + (LG.length ? `${sel('lug', LG.map((q) => [q.n, q.nom + ' · a ' + F(q.d) + ' m']), this.sel.lug)}${LA.length > 8 ? `<button class="gbB" data-cvm="1"><span>${this.sel.mas ? 'Ver solo los 8 más cercanos' : 'Ver más (' + (LA.length - 8) + ')'}</span></button>` : ''}<div class="gbB2">${Object.entries(FIESTAS).map(([id, p]) => `<button data-cvf="${id}"><b>${p[0]} ${p[1]}</b><small>${M(Math.round(p[2] + j.sim.pop * p[3] * 0.5))} · ${p[4]} d</small></button>`).join('')}</div>` : '<p class="gbA">Construye un estadio, un polideportivo o un parque para organizar conciertos, ferias y maratones.</p>');
      if (B.length) { const bs = this.sel.barrio; h += `<h4>Referéndum de barrio</h4>${sel('bar', B.map((b) => [b.id, b.nom]), bs)}${sel('ref', VETOS.map((q) => [q[0], q[1]]), this.sel.ref || VETOS[0][0])}<div class="gbB2"><button data-cvr="1"><b>🗳️ Convocar en el barrio elegido</b><small>${M(1500)} · si pierdes, no se construye allí 100 días</small></button></div>`; }
      if (s.veto.length) h += `<h4>Vetos de los vecinos</h4>${s.veto.filter((q) => q.h > f).map((q) => `<div class="gbR"><span>${VETOS.find((v) => v[0] === q.id)[1]} · ${esc(q.nom)}</span><b class="neg">${Math.ceil((q.h - f) / DIA)} días</b></div>`).join('')}`;
      if (s.noticias.length) h += `<h4>📰 Noticias</h4>${s.noticias.slice(0, 8).map((n) => `<div class="cvN">${n.ic} ${esc(n.t)}<small>día ${Math.floor(n.f / DIA)}</small></div>`).join('')}`;
      return h + `<label class="hitD"><input type="checkbox" id="cvOn" ${s.on ? 'checked' : ''}> Vecinos que protestan, piden y celebran</label>`;
    },
    enlazar(j, G, el) {
      const on = el.querySelector('#cvOn'); if (on) on.onchange = () => { this.st.on = on.checked ? 1 : 0; }; el.querySelectorAll('[data-cvs]').forEach((q) => { q.onchange = () => { if (q.dataset.cvs === 'bar') this.sel.barrio = +q.value; else if (q.dataset.cvs === 'lug') this.sel.lug = +q.value; else this.sel.ref = q.value; }; });
      el.querySelectorAll('[data-cvf]').forEach((q) => { q.onclick = () => { this.fiesta(q.dataset.cvf, this.sel.lug); G.pintar(); }; }); el.querySelectorAll('[data-cvm]').forEach((q) => { q.onclick = () => { this.sel.mas = !this.sel.mas; G.pintar(); }; }); el.querySelectorAll('[data-cvr]').forEach((q) => { q.onclick = () => { this.referendo(this.sel.ref || VETOS[0][0], this.sel.barrio); G.pintar(); }; });
      el.querySelectorAll('[data-cvv]').forEach((q) => { q.onclick = () => { this.ver = +q.dataset.cvv; this.min = false; this._sig = ''; this._ui(); const c = this.st.casos[this.ver]; if (c && c.b) j.irA(c.b.x, c.b.z); }; });
    },
  };
  V3.Guardado.registrar('cv', V3.Civ = Civ);
})();
