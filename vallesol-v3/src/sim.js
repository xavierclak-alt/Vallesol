/* Vallesol v3 — simulación mínima (etapa 1): dinero, reloj, crecimiento de zonas a edificios. Se ampliará. */
(function () {
  'use strict';
  const V3 = window.V3;
  class Sim {
    constructor(j) { this.j = j; this.regalos = { ayuntamiento: 1 }; this.dinero = 150000; this.fecha = 0; this.pop = 0; this.empleos = 0; this.cola = []; this.t = 0; this.eco = 0; this.impuestos = { 1: [9, 9, 9], 2: [9, 9, 9], 3: [9, 9, 9] }; this.deudas = []; this.hist = []; this._ht = 0; this.demanda = { 1: [0.3, 0.3, 0.3], 2: [0.3, 0.3, 0.3], 3: [0.3, 0.3, 0.3] }; this.stock = { 1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0] }; }
    gasto(n) { if (!this.ilimitado) this.dinero -= n; }
    /* única puerta del dinero: gasto() paga, devuelve() reembolsa lo ya pagado, cobra() es un ingreso (premio, hito, encargo). En juego libre (ilimitado) ni se resta ni se suma. */
    devuelve(n) { if (!this.ilimitado) this.dinero += n; }
    cobra(n) { if (!this.ilimitado) this.dinero += n; }
    puede(n) { return this.ilimitado || this.dinero >= n; }
    update(dt, dg) {
      if (dg == null || dg < dt) dg = dt; /* dg: tiempo de juego real transcurrido; dt: paso recortado para la física */
      this.fecha += dg; this.t += dg;
      const ed = this.j.edificios; ed.avanzar(dg); V3.Ciud.update(this.j, dt); if (this.j.trafico) this.j.trafico.update(dt); if (this.j.transporte) this.j.transporte.update(dt); if (this.j.trenPaso) this.j.trenPaso.update(dt); V3.Pasos.update(this.j, dt); if (this.j.vida) this.j.vida.update(dt); if (this.j.ambiente) this.j.ambiente.update(dt); V3.Calzada.update(this.j, dt); V3.Conexion.update(this.j, dt); V3.Inv.update(this.j, dt); V3.Des.update(this.j, dt);
      if (V3.Hitos) V3.Hitos.update(this, dt);
      if (this.t > 1.1) { this.t = 0; this._crecer(); this._evolucion(); this._totales(); }
      /* economía: impuestos de habitantes y empleos menos el mantenimiento de los servicios (un día = 200 s de juego) */
      const sv = this.j.servicios; if (sv) { if (sv._L && this.j.transporte && (this._flT = (this._flT || 0) + dt) >= 0.3) { this._flT = 0; this.j.transporte.flujo_(sv._L.filter((l) => this.j.edificios.lotes.has(l.id)), sv.presupuesto); } /* el tráfico se calcula de a pocos viajes */
        this.eco += dg; const umb = 1 + this.j.edificios.lotes.size / 2500; if (this.eco >= umb && !(V3.Seguro.f.repartido && V3.Seguro.lento && this.eco < umb + 2)) { /* si el cuadro anterior fue lento, las cuentas esperan hasta 2 s de juego más (el dinero usa el tiempo acumulado, no pierde nada) */ /* las ciudades grandes hacen cuentas un poco más espaciadas; los montos usan el tiempo real transcurrido */ const e = this.eco; this.eco = 0; const r = V3.Seguro.t('servicios', () => sv.calcular(this.pop, this.empleos)); if (!this.ilimitado) this.dinero += (r.ingreso - r.mant + (this.j.vecinos ? this.j.vecinos.ingreso : 0)) * e / 200; /* comercio regional por las conexiones con mapas vecinos */ this._amortizar(e); this._rojo(e); this._ht += e; if (this._ht >= 50) { this._ht = 0; this.hist.push([Math.round(this.dinero), this.pop, Math.round(r.ingreso - r.mant), sv.felicidad == null ? 50 : sv.felicidad]); if (this.hist.length > 400) this.hist.splice(0, 200); } } }
    }
    /* cuentas en rojo: intereses sobre la deuda, recortes de servicios a los 2 días y quiebra a los 6 (no se construye nada nuevo hasta salir) */
    _rojo(e) {
      if (this.ilimitado) { this.rojo = 0; this.nivelRojo = 0; return; }
      if (this.dinero < 0) { this.rojo = (this.rojo || 0) + e; this.dinero += this.dinero * 0.005 * e / 200; } else this.rojo = Math.max(0, (this.rojo || 0) - e * 2);
      const n = this.rojo > 1200 ? 2 : this.rojo > 400 ? 1 : 0;
      if (n !== (this.nivelRojo || 0)) { this.nivelRojo = n; if (this.j.aviso) this.j.aviso(n === 2 ? '🏚️ Quiebra: el ayuntamiento no puede pagar; no se construye nada nuevo hasta que salgas del rojo' : n === 1 ? '⚠️ Cuentas en rojo: los servicios se recortan y la deuda genera intereses' : 'Saliste de los números rojos'); }
    }
    _crecer() {
      if (this.nivelRojo === 2) return;
      const mz = this.j.manz, ed = this.j.edificios; let hechos = 0;
      /* agrupa parcelas vacías zonificadas en lotes contiguos de la misma manzana/zona y construye unas pocas por tick */
      const B = { 1: [[0, 0], [0, 0], [0, 0]], 2: [[0, 0], [0, 0], [0, 0]], 3: [[0, 0], [0, 0], [0, 0]] }; let cand = [];
      for (const p of mz.parcelas) { if (!p.zona || p.estado !== 'vacio' || p.sinAcceso || !V3.Conexion.parcela(this.j, p)) continue; const b = B[p.zona] && B[p.zona][(p.dens || 1) - 1]; if (b) b[0]++; if (!this._densOk(p)) { if (b) b[1]++; continue; } if (!(p.espera > this.fecha)) cand.push(p); } /* sin calle que conecte, o sin valor del suelo, no se construye */
      this.bloq = B; /* parcelas vacías y bloqueadas por tipo y nivel: el panel de demanda lo explica */
      /* crecimiento ponderado: los servicios cercanos, las vías principales y los vecinos ya construidos atraen edificios (orden aleatorio ponderado) */
      if (cand.length > 160) { /* con miles de parcelas libres basta comparar una muestra al azar: por tick se construyen 3 como mucho */
        for (let i = 0; i < 160; i++) { const k = i + ((Math.random() * (cand.length - i)) | 0), t = cand[i]; cand[i] = cand[k]; cand[k] = t; } cand.length = 160;
      }
      if (cand.length > 1) {
        const sv0 = this.j.servicios, C = this.j.calles;
        const peso = (p) => { let w = 1; if (sv0) { const cb = sv0.cobertura(p.cx, p.cz); for (const k in cb) if (cb[k]) w += 0.5; }
          const c = C.cercano(p.cx, p.cz, 40); if (c && c.ch.tp && c.ch.tp.carriles >= 2) w += 0.4;
          let v = 0; for (const q of mz._cerca(p.cx, p.cz, 45)) if (q.estado !== 'vacio') v++; return w + 0.12 * Math.min(8, v); };
        cand = cand.map((p) => [-Math.log(Math.random() || 1e-9) / peso(p), p]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
      }
      let intentos = 0; const D = this.demanda, sv = this.j.servicios;
      for (const p of cand) { if (hechos >= 3 || intentos++ > 14) break; if (p.estado !== 'vacio') continue; const lo = sv && sv.CS ? sv.srvLocal(p.cx, p.cz) : { luz: 1, agua: 1 }, ok = Math.max(0.35, Math.min(1, 0.5 + 0.5 * Math.min(lo.luz, lo.agua) * 1.0)); /* sin luz ni agua en SU calle casi no se construye */
        { let d = D[p.zona] ? D[p.zona][(p.dens || 1) - 1] : 0.3; { const sc = ((p.reg | 0) >> 10) & 3; if (sc && sc !== p.zona && D[sc]) { const pc = V3.REGLAS.mezcla[((p.reg | 0) >> 12) & 3][1]; d = d * (1 - pc) + D[sc][(p.dens || 1) - 1] * pc; } } /* un lote mixto crece según la demanda de sus dos usos, ponderada por proporción */ if (Math.random() > Math.min(1, Math.max(0, (d + 0.15) / 0.4)) * ok) continue; } /* la demanda de cada tipo y nivel decide si se construye: sin demanda (≤ −15 %) no crece nada; con 25 % o más crece a toda velocidad */
        let lote = null;
        const dis = V3.Disenador.antes(this.j, p); /* diseño del jugador esperando en este lote */
        if (!dis) { const ring = this._anillo(p); if (ring) { lote = V3.loteBloque(ring); if (!V3.anilloSirve(lote)) lote = null; } }
        if (lote) { if (ed.construir(lote) !== false) { hechos++; this._sumar(lote); continue; } for (const q of lote.parcelas) q.motivoBloque = 1; }
        const grupo = [p]; let cur = p;
        while (!dis && cur.next && cur.next.estado === 'vacio' && !cur.next.sinAcceso && cur.next.zona === p.zona && cur.next.dens === p.dens && cur.next.bloque === p.bloque && grupo.length < (p.dens === 1 ? 1 : 2) && !cur.next.esq && !cur.esq && V3.enLinea(cur, cur.next)) { cur = cur.next; grupo.push(cur); }
        lote = V3.loteDe(grupo, V3.Manzanas, mz);
        if (lote.area < (p.dens === 1 ? 45 : 60)) { for (const q of grupo) q.motivo = 'demasiado pequeña'; continue; }
        if (ed.construir(lote) !== false) { hechos++; this._sumar(lote); }
      }
    }
    /* un edificio recién puesto ya cuenta para la demanda: así no se levantan 40 comercios de golpe antes del siguiente recuento */
    _sumar(lote) {
      const l = this.j.edificios.lotes.get(lote.id) || lote, i = l.info; if (!i) return; this.pop += i.pop || 0; this.empleos += i.emp || 0; const z = i.zona, d = (i.dens || 1) - 1, st = this.stock;
      if (i.stk) { let ss = 0; for (const e of i.stk) ss += e[2]; const k = ss > 0 ? ((i.pop || 0) + (i.emp || 0)) / ss : 0; for (const [zz, dd, v] of i.stk) if (st[zz] && dd >= 0 && dd < 3) st[zz][dd] += v * k; } else if (st[z] && d >= 0 && d < 3) st[z][d] += z === 1 ? (i.pop || 0) : (i.emp || 0);
      this._demanda();
    }
    /* ¿las parcelas de esta manzana forman un anillo cerrado, todas vacías y de la misma zona? Entonces un edificio grande puede ocupar la manzana entera */
    _anillo(p) {
      if (p.motivoBloque || p.relleno || p.dens < 2 && p.zona !== 3) return null;
      const ps = [p]; let c = p; for (let n = 0; n < 40; n++) { c = c.next; if (!c) return null; if (c === p) break; ps.push(c); if (n === 39) return null; }
      if (ps.length < 3) return null;
      for (const q of ps) if (q.estado !== 'vacio' || q.sinAcceso || q.zona !== p.zona || q.dens !== p.dens || q.bloque !== p.bloque || q.relleno) return null;
      const prob = p.zona === 3 ? 0.6 : p.dens === 3 ? 0.6 : 0.4, mz = this.j.manz; if (this._bqV !== mz.version) { this._bqV = mz.version; this._bq = new Map(); } const key = p.bloque + ':' + p.zona + ':' + p.dens; if (!this._bq.has(key)) this._bq.set(key, Math.random() < prob); if (!this._bq.get(key)) return null; /* decisión por manzana, no por parcela */
      return ps;
    }
    /* densidad máxima según la calle: la alta densidad pide avenida (4 carriles) o bulevar; la media, calle de dos carriles */
    _densOk(p) {
      if (p.dens >= 3) { const po = V3.Distr.politica(this.j, p.cx, p.cz); if (po && po.bajo) { p.motivo = 'El distrito no permite torres'; return false; } if (p.motivo === 'El distrito no permite torres') p.motivo = null; }
      if (!this._viaOk(p)) return false;
      let need = ((V3.VALOR_MIN || {})[p.zona] || [])[(p.dens || 1) - 1] || 0; if ((p.estilo | 0) === 3 && p.zona !== 3) need = Math.max(need, 0.35); /* un lote de ingresos altos pide un barrio con servicios */ if (!need) { if (p.motivo && p.motivo.startsWith('Valor del suelo')) p.motivo = null; return true; }
      const v = V3.valorSuelo ? V3.valorSuelo(p.cx, p.cz) : 0.5; if (v >= need) { if (p.motivo && p.motivo.startsWith('Valor del suelo')) p.motivo = null; return true; }
      p.motivo = 'Valor del suelo insuficiente: necesita ' + Math.round(need * 100) + ' y tiene ' + Math.round(v * 100) + ' (energía, agua y servicios cerca lo suben)'; return false;
    }
    _viaOk(p) { const C = this.j.calles; if (!(p.dens >= 3)) return true; if (p._dv === C.version) return p._do; const c = C.cercano(p.cx, p.cz, 45, (ch) => ch.cls === 'via'); const ok = !c || !c.ch.tp || (c.ch.tp.carriles >= 4 || (c.ch.tp.franjas || []).some((f) => f.t === 'tranvia')); p._dv = C.version; p._do = ok; if (!ok) p.motivo = 'La densidad alta necesita una avenida de 4 carriles'; return ok; }
    /* vida de los edificios: el valor del suelo los mejora, los deja abandonados o los demuele para reconstruir */
    /* un lote mixto cambia con el tiempo al reconstruirse: el barrio rico expulsa la industria (pasa a comercio) y la proporción se mueve hacia el uso con más demanda */
    _mutarMezcla(l) {
      const mx = l.info.mezcla, z1 = l.info.zona, d = (l.info.dens || 1) - 1, D = this.demanda; let sec = mx.z, pi = V3.REGLAS.mezcla.findIndex((m) => Math.abs(m[1] - mx.pct) < 0.01);
      if (sec === 3 && z1 !== 3 && l.vivo > 0.6) sec = 2; /* gentrificación: el taller pasa a tienda */
      const d1 = (D[z1] || [])[d] || 0, d2 = (D[sec] || [])[d] || 0; if (d2 > d1 + 0.3 && pi < 3) pi++; else if (d1 > d2 + 0.3 && pi > 0) pi--;
      return { sec, pi };
    }
    _aplicarMezcla(l, m) { const mz = this.j.manz; for (const p of l.parcelas) { const reg = ((p.reg | 0) & ~(15 << 10)) | (m.sec << 10) | (m.pi << 12); p.reg = reg; mz._pintarParcela(p, p.zona, p.dens, (p.estilo | 0) | (reg << 2), []); } }
    _evolucion() {
      const ed = this.j.edificios; if (!this._evC || (this._evN = (this._evN || 0) + 1) % 12 === 0 || this._evEd !== ed) { this._evEd = ed; this._evC = [...ed.lotes.values()].filter((l) => l.info && (l.estado === 'listo' || l.estado === 'abandonado')); } /* la lista de lotes se rehace cada ~13 s y no en cada tick (con 18.000 edificios pesaba) */ const ls = this._evC; if (!ls.length) return;
      this._mej = (this._mej || 0) + 1;
      for (let n = 0; n < 3; n++) { const l = ls[(Math.random() * ls.length) | 0]; if (!l || l.vivo == null || !ed.lotes.has(l.id) || (l.estado !== 'listo' && l.estado !== 'abandonado')) continue;
        l.chequeos = (l.chequeos || 0) + 1;
        if (l.estado === 'listo') {
          if (l.info.zona >= 2 && !l.info.especial && l.info.emp > 0 && this.pop > 100) { /* negocio con caja propia: gana si hay demanda de su tipo, pierde si no; 4 revisiones seguidas en rojo y cierra */
            const d = Math.max(-1, Math.min(1, ((this.demanda[l.info.zona] || [])[(l.info.dens || 1) - 1]) || 0)); l.gan = Math.round(l.info.emp * (60 * d + 12));
            if (l.gan < 0) { l.rojo = (l.rojo || 0) + 1; if (l.rojo >= 4) { l.estado = 'abandonado'; l.info._pop = l.info.pop; l.info._emp = l.info.emp; l.info.pop = 0; l.info.emp = 0; l.aband = 0; l.quiebra = 1; this.quiebras = (this.quiebras || 0) + 1; if (this.j.aviso && this.quiebras % 3 === 1) this.j.aviso('Un negocio cerró por falta de clientes'); } } else l.rojo = 0;
          }
          if (l.estado === 'listo' && l.vivo < 0.15 && this.pop > 100) { l.malo = (l.malo || 0) + 1; if (l.malo >= 4) { l.estado = 'abandonado'; l.info._pop = l.info.pop; l.info._emp = l.info.emp; l.info.pop = 0; l.info.emp = 0; l.aband = 0; } } else if (l.vivo >= 0.3) l.malo = 0;
          if (l.estado === 'listo' && l.vivo - (l.v0 == null ? l.vivo : l.v0) > (l.mov == null ? 0.2 : Math.max(0.12, Math.min(0.28, 0.28 - 0.2 * l.mov))) && /* con buena movilidad social el barrio mejora antes */ l.chequeos >= 6 && this._mej > 8 && (this.demanda[l.info.zona] || [])[(l.info.dens || 1) - 1] > 0.1 && !l.info.especial) { this._mej = 0; if (V3.Sentir) V3.Sentir.mejora(l); for (const p of l.parcelas) p.espera = this.fecha + 20; const mut = l.info.mezcla ? this._mutarMezcla(l) : null; ed.demoler(l); if (mut) this._aplicarMezcla(l, mut); this.mejoras = (this.mejoras || 0) + 1; }
        } else { l.aband++; if (l.quiebra && ((this.demanda[l.info.zona] || [])[(l.info.dens || 1) - 1] || 0) > 0.15) l.quiebra = 0; if (l.vivo >= 0.3 && !l.quiebra) { l.estado = 'listo'; l.info.pop = l.info._pop || 0; l.info.emp = l.info._emp || 0; l.malo = 0; } else if (l.aband >= 6) { for (const p of l.parcelas) p.espera = this.fecha + 90; ed.demoler(l); this.demolidos = (this.demolidos || 0) + 1; } }
      }
    }
    _totales() {
      let pop = 0, emp = 0; const st = { 1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0] };
      for (const l of this.j.edificios.lotes.values()) { if (l.info) { pop += l.info.pop || 0; emp += l.info.emp || 0; const z = l.info.zona, d = (l.info.dens || 1) - 1; if (l.info.stk) { let ss = 0; for (const e of l.info.stk) ss += e[2]; const k = ss > 0 ? ((l.info.pop || 0) + (l.info.emp || 0)) / ss : 0; const rc = V3.mezclaEfectos && V3.mezclaEfectos(l.info).rc; for (const [zz, dd, v] of l.info.stk) if (st[zz] && dd >= 0 && dd < 3) st[zz][dd] += v * k * (rc && zz === 2 ? 1.15 : 1); } else if (st[z] && d >= 0 && d < 3) st[z][d] += z === 1 ? (l.info.pop || 0) : (l.info.emp || 0); } }
      { const ne = (this.j.servicios && this.j.servicios.negEmp) || 0, ni = (this.j.servicios && this.j.servicios.indEmp) || 0; emp += ne + ni; st[2][0] += ne * 0.5; st[3][0] += ni * 0.5; } /* los negocios colocados dan empleo y cubren parte de la demanda comercial */
      /* ciudades importadas: el mapa es un pedazo de una región mayor; quien no encuentra trabajo aquí lo busca en los mapas vecinos (hasta un 25 % de los habitantes) */
      this.empExt = 0; if (this.j.red) { const falta = pop * 0.45 - emp; if (falta > 0) { this.empExt = Math.min(falta, pop * 0.25 * (this.j.vecinos ? this.j.vecinos.factor : 1)); emp += this.empExt; } } else { const falta = pop * 0.45 - emp, v = V3.Vecindad.res; if (falta > 0 && v) { this.empExt = Math.min(falta * 0.6, pop * 0.12, v.tot.salen); emp += this.empExt; } } /* parte de quien no halla empleo va a trabajar a la ciudad de al lado */
      this.pop = pop; this.empleos = emp; this.stock = st; this._demanda();
    }
    /* demanda por tipo de zona (1 residencial, 2 comercial, 3 industrial) y nivel (baja, media, alta): −1…1 */
    _demanda() {
      const P = this.pop, J = this.empleos, S = this.stock, cl = (v) => Math.max(-1, Math.min(1, v));
      const nivel = (pop, min) => -0.15 * Math.max(0, 1 - pop / min); /* los niveles altos piden una ciudad más grande */
      /* empleos que pide una ciudad: ~0,45 por habitante, repartidos en comercio (0,28) e industria (0,17); la vivienda pide gente con trabajo, así los tres se equilibran */
      const sv0 = this.j.servicios, fe = ((sv0 && sv0.felicidad != null ? sv0.felicidad : 50) - 50) / 250, tC = P * 0.28 + 30, tI = P * 0.17 + 30, sC = S[2][0] + S[2][1] + S[2][2], sI = S[3][0] + S[3][1] + S[3][2];
      const R = cl((J - P * 0.45) / (60 + J) + 0.3 + fe), C = cl((tC - sC) / (40 + tC) + 0.3), I = cl((tI - sI) / (30 + tI) + 0.2);
      const por = (base, tot, i) => { const tt = Math.max(1, tot[0] + tot[1] + tot[2]); return cl(base - 0.35 * (tot[i] / tt - 1 / 3)); }; /* si un nivel domina, baja su demanda y sube la de los otros */
      const T = this.impuestos, tx = (z, i) => -0.05 * (T[z][i] - 9) + V3.Ord.dem(this, z) + V3.Com.dem(z, i) + V3.Vecindad.dem(z); /* impuestos altos frenan la demanda de ese nivel; bajos la animan */
      const mv = sv0 && sv0.movilidad != null ? Math.max(-0.05, Math.min(0.2, (sv0.movilidad - 0.3) * 0.4)) : 0; /* neutra en 30 %: con escuelas, salud y empleo la gente busca vivienda de más nivel */
      this.demanda = {
        1: [por(R + 0.1 - mv * 0.5 + tx(1, 0), S[1], 0), por(R + mv + nivel(P, 300) + tx(1, 1), S[1], 1), por(R - 0.1 + mv + nivel(P, 900) + tx(1, 2), S[1], 2)],
        2: [por(C + 0.1 + tx(2, 0), S[2], 0), por(C + nivel(P, 300) + tx(2, 1), S[2], 1), por(C - 0.1 + nivel(P, 800) + tx(2, 2), S[2], 2)],
        3: [por(I + 0.15 + tx(3, 0), S[3], 0), por(I + nivel(P, 250) + tx(3, 1), S[3], 1), por(I - 0.1 + nivel(P, 700) + tx(3, 2), S[3], 2)],
      };
      const pe = V3.Conexion.penal(); if (pe > 0) for (const z of [1, 2, 3]) this.demanda[z] = this.demanda[z].map((d) => cl(d - pe)); /* la parte aislada de la ciudad no atrae a nadie */
    }
    /* texto para el jugador: por qué un tipo y nivel tiene la demanda que tiene y si hay parcelas que no pueden crecer */
    explicar(z, i) {
      const d = this.demanda[z][i], P = this.pop, NIV = { 1: [0, 300, 900], 2: [0, 300, 800], 3: [0, 250, 700] }, out = [], b = this.bloq && this.bloq[z] ? this.bloq[z][i] : null;
      if (z === 1 && d < 0.2 && this.empleos < P * 0.45 && P >= NIV[z][i]) out.push('Faltan empleos (' + V3.fmtNum(Math.round(this.empleos)) + ' para ' + V3.fmtNum(Math.round(P)) + ' habitantes): zonifica comercio e industria de baja densidad');
      if (d <= -0.15) {
        if (P < NIV[z][i]) out.push('Necesita una ciudad de ' + V3.fmtNum(NIV[z][i]) + ' habitantes (hay ' + V3.fmtNum(Math.round(P)) + ')');
        else if (z === 1) { if (this.empleos >= P * 0.45) out.push('Ya hay vivienda de sobra para los empleos que hay'); }
        else out.push(z === 2 ? 'Hay comercios de sobra para esta población' : 'Hay industria de sobra para esta población');
        if (this.impuestos[z][i] > 10) out.push('Los impuestos (' + this.impuestos[z][i] + ' %) la frenan');
      } else if (d < 0.2) out.push('Demanda baja: crece despacio');
      if (b && b[0] > 0 && b[1] >= Math.max(1, b[0] * 0.5)) out.push('🔒 ' + b[1] + ' de ' + b[0] + ' parcelas no pueden crecer: pide más valor del suelo (servicios cerca, luz y agua) o una avenida de 4 carriles');
      return out;
    }
    /* préstamos: cuota diaria = amortización (1/120 del capital) + interés sobre lo que falta */
    deudaPago() { let t = 0; for (const q of this.deudas) t += q.p / 120 + q.r * 0.0015; return t; }
    _amortizar(e) { for (const q of this.deudas) q.r -= q.p / 120 * e / 200; this.deudas = this.deudas.filter((q) => q.r > 1); }
    totalDeuda() { let t = 0; for (const q of this.deudas) t += q.r; return t; }
    pedir(n) { const tope = this.topeDeuda || 600000; if (this.totalDeuda() + n > tope) { this.j.aviso('El banco no presta más: tope de ' + V3.fmtNum(tope) + ' Ⓥ de deuda'); return false; } this.dinero += n; this.deudas.push({ p: n, r: n }); this.j.aviso('Préstamo de ' + V3.fmtMoney(n) + ' recibido'); return true; }
    pagar(i) { const q = this.deudas[i]; if (!q) return false; if (this.dinero < q.r) { this.j.aviso('No tienes Ⓥ suficiente para pagarlo entero'); return false; } this.dinero -= q.r; this.deudas.splice(i, 1); this.j.aviso('Préstamo pagado'); return true; }
    /* ingresos por día: cada nivel de cada zona paga según su riqueza y su tasa (9 % = tasa base) */
    ingreso() {
      const kC = V3.Cal.comercio(this.j), W = { 1: [0.8, 1.3, 2.0], 2: [0.7, 1.1, 1.8], 3: [0.8, 1.0, 1.3] }, S = this.stock, T = this.impuestos, oC = V3.Ord.k(this, 'com'); let t = 0; const det = [];
      for (const z of [1, 2, 3]) for (let i = 0; i < 3; i++) { const v = S[z][i] * W[z][i] * (T[z][i] / 9) * (z === 2 ? oC * kC : 1); t += v; det.push([z, i, v]); }
      const fi = this.j.servicios && this.j.servicios.factorIng != null ? this.j.servicios.factorIng : 1; this.ingresoDet = det.map((d) => [d[0], d[1], d[2] * fi]); return t * fi;
    }
    toSave() { const sv = this.j.servicios; return { dinero: this.dinero, fecha: this.fecha, impuestos: this.impuestos, presupuesto: sv && sv.presupuesto ? sv.presupuesto : undefined, tarifas: sv && sv.tarifas ? sv.tarifas : undefined, deudas: this.deudas, rojo: this.rojo ? Math.round(this.rojo) : undefined, hitos: this.hitos && this.hitos.length ? this.hitos : undefined, rg: this.regalos, desastres: this.desastres === 0 ? 0 : undefined, ord: this.ord && this.ord.length ? this.ord : undefined, ...V3.Guardado.guardar(), hist: this.hist.slice(-160) }; }
    fromSave(d) { V3.Guardado.cargar(d); this.rojo = Number.isFinite(d.rojo) ? d.rojo : 0; this.hitos = Array.isArray(d.hitos) ? d.hitos.filter((x) => typeof x === 'string') : []; if (d.rg && typeof d.rg === 'object') this.regalos = Object.fromEntries(Object.entries(d.rg).filter(([k, n]) => this.j.servicios.def(k) && n > 0).map(([k, n]) => [k, n | 0])); this.desastres = d.desastres === 0 ? 0 : 1; this.ord = Array.isArray(d.ord) ? d.ord.filter((x) => V3.Ord.X[x]) : []; this.nivelRojo = this.rojo > 1200 ? 2 : this.rojo > 400 ? 1 : 0; this.dinero = Number.isFinite(d.dinero) ? d.dinero : 150000; this.fecha = Number.isFinite(d.fecha) ? d.fecha : 0; if (d.impuestos && [1, 2, 3].every((z) => Array.isArray(d.impuestos[z]) && d.impuestos[z].length === 3)) this.impuestos = d.impuestos; if (Array.isArray(d.deudas)) this.deudas = d.deudas.filter((q) => q && q.p > 0 && q.r > 0); if (Array.isArray(d.hist)) this.hist = d.hist; if (d.tarifas && this.j.servicios) this.j.servicios.tarifas = Object.assign({ en: 100, ag: 100, ba: 100, pk: 100 }, d.tarifas); if (d.presupuesto && this.j.servicios) { this.j.servicios.presupuesto = Object.assign({ se: 1, ed: 1, sa: 1, pa: 1, ba: 1, cl: 1, tr: 1 }, d.presupuesto); } }
  }
  V3.Sim = Sim;
})();
