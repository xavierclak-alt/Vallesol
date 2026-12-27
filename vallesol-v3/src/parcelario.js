/* Vallesol v3 — PARCELARIO: reparte una manzana ENTERA en lotes. A partir del contorno (borde de las aceras) se enderezan los lados y se
   recuperan las esquinas vivas; luego se cortan las cabeceras (lotes que miran a las calles cortas) y dos hileras espalda con espalda.
   Todo sale de cortar un mismo polígono, así que no quedan huecos en las esquinas ni entre vecinos. */
(function () {
  'use strict';
  const V3 = window.V3, D2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), area = (p) => V3.polyArea(p), abs = Math.abs;
  const cruz = (a, b) => a[0] * b[1] - a[1] * b[0], uni = (a, b) => { const l = D2(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const cruce = (p, d, q, e) => { const den = cruz(d, e); if (abs(den) < 1e-6) return null; const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den; return [p[0] + d[0] * t, p[1] + d[1] * t]; };
  function envolvente(P) { const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), m = (L) => { const o = []; for (const p of L) { while (o.length > 1 && cruz(uni(o[o.length - 2], o[o.length - 1]), [p[0] - o[o.length - 2][0], p[1] - o[o.length - 2][1]]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return m(S).concat(m(S.slice().reverse())); }
  /* contorno de trama (escalones de 2 m) → polígono de lados rectos: cada lado se ajusta a sus puntos y las esquinas salen de prolongar los lados */
  function enderezar(ring) {
    let R = ring.slice(); if (D2(R[0], R[R.length - 1]) < 0.01) R.pop(); const n = R.length; if (n < 8) return null;
    let i0 = 0, i1 = 0, m = 0; { let cx = 0, cz = 0; for (const p of R) { cx += p[0] / n; cz += p[1] / n; } R.forEach((p, i) => { const d = D2(p, [cx, cz]); if (d > m) { m = d; i0 = i; } }); m = 0; R.forEach((p, i) => { const d = D2(p, R[i0]); if (d > m) { m = d; i1 = i; } }); }
    const at = (i) => R[i % n], V = []; if (i1 < i0) i1 += n;
    const dp = (a, b) => { const A = at(a), t = uni(A, at(b)); let k = -1, mm = 2.1; for (let i = a + 1; i < b; i++) { const p = at(i), d = abs(cruz(t, [p[0] - A[0], p[1] - A[1]])); if (d > mm) { mm = d; k = i; } } if (k < 0) { V.push(a); return; } dp(a, k); dp(k, b); };
    dp(i0, i1); dp(i1, i0 + n); if (V.length < 3) return null;
    /* recta de mínimos cuadrados de cada lado, sin sus extremos (ahí está el redondeo de la esquina) */
    let L = V.map((a, q) => { const b = q + 1 < V.length ? V[q + 1] : V[0] + n, len = D2(at(a), at(b)), c = b - a, s = len > 14 ? Math.min(Math.floor(c * 0.3), 4) : 0; let mx = 0, mz = 0, k = 0; for (let i = a + s; i <= b - s; i++) { mx += at(i)[0]; mz += at(i)[1]; k++; } mx /= k; mz /= k; let xx = 0, zz = 0, xz = 0; for (let i = a + s; i <= b - s; i++) { const x = at(i)[0] - mx, z = at(i)[1] - mz; xx += x * x; zz += z * z; xz += x * z; } const g = 0.5 * Math.atan2(2 * xz, xx - zz), u = uni(at(a), at(b)); let d = k > 4 ? [Math.cos(g), Math.sin(g)] : u; if (d[0] * u[0] + d[1] * u[1] < 0) d = [-d[0], -d[1]]; return { p: [mx, mz], d, len, a: at(a), b: at(b) }; });
    /* chaflanes cortos entre dos lados largos: sobran, la esquina se prolonga */
    for (let v = 0; v < 40 && L.length > 3; v++) { let bi = -1, bl = 13; L.forEach((l, i) => { if (l.len >= bl) return; const p = L[(i + L.length - 1) % L.length], q = L[(i + 1) % L.length]; if (p.len < l.len || q.len < l.len) return; const x = cruce(p.p, p.d, q.p, q.d); if (abs(cruz(p.d, q.d)) > 0.3 ? x && Math.min(D2(x, l.a), D2(x, l.b)) < 9 : l.len < 4) { bl = l.len; bi = i; } }); if (bi < 0) break; L.splice(bi, 1); }
    const P = L.map((l, i) => { const k = L[(i + L.length - 1) % L.length], s = abs(cruz(k.d, l.d)), m0 = [(k.b[0] + l.a[0]) / 2, (k.b[1] + l.a[1]) / 2]; if (s < 0.17) return m0; const x = cruce(k.p, k.d, l.p, l.d); return x && D2(x, m0) < 14 ? x : m0; });
    return V3.simplePoly(P) && abs(area(P)) > 200 ? P : null;
  }
  const corta = (P, p, n, s) => { const o = [], f = (q) => ((q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1]) * s; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = f(a), v = f(b); if (u >= 0) o.push(a); if ((u > 1e-9 && v < -1e-9) || (u < -1e-9 && v > 1e-9)) { const t = u / (u - v); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } const q = o.filter((c, i) => D2(c, o[(i + 1) % o.length]) > 0.05); return q.length > 2 && abs(area(q)) > 4 ? q : null; };
  /* manzana en L, en U o con una mordida: se parte por la cuerda que sale de un ángulo entrante, hasta que cada trozo sea casi convexo */
  function convexas(P, prof) {
    const A = abs(area(P)), H = abs(area(envolvente(P))); if (A / H > 0.93 || prof > 5) return A / H > 0.8 ? [P] : [];
    const n = P.length, s = Math.sign(area(P)); let best = null;
    for (let i = 0; i < n; i++) {
      const a = P[(i + n - 1) % n], q = P[i], b = P[(i + 1) % n], t0 = uni(a, q), t1 = uni(q, b); if (cruz(t0, t1) * s > -0.17) continue;
      for (const d of [t0, [-t1[0], -t1[1]]]) {
        let m = 1e9, e = -1, x = null; for (let k = 0; k < n; k++) { if (k === i || (k + 1) % n === i) continue; const u = P[k], w = P[(k + 1) % n], c = cruce(q, d, u, uni(u, w)); if (!c) continue; const t = (c[0] - q[0]) * d[0] + (c[1] - q[1]) * d[1], l = D2(u, w), v = (c[0] - u[0]) * (w[0] - u[0]) + (c[1] - u[1]) * (w[1] - u[1]); if (t < 0.5 || v < -1e-6 || v > l * l + 1e-6 || t > m) continue; m = t; e = k; x = c; }
        if (e < 0) continue; const X = [x], Y = [q]; for (let k = (e + 1) % n; k !== i; k = (k + 1) % n) X.push(P[k]); X.push(q); for (let k = (i + 1) % n; k !== (e + 1) % n; k = (k + 1) % n) Y.push(P[k]); Y.push(x);
        const lim = (Z) => Z.filter((c, k) => D2(c, Z[(k + 1) % Z.length]) > 0.05), X1 = lim(X), Y1 = lim(Y); if (X1.length < 3 || Y1.length < 3) continue; const ax = abs(area(X1)), ay = abs(area(Y1)); if (abs(ax + ay - A) > A * 0.02) continue;
        const pt = (ax / abs(area(envolvente(X1))) * ax + ay / abs(area(envolvente(Y1))) * ay) / A - m / 2000 - (Math.min(ax, ay) < 250 ? 0.2 : 0); if (!best || pt > best[0]) best = [pt, X1, Y1];
      }
    }
    return best ? [...convexas(best[1], prof + 1), ...convexas(best[2], prof + 1)] : A / H > 0.8 ? [P] : [];
  }
  /* corta una tira en lotes a lo largo de t. Los trozos que saldrían enanos se quedan con el vecino */
  function rebana(P, t, w, R, irregular) {
    const pr = P.map((q) => q[0] * t[0] + q[1] * t[1]), lo = Math.min(...pr), hi = Math.max(...pr), k = Math.max(1, Math.round((hi - lo) / w)); if (k === 1) return [P];
    const v = Array.from({ length: k }, () => 1 + (R() - 0.5) * (irregular || 0)), s = v.reduce((a, b) => a + b, 0), out = []; let c = lo, ini = lo; const A = abs(area(P)) / k;
    const pieza = (a, b) => { let q = P; if (a > lo + 1e-6) q = corta(q, [t[0] * a, t[1] * a], t, 1); if (q && b < hi - 1e-6) q = corta(q, [t[0] * b, t[1] * b], t, -1); return q; };
    const cs = []; for (let i = 0; i < k; i++) { c += (hi - lo) * v[i] / s; if (i === k - 1) c = hi; const q = pieza(ini, c); if (!q || abs(area(q)) < A * 0.45) { if (i === k - 1 && cs.length) { const p = cs.pop(); cs.push([p[0], hi]); } continue; } cs.push([ini, c]); ini = c; }
    for (const [a, b] of cs) { const q = pieza(a, b); if (q) out.push(q); } return out.length ? out : [P];
  }
  /* P: contorno limpio. calle(a, b): ¿ese lado da a una calle? ancho(x, z): frente deseado. Devuelve [{poly, n}] (n = hacia dentro) */
  V3.partirManzana = function (P0, o) {
    const R = o.R, F = o.fondo || 34, out = [], pon = (l, n) => { for (const q of l) out.push({ poly: q, n }); };
    for (const P of convexas(P0, 0)) {
      const s = Math.sign(area(P)), E = P.map((a, i) => { const b = P[(i + 1) % P.length], t = uni(a, b); return { a, b, t, n: [-t[1] * s, t[0] * s], l: D2(a, b), c: o.calle(a, b) }; });
      /* caja mínima apoyada en un lado: su eje largo es el de la manzana */
      let bx = null; for (const e of E) { if (e.l < 8) continue; const u = P.map((q) => q[0] * e.t[0] + q[1] * e.t[1]), v = P.map((q) => q[0] * e.n[0] + q[1] * e.n[1]), a = Math.max(...u) - Math.min(...u), b = Math.max(...v) - Math.min(...v), k = a * b * (1 - 0.0004 * e.l); if (!bx || k < bx.k) bx = { k, a, b, t: a >= b ? e.t : e.n }; }
      if (!bx) continue; const t = bx.t, n = [-t[1], t[0]], L = Math.max(bx.a, bx.b), W = Math.min(bx.a, bx.b);
      let cx = 0, cz = 0; for (const q of P) { cx += q[0] / P.length; cz += q[1] / P.length; } const w = o.ancho(cx, cz), dot = (e, d) => e.n[0] * d[0] + e.n[1] * d[1];
      const lado = (d) => { const S = E.filter((e) => dot(e, d) > 0.75), T = S.reduce((a, e) => a + e.l, 0), C = S.filter((e) => e.c), c = C.reduce((a, e) => a + e.l, 0); return { c: c > T * 0.4 && c > 7, e: C.sort((a, b) => b.l - a.l)[0], l: c }; };
      const neg = (d) => [-d[0], -d[1]], N = lado(n), S = lado(neg(n)), O = lado(t), Q = lado(neg(t)); let resto = P;
      const mide = (X, d) => { const v = X.map((q) => q[0] * d[0] + q[1] * d[1]); return [Math.min(...v), Math.max(...v)]; };
      const quita = (l, c) => { /* separa la franja de fondo c pegada al lado l */
        const e = l.e, p = [e.a[0] + e.n[0] * c, e.a[1] + e.n[1] * c], f = corta(resto, p, e.n, -1), q = corta(resto, p, e.n, 1); if (!f) return null; resto = q; return f; };
      const lateral = N.c || S.c;
      if (lateral && W > 27) { const c = Math.min(F - 6, Math.max(15, w * 1.15 + 3)), nc = (O.c ? 1 : 0) + (Q.c ? 1 : 0); if (nc && L > nc * c + 22) for (const l of [O, Q]) if (l.c && resto) { const f = quita(l, c); if (f) pon(rebana(f, [-l.e.n[1], l.e.n[0]], Math.min(w, 24), R, 0.35), l.e.n); } }
      if (!resto) continue;
      if (!lateral) { for (const l of [O, Q]) if (l.c && resto) { const m = mide(resto, l.e.n), lar = m[1] - m[0], f = O.c && Q.c && l === O && lar > 30 ? quita(l, Math.min(F, lar / 2)) : lar > F + 8 ? quita(l, F) : (() => { const f = resto; resto = null; return f; })(); if (f) pon(rebana(f, [-l.e.n[1], l.e.n[0]], w, R, 0.5), l.e.n); } continue; }
      if (N.c && S.c && W > 27) {
        if (W <= F * 2 + 16) { const v = mide(resto, n), m = (v[0] + v[1]) / 2, p = [n[0] * m, n[1] * m]; for (const [X, l] of [[corta(resto, p, n, -1), N], [corta(resto, p, n, 1), S]]) if (X) pon(rebana(X, t, w, R, 0.55), l.e.n); }
        else for (const l of [N, S]) { const f = resto && quita(l, F); if (f) pon(rebana(f, t, w, R, 0.55), l.e.n); }
      } else { const l = N.c && (!S.c || N.l >= S.l) ? N : S, f = W > F + 10 ? quita(l, F) : resto; if (f) pon(rebana(f, t, w, R, 0.5), l.e.n); }
    }
    return out;
  };
  const M = V3.Manzanas.prototype, RC = V3.Manzanas.RC, Gn = () => V3.CFG.SZ / RC;
  /* ¿el lado a-b da a una calle con lotes? (se mira la trama 2-5 m hacia fuera) */
  M._ladoCalle = function (a, b, s) { const l = D2(a, b), G = Gn(); if (l < 3) return false; const t = uni(a, b), nx = t[1] * s, nz = -t[0] * s; let ok = 0; for (const f of [0.2, 0.4, 0.6, 0.8]) for (const d of [2.4, 4.2]) { const i = ((a[0] + (b[0] - a[0]) * f + nx * d) / RC) | 0, j = ((a[1] + (b[1] - a[1]) * f + nz * d) / RC) | 0; if (i >= 0 && j >= 0 && i < G && j < G && this.mask[j * G + i] === 1) { ok++; break; } } return ok >= 3; };
  /* frente deseado según lo zonificado */
  V3.anchoLote = (zona, dens, h) => Math.round((zona === 3 ? 34 : dens === 3 ? 27 : dens === 2 ? (zona === 2 ? 20 : 17) : zona === 2 ? 17 : 13) * (0.86 + h * 0.3));
  /* contorno de trama → lotes [{poly, n}] o null si no es una manzana cerrada por calles */
  M.repartirManzana = function (ring, anchoDe, fijos) { /* fijos: contornos que ya están ocupados (lotes dibujados, edificios) */
    const P = enderezar(ring); if (!P) return null; const A = abs(area(P)); if (A < 350 || A > 110000) return null; const s = Math.sign(area(P)); let per = 0, cal = 0;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = D2(a, b); per += l; if (this._ladoCalle(a, b, s)) cal += l; } if (cal < per * 0.4) return null;
    const G = Gn(), R = V3.rng(Math.round((P[0][0] + this.mundo.sx * V3.CFG.PSZ) * 0.5) * 31 + Math.round((P[0][1] + this.mundo.sy * V3.CFG.PSZ) * 0.5) * 17), out = [];
    const TB = this.obstaculos.map((ob) => V3.obbCorners(ob, 1)).concat((fijos || []).map((q) => { const h = envolvente(q), c = [0, 0]; for (const p of h) { c[0] += p[0] / h.length; c[1] += p[1] / h.length; } return h.map((p) => { const l = D2(p, c) || 1; return [p[0] + (p[0] - c[0]) / l * 0.25, p[1] + (p[1] - c[1]) / l * 0.25]; }); })).map((C) => { const c = [0, 0]; for (const p of C) { c[0] += p[0] / C.length; c[1] += p[1] / C.length; } return { C, c, r: Math.max(...C.map((p) => D2(p, c))) }; });
    for (let { poly, n } of V3.partirManzana(P, { R, calle: (a, b) => this._ladoCalle(a, b, s), ancho: anchoDe })) {
      /* servicios y negocios colocados: el lote se recorta por el lado que menos pierde */
      for (const { C, c: c0, r } of TB) { if (!poly) break; const nc = C.length; let cx = 0, cz = 0; for (const q of poly) { cx += q[0] / poly.length; cz += q[1] / poly.length; } if (D2([cx, cz], c0) > 60 + r) continue; let choca = false; { const K = C; let X = poly; for (let i = 0; i < nc && X; i++) { const t = uni(K[i], K[(i + 1) % nc]), m = [-t[1], t[0]], sg = Math.sign((c0[0] - K[i][0]) * m[0] + (c0[1] - K[i][1]) * m[1]); X = corta(X, K[i], m, sg); } choca = !!X; } if (!choca) continue;
        let bp = null, ba = 0; for (let i = 0; i < nc; i++) { const t = uni(C[i], C[(i + 1) % nc]), m = [-t[1], t[0]], sg = Math.sign((c0[0] - C[i][0]) * m[0] + (c0[1] - C[i][1]) * m[1]), X = corta(poly, C[i], m, -sg), ax = X ? abs(area(X)) : 0; if (ax > ba) { ba = ax; bp = X; } } poly = bp; }
      if (!poly) continue; const q = this._lotePartido(poly, n, s); if (!q) continue;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const c of q.poly) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); z0 = Math.min(z0, c[1]); z1 = Math.max(z1, c[1]); } let tot = 0, mal = 0; for (let x = x0 + 1; x < x1; x += 2.5) for (let z = z0 + 1; z < z1; z += 2.5) if (V3.insidePoly(q.poly, x, z)) { tot++; const m = this.mask[((z / RC) | 0) * G + ((x / RC) | 0)]; if (m && m !== 4) mal++; } if (mal > tot * 0.16) continue; /* agua, barranco o vía */
      out.push(q);
    }
    /* los lotes en el orden en que se recorre la manzana */
    const pos = (q) => { let ac = 0, b = 1e9, r = 0; for (let i = 0; i < P.length; i++) { const u = P[i], w = P[(i + 1) % P.length], l = D2(u, w), h = V3.ptSeg(q[0], q[1], u[0], u[1], w[0], w[1]); if (h.d < b) { b = h.d; r = ac + Math.hypot(h.x != null ? h.x - u[0] : 0, h.z != null ? h.z - u[1] : 0); } ac += l; } return r; };
    for (const q of out) q.o = pos([(q.front[0][0] + q.front[q.front.length - 1][0]) / 2, (q.front[0][1] + q.front[q.front.length - 1][1]) / 2]); out.sort((a, b) => a.o - b.o); out.contorno = P; return out;
  };
  /* de un trozo sale un lote con su fachada: la cadena de lados que da a la calle principal */
  M._lotePartido = function (poly0, n, s) {
    let P = poly0; if (Math.sign(area(P)) !== s) P = P.slice().reverse(); const m = P.length, A = abs(area(P)); if (A < 70) return null;
    const E = P.map((a, i) => { const b = P[(i + 1) % m], t = uni(a, b), nn = [-t[1] * s, t[0] * s]; return { l: D2(a, b), c: this._ladoCalle(a, b, s), k: nn[0] * n[0] + nn[1] * n[1], nn, t }; });
    let ok = (e) => e.c && e.k > 0.75; if (!E.some((e) => ok(e) && e.l > 4.5)) { const g = E.filter((e) => e.c).sort((a, b) => b.l - a.l)[0]; if (!g || g.l < 5) return null; n = g.nn; for (const e of E) e.k = e.nn[0] * n[0] + e.nn[1] * n[1]; }
    let i0 = -1, bl = 0; E.forEach((e, i) => { if (ok(e) && e.l > bl) { bl = e.l; i0 = i; } }); let a = i0, b = i0; while (b - a < m - 2 && ok(E[(a - 1 + m) % m]) && a - 1 > i0 - m) a--; while (b - a < m - 2 && ok(E[(b + 1) % m])) b++;
    const F = []; for (let i = a; i <= b + 1; i++) F.push(P[((i % m) + m) % m]); const re = []; for (let i = b + 2; i < a + m; i++) re.push(P[((i % m) + m) % m]);
    const nn = E[i0].nn, t = E[i0].t; let d = 0, cx = 0, cz = 0; for (const q of P) { d = Math.max(d, (q[0] - F[0][0]) * nn[0] + (q[1] - F[0][1]) * nn[1]); cx += q[0] / m; cz += q[1] / m; } if (d < 6) return null;
    return { args: null, id: 0, front: F, rear: re, poly: F.concat(re), area: A, nA: E[((a % m) + m) % m].nn, nB: E[b % m].nn, nM: nn, tA: E[((a % m) + m) % m].t, tB: E[b % m].t, tM: t, cx, cz, esq: false, d, dalta: d, cerrado: true, cuadra: true, zona: 0, dens: 0, estilo: 0, reg: 0, estado: 'vacio', b: null, frente: D2(F[0], F[F.length - 1]), bloque: 0, prev: null, next: null };
  };
  /* manzana bajo un punto: contorno de la trama entre calles, o null si no está cerrada o es demasiado grande */
  M.contornoEn = function (x, z) {
    const G = Gn(), i0 = (x / RC) | 0, j0 = (z / RC) | 0, M0 = this.mask; if (!M0 || i0 < 1 || j0 < 1 || i0 >= G - 1 || j0 >= G - 1) return null; const lib = (k) => M0[k] === 0 || M0[k] === 4; if (!lib(j0 * G + i0)) return null;
    const vis = new Uint8Array(G * G), st = [j0 * G + i0]; vis[st[0]] = 1; let c = 0; while (st.length) { const k = st.pop(); if (++c > 110000 / (RC * RC)) return null; for (const q of [k - 1, k + 1, k - G, k + G]) if (q >= 0 && q < vis.length && !vis[q] && lib(q)) { vis[q] = 1; st.push(q); } }
    let best = null, ba = 0; for (const r of V3.Manzanas.anillos(vis, G)) { const P = r.map(([a, b]) => [(a / 2 + 0.5) * RC, (b / 2 + 0.5) * RC]), ar = abs(area(P)); if (ar > ba) { ba = ar; best = P; } } return best;
  };
})();
