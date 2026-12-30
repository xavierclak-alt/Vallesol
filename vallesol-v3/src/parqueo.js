/* Vallesol v3 — maniobras de parqueo en la calle y visitas a los edificios (llega, visita: plaza real del lote, puertas, gente que baja y sube). Un auto que circula junto a un hueco libre frena, se pasa del hueco y entra de reversa; uno estacionado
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
  function entrar(T, car, lib, dest) {
    const ch = lib.ch, dir = car.dir, dSt = dir > 0 ? lib.s : ch.len - lib.s, dA = dSt + 5.8, S = stallPose(lib), c = car.c;
    if (dA > car.d1 - 2) return false; const A = pose(T, ch, dir, c, dA), P = pose(T, ch, dir, c, car.d);
    const m = { tipo: 'in', ch, dir, c, kind: car.kind, col: car.col, L: car.L, S, A, lib, fase: 0, t: 0, d0: car.d, dA, v0: Math.max(3, car.v), y: P.y, x: P.x, z: P.z, hx: P.hx, hz: P.hz, fr: false, giro: 0, T: Math.max(1.4, 2 * (dA - car.d) / Math.max(3, car.v)) };
    if (dest) { m.dest = dest; m.d1 = car.d1; } lib.uso = true; T.mn.push(m); car.dead = 1; return true;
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
    if (m.tipo === 'lot') return visita(T, m, dt);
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
    if (u >= 1) { m.hx = S.hx; m.hz = S.hz; if (m.dest) { Object.assign(m, { tipo: 'lot', l: m.dest, i: -1, mod: T.mod[m.kind], fase: 3, t: 0, pu: 0, ps: [], vuelven: 0, pas: [], fr: true, giro: 0, d0: m.d0 }); m.x = S.x; m.z = S.z; m.y = S.y; bajan(T, m); } else { aparcado(T, m); m.fin = true; } }
  }

  /* ---------- visita a un edificio: el auto elige una plaza real del lote, entra de reversa, abre las puertas, la gente baja, camina a la puerta del edificio,
     entra, sale al rato y vuelve al auto; entonces se cierran las puertas y el auto sale de frente a la calle y sigue con otro viaje ---------- */
  function plazaPara(l, car) {
    const P = l.info && l.info.plazas; if (!Array.isArray(P)) return -1; const res = l.res || (l.res = new Set()); let best = -1, bd = 1600;
    for (let i = 0; i < P.length; i++) { const q = P[i]; if (q.fijo || q.veh || q.dy || res.has(i)) continue; const d = (q.x - car.x) ** 2 + (q.z - car.z) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  function puertaDe(l, S) {
    const D = l.E && l.E.puertas; if (!D) return null; let best = null, bd = 1e9; for (const d of D) { if (d.garaje) continue; const q = (d.x - S.x) ** 2 + (d.z - S.z) ** 2; if (q < bd) { bd = q; best = d; } }
    return best ? { x: best.x, z: best.z, nx: best.nx, nz: best.nz, y: (l.y0 || 0) + 0.05, l } : null;
  }
  function llega(T, car) {
    const v = car.viaje, l = v && v.d && v.d.l; if (!l || !T.mn || car.st !== 'ch') return false; const mod = T.mod[car.kind]; if (!mod || !mod.pc) return false;
    let n = 0; for (const o of T.mn) if (o.tipo === 'lot') n++; if (n >= 14) return false;
    const i = plazaPara(l, car);
    if (i < 0) { /* sin plaza en el lote (casas, locales sin parqueo): hueco libre de la calle, unos metros más adelante */
      let b = null, bd = 40; for (const h of T.libres || []) { if (h.uso || h.ch !== car.ch || (h.sg > 0 ? 1 : -1) !== car.dir) continue; const dSt = car.dir > 0 ? h.s : car.ch.len - h.s, a = dSt - car.d; if (a > -0.5 && a < bd) { bd = a; b = h; } }
      if (b && entrar(T, car, b, l)) return true; return dejar(T, car, l); }
    const q = l.info.plazas[i], nl = Math.hypot(q.nx, q.nz) || 1; let nx = q.nx / nl, nz = q.nz / nl; if (nx * (car.x - q.x) + nz * (car.z - q.z) < 0) { nx = -nx; nz = -nz; }
    const ch = car.ch, dir = car.dir, c = car.c, S = { x: q.x, y: (l.y0 || 0) + 0.09, z: q.z, hx: nx, hz: nz };
    const ahead = (q.x - car.x) * car.hx + (q.z - car.z) * car.hz, dA = Math.min(car.d1 - 2, Math.max(car.d, car.d + ahead + 5.8)); if (dA < car.d - 0.01) return false;
    const A = pose(T, ch, dir, c, dA), P = pose(T, ch, dir, c, car.d), dist = Math.hypot(S.x - A.x, S.z - A.z);
    (l.res || (l.res = new Set())).add(i); T._pk = null;
    T.mn.push({ tipo: 'lot', ch, dir, c, kind: car.kind, col: car.col, L: car.L, mod, S, A, l, i, fase: 0, t: 0, d0: car.d, dA, v0: Math.max(3, car.v), dist, y: P.y, x: P.x, z: P.z, hx: P.hx, hz: P.hz, fr: false, giro: 0, pu: 0, ps: [], T: Math.max(1.4, 2 * (dA - car.d) / Math.max(3, car.v)), vuelven: 0, pas: [], d1: car.d1 });
    return true;
  }
  /* sin dónde parquear: se detiene un momento en su carril con las intermitentes, la gente baja hacia el edificio y el auto sigue */
  function dejar(T, car, l) {
    const S = { x: car.x, y: car.y, z: car.z, hx: car.hx, hz: car.hz }; if (!puertaDe(l, S)) return false;
    const m = { tipo: 'lot', ch: car.ch, dir: car.dir, c: car.c, kind: car.kind, col: car.col, L: car.L, mod: T.mod[car.kind], S, A: S, l, i: -1, fase: 3, t: 0, d0: car.d, dA: car.d, d1: car.d1, x: S.x, y: S.y, z: S.z, hx: S.hx, hz: S.hz, fr: true, giro: 2, pu: 0, ps: [], vuelven: 0, pas: [], paso: true };
    bajan(T, m); if (!m.pas.length) return false; T.mn.push(m); return true;
  }
  function bajan(T, m) {
    const mod = m.mod, S = m.S, f = { x: S.hx, z: S.hz }, r = { x: -S.hz, z: S.hx }, W = (mod.W || 1.9) / 2 + 0.55, puerta = puertaDe(m.l, S);
    let n = 1 + (rnd() < 0.45 ? 1 : 0); if (!puerta || T.peds.length > 300 || !V3.Gente) n = 0; /* bajan por el lado de la acera, por la puerta delantera y la trasera */
    let sd = puerta && (puerta.x - S.x) * r.x + (puerta.z - S.z) * r.z < 0 ? -1 : 1, rodea = false; if (m.i >= 0) { /* en un lote la pared suele quedar del lado de la puerta del edificio: se abre la puerta del lado libre y la gente rodea el capó */ sd = (m.l.cx - S.x) * r.x + (m.l.cz - S.z) * r.z > 0 ? -1 : 1; rodea = true; } const xs = [mod.L * 0.1, mod.L * 0.1 - 1.02]; const PX = V3.Veh.X[mod.id] && V3.Veh.X[mod.id].pu, esp = V3.mano < 0 ? -1 : 1; if (PX) { /* el modelo dice dónde están sus puertas (de delante hacia atrás) */ const ds = PX.map((p, j) => [p, j]).filter(([p]) => !p.lado || p.lado === sd * esp); if (ds.length) xs.splice(0, xs.length, ...ds.map(([p]) => (p.x0 + p.x1) / 2 + 0.5)); m.ps = n ? xs.slice(0, n).map((x, k) => [sd, ds.length ? ds[Math.min(k, ds.length - 1)][1] : 0]) : []; } else m.ps = n ? xs.slice(0, n).map((x) => [sd, 0]) : [];
    const ac = m.ch.acs && m.ch.acs.length ? m.ch.acs[0] : 0;
    const fr = mod.L / 2 + 1.1, vias = [{ x: S.x + f.x * fr + r.x * sd * W, z: S.z + f.z * fr + r.z * sd * W }, { x: S.x + f.x * fr - r.x * sd * W, z: S.z + f.z * fr - r.z * sd * W }];
    for (let k = 0; k < n; k++) {
      const off = xs[k] - 0.5, x = S.x + f.x * off + r.x * sd * W, z = S.z + f.z * off + r.z * sd * W;
      const p = Object.assign({ id: T.cid++, st: 'i', wait: 0, x, y: S.y, z, hx: puerta.x - x, hz: puerta.z - z, hecho: new Set(), puerta, vuelta: { ch: m.ch, dir: 1, c: ac, d: Math.min(m.ch.len * 0.5, Math.max(2, m.d0)) }, vis: { m, px: x, pz: z, y: S.y, vias: rodea ? vias : null }, vias: rodea ? vias.map((q) => ({ x: q.x, z: q.z })) : null }, V3.Gente.nuevo(false));
      const l = Math.hypot(p.hx, p.hz) || 1; p.hx /= l; p.hz /= l; T.peds.push(p); m.pas.push(p);
    }
  }
  function visita(T, m, dt) {
    const A = m.A, S = m.S, ease = (to) => { m.pu += Math.max(-1, Math.min(1, (to - m.pu) / 0.5)) * dt * 2; m.pu = cl(m.pu, 0, 1); };
    if (m.fase === 0) { /* pasa de largo el sitio y frena */
      const u = cl(m.t / m.T, 0, 1), e = 2 * u - u * u, d = m.d0 + (m.dA - m.d0) * e, p = pose(T, m.ch, m.dir, m.c, d); m.x = p.x; m.y = p.y; m.z = p.z; m.hx = p.hx; m.hz = p.hz; m.fr = u > 0.2; m.giro = u > 0.3 ? 1 : 0; if (u >= 1) { m.fase = 1; m.t = 0; m.fr = true; } return; }
    if (m.fase === 1) { m.fr = true; if (m.t > 0.6) { m.fase = 2; m.t = 0; } return; }
    if (m.fase === 2) { /* entra de reversa en la plaza */
      const dur = 3.2 + m.dist / 3.2, u = cl(m.t / dur, 0, 1), t = sm(u), k1 = cl(m.dist * 0.35, 2.6, 7), c1x = A.x - A.hx * k1, c1z = A.z - A.hz * k1, c2x = S.x + S.hx * k1, c2z = S.z + S.hz * k1;
      m.x = bez(A.x, c1x, c2x, S.x, t); m.z = bez(A.z, c1z, c2z, S.z, t); m.y = A.y + (S.y - A.y) * t; const tx = -dbez(A.x, c1x, c2x, S.x, t), tz = -dbez(A.z, c1z, c2z, S.z, t), l = Math.hypot(tx, tz) || 1;
      if (l > 0.05) { m.hx = tx / l; m.hz = tz / l; } m.fr = u > 0.9 || u < 0.1; m.giro = 1;
      if (u >= 1) { m.hx = S.hx; m.hz = S.hz; m.x = S.x; m.z = S.z; m.y = S.y; m.fase = 3; m.t = 0; m.fr = true; m.giro = 0; bajan(T, m); } return; }
    if (m.paso) { /* solo deja a la gente */
      if (m.fase === 3) { m.fr = true; ease(m.t < 3.2 ? 1 : 0); if (m.t > 4 && m.pu < 0.02) { m.fase = 4; m.t = 0; } return; }
      m.fr = false; m.giro = 0; m.dE = Math.min(m.d1 - 2, m.d0 + 1); incorporar(T, m); m.fin = true; return; }
    if (m.fase === 3) { /* se abren las puertas y baja la gente; esperan a que todos vuelvan */
      m.fr = false; const fuera = m.pas.length - m.vuelven, todos = m.pas.length > 0 && fuera <= 0 && m.t > 5; ease(m.t < 2 || m.vuelven > 0 ? (m.pas.length ? 1 : 0) : 0);
      const tope = m.pas.length ? 80 : 6 + (m.l.id % 7); if (todos || m.t > tope) { m.fase = 4; m.t = 0; } return; }
    if (m.fase === 4) { /* cierra las puertas y espera hueco en el carril */
      ease(0); if (m.t < 0.7 || m.pu > 0.02) return; m.fr = true;
      const dE = Math.min(m.d1 - 3, m.dA + 8); if (dE < m.dA - 0.5 || !libre(T, m.ch, m.dir, m.c, dE - 4, 18, 20)) { if (m.t > 25 && dE >= m.dA - 0.5) { /* si no se abre hueco, se va igual */ } else if (m.t < 25) return; }
      m.dE = dE; m.E = pose(T, m.ch, m.dir, m.c, dE); m.fase = 5; m.t = 0; m.R = { x: m.x, z: m.z }; return; }
    /* sale de frente a la calle */
    const E = m.E, R = m.R, dur = 3 + Math.hypot(E.x - R.x, E.z - R.z) / 3.5, u = cl(m.t / dur, 0, 1), t = u * u * (1.6 - 0.6 * u), k1 = cl(Math.hypot(E.x - R.x, E.z - R.z) * 0.35, 3, 7);
    const c1x = R.x + S.hx * k1, c1z = R.z + S.hz * k1, c2x = E.x - E.hx * 4.5, c2z = E.z - E.hz * 4.5;
    m.x = bez(R.x, c1x, c2x, E.x, t); m.z = bez(R.z, c1z, c2z, E.z, t); m.y = S.y + (E.y - S.y) * t; const tx = dbez(R.x, c1x, c2x, E.x, t), tz = dbez(R.z, c1z, c2z, E.z, t), l = Math.hypot(tx, tz) || 1; m.hx = tx / l; m.hz = tz / l; m.fr = false; m.giro = 1;
    if (u >= 1) { incorporar(T, m); if (m.l.res && m.i >= 0) m.l.res.delete(m.i); if (m.lib) m.lib.uso = false; T._pk = null; m.fin = true; }
  }

  const Parqueo = {
    llega,
    paso(T, dt) {
      if (!T.mn || T._pqRef !== T.ref) { T.mn = []; T._pqRef = T.ref; T._pqT = 0; const ed = T.j.edificios; if (ed) for (const l of ed.lotes.values()) if (l.res) l.res = null; }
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
        const m = T.mod[c.kind]; if (!m || !V3.Vista.ve(c.x, c.y, c.z, 30)) continue; const d2 = (c.x - cam.x) ** 2 + (c.y - cam.y) ** 2 + (c.z - cam.z) ** 2, X0 = V3.Veh.X[m.id];
        if (c.pu > 0.02 && d2 < 3600 && X0 && X0.pu && c.ps && c.ps.length) { /* con las puertas partidas del modelo */ T._mat(M, 0, c.x, c.y + 0.02, c.z, c.hx, 0, c.hz, 1, 1, 1); fx.puertas(A, m.id, c.col, c.ps.map((p) => [p[0], p[1], c.pu])); fx.coche(A, m, !!c.fr, c.giro === 2 ? 2 : (c.tipo === 'out' ? -1 : 1) * (c.giro || 0) * V3.mano, null); continue; }
        const q = d2 < 40000 ? 0 : 1, o = q ? m.lejos : m.cerca, i = cnt[c.kind][q]++; if (i >= (q ? 500 : 300)) { cnt[c.kind][q]--; continue; }
        T._mat(M, 0, c.x, c.y + 0.02, c.z, c.hx, 0, c.hz, 1, 1, 1); o.instanceMatrix.array.set(A, i * 16); o.setColorAt(i, c.col); fx.coche(A, m, !!c.fr, c.giro === 2 ? 2 : (c.tipo === 'out' ? -1 : 1) * (c.giro || 0) * V3.mano, null); 
      }
    },
  };
  V3.Parqueo = Parqueo;
})();
