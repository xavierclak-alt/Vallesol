// manzana cerrada por 4 calles repartida entera: hay lotes de esquina; mide quién conserva parqueo trasero (filtro de 26 m)
// node esquinas-parqueo.js <html> [sin-medianeras|sin-26|sin-medianeras-sin-26]   (mide por separado la regla de medianeras y el filtro de 26 m)
const SIN = process.argv[3] || ''; require('./h.js')(process.argv[2], async ({ p }) => {
  console.log(await p.evaluate(async (SIN_) => {
    const j = vallesol; await j.cargarCiudad({ reg: { seed: 12345, agua: 0, mundo: 'llanura', estilo: 'caribe', dinero: 'inf' }, sx: 4, sy: 4, nombre: 'E', nueva: true }); j.vel = 0; j.sim.ilimitado = true; window.__av = []; const a0 = j.aviso.bind(j); j.aviso = (t) => { __av.push(t); a0(t); };
    const P = [[400, 400], [720, 400], [720, 720], [400, 720], [400, 400]]; for (let i = 0; i < 4; i++) { j.setTool({ k: 'via', tipo: 'calle' }); j._trazarMulti([{ x: P[i][0], z: P[i][1] }, { x: P[i + 1][0], z: P[i + 1][1] }]); }
    j.manz.recalc(); j.setTool({ k: 'lote', m: 'hilera', zona: 1 }); document.getElementById('rzDens').value = 2; const ll = document.getElementById('rzLlenar'); if (ll) ll.value = 'toda';
    j._loteClick({ x: 560, z: 560, y: j.mundo.heightAt(560, 560) });
    const dbg = { av: window.__av, man: j.manz.manuales.length, C: !!j.manz.contornoEn(560, 560), propia: j.mundo.propia(600, 600), chains: j.calles.chains.length, ent: j._entera && j._entera() };
    if (/medianeras/.test(SIN_)) V3.cierraCuadra = () => false; if (/-26/.test(SIN_)) { const c0 = j.calles.cercano.bind(j.calles); j.calles.cercano = (x, z, r, f) => (r === 70 ? { borde: 0 } : c0(x, z, r, f)); } /* mide solo el filtro de 26 m */
    const ps = j.manz.parcelas.filter((q) => q.zona && q.estado === 'vacio'); let esq = 0; const r = { dbg, parcelas: ps.length, construidos: 0, esq: 0, conParqueo: { esq: 0, otros: 0 }, sinParqueo: { esq: 0, otros: 0 }, dist: [] };
    for (const q of ps) { try { const l = V3.loteDe([q], V3.Manzanas, j.manz); if (l && /medianeras/.test(SIN_)) l.hilera = false; if (!l || j.edificios.construir(l) === false) continue; r.construidos++; const e = !!l.esq; if (e) r.esq++; const tiene = /nivel/.test((l.info && l.info.parking) || ''); r[tiene ? 'conParqueo' : 'sinParqueo'][e ? 'esq' : 'otros']++; if (r.dist.length < 6) { const m = l.front[l.front.length >> 1], c = j.calles.cercano(m[0] + l.nM[0] * 14, m[1] + l.nM[1] * 14, 60, (ch) => V3.TIPOS_VIA[ch.tipo].lotes); r.dist.push([e ? 'esq' : 'lote', Math.round(l.d), tiene ? 'parqueo' : 'jardín', c ? +c.borde.toFixed(1) : null]); } } catch (e) { r.err = e.message.slice(0, 80); } }
    return JSON.stringify(r);
  }, SIN));
}, { w: 300, h: 200 });
