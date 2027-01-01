/* Vallesol v3 — menús de tres niveles (riel → categorías → fichas), modo alcalde / modo dios y diseñador de vías. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id);
  /* zonificar = dibujar lotes libres (forma) de un tipo de zona (uso principal + secundario): se eligen por separado */
  const TIPOS = [[1, '🏠', 'Residencial', 'Casas y edificios de vivienda.'], [11, '🏘️', 'Casas en hilera', 'Casas angostas pegadas pared con pared, con patio atrás y entrada por la calle.'], [2, '🏬', 'Comercial', 'Tiendas y centros comerciales.'], [10, '🏢', 'Oficinas', 'Torres y edificios de oficinas (comercial de alta densidad; exige buen valor del suelo).'], [3, '🏭', 'Industrial', 'Granjas, naves y fábricas.'],
    [4, '🏙️', 'Casa sobre tienda', 'Mixto: tiendas abajo y apartamentos arriba (40 % comercial).'], [5, '🏢', 'Oficina con vivienda', 'Mixto: oficinas o tiendas con apartamentos en las plantas altas (40 % vivienda).'],
    [6, '🚜', 'Fábrica con tienda', 'Mixto: granja con su tiendita, almacén con oficinas, fábrica con showroom (25 % comercial).'], [7, '🛠️', 'Taller con casa', 'Mixto: nave o taller con la vivienda del dueño atrás (25 % vivienda).'],
    [8, '📦', 'Tienda con bodega', 'Mixto: tienda al frente y bodega o taller atrás (25 % industrial).'], [9, '🏡', 'Casa con taller', 'Mixto: vivienda con taller artesanal atrás (25 % industrial).']];
  function menuAlcalde() {
    const calles = Object.values(V3.PERFILES).filter((tp) => !tp.derivado).sort((a, b) => (a.custom ? 1 : 0) - (b.custom ? 1 : 0)).map((tp) => ({ id: 'via-' + tp.id, icon: tp.id === 'paseo' || tp.id === 'pasaje' ? '🚶' : tp.id === 'callejon' ? '🧱' : tp.tranvia ? '🚋' : tp.ciclo ? '🚲' : tp.carriles >= 4 ? '🛣️' : '🛤️', nombre: tp.nombre, perfil: tp.id, desc: tp.desc || 'Vía diseñada por ti.', tool: { k: 'via', tipo: tp.id } }));
    calles.push({ id: 'disenar', icon: '➕', nombre: 'Diseñar vía…', desc: 'Arma un perfil: carriles, parqueo por lado, ciclovía, tranvía, aceras y árboles.', accion: 'disenar' });
    return [
      { id: 'comprar', icon: '🗺️', aro: '#e0b84a', nombre: 'Comprar terreno', desc: 'Compra parcelas vecinas de la región para ampliar la ciudad.', accion: 'comprar' },
      { id: 'paisaje', icon: '⛰️', aro: '#4caf50', nombre: 'Paisaje', subs: [
        { icon: '🏔️', nombre: 'Terreno', items: [
          { id: 'subir', icon: '⬆️', nombre: 'Subir terreno', desc: 'Mantén pulsado para levantar el suelo.', tool: { k: 'terreno', m: 'up' } },
          { id: 'bajar', icon: '⬇️', nombre: 'Bajar terreno', desc: 'Mantén pulsado para excavar. Bajo el nivel del mar se forma agua.', tool: { k: 'terreno', m: 'down' } },
          { id: 'nivelar', icon: '➖', nombre: 'Nivelar', desc: 'Aplana a la altura donde empiezas.', tool: { k: 'terreno', m: 'level' } },
          { id: 'repElev', icon: '🛠️', nombre: 'Reparar elevados', desc: 'Alisa el terreno junto a pasos elevados y puentes (mesetas y escalones de partidas viejas).', accion: 'repararElev' },
          { id: 'suavizar', icon: '〰️', nombre: 'Suavizar', desc: 'Suaviza las pendientes.', tool: { k: 'terreno', m: 'smooth' } }] },
        { icon: '🌊', nombre: 'Costa', items: [
          { id: 'playa2', icon: '🏖️', nombre: 'Playa', desc: 'Pasa el pincel por la costa: suaviza la pendiente y deja arena y aguas poco profundas.', tool: { k: 'terreno', m: 'playa' } },
          { id: 'sombrillas', icon: '⛱️', nombre: 'Sombrillas', desc: 'Pinta sombrillas y tumbonas sobre la arena. Ⓥ 4 cada una; se quitan con Talar.', tool: { k: 'flora', m: 'sombrilla' } },
          { id: 'malecon', icon: '🌊', nombre: 'Malecón', desc: 'Paseo marítimo con muro, farolas, bancos, palmeras y escaleras a la arena. Traza a lo largo de la orilla: el muro se pone solo del lado del agua.', perfil: 'malecon', tool: { k: 'via', tipo: 'malecon' } }] },
        { icon: '🌳', nombre: 'Flora', items: [
          { id: 'roble', icon: '🌳', nombre: 'Árboles del lugar', desc: 'Pinta la mezcla de árboles y arbustos propia de esta ciudad.', tool: { k: 'flora', m: 'plantar' } },
          { id: 'conifera', icon: '🌲', nombre: 'Plantar coníferas', desc: 'Pinta coníferas.', tool: { k: 'flora', m: 'plantar', kind: 1 } },
          { id: 'palma', icon: '🌴', nombre: 'Plantar palmeras', desc: 'Pinta palmeras.', tool: { k: 'flora', m: 'plantar', kind: 2 } },
          { id: 'cipres', icon: '🌲', nombre: 'Cipreses', desc: 'Altos y estrechos.', tool: { k: 'flora', m: 'plantar', kind: 10 } },
          { id: 'olivo', icon: '🌳', nombre: 'Olivos', desc: 'Bajos, de copa gris verdosa.', tool: { k: 'flora', m: 'plantar', kind: 15 } },
          { id: 'acacia', icon: '🌳', nombre: 'Acacias', desc: 'Copa plana y ancha.', tool: { k: 'flora', m: 'plantar', kind: 11 } },
          { id: 'jacaranda', icon: '🌳', nombre: 'Jacarandás', desc: 'En flor, de color violeta.', tool: { k: 'flora', m: 'plantar', kind: 13 } },
          { id: 'cerezo', icon: '🌸', nombre: 'Cerezos', desc: 'En flor, de color rosa.', tool: { k: 'flora', m: 'plantar', kind: 12 } },
          { id: 'bambu', icon: '🎋', nombre: 'Bambú', desc: 'Matas altas de cañas.', tool: { k: 'flora', m: 'plantar', kind: 14 } },
          { id: 'talar', icon: '🪓', nombre: 'Talar', desc: 'Quita árboles.', tool: { k: 'flora', m: 'talar' } }] }] },
      { id: 'zonas', icon: '🏘️', aro: '#9ccc3c', nombre: 'Zonas', subs: [
        { icon: '📐', nombre: 'Lotes', items: [
          { id: 'lt_edit', icon: '✏️', nombre: 'Cambiar un lote', desc: 'Toca un lote para ponerle los ajustes de «Cambiar». Si tenía edificio, se reconstruye.', tool: { k: 'lote', m: 'editar' } },
          { id: 'lt_quitar', icon: '🧹', nombre: 'Quitar lote', desc: 'Borra el lote (y su edificio) bajo el cursor.', tool: { k: 'lote', m: 'quitar' } },
          { id: 'lt_copia', icon: '💧', nombre: 'Copiar un lote', desc: 'Toca un lote que te guste y luego dibuja otros iguales.', gota: 1, tool: { k: 'lote', m: 'editar' } }] },
        { icon: '🗺️', nombre: 'Distritos', items: [1, 2, 3, 4, 5, 6].map((n) => ({ id: 'dist' + n, icon: ['🟥', '🟦', '🟨', '🟩', '🟪', '🩵'][n - 1], nombre: 'Distrito ' + n, desc: 'Pinta un distrito para darle nombre, once políticas propias y sus propias comisarías, escuelas u hospitales. Se manejan en Gobierno → Distritos.', tool: { k: 'distrito', n } })).concat([{ id: 'distQ', icon: '🧹', nombre: 'Quitar distrito', desc: 'Borra el distrito pintado.', tool: { k: 'distrito', n: 0 } }]) } ] },
      { id: 'transporte', icon: '🛣️', aro: '#9a6fc0', nombre: 'Transporte', subs: [
        { icon: '🛤️', nombre: 'Calles', items: calles },
        { icon: '🛣️', nombre: 'Autopistas', items: [{ id: 'autopista', icon: '🛣️', nombre: 'Autopista', desc: 'Cuatro carriles con barrera central y barandas. No se cruza a nivel: usa un intercambio, o pásala por encima con Elevada (Re Pág). Las calles pueden terminar en ella con un enlace de entrada y salida.', tool: { k: 'via', tipo: 'autopista' } }, { id: 'ic_diamante', icon: V3.INTERCAMBIOS.diamante.icon, nombre: V3.INTERCAMBIOS.diamante.nombre, desc: V3.INTERCAMBIOS.diamante.desc + ' ', tool: { k: 'inter', tipo: 'diamante' } }, { id: 'ic_trebol', icon: V3.INTERCAMBIOS.trebol.icon, nombre: V3.INTERCAMBIOS.trebol.nombre, desc: V3.INTERCAMBIOS.trebol.desc, tool: { k: 'inter', tipo: 'trebol' } }, { id: 'ic_trompeta', icon: V3.INTERCAMBIOS.trompeta.icon, nombre: V3.INTERCAMBIOS.trompeta.nombre, desc: V3.INTERCAMBIOS.trompeta.desc, tool: { k: 'inter', tipo: 'trompeta' } }, { id: 'ic_turbina', icon: V3.INTERCAMBIOS.turbina.icon, nombre: V3.INTERCAMBIOS.turbina.nombre, desc: V3.INTERCAMBIOS.turbina.desc, tool: { k: 'inter', tipo: 'turbina' } }, { id: 'ic_apilado', icon: V3.INTERCAMBIOS.apilado.icon, nombre: V3.INTERCAMBIOS.apilado.nombre, desc: V3.INTERCAMBIOS.apilado.desc, tool: { k: 'inter', tipo: 'apilado' } }] },
        { icon: '🚆', nombre: 'Tren', items: [{ id: 'rail', icon: '🚆', nombre: 'Vía de tren', desc: 'Traza ferrocarril. Se une a la línea de la región.', tool: { k: 'via', tipo: 'rail' } }, { id: 'trenP', icon: '🚉', nombre: 'Estaciones de tren', desc: 'PASO 1: coloca estaciones de tren sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Línea de tren».', tool: { k: 'bus', tipo: 'tren', modo: 'parada' } }, { id: 'tren', icon: '🚉', nombre: 'Línea de tren (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Pon estaciones (8.000 Ⓥ) junto a una vía de tren de la región. Los trenes recorren la línea y la gente a 300 m la usa.', tool: { k: 'bus', tipo: 'tren' } }, { id: 'trenC', icon: '🏢', nombre: 'Talleres de trenes', desc: 'Cada línea lleva 2 trenes sin talleres; con talleres (25.000 Ⓥ) caben 6 más. Solar libre junto a una vía de tren (24 × 16 m).', tool: { k: 'bus', tipo: 'tren', modo: 'cochera' } }, { id: 'cargaP', icon: '🚂', nombre: 'Estaciones de carga', desc: 'PASO 1: coloca estaciones de carga sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Tren de carga».', tool: { k: 'bus', tipo: 'carga', modo: 'parada' } }, { id: 'carga', icon: '🚂', nombre: 'Tren de carga (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Estaciones de carga (10.000 Ⓥ) junto a una vía de tren: grúa pórtico, contenedores, silos y almacén. Los trenes de mercancías sirven a la industria a 300 m y a los puertos cercanos; un puerto con estación de carga rinde un 60 % más. No transportan pasajeros.', tool: { k: 'bus', tipo: 'carga' } }] },
        { icon: '🚌', nombre: 'Autobús', items: [{ id: 'busP', icon: '🚌', nombre: 'Paradas de autobús', desc: 'PASO 1: coloca paradas de autobús sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Línea de autobús».', tool: { k: 'bus', modo: 'parada' } }, { id: 'bus', icon: '🚌', nombre: 'Línea de autobús (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Haz clic junto a una calle para poner paradas. Enter o doble clic en la última parada termina la línea. Los buses recorren la ruta y las casas a 150 m de una parada la usan.', tool: { k: 'bus' } }, { id: 'busC', icon: '🏢', nombre: 'Cochera de autobuses', desc: 'Cada línea lleva 2 buses sin cochera; con cochera (8.000 Ⓥ) caben 10 más repartidos entre las líneas. Ponla en un solar libre junto a una calle (24 × 16 m).', tool: { k: 'bus', tipo: 'bus', modo: 'cochera' } }] },
        { icon: '🚋', nombre: 'Tranvía', items: [{ id: 'tramP', icon: '🚋', nombre: 'Paradas de tranvía', desc: 'PASO 1: coloca paradas de tranvía sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Línea de tranvía».', tool: { k: 'bus', tipo: 'tranvia', modo: 'parada' } }, { id: 'tram', icon: '🚋', nombre: 'Línea de tranvía (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Haz clic en una calle con carril de tranvía (Transporte → Calles → Calle con tranvía) para poner andenes (2.500 Ⓥ). Los tranvías recorren solo calles con tranvía. Enter o doble clic en la última termina la línea.', tool: { k: 'bus', tipo: 'tranvia' } }, { id: 'tramC', icon: '🏢', nombre: 'Cochera de tranvías', desc: 'Cada línea lleva 2 tranvías sin cochera; con cochera (10.000 Ⓥ) caben 6 más. Ponla en un solar libre junto a una calle (24 × 16 m).', tool: { k: 'bus', tipo: 'tranvia', modo: 'cochera' } }] },
        { icon: '⛴️', nombre: 'Ferry y elevados', items: [{ id: 'ferryP', icon: '⛴️', nombre: 'Muelles de ferry', desc: 'PASO 1: coloca muelles de ferry sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Ferry».', tool: { k: 'bus', tipo: 'ferry', modo: 'parada' } }, { id: 'ferry', icon: '⛴️', nombre: 'Ferry (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Toca la orilla para poner muelles (Ⓥ 7.000). El barco busca solo el camino por agua profunda y sirve a 320 m. Enter o doble toque en el último termina la línea.', tool: { k: 'bus', tipo: 'ferry' } }, { id: 'monoP', icon: '🚝', nombre: 'Estaciones de monorriel', desc: 'PASO 1: coloca estaciones de monorriel sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Monorriel».', tool: { k: 'bus', tipo: 'mono', modo: 'parada' } }, { id: 'mono', icon: '🚝', nombre: 'Monorriel (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Toca calles de dos carriles o más para poner estaciones elevadas (Ⓥ 9.000, más Ⓥ 45 por metro). La viga va por encima de la calle y no quita carriles. Sirve a 270 m.', tool: { k: 'bus', tipo: 'mono' } }, { id: 'teleP', icon: '🚡', nombre: 'Estaciones de teleférico', desc: 'PASO 1: coloca estaciones de teleférico sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Teleférico».', tool: { k: 'bus', tipo: 'tele', modo: 'parada' } }, { id: 'tele', icon: '🚡', nombre: 'Teleférico (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Toca terreno libre para poner estaciones (Ⓥ 5.000, más Ⓥ 15 por metro). El cable va recto y pasa por encima de edificios, ríos y lomas. Sirve a 240 m y atrae turistas.', tool: { k: 'bus', tipo: 'tele' } }] },
        { icon: '🚦', nombre: 'Normas', items: [{ id: 'perfilVia', icon: '📈', nombre: 'Perfil de vía', desc: 'Toca un nodo: fija su altura (cota), arrástrala en la sección, copia la de otra vía, alinéala al vecino o suaviza. Entre dos cotas la vía es recta; pendiente en colores y aviso de choques.', tool: { k: 'perfil' } }, { id: 'nv30', icon: '<b class="limS">30</b>', nombre: 'Límite 30', desc: 'Zona tranquila: muchos menos accidentes y ruido, pero los viajes tardan más. Toca una calle o arrastra por varias. Ⓥ 60 por tramo.', tool: { k: 'norma', m: 'vel', v: 30 } }, { id: 'nv50', icon: '<b class="limS">50</b>', nombre: 'Límite 50', desc: 'El límite normal de una calle. En una avenida la hace más segura. Toca una calle o arrastra por varias. Ⓥ 60 por tramo.', tool: { k: 'norma', m: 'vel', v: 50 } }, { id: 'nv70', icon: '<b class="limS">70</b>', nombre: 'Límite 70', desc: 'Avenida rápida: ahorra tiempo y suben los accidentes. Toca una calle o arrastra por varias. Ⓥ 60 por tramo.', tool: { k: 'norma', m: 'vel', v: 70 } }, { id: 'nv90', icon: '<b class="limS">90</b>', nombre: 'Límite 90', desc: 'Para carreteras. En una calle con casas es peligroso. Toca una calle o arrastra por varias. Ⓥ 60 por tramo.', tool: { k: 'norma', m: 'vel', v: 90 } }, { id: 'nv110', icon: '<b class="limS">110</b>', nombre: 'Límite 110', desc: 'Para autopistas. Toca una calle o arrastra por varias. Ⓥ 60 por tramo.', tool: { k: 'norma', m: 'vel', v: 110 } }, { id: 'nv0', icon: '↩️', nombre: 'Quitar límite', desc: 'La calle vuelve a su límite normal.', tool: { k: 'norma', m: 'vel', v: 0 } }, { id: 'carrilbus', icon: '🚌', nombre: 'Carril bus', desc: 'Reserva el carril de afuera para los autobuses en calles de dos carriles por sentido: van más rápido y llevan más gente, pero queda un carril menos para los autos. Toca otra vez para quitarlo. Ⓥ 14 por metro.', tool: { k: 'norma', m: 'bus' } }, { id: 'peaje', icon: '🛂', nombre: 'Peaje', desc: 'Pórtico que cobra a cada auto (Ⓥ 6.000). Quien puede se desvía por otra calle. El precio se cambia en ⚖️ Gobierno → Tránsito.', tool: { k: 'norma', m: 'peaje' } }] },
        { icon: '🚧', nombre: 'Reparar', items: V3.Servicios.items('cl').concat([{ id: 'reasfaltar', icon: '🛠️', nombre: 'Reasfaltar', desc: 'Deja como nueva la calle que toques. Cuanto más rota, más cuesta. Arrastra para varias.', tool: { k: 'norma', m: 'asfalto' } }]) },
        { icon: '📋', nombre: 'Líneas', items: [{ id: 'lineas', icon: '📋', nombre: 'Panel de líneas', desc: 'Crea líneas de metro, tren, tranvía, autobús, ferry, monorriel y teleférico, cámbiales nombre y color, añade o quita paradas y estaciones, y elige cuántos vehículos circulan.', accion: 'lineas' }] },
        { icon: '⚓', nombre: 'Puertos y aeropuertos', items: V3.Servicios.items('tp') },
        { icon: '🚇', nombre: 'Metro', items: [{ id: 'metP', icon: '🚇', nombre: 'Estaciones de metro', desc: 'PASO 1: coloca estaciones de metro sueltas, cada una con su nombre y su costo (ver el precio en la ficha del tipo). Después las unes en «Línea de metro».', tool: { k: 'bus', tipo: 'metro', modo: 'parada' } }, { id: 'met', icon: '🚇', nombre: 'Línea de metro (unir paradas)', desc: 'PASO 2: toca paradas ya colocadas, en orden (una parada puede servir a varias líneas); Enter, tocar la última otra vez o «Terminar línea» cierra. Entradas en la acera (6.000 Ⓥ) y estación bajo tierra; el túnel y los trenes se ven con la tecla X. Cubren 250 m. Enter o doble clic en la última termina la línea.', tool: { k: 'bus', tipo: 'metro' } }, { id: 'metC', icon: '🏢', nombre: 'Talleres de metro', desc: 'Cada línea lleva 2 trenes de metro sin talleres; con talleres (20.000 Ⓥ) caben 8 más. Solar libre junto a una calle (24 × 16 m).', tool: { k: 'bus', tipo: 'metro', modo: 'cochera' } }, { id: 'met_sup', icon: '🚉', nombre: 'Metro: estación de superficie', desc: 'Estación a nivel con andenes, marquesina y pasarela (6.000 Ⓥ). Una línea puede mezclar estaciones subterráneas y de superficie: entre ellas el tren sube o baja por una rampa con portal y trinchera. Haz clic en terreno libre.', tool: { k: 'bus', tipo: 'metro', sup: true } }] } ] },
      { id: 'publicos', icon: '⚡', aro: '#d4b43a', nombre: 'Servicios públicos', subs: [
        { icon: '⚡', nombre: 'Energía', items: V3.Servicios.items('en') },
        { icon: '💧', nombre: 'Agua', items: V3.Servicios.items('ag') },
        { icon: '🗑️', nombre: 'Basura', items: V3.Servicios.items('ba') }] },
      { id: 'ciudad', icon: '🏛️', aro: '#e08a3a', nombre: 'Servicios a la ciudad', subs: [
        { icon: '🚓', nombre: 'Seguridad', items: V3.Servicios.items('se') },
        { icon: '🎓', nombre: 'Educación', items: V3.Servicios.items('ed') },
        { icon: '🏥', nombre: 'Salud', items: V3.Servicios.items('sa') },
        { icon: '⚰️', nombre: 'Cementerios', items: V3.Servicios.items('fu') },
        { icon: '🛡️', nombre: 'Emergencias', items: V3.Servicios.items('em') },
        { icon: '📢', nombre: 'Publicidad', items: V3.Servicios.items('pu') },
        { icon: '📮', nombre: 'Correo e internet', items: V3.Servicios.items('cm') },
        { icon: '🌷', nombre: 'Parques', items: V3.Servicios.items('pa') },
        ...V3.Servicios.menuParques(),
        ...V3.Servicios.menuCampus(),
        { icon: '🎭', nombre: 'Cultura', items: V3.Servicios.items('cu') },
        { icon: '🏛️', nombre: 'Gobierno', items: V3.Servicios.items('go') },
        { icon: '🗽', nombre: 'Únicos', items: V3.Servicios.items('un') },
        { icon: '📦', nombre: 'Modelos importados', items: V3.Imp.items() }] },
      V3.menuComercios(),
      { id: 'gestion', icon: '⚖️', aro: '#4fc3b5', nombre: 'Gobierno', desc: 'Alcalde y elecciones, leyes, distritos, emergencias, invierno, correo e internet, turismo, crimen, cementerios, industria, vecinos, calles y tránsito.', accion: 'gobierno' },
      { id: 'demoler', icon: '🚜', aro: '#5a8fd0', nombre: 'Demoler', subs: [{ icon: '🚜', nombre: 'Demoler', items: [
        { id: 'dm_todo', icon: '🚜', nombre: 'Todo', desc: 'Demuele lo que haya bajo el cursor: calle, edificio o servicio.', tool: { k: 'demoler', m: 'todo' } },
        { id: 'dm_calle', icon: '🛣️', nombre: 'Calles', desc: 'Solo demuele calles.', tool: { k: 'demoler', m: 'calle' } },
        { id: 'dm_edif', icon: '🏢', nombre: 'Edificios', desc: 'Solo demuele el edificio señalado.', tool: { k: 'demoler', m: 'edificio' } },
        { id: 'dm_zona', icon: '▦', nombre: 'Zonas', desc: 'Quita la zona y el edificio que la ocupa. No toca las calles.', tool: { k: 'demoler', m: 'zona' } },
        { id: 'dm_arbol', icon: '🌳', nombre: 'Árboles', desc: 'Quita los árboles bajo el cursor.', tool: { k: 'demoler', m: 'arbol' } }] }] },
      { id: 'mover', icon: '🧲', aro: '#5a8fd0', nombre: 'Mover y girar', subs: [{ icon: '🧲', nombre: 'Mover y girar', items: [
        { id: 'mv_mover', icon: '🧲', nombre: 'Mover', desc: 'Levanta un servicio o un edificio y suéltalo en otro sitio. Los servicios se giran con R (o ⟲ ⟳); un edificio de lote va a otra parcela libre de su zona.', tool: { k: 'mover', m: 'mover' } },
        { id: 'mv_girar', icon: '🔄', nombre: 'Girar', desc: 'Un clic gira un servicio 90°; en un edificio de lote cambia el frente al siguiente lado que da a una calle.', tool: { k: 'mover', m: 'girar' } }] }] },
      { id: 'nombres', icon: '🏷️', aro: '#e0b84a', nombre: 'Nombres', subs: [{ icon: '🏷️', nombre: 'Calles y barrios', items: [
        { id: 'nm_nombrar', icon: '✏️', nombre: 'Nombrar', desc: 'Haz clic en una calle o en un barrio para ponerle el nombre que quieras (o devolverle el automático).', tool: { k: 'nombrar' } },
        { id: 'nm_ver', icon: '👁️', nombre: 'Mostrar / ocultar etiquetas', desc: 'Nombres de calles y barrios sobre el mapa (tecla N).', accion: 'nombres' }] }] },
      { id: 'explorar', icon: '🚘', aro: '#e08a4a', nombre: 'Explorar', subs: menuExplorar() },
      { id: 'inspeccionar', icon: '🔍', aro: '#9fd8ff', nombre: 'Inspeccionar', tool: { k: 'inspeccionar' }, desc: 'Haz clic en un edificio, calle, parcela o terreno para ver sus datos.' },
    ];
  }
  /* bajar a la calle: manejar, seguir a alguien o hacer fotos */
  function menuExplorar() {
    return [{ icon: '🚗', nombre: 'Manejar', items: V3.Manejo.menu() },
      { icon: '👤', nombre: 'Vecinos', items: [
        { id: 'ex_seguir', icon: '👤', nombre: 'Seguir a un ciudadano', desc: 'Toca una casa, un trabajo o a alguien que camine: verás quién es, dónde trabaja y su día, y la cámara irá con esa persona.', tool: { k: 'ciudadano' } },
        { id: 'ex_azar', icon: '🎲', nombre: 'Al azar', desc: 'Conoce a un vecino cualquiera de la ciudad.', accion: 'ciudAzar' },
        { id: 'ex_auto', icon: '🎬', nombre: 'Automático', desc: 'La cámara baja a la calle y va saltando sola de una persona a un auto, un autobús o un tren, sin interfaz. Toca la pantalla para ver los botones.', accion: 'auto' }] },
      { icon: '📷', nombre: 'Foto', items: [{ id: 'ex_foto', icon: '📷', nombre: 'Modo foto', desc: 'Esconde la interfaz y baja la cámara hasta la calle. Elige hora, lente, clima, filtro y formato, y guarda o comparte la foto.', accion: 'foto' }] }];
  }
  function menuDios() {
    const hora = (h, n, ic) => ({ id: 'h' + h, icon: ic, nombre: n, desc: 'Fija la hora del día.', accion: 'hora', arg: h });
    return [
      { id: 'd_paisaje', icon: '⛰️', aro: '#4caf50', nombre: 'Paisaje', subs: menuAlcalde().find((m) => m.id === 'paisaje').subs },
      { id: 'd_desastres', icon: '🌪️', aro: '#7a6ad0', nombre: 'Desastres', subs: V3.Des.menu() },
      { id: 'd_destruir', icon: '💥', aro: '#c0503a', nombre: 'Destruir', tool: { k: 'destruir' }, desc: 'Pincel que arrasa calles y zonas.' },
      { id: 'd_explorar', icon: '🚘', aro: '#e08a4a', nombre: 'Explorar', subs: menuExplorar() },
      { id: 'd_inspeccionar', icon: '🔍', aro: '#9fd8ff', nombre: 'Inspeccionar', tool: { k: 'inspeccionar' }, desc: 'Haz clic en cualquier elemento para ver sus datos.' },
      { id: 'd_tiempo', icon: '🌗', aro: '#5a8fd0', nombre: 'Día y noche', subs: [{ icon: '🌗', nombre: 'Hora', items: [hora(7, 'Amanecer', '🌅'), hora(12, 'Mediodía', '☀️'), hora(18, 'Atardecer', '🌇'), hora(23, 'Noche', '🌙'), { id: 'cong', icon: '⏯️', nombre: 'Congelar / seguir', accion: 'congelar' }] }] },
    ];
  }

  /* el riel lleva siete categorías con nombre; lo que no se construye (explorar, gobierno, inspeccionar) vive en Menú, en la ficha de la ciudad o al tocar un edificio */
  /* zonificar: una pestaña por uso; dentro, primero el tamaño (densidad), luego los barrios ya hechos y al final los que guarda el jugador */
  const TAM = { Vivienda: [[1, 1, 'Casas', 'Una o dos plantas, con jardín'], [11, 2, 'Casas en hilera', 'Pared con pared, con patio atrás'], [1, 2, 'Apartamentos', 'Edificios de tres a seis pisos'], [1, 3, 'Torres', 'Muchos pisos y mucha gente. Piden buen valor del suelo']],
    Comercio: [[2, 1, 'Tiendas', 'Locales pequeños de barrio'], [2, 2, 'Comercio grande', 'Edificios comerciales de varios pisos']], Oficinas: [[10, 3, 'Torres de oficinas', 'Piden buen valor del suelo']],
    Industria: [[3, 1, 'Granjas', 'Cultivos y animales'], [3, 2, 'Naves y fábricas', 'Contaminan: lejos de las casas'], [3, 3, 'Industria densa', 'Más empleos y más contaminación']] };
  const NIV = ['', 'baja', 'media', 'alta'], USO = (q) => (q.t === 10 || q.id === 'parqueof' ? 'Oficinas' : q.t > 3 && q.t < 10 ? 'Mixto' : ['', 'Vivienda', 'Comercio', 'Industria'][q.z || 1]);
  const usos = () => ['Vivienda', 'Comercio', 'Oficinas', 'Industria', 'Mixto'].map((nombre) => ({ icon: '', nombre, uso: 1, get items() {
    const Z = V3.TIPOS_ZONA, B = V3.Ico.barrio, L = nombre === 'Mixto' ? TIPOS.filter((q) => q[0] > 3 && q[0] < 10).map(([n, ic, nom, d]) => ({ id: 'tz' + n, icon: ic, nombre: nom, desc: d, dens: n === 7 || n === 9 ? 1 : 2, tool: { k: 'lote', tipo: n } }))
      : TAM[nombre].map(([t, dens, n, d], i) => ({ id: 'zn' + t + '_' + dens, icon: '', nombre: n, nota: 'Densidad ' + NIV[dens], desc: (V3.TAMANOS[t + '_' + dens] || {}).d || d, dens, dib: B({ id: 'zn' + t + dens, z: Z[t].zona, pisos: [0, t === 3 ? 1 : 2, t === 11 ? 3 : 5, t === 3 ? 3 : 12][dens], hilera: t === 11, verde: dens === 1 ? 3 : 0 }), tool: { k: 'lote', tipo: t } }));
    let gr = ''; const grupo = (q) => (!q.lg ? 'Barrios' : q.lg === V3.estiloKey ? 'Barrios de aquí' : 'De otros lugares'); V3.barriosDe((q) => USO(q) === nombre).forEach((q) => L.push({ id: 'be_' + q.id, icon: '', nombre: q.n, desc: q.d, estilo: q.id, sep: gr === grupo(q) ? '' : (gr = grupo(q)), dib: B({ id: q.id, z: Z[q.t].zona, pisos: q.mx || (q.dd > 1 ? 2 : 1), hilera: q.t === 11, verde: q.ve }), tool: { k: 'lote', tipo: q.t } }));
    if (V3.NX) V3.NX.misBarrios().forEach((n, i) => L.push({ id: 'mb_' + i, icon: '', nombre: n, desc: 'Tus ajustes guardados', mio: i, sep: i ? '' : 'Míos', dib: B({ id: n, z: { Comercio: 2, Oficinas: 2, Industria: 3 }[nombre] || 1, pisos: 3, verde: 2 }), tool: { k: 'lote', tipo: nombre === 'Mixto' ? 4 : TAM[nombre][0][0] } }));
    return L; } }));
  function reagrupa(M) {
    const de = (id) => M.find((c) => c.id === id), sub = (id, n) => de(id).subs.find((s) => s.nombre === n), ca = de('ciudad').subs, qui = (n) => ca.find((s) => s.nombre === n), cat = (id, nombre, subs, x) => Object.assign({ id, nombre, icon: '', aro: '#ffc83d', subs: subs.filter(Boolean) }, x || {});
    const parques = ca.filter((s) => !['Seguridad', 'Educación', 'Salud', 'Cementerios', 'Emergencias', 'Correo e internet', 'Parques', 'Cultura', 'Gobierno', 'Únicos', 'Modelos importados'].includes(s.nombre));
    const comprar = de('comprar'); sub('paisaje', 'Terreno').items.push({ id: 'comprar', icon: comprar.icon, nombre: 'Comprar terreno', desc: comprar.desc, accion: 'comprar' });
    for (const s of parques) { s.grupo = /campus|acad|univers/i.test(s.nombre) ? 'Educación' : 'Parques'; s.oculta = true; }
    return [cat('zonas', 'Zonas', [...usos(), Object.assign(sub('zonas', 'Lotes'), { nombre: 'Editar' }), sub('zonas', 'Distritos')]),
      cat('calles', 'Calles', [sub('transporte', 'Calles'), sub('transporte', 'Autopistas'), sub('transporte', 'Normas'), sub('transporte', 'Reparar'), Object.assign(de('nombres').subs[0], { nombre: 'Nombres' })]),
      cat('transporte', 'Transporte', ['Autobús', 'Tranvía', 'Metro', 'Tren', 'Ferry y elevados', 'Puertos y aeropuertos', 'Líneas'].map((n) => sub('transporte', n))),
      cat('servicios', 'Servicios', [qui('Seguridad'), qui('Salud'), qui('Educación'), ...de('publicos').subs, qui('Parques'), ...parques, qui('Cultura'), qui('Gobierno'), qui('Correo e internet'), qui('Emergencias'), qui('Cementerios')]),
      cat('paisaje', 'Paisaje', [sub('paisaje', 'Flora'), sub('paisaje', 'Terreno'), sub('paisaje', 'Costa')]),
      cat('edificios', 'Edificios', [...de('comercios').subs, qui('Únicos'), Object.assign(qui('Modelos importados'), { nombre: 'Mis modelos' })]),
      cat('demoler', 'Demoler', [de('demoler').subs[0], de('mover').subs[0]]),
      Object.assign(de('explorar'), { oculta: true }), Object.assign(de('gestion'), { oculta: true }), Object.assign(de('inspeccionar'), { oculta: true })];
  }
  const UI = (V3.UI = {
    /* categoría de una ruta [categoría, submenú, ficha]: manda el nombre del submenú, que es único */
    catDe(r) { return (r && r[1] && this.menu.find((c) => (c.subs || []).some((s) => s.nombre === r[1]))) || this.menu.find((c) => c.id === (r && r[0])); },
    init(juego) {
      this.j = juego; this.modo = 'alcalde'; this.cat = null; this.sub = null; this.item = null;
      $('menuBtn').onclick = () => V3.Inicio.menuJuego();
      this._montarPanel();
      V3.NX.init(juego);
      this.construir();
    },
    construir() {
      this.menu = this.modo === 'dios' ? menuDios() : reagrupa(menuAlcalde());
      const riel = $('riel'); riel.innerHTML = ''; this.cerrar();
      this.menu.forEach((c) => { const d = this._cir(c.icon, c.aro, c.nombre, () => this.clicCat(c)); const I = V3.Ico.iso(c.id); if (I) d.querySelector('.ci').innerHTML = I; if (c.oculta) d.style.display = 'none'; riel.appendChild(d); });
    },
    modoDios(v) { this.modo = v ? 'dios' : 'alcalde'; $('hModo').textContent = v ? 'Dios' : 'Alcalde'; this.j.modoDios = v; this.j.setTool(null); this.construir(); },
    _cir(icon, aro, tip, fn, chica) {
      const d = document.createElement('div'); d.className = 'cir' + (chica ? ' chica' : ''); d.style.setProperty('--aro', aro || '#4a7fd0'); const ic = document.createElement('span'); ic.className = 'ci'; ic.textContent = icon; d.appendChild(ic); const nm = String(tip || '').split(' — ')[0]; if (nm) { d.dataset.n = nm; const lb = document.createElement('span'); lb.className = 'cn'; lb.textContent = nm; d.appendChild(lb); }
      d.onclick = fn; return d;
    },
    tip(t, el, img) { const e = $('tip'); if (!t) { e.classList.add('oculto'); return; } e.textContent = t; if (img) e.insertAdjacentHTML('afterbegin', img); e.classList.remove('oculto'); const r = el.getBoundingClientRect(), fl = $('fly'); e.style.transform = ''; e.style.left = Math.max(135, Math.min(innerWidth - 135, r.left + r.width / 2)) + 'px'; e.style.top = (fl && fl.contains(el) ? fl.getBoundingClientRect().top : r.top) - 8 + 'px'; },
    cerrar() { this.tip(null); V3.Gob.cerrar(); $('nivel2').classList.add('oculto'); $('nivel3').classList.add('oculto'); if ($('fly')) $('fly').classList.add('oculto'); this.cat = this.sub = null; document.querySelectorAll('#riel .cir').forEach((e) => e.classList.remove('act')); },
    clicCat(c) {
      const idx = this.menu.indexOf(c), cir = $('riel').children[idx];
      if (!c.subs) { if (c.accion === 'gobierno' && V3.Gob.abierto()) { this.cerrar(); return; } this.cerrar(); cir.classList.add('act'); if (c.accion) this.accion(c); else this.j.setTool(c.tool); return; }
      if (this.cat === c) { if (V3.NX && (V3.NX.recogida() || $('fly').classList.contains('op'))) V3.NX.abreTira(); else if (V3.NX && this.j.tool) V3.NX.recoge(); else this.cerrar(); return; }
      this.cerrar(); this.cat = c; cir.classList.add('act');
      const n2 = $('nivel2'); n2.innerHTML = ''; n2.classList.remove('oculto');
      const fly = $('fly'); fly.style.setProperty('--cat', c.aro || '#7fe0d3'); fly.classList.remove('oculto'); fly.classList.remove('anim'); void fly.offsetWidth; fly.classList.add('anim');
      $('flyTit').textContent = c.nombre; $('flyBus').value = '';
      c.subs.forEach((s, i) => { const d = document.createElement('button'); d.className = 'pest'; d.innerHTML = '<span>' + (s.titulo || s.nombre) + '</span>'; if (s.oculta) d.style.display = 'none'; d.onclick = () => this.clicSub(s, d); d.style.setProperty('--i', i); n2.appendChild(d); });
      n2.style.display = c.subs.filter((s) => !s.oculta).length > 1 ? '' : 'none'; if (V3.NX) V3.NX.abreCat(c); if (c.subs[0]) { const k = V3.NX ? V3.NX.primera(c) : 0; this.clicSub(c.subs[k], n2.children[k]); }
    },
    /* sección transversal dibujada de la vía: cada franja con su color (carril, estacionamiento, ciclovía, acera, árboles, tranvía...) */
    perfilCanvas(tp) {
      const W = 150, H = 50, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      const g = cv.getContext('2d'); g.scale(2, 2);
      const mx = Math.max(...Object.values(V3.PERFILES).filter((p) => !p.derivado).map((p) => p.ancho)), sc = Math.min(7, (W - 8) / mx), tw = tp.ancho * sc, x0 = (W - tw) / 2, yB = 12, hB = 26;
      g.fillStyle = '#6a8f4e'; g.fillRect(2, yB, W - 4, hB); /* terreno a los lados */
      let x = x0;
      for (const f of tp.franjas) {
        const w = f.w * sc; let c = '#3a3d42';
        if (f.t === 'acera') c = '#b9b3a6'; else if (f.t === 'paseo') c = '#d3c4a0'; else if (f.t === 'ciclo') c = '#3f9a63'; else if (f.t === 'estac') c = '#4b4f56'; else if (f.t === 'arbol') c = '#7da35a'; else if (f.t === 'mediana') c = '#7c9a62'; else if (f.t === 'tranvia') c = '#5a5e66'; else if (f.t === 'muro') c = '#8f9296';
        g.fillStyle = c; g.fillRect(x, yB, w, hB);
        const cx = x + w / 2, cy = yB + hB / 2;
        if (f.t === 'carril') { g.strokeStyle = '#ecece4'; g.fillStyle = '#ecece4'; g.lineWidth = 1.4; g.beginPath(); const d = (f.dir === 'f' ? 1 : -1) * (tp.unico ? 1 : V3.mano); g.moveTo(cx - 4 * d, cy); g.lineTo(cx + 4 * d, cy); g.stroke(); g.beginPath(); g.moveTo(cx + 5.5 * d, cy); g.lineTo(cx + 1.5 * d, cy - 3); g.lineTo(cx + 1.5 * d, cy + 3); g.closePath(); g.fill(); }
        else if (f.t === 'estac') { g.strokeStyle = '#d9d9d0'; g.lineWidth = 1; g.strokeRect(x + 1.5, yB + 4, Math.max(2, w - 3), hB - 8); g.fillStyle = '#d9d9d0'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillText('P', cx, cy + 3.5); }
        else if (f.t === 'arbol' || (f.t === 'mediana' && f.arbol)) { g.fillStyle = '#2f7a3a'; g.beginPath(); g.arc(cx, cy, Math.max(3, Math.min(6, w * 0.55)), 0, 7); g.fill(); g.fillStyle = '#4fae52'; g.beginPath(); g.arc(cx - 1, cy - 1, Math.max(2, Math.min(4, w * 0.35)), 0, 7); g.fill(); }
        else if (f.t === 'ciclo') { g.strokeStyle = '#e8f5ec'; g.lineWidth = 1.1; g.beginPath(); g.arc(cx - 3, cy + 2, 2.2, 0, 7); g.arc(cx + 3, cy + 2, 2.2, 0, 7); g.stroke(); g.beginPath(); g.moveTo(cx - 3, cy + 2); g.lineTo(cx, cy - 2); g.lineTo(cx + 3, cy + 2); g.stroke(); }
        else if (f.t === 'tranvia') { g.strokeStyle = '#c9ccd2'; g.lineWidth = 1.2; for (const o of [-2.5, 2.5]) { g.beginPath(); g.moveTo(cx + o, yB + 2); g.lineTo(cx + o, yB + hB - 2); g.stroke(); } }
        else if (f.t === 'acera' || f.t === 'paseo') { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + w, yB); g.lineTo(x + w, yB + hB); g.moveTo(x, yB); g.lineTo(x, yB + hB); g.stroke(); }
        x += w;
      }
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(x0, yB, tw, hB);
      return cv;
    },
    _centrar(el, cx) { el.style.left = cx + 'px'; const w = el.offsetWidth / 2; el.style.left = Math.max(w + 8, Math.min(innerWidth - w - 8, cx)) + 'px'; },
    clicSub(s, el) { if (el && el.parentNode) el.parentNode.scrollLeft = el.offsetLeft - el.parentNode.offsetLeft - 60; /* la pestaña elegida queda a la vista */
      if (s.grupo && this.cat) el = $('nivel2').children[this.cat.subs.findIndex((x) => x.nombre === s.grupo)];
      this.sub = s; document.querySelectorAll('#nivel2 .pest').forEach((e) => e.classList.remove('on')); if (el) el.classList.add('on');
      const n3 = $('nivel3'); n3.classList.remove('oculto'); this._tarjetas(s.items); if (V3.NX) V3.NX.sub(s);
    },
    /* rellena el panel con una tarjeta por ficha: imagen (sección de la vía, vista 3D del edificio o dibujo), nombre y nota corta */
    _tarjetas(items) {
      if (V3.NX && V3.NX.lista(items)) return;
      this._items = items; const n3 = $('nivel3'); this.tip(null); n3.innerHTML = ''; n3.scrollTop = 0; const pend = [];
      if (!items.length) n3.innerHTML = '<div class="vacio">Nada que coincida</div>';
      items.forEach((it, ix) => {
        if (it.sep) n3.insertAdjacentHTML('beforeend', `<div class="nxSep"><span>${it.sep}</span></div>`);
        const t = document.createElement('div'); t.className = 'tile card'; t.style.setProperty('--i', Math.min(ix, 14));
        const ph = document.createElement('div'); ph.className = 'ph';
        if (it.perfil && V3.PERFILES[it.perfil]) ph.innerHTML = V3.Ico.calle(V3.PERFILES[it.perfil]);
        else if (it.dib) { ph.innerHTML = it.dib; if (V3.Muestra && V3.Muestra.vale(it)) pend.push([ph, it, 1]); }
        else if (V3.Ico.hay(it.id)) ph.innerHTML = V3.Ico.iso(it.id);
        else { ph.innerHTML = `<span class="ic">${it.icon}</span>`; if (V3.Guia && V3.Guia.imagen && it.tool) pend.push([ph, it]); }
        const nm = document.createElement('div'); nm.className = 'nm'; nm.innerHTML = `${it.nombre}${V3.Guia ? V3.Guia.marcaDemanda(it) : ''}` + (V3.NX ? V3.NX.precio(it) : '') + (it.nota ? `<small>${it.nota}</small>` : '');
        t.appendChild(ph); t.appendChild(nm);
        const bq = V3.Desbloqueo && V3.Desbloqueo.bloqueo(this.j, it); if (bq) { t.classList.add('bloq'); t.insertAdjacentHTML('beforeend', '<span class="cand">' + V3.Ico.li('cand', 16) + '</span>'); }
        if (this.item === it.id) t.classList.add('act');
        t.dataset.id = it.id; t.onclick = () => { if (bq) { this.j.aviso(it.nombre + ' — ' + bq); return; } if (it.accion) { this.accion(it); return; } this._elegir(it); };
        t.onmouseenter = () => this.tip(bq ? '🔒 ' + bq : it.perfil ? it.nombre + ' — ' + (it.desc || '') : (it.desc || it.nombre), t, ph.querySelector('.mues') ? ph.innerHTML : ''); t.onmouseleave = () => this.tip(null);
        n3.appendChild(t);
      });
      /* las vistas 3D se dibujan de a una para no congelar el juego */
      const paso = () => { const q = pend.shift(); if (!q || !q[0].isConnected) return; try { const h = q[2] ? V3.Muestra.img(q[1]) : V3.Guia.imagen(q[1]); if (h && h.trim()) q[0].innerHTML = h; } catch (e) { /* queda el icono */ } setTimeout(paso, 30); };
      setTimeout(paso, 60);
    },
    /* elegir una herramienta (desde una tarjeta o desde la caja de opciones) */
    _elegir(it) {
      document.querySelectorAll('#nivel3 .tile').forEach((e) => e.classList.toggle('act', e.dataset.id === it.id));
      this.item = it.id; this._chip(it); if (!V3.NX || !V3.NX.lote(it)) this.j.setTool(it.tool); this.j.aviso(it.nombre + (V3.Premios.tiene(this.j, it.id) ? ': es un regalo, no cuesta nada' : it.desc ? ': ' + it.desc : ''));
    },
    _montarPanel() {
      if ($('fly')) return; const f = document.createElement('div'); f.id = 'fly'; f.className = 'oculto';
      f.innerHTML = '<h3 id="flyTit"></h3><input id="flyBus" type="text" placeholder="Buscar en todo…" autocomplete="off">';
      $('hud').appendChild(f); f.appendChild($('nivel2')); f.appendChild($('nivel3'));
      $('nivel2').addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.currentTarget.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      $('flyBus').oninput = (e) => {
        const q = e.target.value.trim().toLowerCase(); if (!this.cat) return;
        if (!q) { if (this.sub) this._tarjetas(this.sub.items); return; }
        const todos = []; this.menu.forEach((c) => (c.subs || []).forEach((s) => s.items.forEach((it) => { if ((it.nombre + ' ' + (it.desc || '')).toLowerCase().includes(q)) todos.push(it); })));
        document.querySelectorAll('#nivel2 .pest').forEach((x) => x.classList.remove('on')); this._tarjetas(todos.slice(0, 40));
      };
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.cat && !/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) this.cerrar(); if (e.key === 'Tab' && !/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '') && $('hud') && !$('hud').classList.contains('oculto')) { e.preventDefault(); if (!this.cat && this.menu[0]) this.clicCat(this.menu.find((c) => c.subs) || this.menu[0]); $('flyBus').focus(); } });
    },
    /* al soltar la herramienta: se apaga la ficha marcada (lo llama interfaz.js desde su setTool) */
    soltar() { this.item = null; document.querySelectorAll('#nivel3 .tile.act').forEach((e) => e.classList.remove('act')); },
    _chip(it) { if (V3.NX) V3.NX.elegido(it); },
    accion(it) {
      if (it.accion === 'lineas') { const J = this.j; (J.lineasUI || (J.lineasUI = new V3.LineasUI(J))).abrir(); }
      else if (it.accion === 'repararElev') { const n = this.j.calles.repararElevados(); this.j.aviso(n ? '🛠️ Terreno alisado junto a los pasos elevados (' + n + ' celdas)' : 'No hay pasos elevados que reparar'); }
      else if (it.accion === 'nombres') { if (this.j.nombres) this.j.nombres.alternar(); }
      else if (it.accion === 'gobierno') V3.Gob.abrir(this.j, V3.Gob.tab);
      else if (it.accion === 'foto') V3.Foto.abrir(this.j);
      else if (it.accion === 'auto') V3.Auto.abrir(this.j);
      else if (it.accion === 'ciudAzar') { this.cerrar(); V3.Ciud.alAzar(this.j); }
      else if (it.accion === 'importar') V3.Imp.abrir(this.j);
      else if (it.accion === 'comprar') V3.Inicio.comprar();
      else if (it.accion === 'disenar') V3.Inicio.disenador();
      else if (it.accion === 'hora') { this.j.hora = it.arg; this.j.horaCongelada = true; this.j.aviso('Hora fijada. «Congelar / seguir» devuelve el reloj al calendario'); } /* sin congelar, el calendario la pisaba al instante */
      else if (it.accion === 'congelar') { this.j.horaCongelada = !this.j.horaCongelada; this.j.aviso(this.j.horaCongelada ? 'Hora congelada' : 'El tiempo avanza'); }
    },
  });
})();
