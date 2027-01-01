/* Vallesol v3 — dibujo de la red de vías: calzada, aceras, cruces, cebras, señales, farolas, autopistas, puntos de borde y árboles. Son métodos de V3.Calles. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, TIPOS = V3.TIPOS_VIA, { LIFT, SP } = V3.VIA, { WL } = V3.CFG;
  class Parte {
    /* malecón: ¿hay escalera a la arena entre estas dos muestras? Devuelve el número de peldaños (0 = no). Una cada ~48 m, solo donde se llega a tierra seca */
    _escalera(ch, q0, q1) {
      if (((Math.round(q0.s / SP)) % 16) !== 6 || q0.bridge || q1.bridge || q1.s - q0.s < SP * 0.6 || q0.s < (ch.cutA || 0) + 3 || q1.s > ch.len - (ch.cutB || 0) - 3) return 0;
      const y0 = Math.min(q0.y, q1.y) + 0.24, x = (q0.x + q1.x) / 2, z = (q0.z + q1.z) / 2;
      for (let k = 1; k <= 30; k++) { const o = ch.hw + k * 0.34, h = this.mundo.heightAt(x - q0.tz * o, z + q0.tx * o); if (y0 - k * 0.17 <= h + 0.05) return h > WL + 0.1 ? k : 0; }
      return 0;
    }
    /* puntos recortados exactamente en el borde de cada cruce (las franjas llegan hasta el asfalto del cruce sin huecos): llena ch.cp, cpMar, cpMed y cpLej una sola vez por recálculo. Quien lea ch.cp debe llamarla antes */
    _recortar(ch) {
      if (!ch._corte) return; const [cutA, cutB] = ch._corte; ch._corte = null;
      for (const mar of [...(ch.med[0] || ch.med[1] ? [2, 3] : []), ...(ch.pasaA || ch.pasaB ? [1] : []), 0]) { /* mar: el paseo y el muro siguen de largo frente a la calle que llega */
        const p = ch.pts, sig = (e) => (mar === 1 ? ch.pasa[e] : mar === 2 ? ch.med[e] : mar === 3 ? Math.abs(ch.med[e]) === 1 : 0), lo = sig(0) ? 0 : cutA, hi = ch.len - (sig(1) ? 0 : cutB), cp = []; /* mar = 2: isleta central; 3: carriles del lado sin calles */
        const lerp = (u, v, t) => { const o = Object.assign({}, u); o.x = u.x + (v.x - u.x) * t; o.z = u.z + (v.z - u.z) * t; o.y = u.y + (v.y - u.y) * t; let tx = u.tx + (v.tx - u.tx) * t, tz = u.tz + (v.tz - u.tz) * t; const l = Math.hypot(tx, tz) || 1; o.tx = tx / l; o.tz = tz / l; o.s = u.s + (v.s - u.s) * t; return o; };
        if (hi <= lo + 0.05) { ch.cp = []; continue; }
        for (let i = 0; i < p.length - 1; i++) {
          const s0 = p[i].s, s1 = p[i + 1].s; if (s1 <= lo + 1e-6 || s0 >= hi - 1e-6) continue;
          if (!cp.length) cp.push(s0 < lo ? lerp(p[i], p[i + 1], (lo - s0) / (s1 - s0)) : p[i]);
          cp.push(s1 > hi ? lerp(p[i], p[i + 1], (hi - s0) / (s1 - s0)) : p[i + 1]);
        }
        { const ref = []; for (let i = 0; i < cp.length; i++) { ref.push(cp[i]); if (i < cp.length - 1) { const A = cp[i], B = cp[i + 1]; if ((A.s < lo + 16 || B.s > hi - 16) && B.s - A.s > 1.2) { const k = Math.ceil((B.s - A.s) / 1.2); for (let j = 1; j < k; j++) ref.push(lerp(A, B, j / k)); } } } ch.cp = ref; if (mar) ch[['', 'cpMar', 'cpMed', 'cpLej'][mar]] = ref; }
      }
    }
    /* ---------- malla ---------- */
    _malla() {
      const mbVia = new V3.MBVia(), mbLuz = new V3.MBVia(); let mb = mbVia; const asf = V3.col('asfalto'), amar = V3.col('lineaAmarilla'), bla = V3.col('lineaBlanca'), pasto = V3.col('pasto'), conc = V3.col('concreto'), grava = V3.col('grava'), met = V3.col('metal'), oscuro = V3.tint('asfalto', -0.35), mad = V3.col('tierraOscura');
      const P3 = (p, off, lift, h) => [p.x - p.tz * off, (h != null ? h : p.y) + lift, p.z + p.tx * off];
      /* cinta entre dos desplazamientos laterales; dash = [on, off] */
      /* transición de aceras: cerca de un cruce, lo que queda fuera de la calzada se estrecha hasta el ancho de acera de la calle vecina */
      const tapK = (ch, s) => { const t = ch.tap; if (!t) return 1; let k = 1; if (t[0]) k = Math.min(k, V3.smoothstep(0, t[0].L, s)); if (t[1]) k = Math.min(k, V3.smoothstep(0, t[1].L, ch.len - s)); return k; };
      const tapO = (ch, o, s) => { /* desplazamiento lateral por las franjas que se estrechan */
        const t = ch.tap; if (!t) return o; const fr = ch.tp.franjas, sd = o >= 0 ? 1 : -1; let sh = 0;
        const cen = (f) => (f.t === 'mediana' || f.t === 'tranvia') && f.o1 < 0 && f.o2 > 0, L = fr.map((f, i) => ({ f, i })).filter((q) => cen(q.f) || Math.sign(q.f.c) === sd).sort((a, b) => (cen(a.f) ? 0 : 1) - (cen(b.f) ? 0 : 1) || Math.abs(a.f.c) - Math.abs(b.f.c));
        for (const { f, i } of L) { const ce = cen(f), a1 = ce ? 0 : Math.min(Math.abs(f.o1), Math.abs(f.o2)), a2 = ce ? (sd > 0 ? f.o2 : -f.o1) : Math.max(Math.abs(f.o1), Math.abs(f.o2)), w = a2 - a1; let k = 1; for (const e of [0, 1]) if (t[e] && t[e].mark[i]) k = Math.min(k, V3.smoothstep(0, t[e].L, e ? ch.len - s : s)); if (k >= 1) continue; const ao = Math.abs(o); if (ao >= a2 - 1e-6) sh += w * (1 - k); else if (ao > a1) { return sd * (a1 - sh + (ao - a1) * k); } else break; }
        let ao = Math.abs(o) - sh;
        for (let e = 0; e < 2; e++) { const te = t[e]; if (!te || !te.al[sd]) continue; const [bm, bt] = te.al[sd], k = V3.smoothstep(0, te.L, e ? ch.len - s : s); if (k >= 1) continue; let q = ao, x0 = 0, y0 = 0; for (let i = 0; i < bm.length; i++) { if (ao <= bm[i]) { q = y0 + (ao - x0) * (bt[i] - y0) / Math.max(1e-6, bm[i] - x0); break; } x0 = bm[i]; y0 = bt[i]; if (i === bm.length - 1) q = ao + (bt[i] - bm[i]); } ao = ao + 0.5 * (1 - k) * (q - ao); }
        return sd * ao;
      };
      this._tapO = tapO;
      this._tapCierra = (ch, ix, s) => { const t = ch.tap; if (!t) return false; for (const e of [0, 1]) if (t[e] && t[e].mark[ix] && V3.smoothstep(0, t[e].L, e ? ch.len - s : s) < 0.98) return true; return false; }; /* ¿la franja ix ya se está cerrando en s? (no se plantan árboles ahí) */
      const czS = (ch, sd) => (ch.tp.cz ? ch.tp.cz[sd > 0 ? 1 : 0] : ch.hw); /* medio ancho de calzada del lado sd del eje */
      const mo = (ch, o, s) => {
        if (ch.tap) o = tapO(ch, o, s);
        const kt = ch.kT; if (!kt) return o; const hc = czS(ch, o), ao = Math.abs(o); if (ao <= hc + 0.01) return o;
        const sd = o > 0 ? 1 : 0; let k = 1;
        if (ch.cutA) k = Math.min(k, kt[0][sd] + (1 - kt[0][sd]) * V3.smoothstep(0, 10, s - ch.cutA));
        if (ch.cutB) k = Math.min(k, kt[1][sd] + (1 - kt[1][sd]) * V3.smoothstep(0, 10, ch.len - ch.cutB - s));
        return Math.sign(o) * (hc + (ao - hc) * k);
      };
      const strip = (ch, o1, o2, lift, col, dash, full, marg, skip) => {
        const p = full ? ch.pts : (ch.cp || ch.pts), km = !!(ch.kT || ch.tap);
        for (let i = 0; i < p.length - 1; i++) {
          if (dash) { const ph = p[i].s % (dash[0] + dash[1]); if (ph > dash[0]) continue; }
          if (ch.hue && Math.min(Math.abs(o1), Math.abs(o2)) > czS(ch, o1) - 0.05 && V3.Cruces.hueco(ch, o1, (p[i].s + p[i + 1].s) / 2)) continue; /* boca de un canal de giro */
          if (skip && skip((p[i].s + p[i + 1].s) / 2)) continue;
          if (marg && ((ch.cutA && p[i].s < ch.cutA + marg) || (ch.cutB && p[i + 1].s > ch.len - ch.cutB - marg))) continue;
          const a = P3(p[i], km ? mo(ch, o1, p[i].s) : o1, lift), b = P3(p[i], km ? mo(ch, o2, p[i].s) : o2, lift), c = P3(p[i + 1], km ? mo(ch, o2, p[i + 1].s) : o2, lift), d = P3(p[i + 1], km ? mo(ch, o1, p[i + 1].s) : o1, lift);
          mb.quad(a, b, c, d, col, 1, 1);
        }
      };
      const cutOf = (nid, ch) => { if (ch.cls !== 'via') return 0; const n = this.nodes.get(nid); if (n.segs.size < 3) return 0; let m = 0; for (const q of n.segs) { const t = TIPOS[this.segs.get(q).tipo]; if (t.cls === 'via') m = Math.max(m, t.hwCalz || t.hw); } return m + 1.2; };
      /* ancho automático del cruce: el retranqueo de cada brazo depende del ángulo con sus vecinos y de los anchos de ambas calles */
      const armsDe = new Map();
      for (const ch of this.chains) { if (ch.cls !== 'via' || ch.pts.length < 2) continue; for (const end of [0, 1]) { const nid = end ? ch.nb : ch.na; const q = end ? ch.pts[ch.pts.length - 1] : ch.pts[0], dx = end ? -q.tx : q.tx, dz = end ? -q.tz : q.tz; if (!armsDe.has(nid)) armsDe.set(nid, []); armsDe.get(nid).push({ ch, end, a: Math.atan2(dz, dx), hw: ch.tp.hwCalz || ch.hw, hi: czS(ch, end ? -1 : 1), hd: czS(ch, end ? 1 : -1) }); } }
      const autoDe = new Map(); for (const ch of this.chains) if (ch.cls === 'auto') for (const end of [0, 1]) { const q = end ? ch.pts[ch.pts.length - 1] : ch.pts[0]; autoDe.set(end ? ch.nb : ch.na, { hw: ch.hw, tx: q.tx, tz: q.tz }); }
      /* la autopista que termina y sigue de frente como carretera: no es un enlace lateral, la calzada se estrecha poco a poco */
      const finAuto = new Map(); for (const [nid, a] of autoDe) { const n = this.nodes.get(nid); if (n.segs.size !== 2) continue; const o = [...n.segs].map((q) => this.segs.get(q)).find((s) => TIPOS[s.tipo].cls === 'via'); if (!o) continue; const m = this.nodes.get(o.a === nid ? o.b : o.a), l = Math.hypot(m.x - n.x, m.z - n.z) || 1; if (Math.abs((m.x - n.x) * a.tx + (m.z - n.z) * a.tz) / l > 0.8) finAuto.set(nid, a); } for (const nid of finAuto.keys()) autoDe.delete(nid);
      /* jerarquía calle–callejón: donde un callejón sale a una calle no hay cruce, sino una entrada de vehículos. La calle sigue entera (acera, bordillo, rayas) y el callejón muere en la orilla de la acera, que baja para dejar pasar */
      const entr = (this.entradas = new Map()); for (const ch of this.chains) ch.entL = null;
      for (const [nid, arms] of armsDe) {
        const n = this.nodes.get(nid); if (arms.length < 3 || n.sem || autoDe.has(nid) || n.segs.size !== arms.length || (this.isletas && this.isletas.has(nid))) continue; const cal = arms.filter((m) => V3.esCallejon(m.ch)), pr = arms.filter((m) => !V3.esCallejon(m.ch));
        if (!cal.length || pr.length !== 2 || pr[0].ch === pr[1].ch || Math.cos(pr[0].a - pr[1].a) > -0.7 || pr.some((m) => m.ch.rot || m.ch.corto || !(m.ch.tp.carriles > 0) || m.ch.tp.rampa || m.ch.tp.malecon || (m.ch.med && m.ch.med[m.end]) || Math.abs(m.ch.nivel | 0) !== 0)) continue;
        entr.set(nid, { pr, cal }); for (const m of pr) { const q = m.end ? m.ch.pts[m.ch.pts.length - 1] : m.ch.pts[0], L = m.ch.entL || (m.ch.entL = [null, null]); L[m.end] = cal.map((c) => { const o = -q.tz * Math.cos(c.a) + q.tx * Math.sin(c.a), sn = Math.max(0.4, Math.abs(o)); return { sd: o > 0 ? 1 : -1, w: c.ch.hw / sn + 0.4, s0: Math.cos(c.a - m.a) * (m.ch.hw - 1.1) / sn }; /* s0: un callejón en ángulo cruza la acera corrido del nodo */ }); }
      }
      /* cuánto baja la acera del lado c a la altura s (0 a 1), y si está a menos de r metros de una boca */
      const boca = (ch, c, s) => { if (!ch.entL) return 0; let k = 0; for (const e of [0, 1]) for (const b of ch.entL[e] || []) if (b.sd === Math.sign(c)) k = Math.max(k, V3.smoothstep(b.w + 1.5, b.w, Math.abs((e ? ch.len - s : s) - b.s0))); return k; };
      const junto = (ch, c, s, r) => !!ch.entL && [0, 1].some((e) => (ch.entL[e] || []).some((b) => (!c || b.sd === Math.sign(c)) && Math.abs((e ? ch.len - s : s) - b.s0) < b.w + r));
      const enlaceDe = (nid, ch, end) => { const a = ch.cls === 'via' && autoDe.get(nid); if (!a) return 0; const q = end ? ch.pts[ch.pts.length - 1] : ch.pts[0], sn = Math.max(0.35, Math.abs(q.tx * a.tz - q.tz * a.tx)); return (a.hw + ch.hw * Math.sqrt(1 - sn * sn)) / sn + 1; };
      const cutAng = (nid, ch, end) => {
        const E = entr.get(nid); if (E) { if (!V3.esCallejon(ch)) return 0; const me = E.cal.find((m) => m.ch === ch && m.end === end), p = E.pr[0], sn = Math.max(0.4, Math.abs(Math.sin(me.a - p.a))); return Math.min((Math.max(E.pr[0].ch.hw, E.pr[1].ch.hw) + ch.hw * Math.sqrt(1 - sn * sn)) / sn, ch.len * 0.45); }
        const enl = enlaceDe(nid, ch, end); if (enl) return Math.min(enl, ch.len * 0.8);
        const base = cutOf(nid, ch); if (!base) return 0; const arms = armsDe.get(nid); if (!arms || arms.length < 3) return base;
        const me = arms.find((m) => m.ch === ch && m.end === end); if (!me) return base;
        const ord = arms.slice().sort((p, q) => p.a - q.a), i = ord.indexOf(me), K = ord.length, mar = arms.some((m) => m.ch.pasa && m.ch.pasa[m.end]); let c = mar ? 5 : me.hw + 1.2;
        for (const [j, hj, hm] of [[ord[(i + 1) % K], ord[(i + 1) % K].hd, me.hi], [ord[(i + K - 1) % K], ord[(i + K - 1) % K].hi, me.hd]]) { if (j === me) continue; let th = Math.abs(j.a - me.a); if (th > Math.PI) th = 2 * Math.PI - th; if (th > Math.PI - 0.25) continue; th = Math.max(th, 0.35); const need = (hj + hm * Math.cos(th)) / Math.sin(th); c = Math.max(c, need + (mar ? 4.5 : 1.2)); }
        return Math.min(c, 26);
      };
      const extremo2 = new Map(); for (const ch of this.chains) for (const id of [ch.na, ch.nb]) (extremo2.get(id) || extremo2.set(id, []).get(id)).push(ch);
      /* el malecón sigue de largo cuando una calle le llega por tierra: ni el paseo ni el muro se cortan */
      const inglete = [], sigue = (nid, ch, end) => {
        if (!ch.tp || !ch.tp.malecon) return false; const arms = armsDe.get(nid); if (!arms || arms.length < 3) return false; const me = arms.find((m) => m.ch === ch && m.end === end), otro = arms.filter((m) => m !== me && m.ch.tp.malecon); if (!me || otro.length !== 1) return false;
        if (Math.cos(me.a - otro[0].a) > -0.85) return false; const q = end ? ch.pts[ch.pts.length - 1] : ch.pts[0];
        if (!arms.every((m) => m === me || m === otro[0] || Math.cos(m.a) * -q.tz + Math.sin(m.a) * q.tx < 0)) return false;
        const ux = Math.cos(me.a) - Math.cos(otro[0].a), uz = Math.sin(me.a) - Math.sin(otro[0].a), l = Math.hypot(ux, uz) || 1, g = end ? -1 : 1; inglete.push([q, ux / l * g, uz / l * g]); /* los dos tramos comparten la misma sección en el quiebre */
        return true;
      };
      const quiebre = (nid, ch, end) => { const arms = armsDe.get(nid) || [], me = arms.find((m) => m.ch === ch && m.end === end), o = arms.find((m) => m !== me && m.ch.med[m.end] && Math.cos(m.a - me.a) < -0.8); if (!me || !o) return; const ux = Math.cos(me.a) - Math.cos(o.a), uz = Math.sin(me.a) - Math.sin(o.a), l = Math.hypot(ux, uz) || 1, g = end ? -1 : 1; inglete.push([end ? ch.pts[ch.pts.length - 1] : ch.pts[0], ux / l * g, uz / l * g]); };
      for (const ch of this.chains) { ch.pasaA = sigue(ch.na, ch, 0); ch.pasaB = sigue(ch.nb, ch, 1); ch.pasa = [ch.pasaA, ch.pasaB]; ch.kT = null; for (const e of [0, 1]) if (ch.med[e] && !ch.pasa[e]) quiebre(e ? ch.nb : ch.na, ch, e); }
      for (const ch of this.chains) { ch.cutA = cutAng(ch.na, ch, 0); ch.cutB = cutAng(ch.nb, ch, 1); }
      for (const [nid, E] of entr) { const [a, b] = E.pr, ux = Math.cos(a.a) - Math.cos(b.a), uz = Math.sin(a.a) - Math.sin(b.a), l = Math.hypot(ux, uz) || 1; for (const [m, sg] of [[a, 1], [b, -1]]) { const g = sg * (m.end ? -1 : 1); inglete.push([m.end ? m.ch.pts[m.ch.pts.length - 1] : m.ch.pts[0], ux / l * g, uz / l * g]); } armsDe.delete(nid); } /* los dos tramos de la calle comparten sección; para lo demás ya no es un cruce */
      for (const [q, tx, tz] of inglete) { q.tx = tx; q.tz = tz; }
      for (const [, arms] of armsDe) {
        if (arms.length < 3) continue; const ord = arms.slice().sort((p, q) => p.a - q.a), K = ord.length, awI = (m) => Math.max(0, m.ch.hw - m.hi), awD = (m) => Math.max(0, m.ch.hw - m.hd); /* acera a cada lado del brazo */
        ord.forEach((me, i) => {
          const ai = awI(me), ad = awD(me); if (Math.max(ai, ad) < 0.3) return; const ccw = ord[(i + 1) % K], cw = ord[(i + K - 1) % K], ch = me.ch; if (!ch.kT) ch.kT = [[1, 1], [1, 1]];
          const ki = ai < 0.3 ? 1 : V3.clamp(Math.min(ai, awD(ccw)) / ai, 0.12, 1), kd = ad < 0.3 ? 1 : V3.clamp(Math.min(ad, awI(cw)) / ad, 0.12, 1); ch.kT[me.end][1] = me.end ? kd : ki; ch.kT[me.end][0] = me.end ? ki : kd;
        });
      }
      for (const ch of this.chains) if (ch.corto) ch.kT = null; /* tramo sobre el túnel: aceras rectas de lado a lado */
      /* transición entre perfiles distintos en un nodo de paso (sin cruce): el parqueo y la ciclovía que la calle vecina no tiene se estrechan poco a poco, y lo que queda
         fuera (acera, árboles) se desplaza con ellos, en vez de cortarse en seco. ch.tap = [A, B]; cada una {L, sd: {franja: true}} o null */
      const CENTRAL = (f) => (f.t === 'mediana' || f.t === 'tranvia') && f.o1 < 0 && f.o2 > 0, CALZ = ['carril', 'estac', 'ciclo'];
      const ladoCentral = (f, sd) => (sd > 0 ? f.o2 : -f.o1); /* cuánto ocupa una franja central a cada lado del eje */
      /* qué franjas de «c» sobran frente a la vecina «o» y deben cerrarse hacia el nodo: parqueo, ciclovía, árboles, carriles de más (el interior), mediana o tranvía */
      const sobran = (c, o, flip) => {
        const mark = {}; let carr = false; const fr = c.tp.franjas, de = (x, t, sd) => x.tp.franjas.filter((f) => f.t === t && !CENTRAL(f) && Math.sign(f.c) === sd);
        for (const sd of [1, -1]) {
          const sdo = flip ? -sd : sd;
          for (const t of ['estac', 'ciclo', 'arbol', 'carril']) {
            const mias = de(c, t, sd), suyas = de(o, t, sdo); let n = mias.length - suyas.length; if (n <= 0) continue;
            if (t === 'carril' && !suyas.length) continue; /* una calle que se vuelve peatonal o de otra clase no pierde sus carriles de golpe */
            const ord = mias.slice().sort((p, q) => Math.abs(q.c) - Math.abs(p.c)); /* el carril que aparece o desaparece es el de afuera: el bordillo se abre hacia un lado poco a poco */
            if (t === 'carril') { for (let i = 0; i < n; i++) { mark[fr.indexOf(ord[i])] = true; carr = true; } } else for (const f of mias) mark[fr.indexOf(f)] = true;
          }
        }
        if (!o.tp.franjas.some(CENTRAL)) fr.forEach((f, i) => { if (CENTRAL(f)) { mark[i] = true; carr = true; } });
        return { mark, carr };
      };
      /* bordes (de dentro afuera) de lo que queda a un lado tras cerrar las franjas marcadas, ya sin el hueco que dejan */
      const bordes = (c, mark, sd) => {
        const fr = c.tp.franjas; let x = 0; fr.forEach((f, i) => { if (CENTRAL(f) && !mark[i]) x = Math.max(x, ladoCentral(f, sd)); });
        return fr.map((f, i) => ({ f, i })).filter((q) => !CENTRAL(q.f) && Math.sign(q.f.c) === sd && !mark[q.i]).sort((p, q) => Math.abs(p.f.c) - Math.abs(q.f.c)).map((q) => ({ t: q.f.t, e: (x += Math.abs(q.f.o2 - q.f.o1)) }));
      };
      for (const ch of this.chains) {
        ch.tap = null; if (ch.cls !== 'via' || ch.tipo === 'rail') continue;
        for (const end of [0, 1]) {
          const nid = end ? ch.nb : ch.na, nd = this.nodes.get(nid); if (!nd || (nd.segs.size !== 2 && !(entr.has(nid) && !V3.esCallejon(ch)))) continue;
          const oc = (extremo2.get(nid) || []).find((o) => o !== ch && o.cls === 'via' && !(entr.has(nid) && V3.esCallejon(o))); if (!oc || oc.tp === ch.tp || !oc.tp.franjas || !ch.tp.franjas) continue;
          const flip = end === 0 ? oc.na === nid : oc.nb === nid, { mark, carr } = sobran(ch, oc, flip), mo2 = sobran(oc, ch, flip).mark, al = {};
          let any = Object.keys(mark).length > 0;
          /* alineación de anchos: tras cerrar lo que sobra en ambas, los límites se mueven de los míos a los de la vecina; si las franjas no coinciden, al menos el borde de la calzada */
          for (const sd of [1, -1]) {
            const sdo = flip ? -sd : sd, bm = bordes(ch, mark, sd), bt = bordes(oc, mo2, sdo);
            if (bm.length && bm.length === bt.length && bm.every((q, i) => q.t === bt[i].t)) { if (bm.some((q, i) => Math.abs(q.e - bt[i].e) > 0.01)) { al[sd] = [bm.map((q) => q.e), bt.map((q) => q.e)]; any = true; } continue; }
            const ul = (l) => { let r = null; for (const q of l) if (CALZ.includes(q.t)) r = q.e; return r; }, ult = (l) => (l.length ? l[l.length - 1].e : null), em = ul(bm) != null && ul(bt) != null ? ul(bm) : ult(bm), eo = ul(bm) != null && ul(bt) != null ? ul(bt) : ult(bt); /* sin calzada en alguna (paseo): se igualan los bordes exteriores */
            if (em != null && eo != null && Math.abs(em - eo) > 0.01) { al[sd] = [[em], [eo]]; any = true; }
          }
          if (any) { (ch.tap || (ch.tap = [null, null]))[end] = { L: Math.min(carr ? 28 + 15 * Object.keys(mark).length : 24, 80, ch.len * 0.48), mark, al }; }
        }
      }
      /* los puntos recortados en el borde de cada cruce (ch.cp) se calculan solo para las vías que se van a pintar: aquí se guardan los cortes de este momento, porque más abajo cambian en las entradas de callejón */
      for (const ch of this.chains) ch._corte = [ch.cutA, ch.cutB];
      /* bahía de giro a la izquierda (AASHTO/NACTO): en la llegada a un cruce con semáforo, el carril sale de la mediana y queda una isleta delgada contra el sentido contrario.
         ch.bahia[e] = { L (fila), T (entrada en diagonal), c (eje del carril), w }; medidas desde el borde del cruce */
      for (const ch of this.chains) {
        ch.bahia = null; if (ch.cls !== 'via' || ch.rot || ch.corto || !ch.tp.franjas || ch.tp.unico || ch.pts.length < 3) continue; const fm = ch.tp.franjas.find((f) => f.t === 'mediana' && f.o1 < 0 && f.o2 > 0); if (!fm || fm.w < 2.6 || ch.tp.carriles < 4 || Math.abs(fm.c) > 0.05) continue;
        const util = ch.len - ch.cutA - ch.cutB, sirve = [0, 1].map((e) => {
          const nid = e ? ch.nb : ch.na, arms = armsDe.get(nid) || [], me = arms.find((m) => m.ch === ch && m.end === e); if (arms.length < 3 || !me || ch.med[e] || (ch.tap && ch.tap[e]) || autoDe.has(nid) || (this.isletas && this.isletas.has(nid)) || arms.some((m) => m.ch.rot || m.ch.tipo === 'rampa')) return false;
          if (ch.pts.some((q) => (q.bridge || q.tunel) && (e ? ch.len - q.s : q.s) < 40)) return false; return arms.some((m) => { if (m === me || !m.ch.tp.carriles) return false; const s = Math.sin(m.a - me.a), c = Math.cos(m.a - me.a); return s * V3.mano > 0.3 && c > -0.75; }); /* hay calle del lado del giro largo */
        }); if (!sirve[0] && !sirve[1]) continue;
        const tot = Math.min(56, util * (sirve[0] && sirve[1] ? 0.44 : 0.8)); if (tot < 26) continue; const T0 = Math.min(20, tot * 0.4); ch.bahia = sirve.map((v, e) => (v ? { T: T0, L: tot - T0, c: 0.2 * (e ? 1 : -1) * V3.mano, w: fm.w - 0.4 } : null));
      }
      const D = this.cambio, toca = (x, z) => D.cel.has(Math.floor(x / 32) * 8192 + Math.floor(z / 32)), sucias = D.tes, porT = new Map();
      const deT = (k) => porT.get(k) || (porT.set(k, { ch: [], n: [], r: [] }), porT.get(k)), extremo = new Map();
      for (const ch of this.chains) { deT(ch._tk).ch.push(ch); if (!D.todo && !sucias.has(ch._tk) && ch.pts.some((q) => toca(q.x, q.z))) sucias.add(ch._tk); for (const id of [ch.na, ch.nb]) (extremo.get(id) || extremo.set(id, []).get(id)).push(ch); }
      for (const n of this.nodes.values()) { const k = this._tesela(n.x, n.z); deT(k).n.push(n); if (toca(n.x, n.z)) sucias.add(k); }
      this.rotondas = this.rotondas.filter((r) => { let c = 0; for (const n of this.nodes.values()) if (Math.abs(Math.hypot(n.x - r.x, n.z - r.z) - r.r) < 1.5) c++; return c >= 5; }); /* se descartan las isletas cuyo anillo ya no existe */
      for (const r of this.rotondas) { const k = this._tesela(r.x, r.z); deT(k).r.push(r); for (let a = 0; a < 8; a++) if (toca(r.x + Math.cos(a * 0.785) * r.r, r.z + Math.sin(a * 0.785) * r.r)) sucias.add(k); }
      const nada = [], cruceN = [...this.nodes.values()].filter((n) => (armsDe.get(n.id) || nada).length >= 3);
      let malla = null; const enCasilla = (k) => { if (!malla) { malla = new Map(); for (const o of this.chains) for (const r of o.pts) { const c = Math.floor(r.x / 32) * 8192 + Math.floor(r.z / 32); (malla.get(c) || malla.set(c, []).get(c)).push([r, o]); } } return malla.get(k); }; /* puntos de vía por casillas de 32 m: se arma la primera vez que un cuadro pintado lo pide */
      const pintar = (chT, noT, roT) => {
      const upT = (i0, i1, i2) => { const p = mb.p, ax = p[i1 * 3] - p[i0 * 3], az = p[i1 * 3 + 2] - p[i0 * 3 + 2], bx = p[i2 * 3] - p[i0 * 3], bz = p[i2 * 3 + 2] - p[i0 * 3 + 2]; if (ax * bz - az * bx <= 0) mb.i.push(i0, i1, i2); else mb.i.push(i0, i2, i1); };
      mb = mbVia.reset(); const sems = []; /* pintar() se usa cuadro por cuadro: hoja() copia la malla antes del siguiente */
      for (const ch of chT) {
        const hw = ch.hw, lf = LIFT[ch.tipo] || 0.1, p = ch.pts; let pc = ch.cp || p;
        if (ch.tipo === 'rail') {
          /* doble vía: dos lechos de balasto independientes (a ±2,6 m del eje), cada uno con sus durmientes y sus dos rieles */
          strip(ch, -hw, hw, lf, grava);
          for (const sg of [-2.6, 2.6]) {
            strip(ch, sg - 1.9, sg + 1.9, lf + 0.02, new T.Color(V3.PAL.c_6b665e));
            for (let i = 0; i < p.length - 1; i += 1) for (let k = 0; k < 4; k++) { const A = p[i], B = p[i + 1], f = k / 4, q = { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f, z: A.z + (B.z - A.z) * f, tx: A.tx, tz: A.tz }, q2 = { ...q, x: q.x + q.tx * 0.27, z: q.z + q.tz * 0.27 }, y = lf + 0.05; /* un durmiente cada 75 cm */ mb.quad(P3(q, sg - 1.35, y), P3(q, sg + 1.35, y), P3(q2, sg + 1.35, y), P3(q2, sg - 1.35, y), mad, 1, 1); }
            strip(ch, sg - 0.86, sg - 0.58, lf + 0.13, new T.Color(V3.PAL.c_c9ced3)); strip(ch, sg + 0.58, sg + 0.86, lf + 0.13, new T.Color(V3.PAL.c_c9ced3));
          }
          { /* catenaria: un poste a cada lado cada ~45 m, con brazo y dos cables a 5,6 m (se ve la línea eléctrica del tren) */
            const mt = V3.tint('metal', 0.1), q4 = (a, b, c, d) => { mb.quad(a, b, c, d, mt, 1, 1); mb.quad(a, d, c, b, mt, 1, 1); }, cj = (x, z, y0, y1, w) => { const A = [x - w, z - w], B = [x + w, z - w], C = [x + w, z + w], D = [x - w, z + w], F = [A, B, C, D]; for (let k = 0; k < 4; k++) { const u = F[k], v = F[(k + 1) % 4]; q4([u[0], y0, u[1]], [v[0], y0, v[1]], [v[0], y1, v[1]], [u[0], y1, u[1]]); } };
            let nx = 20, prev = null; for (let i = 0; i < p.length; i++) { const q = p[i]; if (q.s < nx || q.bridge || q.tunel || q.s < ch.cutA + 4 || q.s > ch.len - ch.cutB - 4) continue; nx = q.s + 45; const sd = Math.floor(q.s / 45) % 2 ? 1 : -1, o = sd * (hw - 0.5), x = q.x - q.tz * o, z = q.z + q.tx * o, y0 = q.y + lf;
              cj(x, z, y0, y0 + 7.4, 0.13); const ax = q.x - q.tz * 2.6 * sd * -1, az = q.z + q.tx * 2.6 * sd * -1; q4([x, y0 + 7.1, z], [q.x, y0 + 6.0, q.z], [q.x + q.tx * 0.1, y0 + 6.0, q.z + q.tz * 0.1], [x + q.tx * 0.1, y0 + 7.1, z + q.tz * 0.1]);
              if (prev) for (const g of [-2.6, 2.6]) { const a = [prev.x - prev.tz * g, prev.y + 5.7, prev.z + prev.tx * g], b = [q.x - q.tz * g, q.y + lf + 5.7, q.z + q.tx * g]; q4(a, b, [b[0], b[1] + 0.05, b[2]], [a[0], a[1] + 0.05, a[2]]); }
              prev = { x: q.x, y: q.y + lf, z: q.z, tx: q.tx, tz: q.tz }; } }
        } else {
          if (ch.pasos) mb = V3.Pasos.filtro(mbVia, ch); /* el tramo sobre la vía del tren lo dibuja pasos.js */
          if (ch.tipo === 'autopista') {
            strip(ch, -hw, hw, lf, asf);
            strip(ch, -1.3, 1.3, lf + 0.35, conc); /* carriles de 3,6 m: línea de borde exterior a ±9,9, hombro interior de 1,2 m (línea a ±2,7) y raya discontinua a ±6,3 */
            for (const sd of [-1, 1]) { strip(ch, sd * 9.9 - 0.125, sd * 9.9 + 0.125, lf + 0.04, bla); strip(ch, sd * 2.7 - 0.125, sd * 2.7 + 0.125, lf + 0.04, bla); strip(ch, sd * 6.3 - 0.1, sd * 6.3 + 0.1, lf + 0.04, bla, [6, 8]); }
            strip(ch, -1.5, -1.3, lf + 0.04, amar); strip(ch, 1.3, 1.5, lf + 0.04, amar);
            this._autopistaExtras(ch, { mb, P3, strip, lf, hw, conc, SP, bla });
          } else {
            const fr = ch.tp.franjas, cross = (o1, o2, s0, th, c, y) => { if (s0 < ch.cutA || s0 > ch.len - ch.cutB) return; const i = Math.min(p.length - 2, Math.max(0, Math.round(s0 / SP))), q = p[i], q2 = { ...q, x: q.x + q.tx * th, z: q.z + q.tz * th }; mb.quad(P3(q, o1, y), P3(q, o2, y), P3(q2, o2, y), P3(q2, o1, y), c, 1, 1); };
            for (let k = 0; k < fr.length; k++) {
              const f = fr[k], o1 = f.o1, o2 = f.o2, prev = fr[k - 1], next = fr[k + 1];
              const mar = (ch.pasaA || ch.pasaB) && f.c > 0 && (f.t === 'muro' || f.t === 'paseo' || f.t === 'arbol'), gu = mar && [ch.cp, ch.cutA, ch.cutB]; if (mar) { pc = ch.cp = ch.cpMar; if (ch.pasaA) ch.cutA = 0; if (ch.pasaB) ch.cutB = 0; }
              if (f.t === 'mediana' && ch.cpMed && (ch.med[0] || ch.med[1])) { /* isleta que sigue de largo por el cruce; solo se corta a ras de suelo en los pasos de cebra */
                const cc = f.c, Tm = 13, P = ch.cpMed, L = ch.len, corte = [0, 1].map((e) => { const c = e ? ch.cutB : ch.cutA; return ch.med[e] && c + 0.9 <= 15 ? [c + 0.5, c + 3.9] : null; }), kk = (s, e) => { const d = e ? L - s : s, c = e ? ch.cutB : ch.cutA; return ch.med[e] || !c ? 1 : V3.smoothstep(3, Tm, d - c); };
                const en = (s) => { let i = 0; while (i < P.length - 2 && P[i + 1].s < s) i++; const A = P[i], B = P[i + 1], t = V3.clamp((s - A.s) / Math.max(1e-6, B.s - A.s), 0, 1), q = { ...A }; for (const c of ['x', 'y', 'z', 'tx', 'tz', 's']) q[c] = A[c] + (B[c] - A[c]) * t; return q; };
                const S = P.map((q) => q.s); for (const e of [0, 1]) if (corte[e]) for (const c of corte[e]) { const s = e ? L - c : c; if (s > P[0].s && s < P[P.length - 1].s) S.push(s); } S.sort((a, b) => a - b); const past = V3.col('pasto'), bor = V3.col('bordillo'), con = V3.col('acera');
                strip(ch, o1, o2, lf, asf);
                for (let i = 0; i < S.length - 1; i++) {
                  if (S[i + 1] - S[i] < 1e-3) continue; const m = (S[i] + S[i + 1]) / 2, z = [0, 1].some((e) => { const d = e ? L - m : m; return corte[e] && d > corte[e][0] && d < corte[e][1]; }); if (z) continue;
                  const q0 = en(S[i]), q1 = en(S[i + 1]), k0 = Math.min(kk(S[i], 0), kk(S[i], 1)), k1 = Math.min(kk(S[i + 1], 0), kk(S[i + 1], 1)); if (k0 <= 0 && k1 <= 0) continue;
                  const A1 = cc + (o1 - cc) * k0, A2 = cc + (o2 - cc) * k0, B1 = cc + (o1 - cc) * k1, B2 = cc + (o2 - cc) * k1, y = lf + 0.17, r = 0.22 * Math.min(k0, k1);
                  mb.quad(P3(q0, A1, y), P3(q0, A2, y), P3(q1, B2, y), P3(q1, B1, y), con, 1, 1); mb.quad(P3(q0, A1 + r, y + 0.02), P3(q0, A2 - r, y + 0.02), P3(q1, B2 - r, y + 0.02), P3(q1, B1 + r, y + 0.02), past, 1, 1);
                  mb.quad(P3(q0, A2, lf), P3(q1, B2, lf), P3(q1, B2, y), P3(q0, A2, y), bor, 1, 1); mb.quad(P3(q1, B1, lf), P3(q0, A1, lf), P3(q0, A1, y), P3(q1, B1, y), bor, 1, 1);
                }
                for (const e of [0, 1]) if (corte[e]) for (const [c, sg] of [[corte[e][0], 1], [corte[e][1], -1]]) { const s = e ? L - c : c; if (s <= P[0].s || s >= P[P.length - 1].s) continue; const q = en(s), a = P3(q, o1, lf), b = P3(q, o2, lf), a2 = P3(q, o1, lf + 0.17), b2 = P3(q, o2, lf + 0.17); if ((e ? -sg : sg) > 0) mb.quad(a, b, b2, a2, bor, 1, 1); else mb.quad(b, a, a2, b2, bor, 1, 1); }
              }
              else if (f.t === 'carril' || f.t === 'hombro') { strip(ch, o1, o2, lf, asf, null, true); if (f.t === 'carril' && !V3.Perfil.ligero && o2 - o1 > 2.4) { const a = o2 - o1, huella = V3.tint('asfalto', -0.07); /* biblia visual: huellas de rodadura más oscuras, a un tercio del ancho del carril */ strip(ch, o1 + a * 0.22, o1 + a * 0.22 + 0.5, lf + 0.008, huella); strip(ch, o2 - a * 0.22 - 0.5, o2 - a * 0.22, lf + 0.008, huella); } }
              else if (f.t === 'estac') {
                const M = 7; /* sin parqueo a menos de 7 m de un cruce: la acera se ensancha (extensión de esquina) */
                const lb = ch.entL && ((s) => junto(ch, f.c, s, 4)); if (lb) strip(ch, o1, o2, lf, asf, null, false, 0, (s) => !lb(s)); /* nadie se estaciona frente a la boca de un callejón */
                strip(ch, o1, o2, lf, V3.tint('asfalto', 0.07), null, false, M, lb); strip(ch, f.c < 0 ? o2 - 0.12 : o1, f.c < 0 ? o2 : o1 + 0.12, lf + 0.03, bla, null, false, M, lb);
                if (f.ang) { /* en ángulo (60°): rayas inclinadas; se entra de frente desde el carril de ese lado */ const enp = (s) => { let i = 0; while (i < pc.length - 2 && pc[i + 1].s < s) i++; const A = pc[i], B = pc[i + 1], t = V3.clamp((s - A.s) / Math.max(1e-6, B.s - A.s), 0, 1), q = { ...A }; for (const c of ['x', 'y', 'z', 'tx', 'tz', 's']) q[c] = A[c] + (B[c] - A[c]) * t; return q; }, v = V3.sentidoEn(ch.tp, f.c), g = (o2 - o1) * 0.55, a0 = f.c < 0 ? o1 : o2, b0 = f.c < 0 ? o2 : o1; for (let s0 = 3; s0 < ch.len - 4; s0 += 3) { const s1 = s0 + v * g; if ((ch.cutA && Math.min(s0, s1) < ch.cutA + M) || (ch.cutB && Math.max(s0, s1) > ch.len - ch.cutB - M) || (lb && lb(s0)) || s1 < 1 || s1 > ch.len - 1) continue; const qa = enp(s1), qb = enp(s0), qa2 = enp(s1 + 0.14), qb2 = enp(s0 + 0.14), y0 = lf + 0.03, A = [P3(qa, a0, y0), P3(qb, b0, y0), P3(qb2, b0, y0), P3(qa2, a0, y0)]; if (f.c < 0) mb.quad(A[0], A[1], A[2], A[3], bla, 1, 1); else mb.quad(A[3], A[2], A[1], A[0], bla, 1, 1); } }
                else for (let s0 = 3; s0 < ch.len; s0 += 6) if ((!ch.cutA || s0 > ch.cutA + M) && (!ch.cutB || s0 < ch.len - ch.cutB - M) && !(lb && lb(s0))) cross(o1 + 0.1, o2 - 0.1, s0, 0.14, bla, lf + 0.03);
                if (ch.cutA || ch.cutB) { const ei = f.c < 0 ? o2 : o1, ac = V3.col('acera'), bo = V3.col('bordillo');
                  for (let i = 0; i < pc.length - 1; i++) {
                    const q0 = pc[i], q1 = pc[i + 1]; if (!((ch.cutA && q0.s < ch.cutA + M) || (ch.cutB && q1.s > ch.len - ch.cutB - M))) continue;
                    mb.quad(P3(q0, o1, lf + 0.18), P3(q0, o2, lf + 0.18), P3(q1, o2, lf + 0.18), P3(q1, o1, lf + 0.18), ac, 1, 1);
                    mb.quad(P3(q0, ei, lf), P3(q1, ei, lf), P3(q1, ei, lf + 0.18), P3(q0, ei, lf + 0.18), bo, 1, 1);
                  } } }
              else if (f.t === 'ciclo') { strip(ch, o1, o2, lf, V3.col('ciclovia')); strip(ch, o1 + 0.05, o1 + 0.15, lf + 0.03, bla); strip(ch, o2 - 0.15, o2 - 0.05, lf + 0.03, bla); }
              else if (ch.entL && (f.t === 'acera' || f.t === 'arbol') && ch.entL.some((l) => l && l.some((b) => b.sd === Math.sign(f.c)))) { /* acera corrida que baja en la boca del callejón: losa de concreto con juntas */
                const h0 = f.t === 'acera' ? 0.18 : 0.15, los = V3.tint('concreto', 0.04), nor = f.t === 'acera' ? V3.col('acera') : V3.col('pasto');
                for (let i = 0; i < pc.length - 1; i++) { const q0 = pc[i], q1 = pc[i + 1], k0 = boca(ch, f.c, q0.s), k1 = boca(ch, f.c, q1.s), y0 = lf + h0 - (h0 - 0.03) * k0, y1 = lf + h0 - (h0 - 0.03) * k1, en = k0 > 0.5 || k1 > 0.5, a0 = mo(ch, o1, q0.s), b0 = mo(ch, o2, q0.s), a1 = mo(ch, o1, q1.s), b1 = mo(ch, o2, q1.s);
                  mb.quad(P3(q0, a0, y0), P3(q0, b0, y0), P3(q1, b1, y1), P3(q1, a1, y1), en ? los : nor, 1, 1); }
              }
              else if (f.t === 'acera') { strip(ch, o1, o2, lf + 0.18, V3.col('acera')); strip(ch, o1, o1 + 0.01, lf + 0.18, V3.col('bordillo')); if (V3.urb().tactil && f.w >= 1.7) { const m = (o1 + o2) / 2; strip(ch, m - 0.16, m + 0.16, lf + 0.2, new T.Color(V3.urb().tactil)); } for (const o of [o1, o2]) { const a = P3(p[0], o, lf); } }
              else if (f.t === 'paseo') { /* adoquinado: bordes de granito, bandas claras, juntas y canal central en pasajes */
                const y = lf + 0.14, fino = f.w < 6 && !ch.tp.malecon, ba = 0.5, jun = V3.tint('adoquin', -0.26), cla = V3.tint('adoquin', 0.07), gr = V3.tint('piedra', 0.05), a = o1 + ba, b = o2 - ba;
                strip(ch, o1, o2, y, V3.col('adoquin')); strip(ch, o1, a, y + 0.02, gr); strip(ch, b, o2, y + 0.02, gr);
                const W = b - a, n = Math.max(1, Math.round(W / (fino ? 0.6 : 1.1))), bw = W / n, paso = fino ? 0.6 : 1.1;
                for (let k = 0; k < n; k += 2) strip(ch, a + k * bw, a + (k + 1) * bw, y + 0.02, cla);
                for (let k = 0; k <= n; k++) strip(ch, a + k * bw - 0.02, a + k * bw + 0.02, y + 0.03, jun);
                for (let s0 = 1; s0 < ch.len; s0 += paso) cross(a, b, s0, 0.04, jun, y + 0.03);
                if (ch.tipo === 'pasaje') { const cc = (o1 + o2) / 2; strip(ch, cc - 0.2, cc + 0.2, y + 0.015, V3.tint('adoquin', -0.4)); strip(ch, cc - 0.04, cc + 0.04, y + 0.03, V3.tint('metal', -0.1)); }
              }
              else if (f.t === 'muro') { /* malecón: contención hasta el fondo, pretil con remate y escaleras a la arena */
                const cm = V3.tint('piedra', -0.06), cr = V3.tint('concreto', 0.25), dk = lf + 0.14, top = dk + 0.85, ado = V3.col('adoquin'), pie = V3.tint('piedra', -0.2);
                const caras = (q, y0, y1) => mb.quad(P3(q, o1, y0), P3(q, o2, y0), P3(q, o2, y1), P3(q, o1, y1), cm, 1, 1);
                strip(ch, o1, o2, dk, ado);
                for (let i = 0; i < pc.length - 1; i++) {
                  const q0 = pc[i], q1 = pc[i + 1], b0 = Math.min(q0.y, WL) - 1.5 - q0.y, b1 = Math.min(q1.y, WL) - 1.5 - q1.y; /* P3 suma la altura de la vía */
                  if (!q0.bridge && !q1.bridge) mb.quad(P3(q0, o2, b0), P3(q1, o2, b1), P3(q1, o2, dk), P3(q0, o2, dk), pie, 1, 1);
                  if (this._escalera(ch, q0, q1)) { /* hueco en el pretil y peldaños hasta el suelo */
                    caras(q0, dk, top); caras(q1, dk, top);
                    const n = this._escalera(ch, q0, q1), hu = 0.34, ct = 0.17;
                    for (let k = 1; k <= n; k++) { const a = o2 + (k - 1) * hu, b = a + hu, y = dk - k * ct, c = V3.tint('concreto', k % 2 ? 0.2 : 0.08), h = y - 1.6;
                      mb.quad(P3(q0, a, y), P3(q0, b, y), P3(q1, b, y), P3(q1, a, y), c, 1, 1); mb.quad(P3(q0, b, k < n ? y - ct : h), P3(q1, b, k < n ? y - ct : h), P3(q1, b, y), P3(q0, b, y), cm, 1, 1);
                      mb.quad(P3(q0, a, h), P3(q0, b, h), P3(q0, b, y), P3(q0, a, y), cm, 1, 1); mb.quad(P3(q1, b, h), P3(q1, a, h), P3(q1, a, y), P3(q1, b, y), cm, 1, 1); }
                    continue;
                  }
                  mb.quad(P3(q0, o2, dk), P3(q1, o2, dk), P3(q1, o2, top), P3(q0, o2, top), cm, 1, 1); mb.quad(P3(q1, o1, dk), P3(q0, o1, dk), P3(q0, o1, top), P3(q1, o1, top), cm, 1, 1);
                  mb.quad(P3(q0, o1 - 0.08, top), P3(q0, o2 + 0.08, top), P3(q1, o2 + 0.08, top), P3(q1, o1 - 0.08, top), cr, 1, 1);
                  for (const o of [o1 - 0.08, o2 + 0.08]) mb.quad(P3(q0, o, top - 0.14), P3(q1, o, top - 0.14), P3(q1, o, top), P3(q0, o, top), cr, 1, 1);
                }
                if (pc.length > 1) { if (!ch.pasaA) caras(pc[0], dk, top); if (!ch.pasaB) caras(pc[pc.length - 1], dk, top); }
              }
              else if (f.t === 'mediana' && (ch.cutA || ch.cutB)) { /* mediana que remata en punta antes del cruce; el hueco que deja se rellena de asfalto */
                const cc = f.c, Tm = 13, g = 3, dd = (s) => Math.min(ch.cutA ? s - ch.cutA : 1e9, ch.cutB ? ch.len - ch.cutB - s : 1e9);
                /* entrada de rotonda: la mediana llega hasta el paso de peatones (sigue como isleta partidora hasta el anillo) */
                const rE = [0, 1].map((e) => !!armsDe.get(e ? ch.nb : ch.na) && armsDe.get(e ? ch.nb : ch.na).some((m) => m.ch.rot)), kk = (s) => (ch.corto ? 0 : Math.min(ch.cutA ? V3.smoothstep(rE[0] ? -1 : g, rE[0] ? 0 : Tm, s - ch.cutA) : 1, ch.cutB ? V3.smoothstep(rE[1] ? -1 : g, rE[1] ? 0 : Tm, ch.len - ch.cutB - s) : 1));
                /* con bahía de giro: bordes de la isleta en s (el lado de la llegada se mete hasta dejar 0,4 m) */
                const bh = ch.bahia, W2 = f.w / 2, borde = (s) => { let a = -W2, b = W2, k = 1; for (const e of [0, 1]) { const B = bh[e], d = e ? ch.len - ch.cutB - s : s - ch.cutA; if (!B) { if (e ? ch.cutB : ch.cutA) k = Math.min(k, V3.smoothstep(g, Tm, d)); continue; } if (d < 5.2) { k = 0; continue; } const m = (f.w - 0.4) * (1 - V3.smoothstep(B.L, B.L + B.T, d)); if ((e ? 1 : -1) * V3.mano > 0) b -= m; else a += m; } return k <= 0 ? null : [cc + a * k, cc + b * k]; };
                if (bh) {
                  strip(ch, o1, o2, lf, asf); const con = V3.col('acera'), y = lf + 0.15;
                  for (let i = 0; i < pc.length - 1; i++) {
                    const q0 = pc[i], q1 = pc[i + 1], A = borde(q0.s), B = borde(q1.s); if (!A && !B) continue; const a = A || [(B[0] + B[1]) / 2, (B[0] + B[1]) / 2], b = B || [(A[0] + A[1]) / 2, (A[0] + A[1]) / 2], fino = Math.min(a[1] - a[0], b[1] - b[0]) < 1.1;
                    mb.quad(P3(q0, a[0], y), P3(q0, a[1], y), P3(q1, b[1], y), P3(q1, b[0], y), fino ? con : V3.col('pasto'), 1, 1); mb.quad(P3(q0, a[1], lf), P3(q1, b[1], lf), P3(q1, b[1], y), P3(q0, a[1], y), V3.col('bordillo'), 1, 1); mb.quad(P3(q1, b[0], lf), P3(q0, a[0], lf), P3(q0, a[0], y), P3(q1, b[0], y), V3.col('bordillo'), 1, 1);
                  }
                  for (const e of [0, 1]) if (bh[e]) { /* raya continua entre la fila y el carril de al lado, discontinua en la entrada, y flechas */
                    const B = bh[e], sg = e ? 1 : -1, S0 = (d) => (e ? ch.len - ch.cutB - d : ch.cutA + d), ol = sg * W2 * V3.mano; strip(ch, ol - 0.07, ol + 0.07, lf + 0.035, bla, null, false, 0, (s) => { const d = e ? ch.len - ch.cutB - s : s - ch.cutA; return d < 5.2 || d > B.L; }); strip(ch, ol - 0.07, ol + 0.07, lf + 0.035, bla, [1.2, 1.8], false, 0, (s) => { const d = e ? ch.len - ch.cutB - s : s - ch.cutA; return d <= B.L || d > B.L + B.T; });
                    for (const d of B.L > 24 ? [9.5, B.L - 5] : [Math.min(9.5, B.L - 3)]) { const s = S0(d), q = p[V3.clamp(Math.round(s / ch.len * (p.length - 1)), 0, p.length - 1)], X = q.x - q.tz * B.c, Z = q.z + q.tx * B.c, ux = q.tx * sg, uz = q.tz * sg, y2 = q.y + lf + 0.04, R = (u, r0) => { const r = r0 * V3.mano; return [X + ux * u - uz * r, y2, Z + uz * u + ux * r]; }, cara = (...P) => { const v = P.map((w) => mb.vert(w[0], w[1], w[2], 0, 1, 0, 0, 0, bla)); for (let k = 2; k < v.length; k++) upT(v[0], v[k - 1], v[k]); };
                      cara(R(-1.7, 0.32), R(-1.7, 0.56), R(0.7, 0.56), R(0.7, 0.32)); cara(R(0.46, 0.32), R(0.7, 0.32), R(0.7, -0.2), R(0.46, -0.2)); cara(R(0.05, -0.2), R(1.11, -0.2), R(0.58, -0.95)); }
                  }
                } else for (let i = 0; i < pc.length - 1; i++) {
                  const q0 = pc[i], q1 = pc[i + 1], k0 = kk(q0.s), k1 = kk(q1.s);
                  if (dd(q0.s) < Tm + 1 || dd(q1.s) < Tm + 1) mb.quad(P3(q0, o1, lf), P3(q0, o2, lf), P3(q1, o2, lf), P3(q1, o1, lf), asf, 1, 1);
                  if (k0 <= 0 && k1 <= 0) continue;
                  const A1 = cc + (o1 - cc) * k0, A2 = cc + (o2 - cc) * k0, B1 = cc + (o1 - cc) * k1, B2 = cc + (o2 - cc) * k1;
                  mb.quad(P3(q0, A1, lf + 0.15), P3(q0, A2, lf + 0.15), P3(q1, B2, lf + 0.15), P3(q1, B1, lf + 0.15), V3.col('pasto'), 1, 1);
                  mb.quad(P3(q0, A2, lf), P3(q1, B2, lf), P3(q1, B2, lf + 0.15), P3(q0, A2, lf + 0.15), V3.col('bordillo'), 1, 1);
                  mb.quad(P3(q1, B1, lf), P3(q0, A1, lf), P3(q0, A1, lf + 0.15), P3(q1, B1, lf + 0.15), V3.col('bordillo'), 1, 1);
                }
              }
              else if (f.t === 'arbol' && (ch.pasaA || ch.pasaB)) { /* frente a la calle que llega, el césped se vuelve paso de adoquín */
                for (let i = 0; i < pc.length - 1; i++) { const m = (pc[i].s + pc[i + 1].s) / 2, paso = (ch.pasaA && m < gu[1] + 4.2) || (ch.pasaB && ch.len - m < gu[2] + 4.2); mb.quad(P3(pc[i], o1, lf + 0.145), P3(pc[i], o2, lf + 0.145), P3(pc[i + 1], o2, lf + 0.145), P3(pc[i + 1], o1, lf + 0.145), paso ? V3.col('adoquin') : V3.col('pasto'), 1, 1); }
              }
              else if (f.t === 'mediana' && ch.tap && ch.tap.some((t, e) => t && t.mark[ch.tp.franjas.indexOf(f)])) {
                /* mediana que se abre o se cierra en un cambio de ancho: primero una isleta pintada con rayas amarillas (como en la vida real) y, cuando ya tiene todo su ancho, la mediana elevada con césped y bordillo */
                const ixm = ch.tp.franjas.indexOf(f), kM = (s) => { let k = 1; for (const e of [0, 1]) { const t = ch.tap[e]; if (t && t.mark[ixm]) k = Math.min(k, V3.smoothstep(0, t.L, e ? ch.len - s : s)); } return k; }, pas = V3.col('pasto'), bor = V3.col('bordillo');
                for (let i = 0; i < pc.length - 1; i++) {
                  const q0 = pc[i], q1 = pc[i + 1], k0 = kM(q0.s), k1 = kM(q1.s), a0 = mo(ch, o1, q0.s), b0 = mo(ch, o2, q0.s), a1 = mo(ch, o1, q1.s), b1 = mo(ch, o2, q1.s);
                  if (Math.min(k0, k1) >= 0.98) {
                    mb.quad(P3(q0, a0, lf + 0.15), P3(q0, b0, lf + 0.15), P3(q1, b1, lf + 0.15), P3(q1, a1, lf + 0.15), pas, 1, 1);
                    mb.quad(P3(q0, b0, lf), P3(q1, b1, lf), P3(q1, b1, lf + 0.15), P3(q0, b0, lf + 0.15), bor, 1, 1); mb.quad(P3(q1, a1, lf), P3(q0, a0, lf), P3(q0, a0, lf + 0.15), P3(q1, a1, lf + 0.15), bor, 1, 1); continue;
                  }
                  if (Math.max(k0, k1) <= 0.02) continue;
                  mb.quad(P3(q0, a0, lf + 0.012), P3(q0, b0, lf + 0.012), P3(q1, b1, lf + 0.012), P3(q1, a1, lf + 0.012), asf, 1, 1);
                  const wd = Math.min(b0 - a0, b1 - a1); if (wd < 0.45) continue;
                  mb.quad(P3(q0, a0, lf + 0.03), P3(q0, a0 + 0.14, lf + 0.03), P3(q1, a1 + 0.14, lf + 0.03), P3(q1, a1, lf + 0.03), amar, 1, 1); mb.quad(P3(q0, b0 - 0.14, lf + 0.03), P3(q0, b0, lf + 0.03), P3(q1, b1, lf + 0.03), P3(q1, b1 - 0.14, lf + 0.03), amar, 1, 1);
                  if (wd > 0.9) { const m0 = (a0 + b0) / 2; mb.quad(P3(q0, a0, lf + 0.03), P3(q0, a0 + 0.3, lf + 0.03), P3(q1, (a1 + b1) / 2 + 0.15, lf + 0.03), P3(q1, (a1 + b1) / 2 - 0.15, lf + 0.03), amar, 1, 1); mb.quad(P3(q0, b0 - 0.3, lf + 0.03), P3(q0, b0, lf + 0.03), P3(q1, (a1 + b1) / 2 + 0.15, lf + 0.03), P3(q1, (a1 + b1) / 2 - 0.15, lf + 0.03), amar, 1, 1); void m0; }
                }
              }
              else if (f.t === 'arbol' || f.t === 'mediana') { strip(ch, o1, o2, lf + 0.15, V3.col('pasto')); }
              else if (f.t === 'tranvia') { strip(ch, o1, o2, lf + 0.02, V3.tint('concreto', -0.2)); for (const o of [-2.4, -1.0, 1.0, 2.4]) strip(ch, f.c + o - 0.08, f.c + o + 0.08, lf + 0.06, met); }
              /* bordillos verticales donde la franja sube */
              const alt = (t) => (t === 'acera' ? 0.18 : t === 'paseo' ? 0.14 : t === 'arbol' || t === 'mediana' ? 0.15 : 0);
              const sinB = f.t === 'mediana' && (ch.cutA || ch.cutB || ch.med[0] || ch.med[1] || (ch.tap && ch.tap.some((t) => t && t.mark[ch.tp.franjas.indexOf(f)]))), P3m = (q, o, y) => P3(q, mo(ch, o, q.s), y);
              const sube = (q) => { const h = alt(f.t), k = ch.entL ? boca(ch, f.c, q.s) : 0; return lf + h - (h - 0.03) * k; };
              if (!sinB && alt(f.t) && (!prev || alt(prev.t) < alt(f.t))) for (let i = 0; i < pc.length - 1; i++) { if (ch.hue && V3.Cruces.hueco(ch, f.c, (pc[i].s + pc[i + 1].s) / 2)) continue; if (!prev && V3.Cruces.ancha(this, ch, f.c, pc[i].s + 0.01)) continue; const a = P3m(pc[i], o2, lf), b = P3m(pc[i + 1], o2, lf), a2 = P3m(pc[i], o2, sube(pc[i])), b2 = P3m(pc[i + 1], o2, sube(pc[i + 1])); mb.quad(a, b, b2, a2, V3.col('bordillo'), 1, 1); }
              if (!sinB && alt(f.t) && (!next || alt(next.t) < alt(f.t))) for (let i = 0; i < pc.length - 1; i++) { if (ch.hue && V3.Cruces.hueco(ch, f.c, (pc[i].s + pc[i + 1].s) / 2)) continue; if (!next && V3.Cruces.ancha(this, ch, f.c, pc[i].s + 0.01)) continue; const a = P3m(pc[i], o1, lf), b = P3m(pc[i + 1], o1, lf), a2 = P3m(pc[i], o1, sube(pc[i])), b2 = P3m(pc[i + 1], o1, sube(pc[i + 1])); mb.quad(b, a, a2, b2, V3.col('bordillo'), 1, 1); }
              /* líneas entre carriles */
              if (f.t === 'carril' && next && next.t === 'carril') { if (next.dir === f.dir || ch.rot) { const lej = (ch.med[0] || ch.med[1]) && [0, 1].some((e) => ch.med[e] === Math.sign(o1)), g0 = ch.cp; /* del lado sin calles las rayas no se cortan */ if (lej) ch.cp = [0, 1].every((e) => ch.med[e] === Math.sign(o1) || Math.abs(ch.med[e]) !== 1) ? ch.cpLej : g0; strip(ch, o1 - 0.07, o1 + 0.07, lf + (lej ? 0.045 : 0.03), bla, [3, 5], false, 0, (sm) => ch.tap && (this._tapCierra(ch, ch.tp.franjas.indexOf(f), sm) || this._tapCierra(ch, ch.tp.franjas.indexOf(next), sm))); ch.cp = g0; /* las rayas del carril nuevo empiezan cuando ya tiene su ancho completo */ } else if (V3.urb().eje === 'raya' && ch.tp.carriles < 4) strip(ch, o1 - 0.07, o1 + 0.07, lf + 0.03, amar, [3, 4], false, 3.5); else { strip(ch, o1 - 0.2, o1 - 0.08, lf + 0.03, amar, null, false, 3.5); strip(ch, o1 + 0.08, o1 + 0.2, lf + 0.03, amar, null, false, 3.5); } }
              if (mar) { [ch.cp, ch.cutA, ch.cutB] = gu; pc = ch.cp; }
            }
            if (ch.tipo === 'rampa') { strip(ch, -2.35, -2.2, lf + 0.03, bla); strip(ch, 2.2, 2.35, lf + 0.03, bla); }
            if (ch.tipo === 'callejon') { /* asfalto viejo: remiendos, juntas de losa, canal central y borde de concreto contra las paredes */
              const gas = V3.tint('asfalto', 0.08), osc = V3.tint('asfalto', -0.2), rem = V3.tint('asfalto', 0.2), con = V3.tint('concreto', -0.08), y = lf + 0.012;
              strip(ch, -hw, hw, y, gas); strip(ch, -hw, -hw + 0.45, y + 0.012, con); strip(ch, hw - 0.45, hw, y + 0.012, con);
              strip(ch, -1.9, -0.9, y + 0.014, V3.tint('asfalto', 0.02), [2.2, 11.3]); strip(ch, 0.6, 1.7, y + 0.014, V3.tint('asfalto', 0.15), [1.6, 13.3]);
              strip(ch, -0.26, 0.26, y + 0.05, osc); strip(ch, -0.32, -0.26, y + 0.06, con); strip(ch, 0.26, 0.32, y + 0.06, con);
              for (let s0 = 2.5; s0 < ch.len; s0 += 5) cross(-hw + 0.45, hw - 0.45, s0, 0.05, osc, y + 0.03);
            }
            if (!fr.some((f) => f.t === 'carril')) { /* peatonal: nada más */ }
          }
          mb = mbVia;
        }
        /* puentes: tablero, pilares y la estructura del estilo elegido (puentes.js) */
        if (p.some((q) => q.bridge)) V3.Puentes.dibujar(ch, { mb, P3, lf, hw, mundo: this.mundo, conc, oscuro, SP });
      }
      /* muros de contención donde la vía corta una ladera o va sobre un terraplén alto, y bocas de túnel */
      { const wall = (A, B, ya, yb, ha, hb, col) => { mb.quad([A[0], ya, A[2]], [B[0], yb, B[2]], [B[0], yb + hb, B[2]], [A[0], ya + ha, A[2]], col, 1, 1); };
        for (const ch of chT) {
          if (ch.cls === 'rail') continue;
          const p = ch.pts, hw = ch.hw, ow = hw + 5.8, lf0 = LIFT[ch.tipo] || 0.1, H = (x, z) => this.mundo.heightAt(x, z);
          const cerca = (q, sd) => { const px = q.x - q.tz * sd * (hw + 8), pz = q.z + q.tx * sd * (hw + 8), cx = Math.floor(px / 32), cz = Math.floor(pz / 32); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = enCasilla((cx + a) * 8192 + cz + b); if (l) for (const [r, o] of l) if (o !== ch && Math.hypot(r.x - px, r.z - pz) < o.hw + 9) return true; } return false; };
          const nearBr = p.map((q, i) => { for (let j = Math.max(0, i - 16); j <= Math.min(p.length - 1, i + 16); j++) if (p[j].bridge) return true; return false; });
          const dl = p.map((q, qi) => [-1, 1].map((sd) => { if (V3.Pasos.en(ch, q.s, 14) || q.fijo || (ch.tp.malecon && sd > 0) || q.bridge || nearBr[qi] || q.tunel || q.s < (ch.cutA || 0) + 3 || ch.len - q.s < (ch.cutB || 0) + 3 ) return 0; const d = H(q.x - q.tz * sd * (hw + 15), q.z + q.tx * sd * (hw + 15)) - q.y; if ((d <= 1.6 && d >= -1.8) || cerca(q, sd)) return 0; return d > 1.6 ? Math.min(d * 0.9, 5) : d < -1.8 ? Math.max(d * 0.9, -5) : 0; }));
          for (let i = 1; i < p.length - 1; i++) for (let k = 0; k < 2; k++) if (dl[i][k] && !dl[i - 1][k] && !dl[i + 1][k]) dl[i][k] = 0;
          for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 2; k++) {
            const sd = k ? 1 : -1, a = dl[i][k], b = dl[i + 1][k]; if (!a || !b || Math.sign(a) !== Math.sign(b)) continue;
            const A = P3(p[i], sd * ow, 0), B = P3(p[i + 1], sd * ow, 0), ya = p[i].y + lf0 - 0.1, yb = p[i + 1].y + lf0 - 0.1;
            if (a > 0) wall(A, B, ya, yb, a, b, conc); else wall(A, B, ya + a, yb + b, -a, -b, conc);
            const A2 = P3(p[i], sd * (ow - 0.5), 0), B2 = P3(p[i + 1], sd * (ow - 0.5), 0), top = (a > 0 ? 0 : 0);
            mb.quad([A[0], (a > 0 ? ya + a : ya), A[2]], [B[0], (b > 0 ? yb + b : yb), B[2]], [B2[0], (b > 0 ? yb + b : yb), B2[2]], [A2[0], (a > 0 ? ya + a : ya), A2[2]], V3.tint('concreto', 0.12), 1, 1);
          }
          for (let i = 0; i < p.length - 1; i++) {
            if (!!p[i].tunel === !!p[i + 1].tunel) continue;
            const q = p[i].tunel ? p[i] : p[i + 1], dir = p[i].tunel ? 1 : -1, y = q.y + lf0, w = hw + 0.4, X = q.x + q.tx * dir * 0.6, Z = q.z + q.tz * dir * 0.6, tx = q.tx, tz = q.tz;
            const L = [X + q.tz * w, y, Z - q.tx * w], R = [X - q.tz * w, y, Z + q.tx * w], up = (v, h) => [v[0], v[1] + h, v[2]];
            const oscuro2 = V3.tint('asfalto', -0.5), h2 = q.sup != null ? Math.max(3, q.sup - y + 0.1) : 7.4, h1 = Math.min(4.8, h2 - 0.6);
            mb.quad(L, R, up(R, h1), up(L, h1), oscuro2, 1, 1);
            const Lw = [X + q.tz * (w + 1.2), y - 0.1, Z - q.tx * (w + 1.2)], Rw = [X - q.tz * (w + 1.2), y - 0.1, Z + q.tx * (w + 1.2)];
            if (q.sup == null) mb.quad(Lw, Rw, up(Rw, h2), up(Lw, h2), conc, 1, 1);
            mb.quad(L, Lw, up(Lw, h2), up(L, h2), conc, 1, 1); mb.quad(Rw, R, up(R, h2), up(Rw, h2), conc, 1, 1);
            mb.quad(up(L, h1), up(R, h1), up(Rw, h2), up(Lw, h2), conc, 1, 1);
          }
        }
      }
      /* triángulo siempre mirando hacia arriba: un cruce no convexo no deja caras invertidas (manchas oscuras) */
      const upTri = (i0, i1, i2) => { const p = mb.p, ax = p[i1 * 3] - p[i0 * 3], az = p[i1 * 3 + 2] - p[i0 * 3 + 2], bx = p[i2 * 3] - p[i0 * 3], bz = p[i2 * 3 + 2] - p[i0 * 3 + 2]; if (ax * bz - az * bx <= 0) mb.i.push(i0, i1, i2); else mb.i.push(i0, i2, i1); };
      /* cruces: discos de asfalto en nodos de vía y pasos de cebra */
      for (const n of noT) {
        const ss = [...n.segs].map((q) => this.segs.get(q)); if (!ss.length || TIPOS[ss[0].tipo].cls === 'rail') continue;
        const via = ss.filter((s) => TIPOS[s.tipo].cls === 'via'); if (!via.length) continue;
        if (autoDe.has(n.id)) { /* enlace: la boca de la calle se abre en abanico sobre el arcén, con línea de ceda el paso; la autopista sigue de largo */
          const a = autoDe.get(n.id);
          for (const ch of extremo.get(n.id) || nada) {
            if (ch.cls !== 'via') continue; const end = ch.nb === n.id ? 1 : 0, P0 = ch.cp && ch.cp.length ? ch.cp : ch.pts, q = end ? P0[P0.length - 1] : P0[0], dx = end ? -q.tx : q.tx, dz = end ? -q.tz : q.tz, sd = dx * -a.tz + dz * a.tx >= 0 ? 1 : -1, w = ch.tp.hwCalz || ch.hw;
            const nx = -a.tz * sd, nz = a.tx * sd, y = this.mundo.heightAt(n.x, n.z) + 0.155, hE = a.hw - 0.95, pie = (lat) => { const px = q.x - dz * lat, pz = q.z + dx * lat, al = (px - n.x) * a.tx + (pz - n.z) * a.tz; return [px, q.y + 0.13, pz, al]; };
            let L = pie(-w), R = pie(w); if (L[3] > R[3]) [L, R] = [R, L]; const borde = (al, d) => [n.x + a.tx * al + nx * d, y, n.z + a.tz * al + nz * d];
            const izq = [], der = [], ab = 15; for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t, c = (E, sg) => { const F = borde(E[3] + sg * ab, hE), C = borde(E[3] + sg * 1.5, a.hw + 1.5); return [u * u * E[0] + 2 * u * t * C[0] + t * t * F[0], E[1] + (y - E[1]) * Math.min(1, t * 1.6), u * u * E[2] + 2 * u * t * C[2] + t * t * F[2]]; }; izq.push(c(L, -1)); der.push(c(R, 1)); }
            const vv = (p, c) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, c);
            for (let k = 0; k < 6; k++) { const v = [izq[k], der[k], der[k + 1], izq[k + 1]].map((p) => vv(p, asf)); upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); }
            for (let o = -w + 0.5; o < w - 0.5; o += 1.4) { const f = (l, d) => { const p = pie(l); return [p[0] - dx * d, p[1] + 0.03, p[2] - dz * d]; }, v = [f(o, 0.2), f(o + 0.8, 0.2), f(o + 0.8, 0.75), f(o, 0.75)].map((p) => vv(p, bla)); upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); } /* ceda el paso */
            for (let o = L[3] - ab; o < R[3] + ab; o += 5) { const v = [borde(o, hE + 0.1), borde(o + 2, hE + 0.1), borde(o + 2, hE + 0.35), borde(o, hE + 0.35)].map((p) => vv([p[0], p[1] + 0.03, p[2]], bla)); upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); }
          }
          continue;
        }
        if (entr.has(n.id)) continue; /* entrada de callejón: la calle pasa entera */
        if (finAuto.has(n.id)) {
          const a = finAuto.get(n.id), ch = (extremo.get(n.id) || nada).find((c) => c.cls === 'via'); if (!ch) continue; const end = ch.nb === n.id ? 1 : 0, L = Math.min(75, ch.len * 0.7), p = ch.pts, lf = LIFT[ch.tipo] || 0.1, w1 = ch.hw, ord = (end ? p.slice().reverse() : p).filter((q) => (end ? ch.len - q.s : q.s) <= L);
          const an = (q) => { const t = Math.min(1, (end ? ch.len - q.s : q.s) / L); return a.hw + (w1 - a.hw) * V3.smoothstep(0, 1, t); }, cara = (q0, a0, b0, q1, a1, b1, y, col) => { const v = [P3(q0, a0, y), P3(q0, b0, y), P3(q1, b1, y), P3(q1, a1, y)].map((r) => mb.vert(r[0], r[1], r[2], 0, 1, 0, 0, 0, col)); upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); };
          for (let i = 0; i < ord.length - 1; i++) { const q0 = ord[i], q1 = ord[i + 1], w0 = an(q0), w = an(q1); for (const sd of [-1, 1]) { cara(q0, sd * (w1 - 0.1), sd * w0, q1, sd * (w1 - 0.1), sd * w, lf, asf); cara(q0, sd * (w0 - 0.85), sd * (w0 - 0.6), q1, sd * (w - 0.85), sd * (w - 0.6), lf + 0.035, bla); } }
          continue;
        }
        const suN = via.every((s) => !TIPOS[s.tipo].carriles && TIPOS[s.tipo].franjas) ? V3.col('adoquin') : asf; /* entre vías peatonales el remate es de adoquín, no de asfalto */
        if (!(n.segs.size >= 3 || n.segs.size === 1)) { const t0 = ss[0].tipo; if (ss.every((s) => s.tipo === t0)) continue; }
        if (n.segs.size === 2 && (extremo.get(n.id) || nada).some((c) => c.tap && c.tap[c.na === n.id ? 0 : 1])) continue; /* la transición entre perfiles ya se dibuja en las propias vías */
        let y = null; for (const ch of extremo.get(n.id) || nada) { if (ch.na === n.id) { y = ch.pts[0].y; break; } if (ch.nb === n.id) { y = ch.pts[ch.pts.length - 1].y; break; } }
        if (y == null) y = this.mundo.heightAt(n.x, n.z);
        /* cruce con 3+ brazos: polígono formado por los bordes de cada brazo y esquinas redondeadas (bézier) */
        const arms = [];
        if (n.segs.size >= 3) for (const ch of extremo.get(n.id) || nada) { if (ch.cls !== 'via') continue; for (const end of [0, 1]) { const nid = end ? ch.nb : ch.na; if (nid !== n.id) continue; const q = end ? ch.pts[ch.pts.length - 1] : ch.pts[0], dx = end ? -q.tx : q.tx, dz = end ? -q.tz : q.tz; const hi = czS(ch, end ? -1 : 1), hd = czS(ch, end ? 1 : -1), d = Math.max(2, end ? ch.cutB : ch.cutA), e = ch.cp && ch.cp.length ? (end ? ch.cp[ch.cp.length - 1] : ch.cp[0]) : null; /* e: punta real del brazo, también en calles curvas */
          arms.push({ a: Math.atan2(dz, dx), dx: e ? (end ? -e.tx : e.tx) : dx, dz: e ? (end ? -e.tz : e.tz) : dz, bx: e ? e.x : n.x + dx * d, bz: e ? e.z : n.z + dz * d, hi, hd, awI: Math.max(0, ch.hw - hi), awD: Math.max(0, ch.hw - hd), pasa: ch.pasa && ch.pasa[end] ? q : null, dy: e ? e.y - y : 0 }); } }
        const yy = y + (suN === asf ? 0.11 : 0.24);
        const otrosN = []; for (const o of cruceN) { const ao = armsDe.get(o.id); if (o !== n && Math.hypot(o.x - n.x, o.z - n.z) < 40) otrosN.push({ x: o.x, z: o.z, r: Math.max(...ao.map((q) => q.hw)) }); }
        if (arms.length >= 3) {
          arms.sort((p, q) => p.a - q.a);
          const lineI = (p, d, q, e) => { const den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-5) return null; const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den; return [p[0] + d[0] * t, p[1] + d[1] * t]; };
          const pts = []; const K = arms.length; /* cada punto lleva su altura [x, z, dy]: en una cuesta el cruce sigue la pendiente de sus brazos y el suelo no asoma por el asfalto */
          const Rp = arms.map((m) => [m.bx + m.dz * m.hd, m.bz - m.dx * m.hd, m.dy]), Lp = arms.map((m) => [m.bx - m.dz * m.hi, m.bz + m.dx * m.hi, m.dy]);
          for (let k = 0; k < K; k++) {
            pts.push(Rp[k], Lp[k]); const m1 = arms[k], m2 = arms[(k + 1) % K], A = Lp[k], B = Rp[(k + 1) % K];
            if (m1.pasa && m2.pasa) { const q = m1.pasa, h = Math.max(m1.hi, 0); pts.push([q.x - q.tz * h, q.z + q.tx * h, 0]); continue; } /* lado del mar: el asfalto sigue el quiebre del paseo, que no se corta */
            const C = lineI(A, [m1.dx, m1.dz], B, [m2.dx, m2.dz]);
            if (C && ((C[0] - A[0]) * m1.dx + (C[1] - A[1]) * m1.dz) <= 0.05 && ((C[0] - B[0]) * m2.dx + (C[1] - B[1]) * m2.dz) <= 0.05 && Math.hypot(C[0] - A[0], C[1] - A[1]) < 13 && Math.hypot(C[0] - B[0], C[1] - B[1]) < 13) { /* esquina redondeada: bézier cuadrática A→C→B */
              for (const t of [0.2, 0.4, 0.6, 0.8]) { const w = 1 - t; pts.push([w * w * A[0] + 2 * w * t * C[0] + t * t * B[0], w * w * A[1] + 2 * w * t * C[1] + t * t * B[1], w * A[2] + t * B[2]]); }
            }
            /* acera de esquina: cinta que sigue la curva del cruce y une las aceras de los dos brazos */
            const aw = Math.min(m1.awI, m2.awD);
            if (aw > 0.3) {
              const cp = []; const curva = C && ((C[0] - A[0]) * m1.dx + (C[1] - A[1]) * m1.dz) <= 0.05 && ((C[0] - B[0]) * m2.dx + (C[1] - B[1]) * m2.dz) <= 0.05 && Math.hypot(C[0] - A[0], C[1] - A[1]) < 13 && Math.hypot(C[0] - B[0], C[1] - B[1]) < 13;
              if (curva) for (let i = 0; i <= 8; i++) { const t = i / 8, w = 1 - t; cp.push([w * w * A[0] + 2 * w * t * C[0] + t * t * B[0], w * w * A[1] + 2 * w * t * C[1] + t * t * B[1], w * A[2] + t * B[2]]); } else cp.push(A, B);
              const yS = y + 0.28;
              /* esquina exterior: donde se cruzan los bordes exteriores de las dos aceras (cada uno paralelo a su brazo) */
              const sA = (A[0] - n.x) * (-m1.dz) + (A[1] - n.z) * m1.dx >= 0 ? 1 : -1, sB = (B[0] - n.x) * (-m2.dz) + (B[1] - n.z) * m2.dx >= 0 ? 1 : -1;
              const Ao = [A[0] + (-m1.dz) * sA * aw, A[1] + m1.dx * sA * aw, A[2]], Bo = [B[0] + (-m2.dz) * sB * aw, B[1] + m2.dx * sB * aw, B[2]];
              const O = lineI(Ao, [m1.dx, m1.dz], Bo, [m2.dx, m2.dz]);
              const enOtro = O && otrosN.some((o) => Math.hypot(O[0] - o.x, O[1] - o.z) < o.r + 1.5); /* esquina que cae dentro del asfalto de un nodo vecino */
              if (O && !enOtro && Math.hypot(O[0] - A[0], O[1] - A[1]) < 14 && Math.hypot(O[0] - B[0], O[1] - B[1]) < 14) {
                const ring = [Ao, ...cp, Bo], vO = mb.vert(O[0], yS + (A[2] + B[2]) / 2, O[1], 0, 1, 0, 0, 0, V3.col('acera')), vr = ring.map((q) => mb.vert(q[0], yS + q[2], q[1], 0, 1, 0, 0, 0, V3.col('acera')));
                for (let i = 0; i < vr.length - 1; i++) upTri(vO, vr[i], vr[i + 1]);
                for (let i = 0; i < cp.length - 1; i++) mb.quad([cp[i][0], yy + cp[i][2], cp[i][1]], [cp[i + 1][0], yy + cp[i + 1][2], cp[i + 1][1]], [cp[i + 1][0], yS + cp[i + 1][2], cp[i + 1][1]], [cp[i][0], yS + cp[i][2], cp[i][1]], V3.col('bordillo'), 1, 1);
              } else if (!enOtro && Math.hypot(A[0] - B[0], A[1] - B[1]) < 70) { /* brazos casi opuestos (lado sin calle de un cruce en T): la acera sigue recta de un brazo al otro */
                const vs = [Ao, A, B, Bo].map((q) => mb.vert(q[0], yS + q[2], q[1], 0, 1, 0, 0, 0, V3.col('acera'))); upTri(vs[0], vs[1], vs[2]); upTri(vs[0], vs[2], vs[3]);
                mb.quad([A[0], yy + A[2], A[1]], [B[0], yy + B[2], B[1]], [B[0], yS + B[2], B[1]], [A[0], yS + A[2], A[1]], V3.col('bordillo'), 1, 1);
              }
            }
          }
          const c0 = mb.vert(n.x, yy, n.z, 0, 1, 0, 0, 0, suN), ring = pts.map((q) => mb.vert(q[0], yy + q[2], q[1], 0, 1, 0, 0, 0, suN));
          for (let k = 0; k < ring.length; k++) upTri(c0, ring[(k + 1) % ring.length], ring[k]);
          continue;
        }
        if (n.segs.size === 1 && !(n.x < 14 || n.z < 14 || n.x > V3.CFG.SZ - 14 || n.z > V3.CFG.SZ - 14)) { /* final de calle: bulbo redondo con bordillo y acera que lo rodea (no en el borde del mapa: ahí la vía sigue en el mapa vecino) */
          let dch = null, dend = 0; for (const ch of extremo.get(n.id) || nada) { if (ch.cls !== 'via') continue; if (ch.na === n.id) { dch = ch; dend = 0; break; } if (ch.nb === n.id) { dch = ch; dend = 1; break; } }
          if (dch) {
            const qq = dend ? dch.pts[dch.pts.length - 1] : dch.pts[0], ox = dend ? qq.tx : -qq.tx, oz = dend ? qq.tz : -qq.tz, a0 = Math.atan2(oz, ox), rr = dch.tp.hwCalz || dch.hw, aw = Math.max(0, dch.hw - rr), yS = y + 0.28;
            const cc = mb.vert(n.x, yy, n.z, 0, 1, 0, 0, 0, suN), ringA = []; const NS = 14;
            for (let k = 0; k <= NS; k++) { const an = a0 - Math.PI / 2 + (k / NS) * Math.PI; ringA.push(mb.vert(n.x + Math.cos(an) * rr, yy, n.z + Math.sin(an) * rr, 0, 1, 0, 0, 0, suN)); }
            for (let k = 0; k < NS; k++) upTri(cc, ringA[k], ringA[k + 1]);
            if (aw > 0.3) for (let k = 0; k < NS; k++) {
              const a1 = a0 - Math.PI / 2 + (k / NS) * Math.PI, a2 = a0 - Math.PI / 2 + ((k + 1) / NS) * Math.PI, P = (an, r, yv) => [n.x + Math.cos(an) * r, yv, n.z + Math.sin(an) * r];
              const q1 = P(a1, rr, yS), q2b = P(a2, rr, yS), q3 = P(a2, rr + aw, yS), q4 = P(a1, rr + aw, yS), vs = [q1, q2b, q3, q4].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, V3.col('acera'))); upTri(vs[0], vs[1], vs[2]); upTri(vs[0], vs[2], vs[3]);
              const c1 = P(a1, rr, yy), c2 = P(a2, rr, yy), cv = [c1, c2, q2b, q1].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, V3.col('bordillo'))); mb.i.push(cv[0], cv[1], cv[2], cv[0], cv[2], cv[3], cv[0], cv[2], cv[1], cv[0], cv[3], cv[2]);
            }
            continue;
          }
        }
        const r = Math.max(...via.map((s) => TIPOS[s.tipo].hwCalz || TIPOS[s.tipo].hw)) * 1.0, seg = 20, c0 = mb.vert(n.x, yy, n.z, 0, 1, 0, 0, 0, suN);
        const ring = []; for (let k = 0; k < seg; k++) { const a2 = (k / seg) * Math.PI * 2; ring.push(mb.vert(n.x + Math.cos(a2) * r, yy, n.z + Math.sin(a2) * r, 0, 1, 0, 0, 0, suN)); }
        for (let k = 0; k < seg; k++) upTri(c0, ring[(k + 1) % seg], ring[k]);
      }
      /* nodos de intercambio (con rampa): flujo libre, sin cebras, semáforos ni altos */
      const libreN = new Set(); for (const sg of this.segs.values()) if (sg.tipo === 'rampa') { libreN.add(sg.a); libreN.add(sg.b); }
      for (const ch of chT) {
        if (ch.cls !== 'via' || ch.rot) continue; /* el anillo de una rotonda no lleva cebras: solo sus entradas */
        for (const [end, nid] of [[0, ch.na], [1, ch.nb]]) {
          const n = this.nodes.get(nid); if (n.segs.size < 3 || autoDe.has(nid) || libreN.has(nid) || entr.has(nid)) continue;
          const hwc = czS(ch, 1), hwm = czS(ch, -1), sd = (end === 0 ? ch.cutA : ch.cutB) + 0.9, sg = end === 0 ? 1 : -1; /* paso de cebra justo fuera del cruce, hacia fuera del nodo */
          const idx = end === 0 ? ch.pts.findIndex((q) => q.s >= sd) : ch.pts.length - 1 - [...ch.pts].reverse().findIndex((q) => ch.len - q.s >= sd);
          const q = ch.pts[V3.clamp(idx, 0, ch.pts.length - 1)], ly = (LIFT[ch.tipo] || 0.1) + 0.03;
          if (ch.corto || !ch.tp.carriles || ch.len < sd + 4 || ch.len < ch.cutA + ch.cutB + 10 || ch.tipo === 'carretera' || ch.tipo === 'callejon' || sd > 15) continue; /* sin cebra en carreteras ni en brazos muy retraídos */
          const q2 = { ...q, x: q.x + q.tx * 2.6 * sg, z: q.z + q.tz * 2.6 * sg };
          for (let o = -hwm + 1; o < hwc - 0.9; o += 1.15) {
            const a = P3(q, o, ly), b = P3(q, o + 0.6, ly), c = P3(q2, o + 0.6, ly), d = P3(q2, o, ly);
            const vs = [a, b, c, d].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, bla)); upTri(vs[0], vs[1], vs[2]); upTri(vs[0], vs[2], vs[3]);
          }
          /* rebajes de bordillo accesibles (ADA 705): franja de aviso amarilla con botones táctiles, de 0,9 m, en cada extremo del paso de cebra */
          for (const [o0, o1] of [[-hwm + 0.1, -hwm + 1.0], [hwc - 1.0, hwc - 0.1]]) {
            const a = P3(q, o0, ly + 0.01), b = P3(q, o1, ly + 0.01), c = P3(q2, o1, ly + 0.01), d = P3(q2, o0, ly + 0.01);
            const vs = [a, b, c, d].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, amar)); upTri(vs[0], vs[1], vs[2]); upTri(vs[0], vs[2], vs[3]);
          }
          /* línea de pare (MUTCD 3B.16): barra blanca de 0,5 m a 1,5 m antes de la cebra, solo en los carriles que llegan al cruce; en una rotonda se cede el paso y no se pinta */
          if (!(armsDe.get(nid) || []).some((m) => m.ch.rot)) {
            const qa = { ...q, x: q.x + q.tx * 4.1 * sg, z: q.z + q.tz * 4.1 * sg }, qb = { ...q, x: q.x + q.tx * 4.6 * sg, z: q.z + q.tz * 4.6 * sg };
            const bq = ch.bahia && ch.bahia[end], am = armsDe.get(nid) || [], paso = !(this._conSem(nid, am)) && V3.prefCruce(this.nodes.get(nid), am).has(am.findIndex((m) => m.ch === ch && m.end === end)); /* quien lleva la preferencia no tiene línea de pare */
            if (!paso) for (const f of bq ? [...ch.tp.franjas, { t: 'carril', bah: 1, o1: bq.c - bq.w / 2, o2: bq.c + bq.w / 2 }] : ch.tp.franjas) { if (f.t !== 'carril' || !f.bah && !V3.llega(ch.tp, f, end)) continue;
              const a = P3(qa, f.o1 + 0.1, ly + 0.04), b = P3(qa, f.o2 - 0.1, ly + 0.04), c = P3(qb, f.o2 - 0.1, ly + 0.04), d = P3(qb, f.o1 + 0.1, ly + 0.04);
              const vs = [a, b, c, d].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, bla)); upTri(vs[0], vs[1], vs[2]); upTri(vs[0], vs[2], vs[3]); }
          }
        }
      }
      /* ---------- mobiliario urbano: farolas, semáforos y señales de alto ---------- */
      const gl = mbLuz.reset(), gris = V3.col('metal'), rojo = new T.Color(V3.PAL.rojo), verde = new T.Color(V3.PAL.c_2fb24a), ambar = new T.Color(V3.PAL.c_f2b630), blanco = new T.Color(V3.PAL.blanco), negro = new T.Color(V3.PAL.c_23272b), luz = new T.Color(V3.PAL.c_fff0b0);
      const caja = (m, cx, cz, y0, y1, dx, dz, hl, hh, c) => {
        const ux = dx, uz = dz, vx = -dz, vz = dx, C = [[cx - ux * hl - vx * hh, cz - uz * hl - vz * hh], [cx + ux * hl - vx * hh, cz + uz * hl - vz * hh], [cx + ux * hl + vx * hh, cz + uz * hl + vz * hh], [cx - ux * hl + vx * hh, cz - uz * hl + vz * hh]];
        let ar = 0; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; ar += a[0] * b[1] - b[0] * a[1]; } const fl = ar > 0;
        for (let i = 0; i < 4; i++) { const a = C[fl ? (i + 1) % 4 : i], b = C[fl ? i : (i + 1) % 4]; m.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, 1, 1); }
        const v = C.map((q) => m.vert(q[0], y1, q[1], 0, 1, 0, 0, 0, c)); const up = (i0, i1, i2) => { const p = m.p, ax = p[i1 * 3] - p[i0 * 3], az = p[i1 * 3 + 2] - p[i0 * 3 + 2], bx = p[i2 * 3] - p[i0 * 3], bz = p[i2 * 3 + 2] - p[i0 * 3 + 2]; if (ax * bz - az * bx <= 0) m.i.push(i0, i1, i2); else m.i.push(i0, i2, i1); }; up(v[0], v[1], v[2]); up(v[0], v[2], v[3]);
      };
      const urb = V3.urb(), HM = { mb, gl, caja, luz, gris, rojo, blanco }, farola = (...a) => V3.Mobil.farola(HM, ...a), cajaS = new T.Color(urb.caja);
      const semaforo = (x, z, y, dx, dz, px, pz) => { /* (dx,dz): hacia fuera del cruce; (px,pz): hacia la calzada desde el poste */
        caja(mb, x, z, y, y + 5.6, 1, 0, 0.11, 0.11, gris); caja(mb, x + px * 1.9, z + pz * 1.9, y + 5.2, y + 5.38, px || 1, pz, 2.0, 0.08, gris);
        const hx = x + px * 3.6, hz = z + pz * 3.6; if (urb.semH) caja(mb, hx, hz, y + 4.43, y + 4.87, dx, dz, 0.17, 0.66, cajaS); else caja(mb, hx, hz, y + 4.0, y + 5.3, dx, dz, 0.17, 0.2, cajaS);
        /* las luces (rojo/ámbar/verde) las pinta el tráfico según la fase real de cada cruce */
        caja(mb, x, z, y + 1.4, y + 1.9, dx, dz, 0.07, 0.07, negro);
      };
      const alto = (...a) => V3.Mobil.alto(HM, ...a);
      for (const ch of chT) if (ch.pasos) V3.Pasos.dibujar(ch, mb, caja);
      for (const ch of chT) if ((ch.rot || ch.tp.unico) && ch.len > 14) for (const f of ch.tp.franjas) { if (f.t !== 'carril') continue; /* flechas del sentido de giro */
        const q = ch.pts[ch.pts.length >> 1], ux = q.tx * (ch.rot || 1), uz = q.tz * (ch.rot || 1), y = q.y + 0.14, X = q.x - q.tz * f.c, Z = q.z + q.tx * f.c, P = (a, b) => mb.vert(X + ux * a - uz * b, y, Z + uz * a + ux * b, 0, 1, 0, 0, 0, bla), a = [P(-1.8, -0.14), P(0.4, -0.14), P(0.4, 0.14), P(-1.8, 0.14)], h = [P(0.4, -0.6), P(1.9, 0), P(0.4, 0.6)]; upTri(a[0], a[1], a[2]); upTri(a[0], a[2], a[3]); upTri(h[0], h[1], h[2]); }
      for (const ch of chT) if (ch.cls === 'via' && !ch.rot && !ch.tp.unico && ch.len > 44 && ch.tp.carrilesB && ch.tp.carrilesF) { /* flechas de carril antes de cada cruce (varias vías por sentido): todas siguen de frente, la del bordillo también dobla a la derecha y la de la mediana a la izquierda */
        const ptoS = (ss) => { let i = 0; while (i < ch.pts.length - 2 && ch.pts[i + 1].s < ss) i++; return ch.pts[i]; };
        for (const [carr, dir] of [[ch.tp.carrilesB, 1], [ch.tp.carrilesF, -1]]) { if (carr.length < 2) continue; const ss = dir > 0 ? ch.len - (ch.cutB || 0) - 9 : (ch.cutA || 0) + 9, q = ptoS(ss); if (!q || q.bridge || q.tunel || ss < 6 || ss > ch.len - 6) continue;
          const ord = carr.slice().sort((a, b) => a - b), ux = q.tx * dir, uz = q.tz * dir, y = q.y + 0.14;
          for (const c of carr) { const X = q.x - q.tz * c, Z = q.z + q.tx * c, P = (a, b) => mb.vert(X + ux * a - uz * b, y, Z + uz * a + ux * b, 0, 1, 0, 0, 0, bla), tri = (v) => upTri(v[0], v[1], v[2]), quad = (v) => { upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); };
            quad([P(-1.6, -0.12), P(0.5, -0.12), P(0.5, 0.12), P(-1.6, 0.12)]); tri([P(0.5, -0.5), P(1.9, 0), P(0.5, 0.5)]);
            const ext = (c === ord[0] ? -1 : c === ord[ord.length - 1] ? 1 : 0) * dir * V3.mano; if (ext) { quad([P(-0.95, 0), P(-0.71, 0), P(-0.71, ext * 0.75), P(-0.95, ext * 0.75)]); tri(ext > 0 ? [P(-1.25, ext * 0.75), P(-0.41, ext * 0.75), P(-0.83, ext * 1.5)] : [P(-0.41, ext * 0.75), P(-1.25, ext * 0.75), P(-0.83, ext * 1.5)]); } } } }
      for (const ch of chT) { /* farolas a lo largo de las calles con acera */
        if (ch.cls !== 'via' || ch.tp.hw - (ch.tp.hwCalz || ch.hw) < 0.8 || ch.pts.length < 2) continue;
        const hwc = ch.tp.hwCalz || ch.hw, aw = ch.tp.hw - hwc; let side = 1, next = 12;
        for (const p of ch.pts) {
          if (p.s < next) continue; next = p.s + urb.via[3]; side = -side;
          if (p.bridge || p.tunel || p.s < ch.cutA + 4 || p.s > ch.len - ch.cutB - 4 || V3.Pasos.en(ch, p.s, 6) || junto(ch, 0, p.s, 2)) continue;
          const cz = czS(ch, side), off = this._tapO(ch, side * (cz + (ch.tp.hw - cz) * 0.5), p.s); if (ch.tp.malecon && side > 0) continue; const x = p.x - p.tz * off, z = p.z + p.tx * off; farola(x, z, p.y + 0.28, p.tx, p.tz, p.tz * side, -p.tx * side);
        }
        next = 12 + urb.via[3] / 2; side = 1; for (const p of ch.pts) { /* a medio camino entre farolas, una pieza de mobiliario en la acera de enfrente */
          if (p.s < next) continue; next = p.s + urb.via[3]; side = -side; if (p.bridge || p.tunel || p.s < ch.cutA + 7 || p.s > ch.len - ch.cutB - 7 || V3.Pasos.en(ch, p.s, 8) || junto(ch, 0, p.s, 5) || (ch.tp.malecon && side > 0)) continue;
          const cz = czS(ch, side), w = ch.tp.hw - cz; if (w < 1.7) continue; const off = this._tapO(ch, side * (cz + (w > 2.6 ? 0.95 : 0.6)), p.s), x = p.x - p.tz * off, z = p.z + p.tx * off, k = V3.Mobil.en(x, z); V3.Mobil.pieza(HM, k[0], k[1], x, z, p.y + 0.28, p.tx, p.tz, p.tz * side, -p.tx * side, w);
        }
      }
      for (const ch of chT) { /* malecón: farolas sobre el paseo, del lado del muro */
        if (!ch.tp.malecon || ch.pts.length < 2) continue; const fm = ch.tp.franjas.find((f) => f.t === 'muro'), fp = ch.tp.franjas.find((f) => f.t === 'paseo'); if (!fm || !fp) continue;
        const sd = Math.sign(fm.c) || 1, mad2 = V3.tint('tronco', 0.15), mar = fp.c + sd * fp.w / 2;
        for (const p of ch.pts) { /* cada 24 m una farola y, a medio camino, un banco; las escaleras caen en las muestras 6-7 de cada 16 */
          const i8 = Math.round(p.s / SP) % 8; if ((i8 !== 4 && i8 !== 0) || p.bridge || p.tunel || p.s < ch.cutA + 5 || p.s > ch.len - ch.cutB - 5) continue;
          const y = p.y + (LIFT[ch.tipo] || 0.1) + 0.14, off = this._tapO(ch, mar - sd * (i8 === 4 ? 0.35 : 1.3), p.s), x = p.x - p.tz * off, z = p.z + p.tx * off;
          if (i8 === 4) { farola(x, z, y, p.tx, p.tz, p.tz * sd, -p.tx * sd); continue; }
          for (const e of [-0.7, 0.7]) caja(mb, x + p.tx * e, z + p.tz * e, y, y + 0.42, p.tx, p.tz, 0.06, 0.22, gris);
          caja(mb, x, z, y + 0.42, y + 0.5, p.tx, p.tz, 0.95, 0.27, mad2); caja(mb, x + p.tz * sd * 0.27, z - p.tx * sd * 0.27, y + 0.62, y + 0.95, p.tx, p.tz, 0.95, 0.04, mad2); /* respaldo del lado de tierra: se mira al mar */
        }
      }
      for (const ch of chT) { /* peatonales y callejones: mobiliario propio */
        if ((ch.tipo !== 'paseo' && ch.tipo !== 'pasaje' && ch.tipo !== 'callejon') || ch.pts.length < 2 || ch.len < 8) continue;
        const ly = (LIFT[ch.tipo] || 0.1), mad = V3.tint('tronco', 0.15), blanc = V3.tint('concreto', 0.4), hh = ch.tp.hw, ok = (p) => !p.bridge && !p.tunel;
        const en = (p, o) => { const f = this._tapO(ch, o, p.s); return [p.x - p.tz * f, p.z + p.tx * f]; };
        if (ch.tipo !== 'callejon') { /* paseo y pasaje */
          const fp = ch.tp.franjas.find((f) => f.t === 'paseo'), w = fp.w, yb = ly + 0.16, lat = w / 2 - (ch.tipo === 'pasaje' ? 0.3 : 0.5);
          const pj = ch.tipo === 'pasaje';
          for (const p of ch.pts) {
            const y0 = p.y + yb, n = Math.round(p.s / SP), par = Math.round(p.s / SP / 8) % 2 ? 1 : -1; if (!ok(p) || p.s < 4 || p.s > ch.len - 4) continue;
            if (pj ? n % 4 === 2 : n % 8 === 4) { /* farola baja, del lado alterno */
              const [x, z] = en(p, fp.c + par * lat), sd = -par; caja(mb, x, z, y0, y0 + 0.5, 1, 0, 0.16, 0.16, gris); caja(mb, x, z, y0 + 0.5, y0 + 4.1, 1, 0, 0.05, 0.05, gris); caja(mb, x - p.tz * sd * 0.45, z + p.tx * sd * 0.45, y0 + 3.95, y0 + 4.1, p.tx, p.tz, 0.05, 0.45, gris); caja(gl, x - p.tz * sd * 0.8, z + p.tx * sd * 0.8, y0 + 3.6, y0 + 3.95, 1, 0, 0.2, 0.2, luz); continue;
            }
            if (n % 16 === 0) { /* banco mirando al eje */
              const [x, z] = en(p, fp.c - par * (lat - 0.4)); for (const e of [-0.7, 0.7]) caja(mb, x + p.tx * e, z + p.tz * e, y0, y0 + 0.42, p.tx, p.tz, 0.06, 0.22, gris);
              caja(mb, x, z, y0 + 0.42, y0 + 0.5, p.tx, p.tz, 0.95, 0.27, mad); caja(mb, x - p.tz * par * 0.25, z + p.tx * par * 0.25, y0 + 0.62, y0 + 0.95, p.tx, p.tz, 0.95, 0.04, mad); continue;
            }
            if (!pj && n % 8 === 0) { /* jardinera de piedra */
              const [x, z] = en(p, fp.c + par * (lat - 0.3)); caja(mb, x, z, y0, y0 + 0.55, p.tx, p.tz, 1.2, 0.5, V3.tint('piedra', -0.05)); caja(mb, x, z, y0 + 0.55, y0 + 0.62, p.tx, p.tz, 1.1, 0.42, V3.col('pasto')); }
          }
          for (const [end, sg] of [[0, 1], [1, -1]]) { /* bolardos en las bocas hacia la calzada */
            const p = end ? ch.pts[ch.pts.length - 1] : ch.pts[0]; if (!ok(p) || (end ? ch.cutB : ch.cutA) < 1) continue; const y0 = p.y + yb, q = { ...p, x: p.x + p.tx * sg * 1.2, z: p.z + p.tz * sg * 1.2 };
            for (let o = -w / 2 + 0.7; o <= w / 2 - 0.5; o += Math.max(1.3, w / 5)) { const x = q.x - q.tz * (fp.c + o), z = q.z + q.tx * (fp.c + o); caja(mb, x, z, y0, y0 + 0.95, 1, 0, 0.09, 0.09, gris); caja(mb, x, z, y0 + 0.78, y0 + 0.86, 1, 0, 0.095, 0.095, blanc); }
          }
        } else { /* callejón */
          const yb = ly + 0.04; let nx = 6, k = 0;
          for (const p of ch.pts) {
            if (p.s < nx || !ok(p) || p.s < ch.cutA + 5 || p.s > ch.len - ch.cutB - 5) continue; const y0 = p.y + yb; nx = p.s + 10 + (k * 7 % 9); k++; const sd = k % 2 ? 1 : -1, t = k % 5;
            if (t === 0 || t === 2) { /* poste de madera con travesaño y transformador */ const [x, z] = en(p, sd * (hh + 0.6));
              caja(mb, x, z, y0, y0 + 8.5, 1, 0, 0.12, 0.12, mad); caja(mb, x, z, y0 + 7.8, y0 + 7.95, p.tx, p.tz, 0.1, 0.9, mad); caja(mb, x, z, y0 + 7.0, y0 + 7.1, p.tx, p.tz, 0.1, 0.6, mad);
              if (t === 0) caja(mb, x - p.tz * sd * 0.3, z + p.tx * sd * 0.3, y0 + 5.4, y0 + 6.5, 1, 0, 0.22, 0.22, gris);
            } else if (t === 1 || t === 4) { /* contenedor */ const [x, z] = en(p, sd * (hh + 1.1)), col = t === 1 ? new T.Color(V3.PAL.c_3b6b45) : new T.Color(V3.PAL.c_35557a);
              caja(mb, x, z, y0, y0 + 1.25, p.tx, p.tz, 1.1, 0.55, col); caja(mb, x, z, y0 + 1.25, y0 + 1.33, p.tx, p.tz, 1.15, 0.6, V3.tint('metal', -0.2));
              const [x2, z2] = en(p, sd * (hh + 1.0)); caja(mb, x2 + p.tx * 1.7, z2 + p.tz * 1.7, y0, y0 + 0.75, 1, 0, 0.25, 0.25, negro);
            } else { /* farol de pared con brazo corto */ const [x, z] = en(p, sd * (hh + 0.4)); caja(mb, x, z, y0, y0 + 4.2, 1, 0, 0.07, 0.07, gris); caja(mb, x + p.tz * sd * 0.25, z - p.tx * sd * 0.25, y0 + 4.0, y0 + 4.1, p.tx, p.tz, 0.07, 0.3, gris); caja(gl, x + p.tz * sd * 0.5, z - p.tx * sd * 0.5, y0 + 3.7, y0 + 4.0, 1, 0, 0.2, 0.2, luz); }
          }
          for (let s0 = 7; s0 < ch.len - 5; s0 += 31) { const p = ch.pts[Math.min(ch.pts.length - 1, Math.round(s0 / SP))]; if (!ok(p) || s0 < ch.cutA + 5 || s0 > ch.len - ch.cutB - 5) continue; const y0 = p.y + yb; caja(mb, p.x, p.z, y0 - 0.01, y0 + 0.03, 1, 0, 0.36, 0.36, V3.tint('metal', -0.35)); } /* tapas de alcantarilla */
        }
      }
      /* calles sin mediana: isleta separadora en la entrada de la rotonda (NCHRP 672): una punta antes de la cebra, refugio y una gota hasta el anillo; obliga a desviarse y a frenar */
      const isletaEntrada = (m, ring, n) => {
        const ch = m.ch, tp = ch.tp, e = m.end, cut = e ? ch.cutB : ch.cutA; if (!ring || !tp.carriles || tp.unico || ch.tipo === 'callejon' || !tp.carrilesF.length || !tp.carrilesB.length || ch.len < ch.cutA + ch.cutB + 24) return; const gap = Math.min(...tp.carrilesB.map(Math.abs)) + Math.min(...tp.carrilesF.map(Math.abs)); if (gap < 2.9) return;
        const w = Math.min(0.62, gap / 2 - 1.05), lf = LIFT[ch.tipo] || 0.1, pt = (d, o, y) => { const s = e ? ch.len - d : d, P = ch.pts; let i = 0; while (i < P.length - 2 && P[i + 1].s < s) i++; const A = P[i], B = P[i + 1], t = (s - A.s) / Math.max(1e-6, B.s - A.s); return [A.x + (B.x - A.x) * t - A.tz * o, A.y + (B.y - A.y) * t + lf + y, A.z + (B.z - A.z) * t + A.tx * o]; };
        const tira = (L) => { for (let i = 0; i < L.length - 1; i++) { let [d0, w0] = L[i], [d1, w1] = L[i + 1]; if (e) { [d0, w0, d1, w1] = [d1, w1, d0, w0]; } mb.quad(pt(d0, -w0, 0.16), pt(d0, w0, 0.16), pt(d1, w1, 0.16), pt(d1, -w1, 0.16), V3.col('acera'), 1, 1); mb.quad(pt(d0, w0, 0), pt(d1, w1, 0), pt(d1, w1, 0.16), pt(d0, w0, 0.16), V3.col('bordillo'), 1, 1); mb.quad(pt(d1, -w1, 0), pt(d0, -w0, 0), pt(d0, -w0, 0.16), pt(d1, -w1, 0.16), V3.col('bordillo'), 1, 1); } };
        const c0 = cut + 3.8, c1 = Math.min(cut + 15, ch.len * 0.45); tira([[c0, 0.05], [c0 + 0.35, w], [c0 + 3, w], [(c0 + c1) / 2 + 1.5, w * 0.7], [c1, 0.1]]); const a0 = Math.max(1.2, ring.hw + 0.9), a1 = cut + 0.6; if (a1 - a0 > 2.4) tira([[a0, 0.12], [a0 + 0.5, w * 1.15], [a1, w]]);
        for (const [d0, d1] of [[c1, Math.min(c1 + 9, ch.len * 0.48)]]) for (const sd of [-1, 1]) mb.quad(...(e ? [pt(d1, sd * 0.14 - 0.06, 0.035), pt(d1, sd * 0.14 + 0.06, 0.035), pt(d0, sd * 0.3 + 0.06, 0.035), pt(d0, sd * 0.3 - 0.06, 0.035)] : [pt(d0, sd * 0.3 - 0.06, 0.035), pt(d0, sd * 0.3 + 0.06, 0.035), pt(d1, sd * 0.14 + 0.06, 0.035), pt(d1, sd * 0.14 - 0.06, 0.035)]), amar, 1, 1);
        const q = pt(c1 - 1.2, 0, 0.16), dx = Math.cos(m.a), dz = Math.sin(m.a); caja(mb, q[0], q[2], q[1], q[1] + 1.5, 1, 0, 0.035, 0.035, gris); caja(mb, q[0] + dx * 0.06, q[2] + dz * 0.06, q[1] + 1.05, q[1] + 1.6, dx, dz, 0.02, 0.27, new T.Color(V3.PAL.c_1f5fa8)); /* señal de paso obligado */
      };
      for (const n of noT) { /* bocas de callejón: relleno hasta la acera, línea y señal de alto para el que sale */
        const E = entr.get(n.id); if (!E) continue; for (const m of E.cal) {
          const ch = m.ch, dx = Math.cos(m.a), dz = Math.sin(m.a), P0 = ch.cp && ch.cp.length ? ch.cp : ch.pts, q = m.end ? P0[P0.length - 1] : P0[0], w = ch.hw, y = q.y + (LIFT[ch.tipo] || 0.1), gu = (o) => { /* punto de la orilla de la acera frente a la esquina o del callejón */ let best = 1e9; for (const p of E.pr) { const r = p.end ? p.ch.pts[p.ch.pts.length - 1] : p.ch.pts[0], nx = -r.tz, nz = r.tx, sd = Math.sign(nx * dx + nz * dz) || 1, X = q.x - dz * o - r.x, Z = q.z + dx * o - r.z, den = (dx * nx + dz * nz) * sd; if (den < 0.3) continue; best = Math.min(best, ((X * nx + Z * nz) * sd - p.ch.hw) / den); } return best > 60 ? 0 : best + 0.05; };
          const pt = (o, d, h) => [q.x - dz * o + dx * d, y + h, q.z + dx * o + dz * d], N = 4; for (let i = 0; i < N; i++) { const o0 = -w + 2 * w * i / N, o1 = -w + 2 * w * (i + 1) / N, v = [pt(o0, 0.05, 0), pt(o1, 0.05, 0), pt(o1, -gu(o1), 0.02), pt(o0, -gu(o0), 0.02)].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, asf)); upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); }
          if (ch.len > 16) { const v = [pt(-w + 0.6, 0.7, 0.05), pt(-0.1, 0.7, 0.05), pt(-0.1, 1.1, 0.05), pt(-w + 0.6, 1.1, 0.05)].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, bla)); upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); const a = pt(-w - 0.35, 0.9, 0); alto(a[0], a[2], a[1], dx, dz); }
        }
      }
      for (const n of noT) { /* cruces: semáforos en vías anchas, señales de alto en las pequeñas */
        const arms = armsDe.get(n.id); if (!arms || arms.length < 3 || libreN.has(n.id)) continue;
        if (arms.some((m) => m.ch.rot)) { /* rotonda: ceda el paso en cada entrada, sin semáforo ni alto */
          for (const m of arms) { if (m.ch.rot) continue; const d = (m.end ? m.ch.cutB : m.ch.cutA) + 0.4, dx = Math.cos(m.a), dz = Math.sin(m.a), P0 = m.ch.cp && m.ch.cp.length ? m.ch.cp : m.ch.pts, q = m.end ? P0[P0.length - 1] : P0[0]; for (let o = 0.5; o < m.hw - 0.5; o += 1.4) { const f = (l, e) => [n.x + dx * (d + e) + dz * l, q.y + 0.15, n.z + dz * (d + e) - dx * l], v = [f(o, 0), f(o + 0.8, 0), f(o + 0.8, 0.5), f(o, 0.5)].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, bla)); upTri(v[0], v[1], v[2]); upTri(v[0], v[2], v[3]); } }
          /* isleta partidora: la mediana de la avenida sigue entre el paso de peatones y el anillo, en punta, con bordillo */
          for (const m of arms) {
            if (m.ch.rot) continue; const fm = m.ch.tp.franjas.find((q) => q.t === 'mediana' && q.o1 < 0 && q.o2 > 0), ring = arms.find((q) => q.ch.rot); if (!fm) { isletaEntrada(m, ring, n); continue; }
            const d0 = (m.end ? m.ch.cutB : m.ch.cutA) - 4.2, d1 = Math.max(2.5, (ring ? ring.hw : 4) + 1.5), P0 = m.ch.cp && m.ch.cp.length ? m.ch.cp : m.ch.pts, q0 = m.end ? P0[P0.length - 1] : P0[0], dx = m.end ? -q0.tx : q0.tx, dz = m.end ? -q0.tz : q0.tz, yy = q0.y + 0.15, W = fm.w / 2; /* eje real de la avenida (no el ángulo del brazo) */
            if (d0 - d1 < 2.5) continue;
            const pt = (u, l, y) => [n.x + dx * u + dz * l, y, n.z + dz * u - dx * l], K = 6;
            for (let k = 0; k < K; k++) { const u0 = d0 - (d0 - d1) * k / K, u1 = d0 - (d0 - d1) * (k + 1) / K, w0 = W * (1 - Math.pow(k / K, 1.6)), w1 = W * (1 - Math.pow((k + 1) / K, 1.6));
              mb.quad(pt(u0, -w0, yy), pt(u0, w0, yy), pt(u1, w1, yy), pt(u1, -w1, yy), V3.col('pasto'), 1, 1);
              mb.quad(pt(u0, w0, yy - 0.15), pt(u1, w1, yy - 0.15), pt(u1, w1, yy), pt(u0, w0, yy), V3.col('bordillo'), 1, 1);
              mb.quad(pt(u1, -w1, yy - 0.15), pt(u0, -w0, yy - 0.15), pt(u0, -w0, yy), pt(u1, -w1, yy), V3.col('bordillo'), 1, 1); }
          }

          continue;
        }
        let mx = 0; for (const m of arms) mx = Math.max(mx, m.hw);
        /* semáforo solo donde llega una vía arterial (4 o más carriles) o un tranvía; las calles locales, aunque lleven parqueo o ciclovía, se cruzan con señales de alto (MUTCD: el semáforo exige volumen que lo justifique) */
        const art = arms.some((m) => m.ch.cls === 'via' && (m.ch.tp.carriles >= 4 || m.ch.tp.tranvia)), con = this._conSem(n.id, arms), pre = V3.prefCruce(n, arms); /* salvo que el jugador elija otra cosa (n.sem) */
        const pegado = cruceN.some((o) => o !== n && Math.hypot(o.x - n.x, o.z - n.z) < 22); if (pegado && !art) continue; /* nodos pegados en calles chicas: sin mobiliario suelto. En vías anchas forman un solo cruce con semáforo en los brazos de afuera (autos.js los coordina) */
        const hy = (() => { for (const ch of extremo.get(n.id) || nada) { if (ch.na === n.id) return ch.pts[0].y; if (ch.nb === n.id) return ch.pts[ch.pts.length - 1].y; } return this.mundo.heightAt(n.x, n.z); })();
        for (const m of arms) {
          { const v = m.ch.med[m.end]; if (Math.abs(v) === 1 && v === (m.end ? 1 : -1) * V3.mano) continue; } /* carriles que llegan por el lado sin calles: ni semáforo ni alto */
          if (m.ch.pts.some((q) => q.bridge && q.s < 30) || m.ch.len < m.ch.cutA + m.ch.cutB + 10) continue; /* tramo corto entre dos nodos: nada en medio del asfalto */
          if (pegado && m.ch.len < 24) continue; /* el tramo corto de adentro no lleva luz */
          const d = (m.end ? m.ch.cutB : m.ch.cutA) + 0.7, dx = Math.cos(m.a), dz = Math.sin(m.a), zu = V3.mano < 0 && !m.ch.tp.unico, hwc = zu ? m.hi : m.hd, px = zu ? -dz : dz, pz = zu ? dx : -dx; /* lado de la acera de quien llega */
          const x = n.x + dx * d + px * (hwc + 0.8), z = n.z + dz * d + pz * (hwc + 0.8);
          if (con) { semaforo(x, z, hy + 0.28, dx, dz, -px, -pz); sems.push({ x: x - px * 3.6 + dx * 0.19, z: z - pz * 3.6 + dz * 0.19, y: hy + 0.28, dx, dz, nid: n.id, seg: m.end ? m.ch.segs[m.ch.segs.length - 1] : m.ch.segs[0], chid: 0, end: m.end }); }
          else if (m.hw <= mx && m.ch.tp.carriles && !pre.has(arms.indexOf(m))) alto(x, z, hy + 0.28, dx, dz);
          { const B = m.ch.bahia && m.ch.bahia[m.end]; if (B && con) { /* luz de flecha para la bahía, en un poste sobre la isleta */ const xs = n.x + dx * (d + 4.9) - px * 1.3, zs = n.z + dz * (d + 4.9) - pz * 1.3; caja(mb, xs, zs, hy + 0.2, hy + 3.5, 1, 0, 0.08, 0.08, gris); caja(mb, xs, zs, hy + 2.4, hy + 3.7, dx, dz, 0.17, 0.2, negro); sems.push({ x: xs + dx * 0.19, z: zs + dz * 0.19, y: hy - 1.32, dx, dz, nid: n.id, seg: m.end ? m.ch.segs[m.ch.segs.length - 1] : m.ch.segs[0], chid: 0, end: m.end, izq: 1 }); } }
        }
      }
      /* isletas centrales de las rotondas (se descartan si el anillo ya no existe) */
      for (const r of roT) {
        const tp = TIPOS[r.tipo] || TIPOS.calle, ri = this._radioIsla(r); if (ri < 2.5) continue;
        let sy = 0, cn = 0; for (const ch of this.chains) { if (ch.cls !== 'via') continue; for (const q of ch.pts) if (Math.abs(Math.hypot(q.x - r.x, q.z - r.z) - r.r) < 3) { sy += q.y; cn++; } }
        const y = (cn ? sy / cn : this.mundo.heightAt(r.x, r.z)) + (LIFT[r.tipo] || 0.1), NS = 28, cb = V3.col('bordillo'), pa = V3.col('pasto'), yi = y + 0.3;
        const ring = (rr, yy) => { const o = []; for (let k = 0; k < NS; k++) { const a = k / NS * Math.PI * 2; o.push([r.x + Math.cos(a) * rr, yy, r.z + Math.sin(a) * rr]); } return o; };
        const o1 = ring(ri, y), o2 = ring(ri, yi), o3 = ring(ri - 0.4, yi), c0 = mb.vert(r.x, yi, r.z, 0, 1, 0, 0, 0, pa), vr = o3.map((q) => mb.vert(q[0], q[1], q[2], 0, 1, 0, 0, 0, pa));
        for (let k = 0; k < NS; k++) {
          const k2 = (k + 1) % NS; mb.quad(o1[k], o1[k2], o2[k2], o2[k], cb, 1, 1); mb.quad(o2[k], o2[k2], o3[k2], o3[k], cb, 1, 1); upTri(c0, vr[k2], vr[k]);
          const lo = Math.min(this.mundo.heightAt(o1[k][0], o1[k][2]), this.mundo.heightAt(o1[k2][0], o1[k2][2])) - 0.6; if (lo < y - 0.05) mb.quad([o1[k][0], lo, o1[k][2]], [o1[k2][0], lo, o1[k2][2]], o1[k2], o1[k], conc, 1, 1);
        }
        if (r.monu === 'obelisco') { /* obelisco: plinto escalonado, fuste que se afina y punta piramidal (se dibuja por ambas caras) */
          const pc = V3.col('piedra'), q2 = (p1, p2, p3, p4, c) => { mb.quad(p1, p2, p3, p4, c, 1, 1); mb.quad(p4, p3, p2, p1, c, 1, 1); };
          const caja = (h0, h1, w0, w1, c) => { const P = (h, w, k) => [[-w, -w], [w, -w], [w, w], [-w, w]].map((u) => [r.x + u[0], h, r.z + u[1]])[k]; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; q2(P(h0, w0, k), P(h0, w0, k2), P(h1, w1, k2), P(h1, w1, k), c); } };
          const cap = (h, w, c) => { q2([r.x - w, h, r.z - w], [r.x + w, h, r.z - w], [r.x + w, h, r.z + w], [r.x - w, h, r.z + w], c); };
          const H0 = yi, esc = Math.min(ri * 0.45, 7); caja(H0, H0 + 0.35, esc, esc * 0.95, pc); cap(H0 + 0.35, esc * 0.95, pc);
          caja(H0 + 0.35, H0 + 0.8, esc * 0.7, esc * 0.66, pc); cap(H0 + 0.8, esc * 0.66, pc);
          const hs = Math.min(38, Math.max(12, ri * 2.2)); caja(H0 + 0.8, H0 + 0.8 + hs, esc * 0.42, esc * 0.2, pc);
          const t0 = H0 + 0.8 + hs, w = esc * 0.2; caja(t0, t0 + esc * 0.5, w, w * 0.08, pc); cap(t0 + esc * 0.5, w * 0.08, pc);
        }
      }
      return { mb, gl, sems };
      };
      const hoja = (b, mat, sombra) => { if (b.empty) return null; const g = b.geometry(); g.computeBoundingSphere(); const o = new T.Mesh(g, mat); o.receiveShadow = sombra; o.matrixAutoUpdate = false; this.scene.add(o); return o; };
      const quitar = (t) => { for (const o of [t.via, t.luz]) if (o) { this.scene.remove(o); o.geometry.dispose(); } };
      for (const [k, t] of [...this.teselas]) if (D.todo || sucias.has(k) || !porT.has(k)) { quitar(t); this.teselas.delete(k); }
      this.dbgTeselas = 0;
      for (const [k, t] of porT) { if (this.teselas.has(k)) continue; for (const ch of t.ch) this._recortar(ch); for (const n of t.n) for (const ch of extremo.get(n.id) || nada) this._recortar(ch); const o = pintar(t.ch, t.n, t.r); this.teselas.set(k, { via: hoja(o.mb, V3.mat.road, true), luz: hoja(o.gl, V3.mat.glow, false), sems: o.sems }); this.dbgTeselas++; }
      /* los semáforos guardan el segmento; el número de cadena se renueva en cada recálculo */
      const cadDe = new Map(); for (const ch of this.chains) for (const id of ch.segs) cadDe.set(id, ch.id);
      for (const [, E] of entr) for (const m of E.pr) m.ch[m.end ? 'cutB' : 'cutA'] = Math.min(5, m.ch.len * 0.3); /* para autos, peatones y paradas: tramo libre frente a la boca */
      this.semaforos = []; this.semNodes = new Set(); for (const t of this.teselas.values()) for (const q of t.sems) { q.chid = cadDe.get(q.seg); this.semaforos.push(q); this.semNodes.add(q.nid); }
    }
    /* ¿ese cruce lleva semáforo? (misma regla que al dibujarlo) */
    _conSem(nid, arms) { const n = this.nodes.get(nid); const s = n ? n.sem | 0 : 0; return s === 1 || s < 2 && arms.some((m) => m.ch.cls === 'via' && (m.ch.tp.carriles >= 4 || m.ch.tp.tranvia)); }
    /* barrera central, barandas, pórticos de señales y carriles de aceleración/deceleración de una autopista */
    _autopistaExtras(ch, c) {
      const { mb, P3, strip, lf, hw, conc, SP } = c, p = ch.pts, n = p.length; if (n < 2) return;
      const met = V3.col('metal'), blanco = V3.col('lineaBlanca'), azul = new T.Color(V3.PAL.c_1f5fa8), blancoP = new T.Color(V3.PAL.blanco), asf = V3.col('asfalto');
      /* barrera de concreto del centro: paredes laterales y cresta */
      for (let i = 0; i < n - 1; i++) {
        for (const sd of [-1, 1]) { const a = P3(p[i], sd * 1.3, lf), b = P3(p[i + 1], sd * 1.3, lf), a2 = P3(p[i], sd * 1.3, lf + 0.35), b2 = P3(p[i + 1], sd * 1.3, lf + 0.35), a3 = P3(p[i], sd * 0.4, lf + 0.85), b3 = P3(p[i + 1], sd * 0.4, lf + 0.85); mb.quad(a, b, b2, a2, conc, 1, 1); mb.quad(a2, b2, b3, a3, conc, 1, 1); }
        mb.quad(P3(p[i], -0.4, lf + 0.85), P3(p[i + 1], -0.4, lf + 0.85), P3(p[i + 1], 0.4, lf + 0.85), P3(p[i], 0.4, lf + 0.85), V3.tint('concreto', 0.1), 1, 1);
      }
      /* barandas laterales (no cerca de los enlaces ni bajo rampas) */
      const extremo = (id) => { const nd = this.nodes.get(id); return nd && nd.segs.size >= 3; };
      const sMin = extremo(ch.na) ? 48 : 0, sMax = ch.len - (extremo(ch.nb) ? 48 : 0);
      for (let i = 0; i < n - 1; i++) {
        if (p[i].s < sMin || p[i + 1].s > sMax || p[i].tunel) continue;
        for (const sd of [-1, 1]) { const o = sd * (hw + 0.1), a = P3(p[i], o, lf + 0.35), b = P3(p[i + 1], o, lf + 0.35), a2 = P3(p[i], o, lf + 0.85), b2 = P3(p[i + 1], o, lf + 0.85); mb.quad(a, b, b2, a2, met, 1, 1); mb.quad(P3(p[i], o, lf + 0.62), P3(p[i + 1], o, lf + 0.62), P3(p[i + 1], o + sd * 0.12, lf + 0.62), P3(p[i], o + sd * 0.12, lf + 0.62), met, 1, 1);
          if (i % 2 === 0) { const q = p[i], px = q.x - q.tz * o, pz = q.z + q.tx * o; mb.quad([px, q.y + lf, pz], [px, q.y + lf + 0.9, pz], [px + q.tx * 0.16, q.y + lf + 0.9, pz + q.tz * 0.16], [px + q.tx * 0.16, q.y + lf, pz + q.tz * 0.16], met, 1, 1); } }
      }
      /* pórticos con carteles azules cada ~420 m */
      for (let s = 260; s < ch.len - 80; s += 420) {
        const i = Math.min(n - 1, Math.round(s / SP)), q = p[i]; if (q.bridge || q.tunel || s < sMin + 20 || s > sMax - 20) continue;
        const yb = q.y + lf, post = (o) => { const x = q.x - q.tz * o, z = q.z + q.tx * o; for (const k of [-0.15, 0.15]) mb.quad([x + q.tx * k, yb, z + q.tz * k], [x + q.tx * k, yb + 7.4, z + q.tz * k], [x - q.tz * 0.3 + q.tx * k, yb + 7.4, z + q.tx * 0.3 + q.tz * k], [x - q.tz * 0.3 + q.tx * k, yb, z + q.tx * 0.3 + q.tz * k], met, 1, 1); };
        post(-(hw + 1.4)); post(hw + 1.4);
        mb.quad(P3(q, -(hw + 1.4), 7.0 - lf + lf), P3(q, hw + 1.4, 7.0 - lf + lf), P3(q, hw + 1.4, 7.5 - lf + lf), P3(q, -(hw + 1.4), 7.5 - lf + lf), met, 1, 1);
        for (const sd of [-1, 1]) { const o1 = sd * 2.2, o2 = sd * (hw * 0.5 + 3.2); mb.quad(P3(q, o1, 4.2), P3(q, o2, 4.2), P3(q, o2, 6.9), P3(q, o1, 6.9), azul, 1, 1); mb.quad(P3(q, o1 + (o2 - o1) * 0.08, 5.0), P3(q, o2 - (o2 - o1) * 0.08, 5.0), P3(q, o2 - (o2 - o1) * 0.08, 5.25), P3(q, o1 + (o2 - o1) * 0.08, 5.25), blancoP, 1, 1); mb.quad(P3(q, o1 + (o2 - o1) * 0.08, 5.9), P3(q, o1 + (o2 - o1) * 0.55, 5.9), P3(q, o1 + (o2 - o1) * 0.55, 6.15), P3(q, o1 + (o2 - o1) * 0.08, 6.15), blancoP, 1, 1); }
      }
      /* carriles de deceleración (antes de una salida) y aceleración (después de una entrada) junto a cada rampa */
      for (const end of [0, 1]) {
        const nid = end ? ch.nb : ch.na, nd = this.nodes.get(nid); if (!nd) continue;
        for (const sid of nd.segs) {
          const sg = this.segs.get(sid); if (sg.tipo !== 'rampa') continue; const salida = sg.a === nid, otro = this.nodes.get(salida ? sg.b : sg.a);
          const q0 = end ? p[n - 1] : p[0], sig = ((otro.x - nd.x) * -q0.tz + (otro.z - nd.z) * q0.tx) >= 0 ? 1 : -1, viaje = sig, ext = end === 0 ? 1 : -1, aguasArriba = ext === -viaje;
          if (salida !== aguasArriba) continue; /* la salida usa el tramo anterior; la entrada, el posterior */
          const L = 150, W = 3.5;
          for (let i = 0; i < n - 1; i++) {
            const d0 = end === 0 ? p[i].s : ch.len - p[i].s, d1 = end === 0 ? p[i + 1].s : ch.len - p[i + 1].s; if (Math.min(d0, d1) > L) continue;
            const wf = (d) => W * V3.smoothstep(L, L - 45, Math.max(0, d)), w0 = wf(d0), w1 = wf(d1); if (w0 <= 0.01 && w1 <= 0.01) continue;
            const o = sig * hw, a = P3(p[i], o, lf), b = P3(p[i], o + sig * w0, lf), cc = P3(p[i + 1], o + sig * w1, lf), dd = P3(p[i + 1], o, lf); mb.quad(a, b, cc, dd, asf, 1, 1);
            mb.quad(P3(p[i], o + sig * (w0 - 0.25), lf + 0.03), P3(p[i], o + sig * w0, lf + 0.03), P3(p[i + 1], o + sig * w1, lf + 0.03), P3(p[i + 1], o + sig * (w1 - 0.25), lf + 0.03), blanco, 1, 1);
          }
        }
      }
    }
    /* puntos azules a lo largo del borde exterior de cada acera: marcan donde se pueden crear lotes; solo se ven con la herramienta de lotes */
    _puntosBorde() {
      this._pbViejo = false; /* solo se rehacen si están a la vista */
      if (this._pb) { this.scene.remove(this._pb); this._pb.geometry.dispose(); this._pb.material.dispose(); this._pb.dispose(); this._pb = null; }
      const L = []; for (const ch of this.chains) { if (ch.cls !== 'via' || ch.tp.lotes === false || ch.nivel || !ch.tp.carriles) continue; const fr = ch.tp.franjas; if (!fr.length) continue;
        for (const [f, o] of [[fr[0], fr[0].o2], [fr[fr.length - 1], fr[fr.length - 1].o1]]) { if (f.t !== 'acera') continue; /* borde exterior de la acera */
          const s0 = (ch.cutA || 0) + 3, s1 = ch.len - (ch.cutB || 0) - 3; /* fuera de los cruces y sus cebras */
          let next = s0; for (const p of ch.pts) { if (p.s < next || p.s > s1 || p.bridge || p.tunel) continue; next = p.s + 7; 
            const x = p.x + p.tz * o, z = p.z - p.tx * o; L.push(x, p.y + 0.3, z); } } }
      if (!L.length) return; const g = new T.SphereGeometry(0.55, 8, 4), m = new T.MeshBasicMaterial({ color: V3.PAL.c_3aa6e0 }), im = new T.InstancedMesh(g, m, L.length / 3), M = new T.Matrix4();
      for (let i = 0; i < L.length / 3; i++) { M.makeScale(1, 0.25, 1); M.setPosition(L[i * 3], L[i * 3 + 1], L[i * 3 + 2]); im.setMatrixAt(i, M); }
      im.frustumCulled = false; im.visible = !!this._pbVer; this._pb = im; this.scene.add(im);
    }
    mostrarPuntosBorde(v) { this._pbVer = !!v; if (v && this._pbViejo) this._puntosBorde(); if (this._pb) this._pb.visible = !!v; }
    _arbolesCalle() {
      this.arboles.removeOwner(-1);
      /* los árboles naturales no sobreviven bajo la calzada ni la acera */
      { const cell = 28, g = new Map(), D = this.cambio; let hay = false;
        const todas = !D || D.todo || this.arboles.nuevos; this.arboles.nuevos = false; /* si no se plantó nada desde la última vez, basta con mirar las vías que cambiaron */
        const eA = (id) => { const n = this.nodes.get(id); return n && n.segs.size === 2 && [...n.segs].some((q) => TIPOS[this.segs.get(q).tipo].cls === 'auto'); }, fin = (ch, s) => (s < 70 && eA(ch.na)) || (ch.len - s < 70 && eA(ch.nb)); /* ahí la calzada va más ancha */
        for (const ch of todas ? this.chains : D.nuevas) { if (ch.cls !== 'via') continue; const r = ch.hw + 1.5;
          for (const p of ch.pts) { if (p.tunel) continue; /* bajo un puente o vía elevada tampoco: las copas atravesaban el tablero */ const k = ((p.x / cell) | 0) + ',' + ((p.z / cell) | 0); let l = g.get(k); if (!l) g.set(k, l = []); l.push([p.x, p.z, r + (fin(ch, p.s) ? 7.5 : 0)]); hay = true; } }
        if (hay) this.arboles.removeIf((x, z, o, s) => { if (o !== 0) return false; const cp = 6 * s, cx = (x / cell) | 0, cz = (z / cell) | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = g.get((cx + a) + ',' + (cz + b)); if (l) for (const q of l) { const rr = q[2] + cp; if ((x - q[0]) * (x - q[0]) + (z - q[1]) * (z - q[1]) <= rr * rr) return true; } } return false; }); }
      for (const ch of this.chains) { if (ch.cls !== 'via') continue;
        for (const f of ch.tp.franjas) { if (!(f.t === 'arbol' || (f.t === 'mediana' && f.arbol))) continue; const ur = V3.urb(), sep = (ur.sep || 11) + (f.t === 'arbol' ? 0 : 3);
          for (let s = Math.max(8, (ch.cutA || 0) + (f.t === 'mediana' ? (ch.med[0] ? 7 : 16) : 3)), s1 = ch.len - Math.max(8, (ch.cutB || 0) + (f.t === 'mediana' ? (ch.med[1] ? 7 : 16) : 3)); s < s1; s += sep) { /* nunca sobre el asfalto de un cruce */ const i = Math.min(ch.pts.length - 1, Math.round(s / SP)), p = ch.pts[i]; if (p.bridge || p.tunel || V3.Pasos.en(ch, s, 8)) continue; if (ch.tap && this._tapCierra(ch, ch.tp.franjas.indexOf(f), s)) continue; if (f.t === 'mediana' && ch.bahia && [0, 1].some((e) => ch.bahia[e] && (e ? ch.len - ch.cutB - s : s - ch.cutA) < ch.bahia[e].L + ch.bahia[e].T + 1)) continue; this.arboles.add(p.x - p.tz * (ch.tap ? this._tapO(ch, f.c, s) : f.c), p.z + p.tx * (ch.tap ? this._tapO(ch, f.c, s) : f.c), ch.tp.malecon ? 2 : ur.arbol[((s / sep) | 0) % ur.arbol.length], ch.tp.malecon ? 0.7 : 0.5, -1); } } }
      for (const r of this.rotondas) { /* isleta: árboles naturales fuera y vegetación propia */
        const ri = this._radioIsla(r); if (ri < 2.5) continue;
        this.arboles.removeIf((x, z, o, s) => o === 0 && Math.hypot(x - r.x, z - r.z) < ri + 1.5 + 6 * s);
        if (ri >= 5 && !r.monu) this.arboles.add(r.x, r.z, 2, 0.95, -1);
        if (ri >= 9) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.4; this.arboles.add(r.x + Math.cos(a) * ri * 0.6, r.z + Math.sin(a) * ri * 0.6, k % 2 ? 0 : 2, 0.55, -1); }
      }
      this.arboles.dirty = true;
    }
  }
  for (const k of Object.getOwnPropertyNames(Parte.prototype)) if (k !== 'constructor') Object.defineProperty(V3.Calles.prototype, k, Object.getOwnPropertyDescriptor(Parte.prototype, k));
})();
