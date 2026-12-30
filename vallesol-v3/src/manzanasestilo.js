/* Vallesol v3 — estilos de manzana: un clic en el panel de zonificación ajusta tipo de zona, densidad, ancho y fondo
   del lote, retiros, huella, pisos, parqueo, paisajismo, nivel de ingreso y estilo de arquitectura para que toda
   la cuadra se llene con ese aspecto. Los valores usan los índices de V3.REGLAS (edificios.js).
   t = tipo de zona (V3.TIPOS_ZONA) · d = densidad 1-3 · pi pisos(0 auto,1 bajos,2 altos,3 muy altos) · pa parqueo(0 auto,1 sin,2 superficie,3 subterráneo)
   ve verde(0 auto,1 sin árboles,2 jardín,3 muy verde) · re retiro(0 auto,1 3 m,2 6 m,3 10 m) · hu huella(0 auto,1 70 %,2 50 %,3 35 %)
   so ingreso(0 auto,1 económico,2 estándar,3 lujoso) · mn/mx pisos mínimo y máximo · an ancho de lote · fo fondo · ll reparto
   md medidas reales del edificio, en metros: [retiro, ancho mín, ancho máx, fondo mín, fondo máx] (0 = las del generador). Son los cuartiles medidos en el barrio
   que se nombra en la descripción (huellas de Overture Maps / OpenStreetMap, dic 2026; tabla en datos-barrios/). Mandan sobre re y hu mientras el jugador no los cambie.
   su edificios sueltos: nunca se cierran en manzana · nh no hilera · sec/pct uso secundario y proporción · lg lugar (V3.LUGARES) · mov movimiento de arquitectura (clave de V3.MOV; null = el de la región) */
