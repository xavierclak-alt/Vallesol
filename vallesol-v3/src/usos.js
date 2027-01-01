/* Vallesol v3 — objetos que la gente usa (sistema común):
   cada objeto anuncia qué se puede hacer con él (sentarse, jugar, mirar) y quién puede hacerlo;
   la gente elige uno al azar entre los que le sirven. Lo usan los parques (sentir.js) y servirá para calles y paradas. */
(function () {
  const V3 = window.V3, R = Math.random;
  /* e = nombre del elemento; k = acción; para = quién (nino/adulto/todos); t = [mínimo, extra] de segundos que se queda */
  const REGISTRO = {
    banca: { k: 'sent', para: 'adulto', t: [6, 14] }, mesa: { k: 'sent', para: 'adulto', t: [8, 16], lados: 1.5 },
    fogata: { k: 'sent', para: 'todos', t: [30, 60], lados: 1.7 }, /* campamentos (sinhogar.js): se sientan junto al barril con fuego */
    fuente: { k: 'mira', para: 'todos', t: [3, 6], dv: 4.5 },
    infantil: { k: 'jugar', para: 'nino', t: [6, 12], sal: [4, 3] }, baloncesto: { k: 'jugar', para: 'nino', t: [6, 12], sal: [4, 3] },
    futbol: { k: 'jugar', para: 'nino', t: [6, 12], sal: [4, 3] }, patinaje: { k: 'jugar', para: 'nino', t: [6, 12], sal: [4, 3] },
    gimnasio: { k: 'jugar', para: 'adulto', t: [6, 12], sal: [2, 1] }
  };
  function elegir(props, w) {
    const nino = w.tipo === 'nino', L = props.filter((p) => REGISTRO[p.e]); if (!L.length) return null;
    const ok = L.filter((p) => { const r = REGISTRO[p.e].para; return r === 'todos' || (nino ? r === 'nino' : r === 'adulto'); }), A = ok.length ? ok : L, p = A[(R() * A.length) | 0], r = REGISTRO[p.e];
    if (r.lados) { const s = R() < 0.5 ? -1 : 1; return { k: r.k, u: p.u, v: p.v, dv: s * r.lados, a: s > 0 ? Math.PI : 0, t: r.t }; }
    return { k: r.k, u: p.u, v: p.v, a: p.a, dv: r.dv || (r.sal ? (R() - 0.5) * r.sal[1] : 0), dx: r.sal ? (R() - 0.5) * r.sal[0] : 0, t: r.t };
  }
  /* bancas de la calle: las anota callelugar al dibujarlas; el peatón de la acera se sienta si pasa cerca */
  const CEL = 12, G = new Map();
  function registrar(x, z, y, fx, fz) {
    const k = Math.round(x * 2) + ',' + Math.round(z * 2); if (G.has(k)) return; const b = { k, x, z, y, fx, fz, ocupada: 0 }; G.set(k, b);
  }
  function bancaCerca(t, p) {
    if (!G.size) return null; let best = null, bd = 4 * 4;
    for (const b of G.values()) { const dx = p.x - b.x, dz = p.z - b.z, d = dx * dx + dz * dz; if (d < bd && (!b.ocupada || t.t - b.ocupada > 8)) { bd = d; best = b; } }
    if (best && !(t.j.calles && t.j.calles.cercano(best.x, best.z, 14))) { G.delete(best.k); return null; } /* la calle ya no está */
    return best;
  }
  V3.Usos = { REGISTRO, elegir, registrar, bancaCerca, _G: G };
})();
