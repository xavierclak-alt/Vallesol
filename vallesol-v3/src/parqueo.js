/* Vallesol v3 — maniobras de parqueo en la calle. Un auto que circula junto a un hueco libre frena, se pasa del hueco y entra de reversa; uno estacionado
   se anima al salir: retrocede un poco, gira hacia el carril y se incorpora al tráfico (con direccional y luces de freno). Los autos que maniobran
   se dibujan aquí con las mismas mallas del tráfico. Ganchos en autos.js: _estacionados (guarda ch/s/o y los huecos libres), _aparcar (omite los
   ocultos a.h), update -> Parqueo.paso, _dibujar -> Parqueo.dibujar. Ver V3.Trafico.util. */
(function () {
  'use strict';
  const V3 = window.V3, rnd = Math.random, cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (u) => u * u * (3 - 2 * u);
  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  const dbez = (a, b, c, d, t) => { const u = 1 - t; return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c); };
  const U = () => V3.Trafico.util;

  function carrilDe(ch, dir, o) { const L = U().lanesFor(ch, dir); let best = null, bd = 1e9; for (const c of L) { const d = Math.abs(c - o); if (d < bd) { bd = d; best = c; } } return best; }
  function libre(T, ch, dir, c, d, delante, detras) { const k = ch.id + '|' + dir + '|' + c; for (const o of T.cars) if (o.key === k && o.d - d < delante && d - o.d < detras) return false; for (const m of T.mn) if (m.ch === ch && Math.abs(m.d0 - d) < 14) return false; return true; }
  function pose(T, ch, dir, c, d) { return U().pose(ch, dir, c, d, U().LIFT[ch.tipo] || 0.1); }
  function stallPose(e) { const q = U().samp(e.ch, e.s), p = -q.tz * e.o, r = q.tx * e.o; return { x: q.x + p, y: q.y + (U().LIFT[e.ch.tipo] || 0.1), z: q.z + r, hx: e.sg * q.tx, hz: e.sg * q.tz }; }

  /* ---------- comienzo de una maniobra ---------- */
  function entrar(T, car, lib) {
    const ch = lib.ch, dir = car.dir, dSt = dir > 0 ? lib.s : ch.len - lib.s, dA = dSt + 5.8, S = stallPose(lib), c = car.c;
    if (dA > car.d1 - 2) return false; const A = pose(T, ch, dir, c, dA), P = pose(T, ch, dir, c, car.d);
    const m = { tipo: 'in', ch, dir, c, kind: car.kind, col: car.col, L: car.L, S, A, lib, fase: 0, t: 0, d0: car.d, dA, v0: Math.max(3, car.v), y: P.y, x: P.x, z: P.z, hx: P.hx, hz: P.hz, fr: false, giro: 0, T: Math.max(1.4, 2 * (dA - car.d) / Math.max(3, car.v)) };
    lib.uso = true; T.mn.push(m); car.dead = 1; return true;
  }
  function salir(T, a) {
    const e = a[7], ch = e.ch, dir = e.sg > 0 ? 1 : -1, c = carrilDe(ch, dir, e.o); if (c == null) return false; const dSt = dir > 0 ? e.s : ch.len - e.s, dE = dSt + 10.5; if (dE > ch.len - (dir > 0 ? ch.cutB : ch.cutA) - 4 || dSt < (dir > 0 ? ch.cutA : ch.cutB) + 4) return false;
    if (!libre(T, ch, dir, c, dSt + 4, 20, 22)) return false; const E = pose(T, ch, dir, c, dE), S = { x: a[0], y: a[1], z: a[2], hx: a[3], hz: a[4] };
    a.h = true; T._pk = null; const lib = { ch, s: e.s, o: e.o, sg: e.sg }; T.libres.push(lib);
    T.mn.push({ tipo: 'out', ch, dir, c, kind: a[5], col: a[6], L: T.mod[a[5]].L, S, E, dE, d0: dSt, fase: 0, t: 0, x: S.x, y: S.y, z: S.z, hx: S.hx, hz: S.hz, fr: true, giro: 0, a, e }); return true;
  }
  function incorporar(T, m) {
    const mod = T.mod[m.kind]; if (!mod) return; const car = { viaje: null, id: T.cid++, kind: m.kind, L: mod.L, lat: 0, col: m.col, st: 'ch', v: 0, wait: 0, stuck: 0, hasOcc: false, pitch: 0, vf: (0.85 + rnd() * 0.25) * mod.v, x: 0, y: 0, z: 0, hx: 1, hz: 0 };
    T._enCadena(car, m.ch, m.dir, m.c, m.dE); if (!T._elegir(car)) return; car.v = Math.min(car.vmax, 6); const p = pose(T, m.ch, m.dir, m.c, m.dE); car.x = p.x; car.y = p.y; car.z = p.z; car.hx = p.hx; car.hz = p.hz; car.py = p.y; T.cars.push(car);
  }
  function aparcado(T, m) {
    const S = m.S, e = { ch: m.ch, s: m.lib.s, o: m.lib.o, sg: m.lib.sg }; T.aparc.push([S.x, S.y, S.z, S.hx, S.hz, m.kind, m.col, e]); const i = T.libres.indexOf(m.lib); if (i >= 0) T.libres.splice(i, 1); T._pk = null;
  }

  /* ---------- avance ---------- */
  function mover(T, m, dt) {
    m.t += dt;
    if (m.tipo === 'out') {
      const S = m.S, E = m.E;
      if (m.fase === 0) { m.fr = true; m.giro = 1; if (m.t > 1.0) { m.fase = 1; m.t = 0; } return; }
      if (m.fase === 1) { /* marcha atrás recta */ const u = sm(cl(m.t / 1.5, 0, 1)), k = 1.4 * u; m.x = S.x - S.hx * k; m.z = S.z - S.hz * k; m.y = S.y; m.hx = S.hx; m.hz = S.hz; m.fr = u < 0.15 || u > 0.85; if (m.t >= 1.5) { m.fase = 2; m.t = 0; m.R = { x: m.x, z: m.z }; } return; }
      const R = m.R, dur = 3.6, u = cl(m.t / dur, 0, 1), t = u * u * (1.6 - 0.6 * u); /* arranca despacio y acelera */
      const c1x = R.x + S.hx * 3.5, c1z = R.z + S.hz * 3.5, c2x = E.x - E.hx * 4.5, c2z = E.z - E.hz * 4.5;
      m.x = bez(R.x, c1x, c2x, E.x, t); m.z = bez(R.z, c1z, c2z, E.z, t); m.y = S.y + (E.y - S.y) * t; let tx = dbez(R.x, c1x, c2x, E.x, t), tz = dbez(R.z, c1z, c2z, E.z, t); const l = Math.hypot(tx, tz) || 1; m.hx = tx / l; m.hz = tz / l; m.fr = false; m.giro = 1;
      if (u >= 1) { incorporar(T, m); m.fin = true; } return;
    }
    /* entrada */
    if (m.fase === 0) { /* se acerca por el carril y frena hasta pasarse del hueco */
      const u = cl(m.t / m.T, 0, 1), e = 2 * u - u * u, d = m.d0 + (m.dA - m.d0) * e, p = pose(T, m.ch, m.dir, m.c, d); m.x = p.x; m.y = p.y; m.z = p.z; m.hx = p.hx; m.hz = p.hz; m.fr = u > 0.2; m.giro = u > 0.3 ? 1 : 0; if (u >= 1) { m.fase = 1; m.t = 0; m.fr = true; } return; }
    if (m.fase === 1) { m.fr = true; if (m.t > 0.6) { m.fase = 2; m.t = 0; } return; }
    const A = m.A, S = m.S, dur = 4.2, u = cl(m.t / dur, 0, 1), t = sm(u), c1x = A.x - A.hx * 2.6, c1z = A.z - A.hz * 2.6, c2x = S.x + S.hx * 2.8, c2z = S.z + S.hz * 2.8;
    m.x = bez(A.x, c1x, c2x, S.x, t); m.z = bez(A.z, c1z, c2z, S.z, t); m.y = A.y + (S.y - A.y) * t; const tx = -dbez(A.x, c1x, c2x, S.x, t), tz = -dbez(A.z, c1z, c2z, S.z, t), l = Math.hypot(tx, tz) || 1;
    if (l > 0.05) { m.hx = tx / l; m.hz = tz / l; } m.fr = u > 0.9 || u < 0.1; m.giro = 1;
    if (u >= 1) { m.hx = S.hx; m.hz = S.hz; aparcado(T, m); m.fin = true; }
  }

  const Parqueo = {
    paso(T, dt) {
      if (!T.mn || T._pqRef !== T.ref) { T.mn = []; T._pqRef = T.ref; T._pqT = 0; }
      for (const m of T.mn) mover(T, m, dt); if (T.mn.some((m) => m.fin)) T.mn = T.mn.filter((m) => !m.fin);
      T._pqT += dt; if (T._pqT < 0.6 || !T.aparc) return; T._pqT = 0; const cam = T.j.cam.position, R2 = 170 * 170;
      if (T.mn.length >= 9) return;
      /* ¿entra alguien a un hueco? */
      if (T.libres && T.libres.length) {
        if (T._pqLb !== T.libres.length || !T._pqMap) { T._pqLb = T.libres.length; T._pqMap = new Map(); for (const l of T.libres) { let a = T._pqMap.get(l.ch); if (!a) T._pqMap.set(l.ch, (a = [])); a.push(l); } }
        for (const car of T.cars) {
          if (car.st !== 'ch' || car.v < 2 || car.dead || (car.x - cam.x) ** 2 + (car.z - cam.z) ** 2 > R2 || rnd() > 0.1) continue; const mod = T.mod[car.kind]; if (!mod || !mod.pc) continue; /* motos, guaguas y buses no tienen malla de estacionado: no entran a un hueco */ const ls = T._pqMap.get(car.ch); if (!ls) continue;
          const dir = car.dir; for (const l of ls) { if (l.uso || (l.sg > 0 ? 1 : -1) !== dir) continue; const dSt = dir > 0 ? l.s : car.ch.len - l.s, ah = dSt - car.d; if (ah < 11 || ah > 26) continue; const k = car.key;
            let ok = true; for (const o of T.cars) if (o !== car && o.key === k && Math.abs(o.d - car.d) < 16 + (o.d < car.d ? 6 : 0)) { ok = false; break; } if (ok && carrilDe(car.ch, dir, l.o) === car.c && entrar(T, car, l)) { T._pqLb = -1; return; } }
        }
      }
      /* ¿sale alguien? (se prueban unos cuantos estacionados al azar cerca de la cámara) */
      const A = T.aparc; if (A.length) for (let i = 0; i < 12; i++) { const a = A[(rnd() * A.length) | 0]; if (a.h || !a[7] || (a[0] - cam.x) ** 2 + (a[2] - cam.z) ** 2 > R2 || rnd() > 0.35) continue; if (salir(T, a)) { T._pqLb = -1; return; } }
    },
    dibujar(T, cnt, cam, fx, M, A) {
      if (!T.mn) return; for (const c of T.mn) {
        const m = T.mod[c.kind]; if (!m || !V3.Vista.ve(c.x, c.y, c.z, 30)) continue; const d2 = (c.x - cam.x) ** 2 + (c.y - cam.y) ** 2 + (c.z - cam.z) ** 2, q = d2 < 40000 ? 0 : 1, o = q ? m.lejos : m.cerca, i = cnt[c.kind][q]++; if (i >= (q ? 500 : 300)) { cnt[c.kind][q]--; continue; }
        T._mat(M, 0, c.x, c.y + 0.02, c.z, c.hx, 0, c.hz, 1, 1, 1); o.instanceMatrix.array.set(A, i * 16); o.setColorAt(i, c.col); fx.coche(A, m, !!c.fr, (c.tipo === 'out' ? -1 : 1) * (c.giro || 0) * V3.mano, null);
      }
    },
  };
  V3.Parqueo = Parqueo;
})();