(function () {
  'use strict';
  const V3 = window.V3;
  /* movimientos de arquitectura propios de los estilos de manzana (se suman a V3.MOV de estilos.js) */
  const MOV = V3.MOV, V = MOV.victoriano, TJ = [V3.PAL.c_4a4540, V3.PAL.c_5a4a48, V3.PAL.c_3f4a52, V3.PAL.c_6a6460];
  MOV.ranchoAm = { ...V, n: 'Rancho suburbano', fac: ['ladrillo', 'estuco', 'madera'], pint: { madera: [V3.PAL.c_e8dcc0, V3.PAL.c_b9c4bc, V3.PAL.c_a9b89a, V3.PAL.c_d9cdb4, V3.PAL.c_f1ead9], estuco: [V3.PAL.c_f1ead9, V3.PAL.c_d9cdb4, V3.PAL.c_cfd6d0, V3.PAL.c_e8dcc0], ladrillo: [V3.PAL.c_ffffff, V3.PAL.c_e3cbbd, V3.PAL.c_d9b9a6] }, tejas: TJ, rel: null, est: { casaFac: ['ladrillo', 'madera', 'estuco'], forma: [0.12, 0.3, 1], gableK: 0.7, hipK: 0.7, pisos2: 0.1, porche: 0.12, garaje: 0.95, cerca: 0.04 } };
  MOV.craftsman = { ...V, n: 'Craftsman', fac: ['madera', 'madera', 'ladrillo'], pint: { madera: [V3.PAL.c_7c8f5c, V3.PAL.c_a6784c, V3.PAL.c_c9a24a, V3.PAL.c_6f8aa0, V3.PAL.c_b9a98c, V3.PAL.c_8a5a44], estuco: [V3.PAL.c_b9a98c, V3.PAL.c_d9cdb4], ladrillo: [V3.PAL.c_e3cbbd, V3.PAL.c_d9b9a6] }, tejas: [V3.PAL.c_5a4a40, V3.PAL.c_4a4540, V3.PAL.c_6a5a48], acentos: [V3.PAL.c_f1ead9, V3.PAL.c_3a2f28], est: { casaFac: ['madera'], forma: [0.72, 0.82, 0.92], gableK: 0.65, hipK: 0.8, pisos2: 0.3, porche: 1, garaje: 0.12, cerca: 0.6 } };
  MOV.coloniaRev = { ...V, n: 'Colonial Revival', fac: ['madera', 'ladrillo'], pint: { madera: [V3.PAL.c_f4f0e6, V3.PAL.c_f1e6c8, V3.PAL.c_d9e2ea, V3.PAL.c_e8d9a0, V3.PAL.c_c9d6c4], estuco: [V3.PAL.c_f4f0e6, V3.PAL.c_f1e6c8], ladrillo: [V3.PAL.c_ffffff, V3.PAL.c_e3cbbd] }, tejas: [V3.PAL.c_3a3a3e, V3.PAL.c_4a4a50, V3.PAL.c_2f3338], acentos: [V3.PAL.c_2f4f5a, V3.PAL.c_1f3a2a, V3.PAL.c_2a2a30], est: { casaFac: ['madera', 'ladrillo'], forma: [0.08, 0.5, 0.95], gableK: 1.2, hipK: 1, pisos2: 0.95, porche: 0.25, garaje: 0.45, cerca: 0.65 } };
  MOV.foursquare = { ...V, n: 'Foursquare del Midwest', fac: ['ladrillo', 'madera', 'ladrillo'], pint: { madera: [V3.PAL.c_e8dcc0, V3.PAL.c_b9a98c, V3.PAL.c_9ab0a4, V3.PAL.c_d9cdb4], estuco: [V3.PAL.c_e8dcc0, V3.PAL.c_d9cdb4], ladrillo: [V3.PAL.c_ffffff, V3.PAL.c_e3cbbd, V3.PAL.c_cfa896] }, tejas: [V3.PAL.c_4a4540, V3.PAL.c_5a4a48, V3.PAL.c_6a4a3c], est: { casaFac: ['ladrillo', 'madera', 'ladrillo'], forma: [0, 0, 1], gableK: 1, hipK: 1.35, pisos2: 1, porche: 1, garaje: 0.05, cerca: 0.5 } };
  MOV.sunbelt = { ...V, n: 'Sunbelt', fac: ['estuco', 'estuco', 'piedra'], pint: { estuco: [V3.PAL.c_f1e3c8, V3.PAL.c_e8d3ae, V3.PAL.c_f6efe0, V3.PAL.c_dcc3a0], piedra: [V3.PAL.c_e8d3ae, V3.PAL.c_d9c29c], madera: [V3.PAL.c_f1e3c8] }, tejas: [V3.PAL.c_c07048, V3.PAL.c_b0603c, V3.PAL.c_a85a3a, V3.PAL.c_8a6a54], acentos: [V3.PAL.c_6a4a34, V3.PAL.c_3f6a62], est: { casaFac: ['estuco', 'estuco', 'piedra'], forma: [0.05, 0.2, 1], gableK: 0.6, hipK: 0.55, pisos2: 0, porche: 0.3, garaje: 1, cerca: 0.12 } };
  MOV.brownstone = { ...V, n: 'Brownstone', fac: ['piedra', 'piedra', 'ladrillo'], pint: { piedra: [V3.PAL.c_8a5a44, V3.PAL.c_7a4a3a, V3.PAL.c_9a6a50, V3.PAL.c_6e4a3c], ladrillo: [V3.PAL.c_b9917e, V3.PAL.c_a8806e], estuco: [V3.PAL.c_8a5a44], madera: [V3.PAL.c_8a5a44] }, acentos: [V3.PAL.c_2f2a28, V3.PAL.c_f1ead9], plano: true, corona: ['plano'], tejas: TJ, rel: 'victoriano', est: { casaFac: ['piedra'], forma: [0, 0, 0], pisos2: 1, porche: 0, garaje: 0, cerca: 0 } };
  MOV.rowphilly = { ...V, n: 'Row house de ladrillo', fac: ['ladrillo'], pint: { ladrillo: [V3.PAL.c_ffffff, V3.PAL.c_e3cbbd, V3.PAL.c_d9b9a6, V3.PAL.c_c99a86], estuco: [V3.PAL.c_e3cbbd], madera: [V3.PAL.c_e3cbbd], piedra: [V3.PAL.c_e6dccb] }, acentos: [V3.PAL.c_f1ead9, V3.PAL.c_2f4f5a, V3.PAL.c_1f3a2a], plano: true, corona: ['plano'], tejas: TJ, rel: 'victoriano', est: { casaFac: ['ladrillo'], forma: [0, 0, 0], pisos2: 1, porche: 0, garaje: 0, cerca: 0 } };
  V3.ESTILOS_MANZANA = [
    { id: 'suburbana', lg: 'norte', ic: '🏡', n: 'Suburbana americana', d: 'Como Levittown, Nueva York: casas de una planta de unos 14×12 m con garaje, en lotes de 18×30 m y a 8 m de la acera.',
      t: 1, dd: 1, pi: 1, pa: 2, ve: 2, re: 2, hu: 2, so: 2, mn: 1, mx: 1, an: 18, fo: 30, ll: 'media', md: [8.5, 13.4, 15.2, 10.1, 13.5], nh: 1, mov: 'ranchoAm' },
    { id: 'midwest', lg: 'norte', ic: '🌽', n: 'Midwest', d: 'Como Oak Park, junto a Chicago: casas de dos plantas con porche, de unos 10×16 m, en lotes de 15 m de ancho y 45 m de fondo.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 2, hu: 2, so: 2, mn: 2, mx: 2, an: 15, fo: 45, ll: 'media', md: [5.5, 8.7, 11, 12, 17], nh: 1, mov: 'foursquare' },
    { id: 'americana', lg: 'norte', ic: '🚋', n: 'Barrio de tranvía', d: 'Como Sunnyside, en Portland: casas de dos plantas con porche, de unos 9×14 m, en lotes de 15×30 m y a 3 m de la acera.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 1, hu: 2, so: 2, mn: 2, mx: 2, an: 15, fo: 30, ll: 'media', md: [3, 7.6, 10.5, 11.7, 15], nh: 1, mov: 'craftsman' },
    { id: 'coloniarev', lg: 'norte', ic: '🏠', n: 'Colonial Revival', d: 'Como West Hartford, Connecticut: casas simétricas de dos plantas, de unos 11×13 m, en lotes de 16×47 m, con 10 m de césped al frente.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 3, hu: 2, so: 2, mn: 2, mx: 2, an: 16, fo: 47, ll: 'media', md: [10, 10, 12.4, 10.1, 14], nh: 1, mov: 'coloniaRev' },
    { id: 'rowhouse', lg: 'norte', ic: '🏘️', n: 'Row house', d: 'Como el sur de Filadelfia: casas de ladrillo pared con pared, de 4,6 m de frente y 13,5 m de fondo, de dos o tres plantas y sin jardín al frente.',
      t: 11, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 2, mx: 3, an: 18, fo: 18, ll: 'media', md: [1.2, 4.4, 5, 12.3, 13.5], mov: 'rowphilly' },
    { id: 'brownstone', lg: 'norte', ic: '🧱', n: 'Brownstone', d: 'Como Park Slope, en Brooklyn: hilera de piedra rojiza con escalinata, 6,1 m de frente, 14 a 18 m de fondo y tres o cuatro plantas, en lotes de 30 m de fondo.',
      t: 11, dd: 2, pi: 0, pa: 1, ve: 2, re: 0, hu: 0, so: 3, mn: 3, mx: 4, an: 18, fo: 30, ll: 'media', md: [2.1, 5.8, 6.7, 14, 18], mov: 'brownstone' },
    { id: 'ranchosol', lg: 'norte', ic: '☀️', n: 'Rancho Sunbelt', d: 'Como Scottsdale, Arizona: casas de una planta de unos 22×19 m, con garaje, en lotes de 26×38 m y a 6 m de la acera.',
      t: 1, dd: 1, pi: 1, pa: 2, ve: 2, re: 2, hu: 0, so: 2, mn: 1, mx: 1, an: 26, fo: 38, ll: 'media', md: [6, 18.7, 22.5, 16.4, 21], nh: 1, mov: 'sunbelt' },
    { id: 'colinas', lg: 'norte', ic: '🏰', n: 'Colinas de lujo', d: 'Como Trousdale, en Beverly Hills: villas de una sola planta (allí la ley no deja pasar de 4,3 m de alto) de unos 27×25 m, en lotes de 34×44 m.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 1, hu: 0, so: 3, mn: 1, mx: 1, an: 34, fo: 44, ll: 'fijo', md: [4.6, 22, 29, 17, 25], nh: 1, mov: 'contemporaneo' },
    { id: 'caribe', lg: 'caribe', ic: '🌴', n: 'Colonial caribeño', d: 'Como el centro de Puerto Plata: casas de una o dos plantas, de unos 11×14 m, pegadas a la acera, en lotes de 17×26 m.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 2, re: 0, hu: 0, so: 2, mn: 1, mx: 2, an: 17, fo: 26, ll: 'media', md: [0, 8.7, 16, 10.6, 14.3], mov: 'victorianoCaribe' },
    { id: 'colonial', lg: 'caribe', ic: '🏛️', n: 'Casco colonial', d: 'Como la Ciudad Colonial de Santo Domingo: casas pegadas unas a otras, de 14 m de frente y 19 m de fondo, de uno a tres pisos, con patio detrás.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 1, mx: 3, an: 15, fo: 40, ll: 'media', md: [0, 10.6, 20.6, 17, 21], mov: 'colonial' },
    { id: 'perimetral', lg: 'europa', ic: '🏙️', n: 'Manzana perimetral europea', d: 'Como Prenzlauer Berg, en Berlín: edificios de cinco plantas y unos 20 m de alto, de 18 m de frente cada uno, alrededor de un patio y con tiendas abajo.',
      t: 1, dd: 3, pi: 2, pa: 3, ve: 2, re: 0, hu: 0, so: 2, mn: 5, mx: 5, an: 18, fo: 40, ll: 'toda', md: [0, 16.4, 23.9, 12, 14], sec: 2, pct: 0, mov: 'neoclasico' },
    { id: 'mainstreet', lg: 'norte', ic: '🏪', n: 'Calle principal', d: 'Como el centro de Frederick, Maryland: edificios de dos o tres plantas, de 12 m de frente y 23 m de fondo, con tienda abajo y vivienda arriba, pegados a la acera.',
      t: 4, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 2, mx: 3, an: 12, fo: 42, ll: 'media', md: [0, 9.2, 12.3, 18, 26], mov: 'deco' },
    { id: 'hanoi', ic: '🏘️', n: 'Casas tubo de Hanói', d: 'Como el Barrio Antiguo de Hanói: casas-tienda de unos 5 m de frente y 20 m de fondo, de tres o cuatro plantas, muy juntas y con comercio en la calle.',
      t: 4, dd: 3, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 1, mn: 3, mx: 4, an: 5, fo: 28, ll: 'media', md: [0, 4.5, 6, 17, 23], mov: 'tiendaCasa' },
    { id: 'torresparque', lg: 'norte', ic: '🏢', n: 'Torres en parque', d: 'Como Stuyvesant Town, en Nueva York: torres de 12 a 14 plantas que ocupan solo una cuarta parte del terreno; el resto es jardín.',
      t: 1, dd: 3, pi: 3, pa: 3, ve: 3, re: 3, hu: 0, so: 2, mn: 12, mx: 14, an: 60, fo: 60, ll: 'fijo', su: 1, md: [9, 40, 50, 37, 49], mov: 'brutalista' },
    /* ---- barrios de cada lugar (lg = lugar al que pertenecen; en su ciudad salen primero) ---- */
    { id: 'narvarte', lg: 'mexico', ic: '🏢', n: 'Edificios de Narvarte', d: 'Como Narvarte, en Ciudad de México: edificios de tres a cinco plantas, de unos 13×15 m, pegados a la acera y unos a otros.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 3, mx: 5, an: 16, fo: 34, ll: 'media', md: [0, 9.8, 16, 10.7, 19], mov: 'mxFuncional' },
    { id: 'teusaquillo', lg: 'andes', ic: '🧱', n: 'Casas de ladrillo', d: 'Como La Soledad, en Bogotá: casas de ladrillo de dos plantas, de unos 12×14 m, unidas por los lados y con antejardín.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 2, re: 0, hu: 0, so: 2, mn: 2, mx: 2, an: 12, fo: 34, ll: 'media', md: [3, 8.3, 12, 10.6, 17], mov: 'anLadrillo' },
    { id: 'chorizo', lg: 'plata', ic: '🚪', n: 'Casas de barrio porteño', d: 'Como Villa Crespo, en Buenos Aires: casas de una o dos plantas en lotes angostos de 9 m, pegadas a la acera y con patio.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 1, mx: 2, an: 9, fo: 36, ll: 'media', md: [0, 8.2, 9.4, 11.8, 18.8], mov: 'plItaliana' },
    { id: 'jordaan', lg: 'europa', ic: '🏘️', n: 'Casas de canal', d: 'Como el Jordaan, en Ámsterdam: casas de cuatro plantas, de unos 6 m de frente y 14 m de fondo, pared con pared.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 4, mx: 4, an: 6.5, fo: 26, ll: 'media', md: [0, 5.3, 6.5, 11.5, 15], mov: 'gabletes' },
    { id: 'ruzafa', lg: 'mediterraneo', ic: '🏛️', n: 'Ensanche', d: 'Como Ruzafa, en Valencia: edificios de cinco a ocho plantas, de unos 13 m de frente y 22 m de fondo, pegados unos a otros.',
      t: 1, dd: 3, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 5, mx: 8, an: 13, fo: 36, ll: 'media', md: [0, 12, 13.4, 17.1, 25], mov: 'nouveau' },
    { id: 'medina', lg: 'marruecos', ic: '🚪', n: 'Medina', d: 'Como la medina de Rabat: casas de dos plantas alrededor de un patio, de unos 14×15 m, juntas y directas a la calle.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 1, mn: 2, mx: 2, an: 14, fo: 18, ll: 'media', md: [0, 11.2, 14, 12.5, 17], mov: 'mgPatio' },
    { id: 'osu', lg: 'ghana', ic: '🏠', n: 'Casas de patio de Accra', d: 'Como Osu, en Accra: casas de una o dos plantas, de unos 12×12 m, en lotes de 15×30 m con patio delante.',
      t: 1, dd: 1, pi: 0, pa: 1, ve: 2, re: 1, hu: 0, so: 2, mn: 1, mx: 2, an: 15, fo: 30, ll: 'media', md: [4, 9.3, 12.5, 9.4, 15], nh: 1, mov: 'ghCasa' },
    { id: 'luweibdeh', lg: 'levante', ic: '🪨', n: 'Edificios de piedra', d: 'Como Jabal al-Luweibdeh, en Amán: edificios de piedra de tres o cuatro plantas, de unos 17×17 m, separados y con jardín estrecho.',
      t: 1, dd: 2, pi: 0, pa: 2, ve: 2, re: 1, hu: 0, so: 2, mn: 3, mx: 4, an: 22, fo: 32, ll: 'media', su: 1, md: [3, 13.5, 17.5, 14.1, 20], nh: 1, mov: 'lvPiedra' },
    { id: 'jumeirah', lg: 'golfo', ic: '🏡', n: 'Villas con muro', d: 'Como Jumeirah, en Dubái: villas de una o dos plantas, de unos 14×16 m, en lotes de 20×38 m.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 2, re: 1, hu: 0, so: 3, mn: 1, mx: 2, an: 20, fo: 38, ll: 'media', md: [5, 11, 16, 11.4, 19.8], nh: 1, mov: 'gfVilla' },
    { id: 'dadar', lg: 'india', ic: '🏢', n: 'Edificios de Dadar', d: 'Como Dadar, en Bombay: edificios de tres a cinco plantas, de unos 16×17 m, separados unos 5 m y con balcones.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 2, re: 1, hu: 0, so: 2, mn: 3, mx: 5, an: 22, fo: 32, ll: 'media', su: 1, md: [2, 12.5, 17, 13, 20], nh: 1, mov: 'inDeco' },
    { id: 'caoyang', lg: 'china', ic: '🏢', n: 'Conjunto de bloques', d: 'Como Caoyang, en Shanghái: bloques de cinco o seis plantas y unos 13 m de fondo, en fila y con jardines entre ellos.',
      t: 1, dd: 3, pi: 0, pa: 1, ve: 3, re: 1, hu: 0, so: 2, mn: 5, mx: 6, an: 44, fo: 30, ll: 'media', su: 1, md: [4, 21, 36, 12, 14], mov: 'cnBloque' },
    { id: 'setagaya', lg: 'japon', ic: '🏠', n: 'Casas de Setagaya', d: 'Como Kyodo, en Setagaya, Tokio: casas de dos o tres plantas, de unos 10×12 m, muy juntas pero sin tocarse, en calles estrechas.',
      t: 1, dd: 1, pi: 0, pa: 1, ve: 2, re: 0, hu: 0, so: 2, mn: 2, mx: 3, an: 12, fo: 18, ll: 'media', md: [1, 7.9, 10.1, 9.8, 13], nh: 1, mov: 'jpCasa' },
    { id: 'toapayoh', lg: 'singapur', ic: '🏙️', n: 'Bloques HDB', d: 'Como Toa Payoh, en Singapur: bloques públicos de diez a trece plantas, de 36 a 60 m de largo, entre jardines.',
      t: 1, dd: 3, pi: 0, pa: 2, ve: 3, re: 3, hu: 0, so: 2, mn: 10, mx: 13, an: 70, fo: 50, ll: 'fijo', su: 1, md: [8, 36, 60, 14.9, 20], mov: 'sgHdb' },
    { id: 'jooChiat', lg: 'singapur', ic: '🏪', n: 'Casas tienda', d: 'Como Joo Chiat, en Singapur: casas de dos o tres plantas, de 7 m de frente y 19 m de fondo, con tienda abajo y soportal.',
      t: 4, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 2, mx: 3, an: 7, fo: 32, ll: 'media', md: [0, 5.8, 7, 15.3, 22.5], mov: 'tiendaCasa' },
    /* ---- comercial y oficinas (z: 2) ---- */
    { id: 'comercio', z: 2, ic: '🏪', n: 'Comercio de barrio', d: 'Como Lincoln Square, en Chicago: tiendas, cafés y restaurantes de una o dos plantas pegados a la acera, en lotes de 15 m de frente (dos solares de 7,6 m).',
      t: 2, dd: 1, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 1, mx: 2, an: 15, fo: 38, ll: 'media', md: [0, 7.5, 11.6, 17.6, 22.7], mov: null, tp: [['esquina', 4], ['cafe', 2], ['bar', 1], ['restaurante', 2]] },
    { id: 'strip', z: 2, ic: '🛍️', n: 'Strip mall', d: 'Como Schaumburg, Illinois: hilera de locales de una planta y unos 54 m de largo al fondo del lote, con el parqueo delante. Lote de 65×90 m.',
      t: 2, dd: 1, pi: 0, pa: 2, ve: 2, re: 1, hu: 0, so: 2, mn: 1, mx: 1, an: 65, fo: 90, ll: 'fijo', su: 1, md: [3, 42, 58, 17, 20], mov: 'tradicional', tp: [['stripmall', 5], ['supermercado', 2], ['gasolinera', 1], ['cafe', 1]] },
    { id: 'centrocom', z: 2, ic: '🏬', n: 'Centro comercial', d: 'Medido en Woodfield, Illinois: grandes almacenes de unos 71×64 m, con hipermercado, restaurantes y una gran playa de parqueo. Lote de 110×110 m.',
      t: 2, dd: 2, pi: 0, pa: 2, ve: 2, re: 1, hu: 0, so: 2, mn: 1, mx: 2, an: 110, fo: 110, ll: 'fijo', su: 1, md: [3, 71, 91, 47, 64], mov: 'tradicional', tp: [['mall', 5], ['supermercado', 2], ['restaurante', 1]] },
    { id: 'autoave', z: 2, ic: '🚗', n: 'Avenida de autos', d: 'Como la Auto Mile de Norwood, cerca de Boston: concesionarios de unos 1.800 m² con los autos expuestos delante, en lotes de 55×80 m.',
      t: 2, dd: 1, pi: 0, pa: 2, ve: 1, re: 1, hu: 0, so: 2, mn: 1, mx: 1, an: 55, fo: 80, ll: 'fijo', su: 1, md: [3, 38, 50, 30, 37], mov: 'tradicional', tp: [['concesionario', 5], ['gasolinera', 2], ['taller', 2]] },
    { id: 'hoteles', z: 2, ic: '🏨', n: 'Zona hotelera', d: 'Como Collins Avenue, en Miami Beach: hoteles de tres a siete plantas, de unos 19×35 m, casi pegados a la acera, en lotes de 30×40 m.',
      t: 2, dd: 2, pi: 2, pa: 3, ve: 2, re: 1, hu: 0, so: 3, mn: 3, mx: 7, an: 30, fo: 40, ll: 'media', su: 1, md: [1.5, 19, 26, 27, 35], mov: 'decoTropical', tp: [['hotel', 5], ['restaurante', 2], ['mercado', 1], ['cafe', 1]] },
    { id: 'parqueof', z: 2, ic: '🏢', n: 'Parque de oficinas', d: 'Como Bishop Ranch, en San Ramón, California: edificios de dos a cinco plantas y unos 70 m de largo, entre jardines y parqueo. Lote de 80×100 m.',
      t: 2, dd: 2, pi: 0, pa: 2, ve: 3, re: 3, hu: 0, so: 3, mn: 2, mx: 5, an: 80, fo: 100, ll: 'fijo', su: 1, md: [20, 52, 74, 42, 58], mov: 'contemporaneo', tp: [['oficinasL', 5]] },
    { id: 'centro', z: 2, ic: '🌆', n: 'Centro de negocios', d: 'Como Midtown, en Nueva York: torres de oficinas de 15 a 49 plantas, de unos 44×30 m de base, pegadas a la acera.',
      t: 10, dd: 3, pi: 3, pa: 3, ve: 1, re: 0, hu: 0, so: 3, mn: 15, mx: 49, an: 44, fo: 34, ll: 'media', md: [0, 40, 50, 30, 37], mov: 'moderno' },
    /* ---- industrial (z: 3) ---- */
    { id: 'parqueind', z: 3, ic: '🏭', n: 'Parque industrial', d: 'Como Elk Grove Village, junto a Chicago: naves de unos 42×50 m y 6 a 8 m de alto, con 7 m de jardín al frente. Lote de 60×75 m.',
      t: 3, dd: 2, pi: 0, pa: 2, ve: 2, re: 2, hu: 0, so: 2, mn: 0, mx: 0, an: 60, fo: 75, ll: 'fijo', md: [7, 38, 50, 38, 50], mov: null, tp: [['dientes', 3], ['muelles', 2], ['almacenL', 2], ['taller', 1]] },
    { id: 'logistica', z: 3, ic: '📦', n: 'Centro logístico', d: 'Como Ontario, en California: almacenes de unos 96×68 m con muelles en fila y 40 m de patio para los camiones. Lote de 115×120 m.',
      t: 3, dd: 3, pi: 0, pa: 2, ve: 1, re: 3, hu: 0, so: 2, mn: 0, mx: 0, an: 115, fo: 120, ll: 'fijo', md: [11, 85, 105, 60, 68], mov: null, tp: [['muelles', 5], ['almacenL', 3]] },
    { id: 'talleres', z: 3, ic: '🛠️', n: 'Distrito de talleres', d: 'Como Hialeah, en Florida: talleres de una planta, de unos 14×20 m y 4 m de alto, con patio de autos delante. Lote de 19×42 m.',
      t: 3, dd: 1, pi: 0, pa: 2, ve: 1, re: 0, hu: 0, so: 1, mn: 0, mx: 0, an: 19, fo: 42, ll: 'media', md: [0, 12.2, 17.2, 17.3, 22], mov: null, tp: [['taller', 5], ['aserradero', 1]] },
    { id: 'pesada', z: 3, ic: '⚗️', n: 'Industria pesada', d: 'Como Deer Park, en Texas: plantas químicas y depósitos repartidos en terrenos muy grandes (allí solo se construye el 6 % del suelo). Lote de 110×110 m. Contamina mucho: aléjala de las casas.',
      t: 3, dd: 3, pi: 0, pa: 2, ve: 1, re: 3, hu: 0, so: 1, mn: 0, mx: 0, an: 110, fo: 110, ll: 'fijo', md: [10, 0, 0, 0, 0], mov: null, tp: [['quimica', 4], ['tanques', 3], ['almacenL', 1]] },
    { id: 'fabril', z: 3, ic: '🧱', n: 'Distrito fabril', d: 'Como Lowell, Massachusetts: fábricas de ladrillo de tres a cinco plantas con torre de escalera, de unos 47 m de largo, y naves de dientes de sierra, pegadas a la calle.',
      t: 3, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 1, mn: 0, mx: 0, an: 50, fo: 50, ll: 'media', md: [0, 40, 60, 32, 44], mov: null, tp: [['molino', 4], ['dientes', 3], ['almacenL', 2], ['muelles', 1]] },
    { id: 'agro', z: 3, ic: '🌾', n: 'Zona agrícola', d: 'Como Westland, en Países Bajos: invernaderos de unos 86×91 m, granjas y graneros en lotes de 90×110 m.',
      t: 3, dd: 1, pi: 0, pa: 2, ve: 3, re: 1, hu: 0, so: 1, mn: 0, mx: 0, an: 90, fo: 110, ll: 'fijo', md: [4, 0, 0, 0, 0], mov: null, tp: [['invernadero', 2], ['ganado', 2], ['avicola', 2], ['silos', 1]] },
  ];
  /* primero los barrios del lugar de la ciudad, luego los que valen para cualquiera y al final los de otros lugares */
  V3.barriosDe = (f) => { const o = (q) => (!q.lg ? 1 : q.lg === V3.estiloKey ? 0 : 2); return V3.ESTILOS_MANZANA.filter(f).map((q, i) => [o(q), i, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]); };
  /* tamaños sueltos de Zonas (tipo_densidad): las mismas medidas, tomadas de los barrios de arriba. Los pisos en 0 los decide el generador */
  V3.TAMANOS = {
    '1_1': { re: 2, hu: 0, mn: 0, mx: 0, an: 16, fo: 32, ll: 'media', md: [6, 9, 13, 11, 15], d: 'Casas de una o dos plantas, de unos 11×13 m, en lotes de 16×32 m, a 6 m de la acera' },
    '11_2': { re: 0, hu: 0, mn: 0, mx: 0, an: 18, fo: 30, ll: 'media', md: [1.7, 4.6, 6.2, 12.5, 15], d: 'Pared con pared, de 5 a 6 m de frente y unos 14 m de fondo, con patio detrás' },
    '1_2': { re: 0, hu: 0, mn: 3, mx: 6, an: 18, fo: 36, ll: 'media', md: [0, 16, 24, 12, 15], d: 'Edificios de tres a seis pisos, de 18 m de frente y unos 13 m de fondo' },
    '1_3': { re: 1, hu: 0, mn: 0, mx: 0, an: 44, fo: 44, ll: 'media', md: [3, 28, 44, 24, 36], d: 'Torres de muchos pisos en lotes de 44 m de frente. Piden buen valor del suelo' },
    '2_1': { re: 0, hu: 0, mn: 1, mx: 2, an: 15, fo: 38, ll: 'media', md: [0, 7.5, 11.6, 17.6, 22.7], d: 'Locales de una o dos plantas en lotes de 15 m de frente, pegados a la acera' },
    '2_2': { re: 0, hu: 0, mn: 0, mx: 0, an: 30, fo: 40, ll: 'media', md: [0, 20, 34, 18, 26], d: 'Edificios comerciales de varios pisos en lotes de 30 m de frente' },
    '10_3': { re: 0, hu: 0, mn: 0, mx: 0, an: 44, fo: 34, ll: 'media', md: [0, 40, 50, 30, 37], d: 'Torres de unos 44×30 m de base. Piden buen valor del suelo' },
    '3_1': { re: 1, hu: 0, mn: 0, mx: 0, an: 70, fo: 80, ll: 'fijo', md: [4, 0, 0, 0, 0], d: 'Cultivos, invernaderos y animales en lotes de 70×80 m' },
    '3_2': { re: 2, hu: 0, mn: 0, mx: 0, an: 60, fo: 75, ll: 'fijo', md: [7, 38, 50, 38, 50], d: 'Naves de unos 42×50 m en lotes de 60×75 m. Contaminan: lejos de las casas' },
    '3_3': { re: 2, hu: 0, mn: 0, mx: 0, an: 90, fo: 90, ll: 'fijo', md: [7, 0, 0, 0, 0], d: 'Plantas grandes en lotes de 90×90 m. Más empleos y más contaminación' },
  };
  /* lo que se guarda en la parcela (pers.r): el código de retiro y huella con el que valen, y las medidas. Si el jugador cambia retiro o huella, dejan de mandar */
  V3.medPers = (q) => (q && q.md ? [q.re | q.hu << 2, ...q.md] : null);
  V3.medDe = (lote) => { const p = V3.persDe(lote), r = p && p.r; return r && r[0] === (((lote.reg | 0) >> 6) & 15) ? r : null; };
})();
