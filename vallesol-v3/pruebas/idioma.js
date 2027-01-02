// Prueba breve de idiomas: node idioma.js /ruta/salida.html
// Comprueba que el inglés traduce la portada y las frases armadas, que el español vuelve intacto y que no hay errores.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('vs3_idioma', 'en'));
  await p.goto('file://' + require('path').resolve(process.argv[2]));
  await p.waitForFunction('window.V3 && V3.Idioma && document.getElementById("bNueva")', null, { timeout: 60000 });
  const T = (s) => p.evaluate((s) => V3.Idioma.t(s), s);
  const casos = { 'Calle 12': '12 Street', 'Autopista 3': 'Highway 3', 'Avenida Duarte': 'Duarte Avenue', 'Nueva ciudad': 'New city', 'Densidad media': 'Medium density', 'Comisaría: Ⓥ 12.000 · mantenimiento Ⓥ 150/día': 'Police station: Ⓥ 12.000 · upkeep Ⓥ 150/day', 'La ciudad supera los 5.000 habitantes': 'The city passes 5.000 residents', 'Cajón de concreto': 'Concrete box girder', 'Casa sin traducción': 'Casa sin traducción' };
  let mal = 0;
  for (const [es, en] of Object.entries(casos)) { const r = await T(es); if (r !== en) { mal++; console.log('MAL', es, '=>', r); } }
  const txt = await p.evaluate(() => document.getElementById('bNueva').textContent.trim());
  if (txt !== 'New city') { mal++; console.log('MAL portada', txt); }
  await p.evaluate(() => V3.Idioma.poner('es'));
  const txt2 = await p.evaluate(() => document.getElementById('bNueva').textContent.trim());
  if (txt2 !== 'Nueva ciudad') { mal++; console.log('MAL volver al español', txt2); }
  console.log(mal ? 'FALLA ' + mal : 'IDIOMA OK', 'ERRORES', errs.length, errs.slice(0, 3));
  await b.close(); process.exit(mal || errs.length ? 1 : 0);
})();
