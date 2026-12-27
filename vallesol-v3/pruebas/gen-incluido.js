// genera src/incluidos.js: node gen-incluido.js <html> <malla.json> <id> <nombre> <fn> <costo> <salida.js>
const fs = require('fs'); const a = process.argv;
require('./h.js')(a[2], async ({ p }) => {
  const b64 = fs.readFileSync(a[3]).toString('base64');
  const mod = await p.evaluate(async ([b64, id, nombre, fn, costo, q, opc]) => { const f = new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'm.json'); const l = await V3.Imp.leer([f]); const m = V3.Imp.construir(l, { id, nombre, escala: l.unidad * (JSON.parse(opc).fe || 1), esLimp: l.unidad, giro: 0, costo: +costo, fn, txt: q, ...JSON.parse(opc) }); m.txt = q; m.fecha = 1; return m; }, [b64, a[4], a[5], a[6], a[7], a[9] || '', a[10] || '{}']);
  const prev = fs.existsSync(a[8]) ? fs.readFileSync(a[8], 'utf8') : ''; const lista = []; const m = /window\.V3\.ModelosIncluidos = (\[[\s\S]*\]);/.exec(prev); if (m) { try { for (const x of JSON.parse(m[1])) if (x.id !== mod.id) lista.push(x); } catch (e) {} }
  lista.push(mod); fs.writeFileSync(a[8], 'window.V3.ModelosIncluidos = ' + JSON.stringify(lista) + ';\n'); console.log('incluido', mod.id, mod.w, mod.d, mod.h, mod.tris, Math.round((mod.v.length + mod.i.length + mod.c.length) / 1024) + ' KB');
});
