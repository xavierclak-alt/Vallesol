/* Suelos de los lotes: cada edificio pavimenta o ajardina su terreno y lo une con la acera de la calle.
   - Suelos.lote: dentro de la parcela (césped de casa, plaza, adoquín, patio industrial), con caminos desde cada puerta y jardineras.
   - Suelos.franja: del borde de la parcela a la vía. Va en la capa de aceras, así se rehace sola cuando cambian las calles. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = (V3.Suelos = {});
  const LISO = 0, LOSA = 1, ADOQUIN = 2, PATIO = 3, CESPED = 4, MAXF = 9;
  Object.assign(S, { LISO, LOSA, ADOQUIN, PATIO, CESPED });

  /* un solo material para todos los suelos. uv = (tipo × 1000 + 500 + u, v) en metros del marco del lote: las juntas siguen al edificio */
  const mat = V3.mat.suelo = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = function (sh) {
    sh.vertexShader = 'varying vec2 vSu; varying vec2 vSw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSu = uv; vSw = (modelMatrix * vec4(transformed, 1.0)).xz;');
    const fn = 'varying vec2 vSu; varying vec2 vSw;\n float sh2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }\n float svn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(sh2(i),sh2(i+vec2(1,0)),f.x), mix(sh2(i+vec2(0,1)),sh2(i+vec2(1,1)),f.x), f.y); }\n float junta(vec2 q, float g, float px){ vec2 d = min(q, 1.0 - q); return 1.0 - smoothstep(g, g + px, min(d.x, d.y)); }\n';
    const code = ' float sT = floor(vSu.x / 1000.0); vec2 sP = vec2(mod(vSu.x, 1000.0) - 500.0, vSu.y); float sF = max(length(dFdx(sP)), length(dFdy(sP))); float sK = 1.0 + (svn(vSw * 0.35) - 0.5) * 0.16;'
      + ' if (sT < 0.5) { sK += (sh2(floor(vSw * 5.0)) - 0.5) * 0.05; }'
      + ' else if (sT < 1.5) { vec2 q = sP / 1.5; float v = 1.0 - smoothstep(0.2, 0.9, sF); sK += ((sh2(floor(q)) - 0.5) * 0.13 - junta(fract(q), 0.02, 0.03 + sF * 0.7) * 0.24) * v; }'
      + ' else if (sT < 2.5) { vec2 q = sP / vec2(0.8, 0.4); q.x += 0.5 * mod(floor(q.y), 2.0); float v = 1.0 - smoothstep(0.06, 0.3, sF); sK += ((sh2(floor(q)) - 0.5) * 0.24 - junta(fract(q), 0.04, 0.05 + sF * 2.0) * 0.2) * v; }'
      + ' else if (sT < 3.5) { vec2 q = sP / 4.0; float v = 1.0 - smoothstep(0.5, 2.2, sF); sK += ((sh2(floor(q)) - 0.5) * 0.1 - junta(fract(q), 0.008, 0.012 + sF * 0.25) * 0.3) * v - smoothstep(0.62, 0.8, svn(vSw * 0.22)) * 0.13; }'
      + ' else { ' + V3.glslPasto + ' sK += (svn(vSw * 1.7) - 0.5) * 0.14 + (sh2(floor(vSw * 6.0)) - 0.5) * 0.1; }'
      + ' diffuseColor.rgb *= sK;' + V3.glslNieve('uNv.w', '0.95', '(svn(vSw * 0.55) * 0.5 + svn(vSw * 0.09) * 0.5)');
    sh.uniforms.uNv = V3.UR.uNv; sh.uniforms.uPa = V3.UR.uPa;
    sh.fragmentShader = 'uniform vec4 uNv, uPa;\n' + fn + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
  };
  mat.customProgramCacheKey = () => 'suelo2';
  V3.mat.facade.suelo = mat; /* los edificios, servicios y módulos buscan su material aquí por nombre */

  /* marco del suelo: origen m, eje t a lo largo del frente, n hacia dentro */
  const marcoDe = (lote) => {
    if (lote.nM) { const m = lote.front[(lote.front.length / 2) | 0]; return { m, t: lote.tM, n: lote.nM }; }
    const a = lote.poly[0], b = lote.poly[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { m: a, t, n: [-t[1], t[0]] };
  };
  /* superficie plana con dibujo de pavimento */
  S.plano = function (E, poly, y, c, tipo, fr) {
    fr = fr || marcoDe(E.lote); const g = new T.ShapeGeometry(new T.Shape(poly.map((p) => new T.Vector2(p[0], p[1])))), pos = g.attributes.position, mb = E.mb('suelo'), b = mb.p.length / 3;
    for (let i = 0; i < pos.count; i++) { const dx = pos.getX(i) - fr.m[0], dz = pos.getY(i) - fr.m[1]; mb.vert(pos.getX(i), y, pos.getY(i), 0, 1, 0, tipo * 1000 + 500 + dx * fr.t[0] + dz * fr.t[1], dx * fr.n[0] + dz * fr.n[1], c); }
    for (let i = 0; i + 2 < g.index.count; i += 3) mb.i.push(b + g.index.getX(i), b + g.index.getX(i + 2), b + g.index.getX(i + 1));
    g.dispose();
  };

  /* pavimento de cada uso: [color, tipo]. La semilla de la manzana manda, para que los vecinos combinen */
  const PLAZAS = [['acera', 0.04, LOSA], ['piedra', -0.16, LOSA], ['concreto', 0.16, LOSA], ['adoquin', 0.06, ADOQUIN]];
  function pisoDe(lote, seg) {
    const { zona, dens } = lote, h = (((lote.bloque | 0) * 2654435761) >>> 0) / 4294967296;
    if (zona === 3) return dens === 1 ? null : [V3.tint('concreto', dens === 2 ? -0.04 : -0.14), PATIO];
    if (zona === 1 && (dens === 1 || lote._cesped)) { const v = lote.valor == null ? 0.5 : lote.valor; return [V3.tint('pasto', 0.02).lerp(V3.col('pastoSeco'), V3.clamp(0.45 - v, 0, 0.35)), CESPED]; }
    if (zona === 2 && dens < 3) return [V3.tint(h < 0.5 ? 'adoquin' : 'acera', h < 0.5 ? 0.08 : -0.02), h < 0.5 ? ADOQUIN : LOSA];
    const q = PLAZAS[Math.min(3, (h * 4) | 0)]; return [V3.tint(q[0], q[1] + (seg - 0.5) * 0.05), q[2]];
  }

  /* verde: factor de paisajismo del lote (regla del jugador); 0,3 poco … 2 mucho */
  S.lote = function (E, lote, verde) {
    lote._cesped = E.info.tipo === 'hilera'; const R = V3.rng((lote.semilla | 0) + 991), fr = marcoDe(lote), { m, t, n } = fr, y0 = E.y0, piso = pisoDe(lote, R());
    const P = (u, v) => [m[0] + t[0] * u + n[0] * v, m[1] + t[1] * u + n[1] * v], U = (x, z) => [(x - m[0]) * t[0] + (z - m[1]) * t[1], (x - m[0]) * n[0] + (z - m[1]) * n[1]], rect = (a, b, c, d) => [P(a, c), P(b, c), P(b, d), P(a, d)];
    const suelos = lote.forma && lote.parcelas && lote.parcelas.length ? lote.parcelas.map((p) => p.poly) : [lote.poly], dentro = (x, z) => suelos.some((q) => V3.insidePoly(q, x, z));
    const pies = E.pies.slice(), pisado = (x, z) => pies.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && V3.insidePoly(q.p, x, z));
    if (piso) for (const q of suelos) { S.plano(E, q, y0 + 0.02, piso[0], piso[1], fr); if (piso[1] !== CESPED) E.plainWalls(q, Math.min(y0 - 1.2, ...q.map((p) => E.mundo ? E.mundo.heightAt(p[0], p[1]) - 0.5 : y0)), y0 + 0.02, V3.tint('concreto', -0.22)); }

    /* caminos: de cada puerta que se puede alcanzar, hasta el frente del lote */
    const sendas = (E.info.sendas = (E.rampas || []).map((r) => ({ ...r }))), casa = piso && piso[1] === CESPED, granja = !piso, cam = [];
    const libre = (u, a, b, w) => { for (let v = a; v <= b; v += 0.8) for (const k of [-w, 0, w]) { const q = P(u + k, v); if (pisado(q[0], q[1])) return false; } return true; };
    const frente = (u) => { let v = 0; for (let k = 0; k < 24 && !dentro(...P(u, v + 0.05)); k++) v += 0.5; for (let k = 0; k < 40 && dentro(...P(u, v - 0.3)); k++) v -= 0.3; return v; }; /* dónde empieza el lote en esa vertical */
    for (const d of E.puertas) {
      const auto = d.garaje, w = (auto ? Math.max(3, d.w + 0.3) : Math.max(1.4, Math.min(3.2, d.w + 0.6))) / 2, [u0, v0] = U(d.x, d.z), du = d.nx * t[0] + d.nz * t[1], dv = d.nx * n[0] + d.nz * n[1]; if (dv > 0.6) continue;
      if (!auto && !casa && !granja && (lote.zona !== 3 || sendas.length)) { if (dv < -0.6) cam.push([u0, w + 0.9, v0]); continue; } /* sobre plaza no hace falta camino, solo dejarlo despejado */
      let u = u0, v = v0; const lado = dv > -0.6; if (lado) { u = u0 + Math.sign(du) * (w + 0.7); if (!dentro(...P(u + Math.sign(du) * w, v0)) || !dentro(...P(u, v0))) continue; }
      const vf = frente(u), alBorde = auto && v - vf < 0.8; if (!alBorde && (v - vf < 0.3 || !libre(u, vf + 0.4, v - 0.5, w - 0.1))) continue; if (sendas.some((s) => Math.abs(s.u - u) < s.w / 2 + w)) continue;
      const c = auto ? (lote.zona === 3 ? V3.tint('concreto', -0.16) : casa ? V3.tint('concreto', 0.06) : V3.tint('concreto', -0.24)) : granja ? V3.tint('tierra', 0.12) : V3.tint('concreto', 0.14);
      if (!alBorde) S.plano(E, rect(u - w, u + w, vf, lado ? v0 + w : v - (d.fuera || 0.1)), y0 + 0.045, c, auto || granja ? LISO : LOSA, fr);
      if (lado) S.plano(E, du > 0 ? rect(u0, u - w, v0 - w, v0 + w) : rect(u + w, u0, v0 - w, v0 + w), y0 + 0.045, c, LISO, fr);
      cam.push([u, w + 0.6, v + w]); const q = P(u, vf); sendas.push({ x: q[0], z: q[1], u, w: w * 2, auto: auto ? 1 : 0, c });
    }
    if (!piso || casa) return;

    /* jardineras: se buscan rectángulos libres en una cuadrícula de 1,5 m, lejos de paredes, puertas y rampas */
    const ind = lote.zona === 3, cuota = (ind ? 0.16 : lote.zona === 1 ? 0.8 : lote.dens === 3 ? 0.55 : 0.3) * verde, G = 1.5; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const s of suelos) for (const q of s) { const a = U(q[0], q[1]); u0 = Math.min(u0, a[0]); u1 = Math.max(u1, a[0]); v0 = Math.min(v0, a[1]); v1 = Math.max(v1, a[1]); }
    const nu = Math.min(48, ((u1 - u0) / G) | 0), nv = Math.min(48, ((v1 - v0) / G) | 0), camas = []; if (nu < 2 || nv < 2 || nu * nv > 1600) return;
    const ocup = E.planos, ocupa = (x, z) => pisado(x, z) || ocup.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && V3.insidePoly(q.p, x, z)), L = new Uint8Array(nu * nv);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = u0 + (i + 0.5) * G, v = v0 + (j + 0.5) * G, q = P(u, v); if (!dentro(q[0], q[1]) || cam.some((c) => Math.abs(c[0] - u) < c[1] + 0.8 && v < c[2] + 1)) continue;
      let ok = true; for (const [a, b] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) { const r = P(u + a, v + b); if (!dentro(r[0], r[1]) || ocupa(r[0], r[1])) { ok = false; break; } } if (ok && !ocupa(q[0], q[1])) L[i * nv + j] = 1;
    }
    let area = 0, tot = 0; for (const k of L) tot += k; tot *= G * G;
    const pasto = V3.tint('pasto', 0.03), borde = V3.tint(ind ? 'concreto' : 'piedra', ind ? 0.05 : -0.06);
    for (let j = 0; j < nv && area < tot * cuota && camas.length < 14; j++) for (let i = 0; i < nu && area < tot * cuota && camas.length < 14; i++) {
      if (!L[i * nv + j]) continue; const mu = 3 + ((R() * 5) | 0); let a = 1, b = 1; while (a < mu && i + a < nu && L[(i + a) * nv + j]) a++;
      for (; b < 6 && j + b < nv; b++) { let ok = true; for (let k = 0; k < a; k++) if (!L[(i + k) * nv + j + b]) { ok = false; break; } if (!ok) break; }
      if (a * b < 2) continue; for (let k = -1; k <= a; k++) for (let q = -1; q <= b; q++) if (i + k >= 0 && i + k < nu && j + q >= 0 && j + q < nv) L[(i + k) * nv + j + q] = 0;
      const A = u0 + i * G + 0.15, B = u0 + (i + a) * G - 0.15, C = v0 + j * G + 0.15, D = v0 + (j + b) * G - 0.15, r = rect(A, B, C, D); area += (B - A) * (D - C); camas.push([A, B, C, D]);
      E.box(r, y0, y0 + 0.3, borde); S.plano(E, rect(A + 0.22, B - 0.22, C + 0.22, D - 0.22), y0 + 0.33, pasto, CESPED, fr);
      const hay = E.copas.some((k) => { const q = U(k[0], k[1]); return q[0] > A && q[0] < B && q[1] > C && q[1] < D; });
      if (!hay && a * b >= 4 && R() < 0.6) { const q = P((A + B) / 2 + (R() - 0.5) * (B - A) * 0.4, (C + D) / 2); E.tree(q[0], q[1], 0.6 + R() * 0.25); }
    }
    /* alcorque para los árboles que quedaron sobre el pavimento, y bancos en las plazas */
    for (const k of E.copas) { const q = U(k[0], k[1]); if (camas.some((c) => q[0] > c[0] && q[0] < c[1] && q[1] > c[2] && q[1] < c[3]) || !dentro(k[0], k[1]) || ocupa(k[0], k[1])) continue; S.plano(E, rect(q[0] - 0.8, q[0] + 0.8, q[1] - 0.8, q[1] + 0.8), y0 + 0.05, V3.col('tierraOscura'), CESPED, fr); }
    if (!ind) for (const c of camas.slice(0, 4)) { if (c[1] - c[0] < 3 || R() < 0.4) continue; const u = (c[0] + c[1]) / 2, v = c[2] - 0.55, q = P(u, v); if (dentro(q[0], q[1]) && !ocupa(q[0], q[1])) E.box(rect(u - 0.9, u + 0.9, v - 0.22, v + 0.22), y0 + 0.02, y0 + 0.48, V3.tint('ladrillo', -0.35)); }
  };

  /* ---------- del borde del lote a la vía ---------- */
  const conLotes = (ch) => { const tp = V3.TIPOS_VIA[ch.tipo]; return !!(tp && (tp.lotes || ch.tipo === 'carretera')); };
  /* metros desde (x,z) en dirección (ox,oz) hasta el borde de la calle; null si no llega */
  function alcance(calles, x, z, ox, oz) {
    let s = 0, c = null;
    for (let k = 0; k < 5; k++) { c = calles.cercano(x + ox * s, z + oz * s, 34, conLotes); if (!c || c.p.tunel || c.p.bridge || c.borde > MAXF) return null; if (c.borde < 0.12) break; s += c.borde; if (s > MAXF) return null; }
    return c.borde < 0.6 ? { s: Math.max(0, s) + (c.ch.tp && c.ch.tp.aceraPropia ? 0.3 : 0.05), y: c.p.y + (c.ch.tp && c.ch.tp.aceraPropia ? 0.275 : 0.15), propia: !!(c.ch.tp && c.ch.tp.aceraPropia), acera: c.ch.tp && c.ch.tp.hwCalz ? Math.max(0, c.ch.hw - c.ch.tp.hwCalz) : 0 } : null;
  }
  S.alcance = alcance;
  /* o = {poly, front, y (altura del lote o null = terreno), c color, tipo?, sendas, nM, ocupado(x,z)} ; mb = malla de aceras */
  S.franja = function (mb, calles, mundo, o) {
    const Q = o.poly, N = Q.length; let ar = 0; for (let i = 0; i < N; i++) { const a = Q[i], b = Q[(i + 1) % N]; ar += a[0] * b[1] - b[0] * a[1]; } const sg = ar > 0 ? 1 : -1;
    const Y = (x, z) => mundo.heightAt(x, z), yi = (x, z) => (o.y != null ? o.y : Y(x, z) + 0.16), bord = V3.col('bordillo');
    const bajo = (e) => { if (e && o.cesped && e.propia) { e.s = Math.max(0, e.s - 0.2); e.y -= 0.06; } return e; }; /* el césped se mete por debajo del canto de la acera, sin asomar */
    const enFrente = (p) => !o.front || o.front.some((f) => Math.abs(f[0] - p[0]) < 0.5 && Math.abs(f[1] - p[1]) < 0.5), ext = [];
    const tira = (a, b, ea, eb, na, nb, c, dy) => { /* tres filas: la del medio nunca queda bajo el terreno */
      const F = Math.max(ea.s, eb.s) > 4 ? [0, 0.33, 0.66, 1] : [0, 0.5, 1]; let ant = null;
      for (const f of F) { const pt = (p, e, n) => { const x = p[0] + n[0] * e.s * f, z = p[1] + n[1] * e.s * f, y = yi(p[0], p[1]) * (1 - f) + e.y * f; return [x, (f > 0 && f < 1 ? Math.max(y, Y(x, z) + 0.06) : y) + dy, z]; }, A = pt(a, ea, na), B = pt(b, eb, nb); if (ant) mb.quad(ant[0], ant[1], B, A, c, 1, 1); ant = [A, B]; }
      if (!ea.propia && dy <= 0) { const [A, B] = ant; mb.quad([A[0], A[1] - 0.25, A[2]], [B[0], B[1] - 0.25, B[2]], B, A, bord, 1, 1); }
    };
    for (let i = 0; i < N; i++) {
      const a = Q[i], b = Q[(i + 1) % N], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.4) continue; const n = [dz / L * sg, -dx / L * sg], esF = enFrente(a) && enFrente(b);
      if (!esF && L < 3) continue; const k = Math.max(1, Math.ceil(L / 3.5)); let p0 = null, e0 = null;
      for (let j = 0; j <= k; j++) {
        const f = j / k, p = [a[0] + dx * f, a[1] + dz * f]; let e = bajo(alcance(calles, p[0], p[1], n[0], n[1]));
        if (e && !esF) { for (const g of [0.25, 0.6, 1]) if (o.ocupado && o.ocupado(p[0] + n[0] * Math.max(0.5, e.s * g), p[1] + n[1] * Math.max(0.5, e.s * g))) { e = null; break; } }
        /* hueco estrecho entre dos lotes construidos: cada uno pavimenta su mitad */
        if (o.c && !e && !e0 && !esF && p0 && o.pasillo) { const m = [(p[0] + p0[0]) / 2, (p[1] + p0[1]) / 2]; if (!o.ocupado(m[0] + n[0] * 0.5, m[1] + n[1] * 0.5) && (o.ocupado(m[0] + n[0] * 1.5, m[1] + n[1] * 1.5) || o.ocupado(m[0] + n[0] * 2.6, m[1] + n[1] * 2.6))) { const q = [p0, p, [p[0] + n[0] * 1.02, p[1] + n[1] * 1.02], [p0[0] + n[0] * 1.02, p0[1] + n[1] * 1.02]].map((r) => [r[0], yi(r[0], r[1]) - 0.01, r[1]]); mb.quad(q[0], q[1], q[2], q[3], o.c, 1, 1); } }
        if (o.c && e && e0) tira(p0, p, e0, e, n, n, o.c, 0); if (j === 0) ext.push([i, 0, p, e, n]); else if (j === k) ext.push([i, 1, p, e, n]); p0 = p; e0 = e;
      }
    }
    /* en los extremos del frente, un metro más hacia cada lado para unir con el suelo del vecino */
    if (o.c && o.pasillo) for (const A of ext) {
      if (!A[3]) continue; const p = A[2], ot = ext.find((r) => r !== A && r[1] !== A[1] && Math.hypot(r[2][0] - p[0], r[2][1] - p[1]) < 0.3); if (!ot || ot[3]) continue;
      const a = Q[A[0]], b = Q[(A[0] + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (A[1] ? 1.02 : -1.02) / L, q = [p[0] + (b[0] - a[0]) * k, p[1] + (b[1] - a[1]) * k]; if (o.ocupado(q[0], q[1])) continue;
      const e = alcance(calles, q[0], q[1], A[4][0], A[4][1]); if (e) { if (A[1]) tira(p, q, A[3], e, A[4], A[4], o.c, -0.005); else tira(q, p, e, A[3], A[4], A[4], o.c, -0.005); }
    }
    /* esquinas: el hueco entre dos bordes que dan a la calle */
    if (o.c) for (let q = 0; q < ext.length; q++) {
      const A = ext[q]; if (!A[1] || !A[3]) continue; const B = ext.find((r) => !r[1] && Math.hypot(r[2][0] - A[2][0], r[2][1] - A[2][1]) < 0.3);
      if (!B || !B[3]) continue; const cr = Math.abs(A[4][0] * B[4][1] - A[4][1] * B[4][0]); if (cr < 0.02) continue;
      const cv = (A[4][0] * B[4][1] - A[4][1] * B[4][0]) * sg; if (cv <= 0) continue;
      const p = A[2], y = yi(p[0], p[1]), a1 = [p[0] + A[4][0] * A[3].s, A[3].y, p[1] + A[4][1] * A[3].s], b1 = [p[0] + B[4][0] * B[3].s, B[3].y, p[1] + B[4][1] * B[3].s]; let mx = A[4][0] + B[4][0], mz = A[4][1] + B[4][1]; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
      const d = bajo(alcance(calles, p[0], p[1], mx, mz)), s = Math.min(d ? d.s : Math.max(A[3].s, B[3].s), Math.max(A[3].s, B[3].s) * 1.45); mb.quad([p[0], y, p[1]], a1, [p[0] + mx * s, d ? d.y : (a1[1] + b1[1]) / 2, p[1] + mz * s], b1, o.c, 1, 1);
    }
    /* caminos y entradas de autos: cruzan la franja hasta la acera */
    if (o.sendas && o.nM) { const n = [-o.nM[0], -o.nM[1]], t = [-n[1], n[0]]; for (const s of o.sendas) { const w = s.w / 2 + (s.auto ? 0.25 : 0), a = [s.x - t[0] * w, s.z - t[1] * w], b = [s.x + t[0] * w, s.z + t[1] * w], ea = alcance(calles, a[0], a[1], n[0], n[1]), eb = alcance(calles, b[0], b[1], n[0], n[1]); if (!ea || !eb) continue; for (const e of [ea, eb]) if (e.propia) { e.s += s.auto ? e.acera - 0.35 : 0.1; e.y += s.auto ? 0.05 : 0.02; } tira(a, b, ea, eb, n, n, s.c, 0.04); } }
  };
})();
