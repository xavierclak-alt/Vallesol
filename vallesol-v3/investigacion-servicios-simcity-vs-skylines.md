# Cómo simulan servicios, calles, zonas y más SimCity (2013) y Cities: Skylines, y qué puede tomar Vallesol v3

Investigación basada en el conocimiento público de ambos juegos (guías, wikis y análisis de la comunidad). Es una comparación de mecánicas, no de arte ni de nombres: todo lo que se propone abajo se implementaría con identidad propia.

## 1. Resumen en una frase

- **SimCity (2013)**: simulación **por agentes**. Cada camión, patrulla, ambulancia o autobús es un vehículo real que sale de su edificio, recorre las calles y llega (o no) a atender un evento puntual. El servicio es "vehículos disponibles y rápidos".
- **Cities: Skylines**: mezcla. Los **servicios de emergencia, basura, entierros y correo** también son vehículos con destino real (llaman a un edificio concreto). **Policía, bomberos y salud** funcionan con **cobertura por radio** (el alcance se mide por distancia en calle, no en línea recta) y con **capacidad del edificio** (cuántos vehículos o pacientes aguanta). **Agua, electricidad y alcantarillado** son **redes** (tuberías y cables, o proximidad de la línea).
- **Vallesol v3 hoy**: cobertura por **radio en línea recta** desde cada servicio, porcentaje de cobertura ponderado por habitantes y empleos, y producción/consumo **globales** (toda la ciudad comparte una bolsa de energía, agua y basura). Sin agentes de servicio, sin redes, sin capacidad por edificio.

## 2. Comparación por servicio

| Tema | SimCity 2013 | Cities: Skylines | Vallesol v3 hoy |
|---|---|---|---|
| Modelo base | Agentes con rutas reales | Mixto: vehículos para emergencias y basura, radio para parte de los servicios | Radio + bolsa global |
| Electricidad | Cable en la calle: toda vía conectada "tiene" red; la planta produce y el excedente se vende o se pierde | Los edificios conducen por cercanía a una línea o a otro edificio con energía; la planta tiene capacidad fija | Bolsa global; no importa dónde esté la planta |
| Agua y aguas negras | Tubería bajo la calle; bombas, torres, plantas de tratamiento; el agua contaminada enferma | Tuberías propias (red separada de la calle) más alcantarillado; el vertido contamina el agua que se bebe aguas abajo | Bolsa global de agua; sin alcantarillado ni contaminación |
| Basura | Camiones de cada vertedero recogen en su zona; si se atascan, se acumula basura | Camiones recogen de cada edificio con "basura acumulada"; el edificio se llena y se queja; incinerador/reciclaje/vertedero con capacidad | Bolsa global de kg/día |
| Policía | Patrullas que van a delitos concretos; los delincuentes se llevan a cárcel (de capacidad limitada) | Cobertura que baja el crimen; vehículos a incidentes; cárcel con capacidad | Radio de cobertura (solo estadística) |
| Bomberos | Camiones salen a incendios reales y los apagan; sin camiones o con tráfico, el fuego se extiende | Camiones a incendios reales; cobertura que reduce el riesgo de ignición | Radio de cobertura (solo estadística) |
| Salud | Ambulancias recogen enfermos; las clínicas tienen camas | Ambulancias y hospitales con camas, cobertura de salud | Radio de cobertura |
| Educación | Los estudiantes van al edificio (agentes) o se cubre por radio, según el nivel | Capacidad por escuela, por nivel (primaria, secundaria, universidad); los alumnos eligen edificio cercano; el nivel educativo de la población sube con el tiempo y desbloquea empleos | Radio de cobertura, sin capacidad ni nivel educativo |
| Efecto en la ciudad | Lo malo es visible: basura en la calle, incendios, enfermos | Edificios abandonados, niveles que bajan, felicidad, valor del suelo | Poco efecto: solo un factor de energía y agua en el crecimiento |
| Mantenimiento | Costo fijo por edificio y mejoras modulares | Costo por edificio y por presupuesto del servicio (control deslizante por horario/distrito) | Costo fijo por edificio |

### Lo que cada juego hace especialmente bien
- **SimCity 2013**: se ve *quién* presta el servicio; un jugador entiende "mi patrulla se atascó". Las ampliaciones modulares (añadir garajes, camas) dejan crecer un edificio sin construir otro. Problema conocido: regiones pequeñas y agentes que a veces se quedan sin ruta, lo que frustra.
- **Cities: Skylines**: capacidad y presupuesto **claros y legibles** (vista de cobertura por servicio, barras de ocupación, deslizador de presupuesto). Los problemas se **diagnostican**: "Falta salida de basura, edificios sin agua, vehículo sin ruta". Sus puntos flojos conocidos: el alcance de "cobertura" es poco claro para algunos servicios y la red de agua/electricidad es tediosa.

## 3. Qué hay que mejorar en Vallesol v3 (por prioridad)

Prioridad medida como **impacto en sensación de juego ÷ esfuerzo**. Todas son ideas de diseño propias; no se copia ninguna interfaz ni nombre.

### Nivel A — Alto impacto, esfuerzo bajo/medio (hacerlo primero)
1. **Cobertura por distancia en calle, no en línea recta.** Hoy `calcular()` usa `Math.hypot` entre el servicio y cada lote. Cambiar por un recorrido por el grafo de calles (Dijkstra o BFS desde la puerta del servicio con tope de distancia). Así un lote al otro lado de una autopista o de un río sin puente ya no queda "cubierto". Aprovecha el grafo que ya existe para el tráfico.
2. **Vista de cobertura (mapa de calor) por servicio.** Ya figura como pendiente. Un botón por categoría (seguridad, bomberos, salud, educación, parques) que pinte los lotes en verde/amarillo/rojo y muestre el radio al colocar el edificio (anillo en el suelo mientras se coloca).
3. **Capacidad por edificio.** Dar a cada servicio una capacidad (por ejemplo, la primaria atiende 400 estudiantes, la clínica 120 consultas/día). La cobertura efectiva de un lote = dentro del radio **y** el edificio con cupo. Cuando se pasa de la capacidad, aparece un aviso y una barra de ocupación en el inspector (ya existe "inspeccionar").
4. **Efectos reales de los servicios en los edificios.** Ahora casi no cambian nada. Propuesta:
   - Sin energía: el edificio se apaga (ventanas oscuras de noche, ícono de rayo) y deja de pagar impuestos.
   - Sin agua: el edificio deja de crecer y, si dura, baja de nivel.
   - Sin policía: sube la delincuencia, baja el valor del suelo en ese lote.
   - Sin salud/educación: baja la productividad (menos empleos cualificados) y la felicidad.
   - Parques: suben el valor del suelo y la riqueza del vecindario.
5. **Alertas claras en un solo panel** (estilo "problemas de la ciudad"): lista corta con los 3 peores problemas y botón para saltar a la ubicación ("12 lotes sin agua en el barrio norte"). Es lo que más hace sentir pulido a Skylines.

### Nivel B — Impacto alto, esfuerzo medio/alto
6. **Redes de energía y agua conectadas.** Dos opciones, de menos a más trabajo:
   - *Simple*: la energía viaja por cualquier calle o autopista ya conectada a la planta; un lote sin ruta a ninguna planta no tiene energía. Agua igual con bomba o torre.
   - *Con tuberías/cables propios*: se dibujan aparte (más control, más tedio). Recomendación: **empezar por la versión simple** y marcarlo con un mapa de calor, como en 2.
7. **Vehículos de servicio con agentes (como los autos que ya existen).** Aprovechar `autos.js`: basura, patrulla, ambulancia y bomberos salen del edificio hacia un destino concreto. Empezar solo con **basura** (cada lote acumula basura; el camión la recoge) y **ambulancia/bomberos para eventos raros** (incendio, accidente). Beneficio: la ciudad se ve viva y el tráfico importa.
8. **Eventos puntuales** (incendios, delitos, accidentes de salud) con probabilidad que depende de la cobertura. Sin cobertura el evento dura más y cuesta más; con cobertura, el vehículo llega y lo resuelve. Así los servicios pasan de "estadística" a "mecánica".
9. **Presupuesto por servicio.** Un deslizador por categoría (50 % a 120 %) que cambia el costo y la eficacia (más patrullas, más camas). Muy barato de implementar sobre los datos que ya tiene cada `DEF` (`mant`, `r`).

### Nivel C — Pulido y profundidad
10. **Nivel educativo de la población.** Los habitantes suben de nivel con primaria → secundaria → universidad, y eso desbloquea empleos comerciales/industriales de nivel medio y alto. Conecta con la demanda por nivel que ya calcula `sim.js`.
11. **Contaminación del agua y del aire** como mapas de superficie: las industrias y plantas de carbón/petróleo contaminan; el agua de la bomba cercana a un vertedero se contamina; los parques y árboles limpian.
12. **Basura y reciclaje como cadena**: vertedero con capacidad que se llena y debe vaciarse o cerrar; reciclaje que reduce el volumen y genera ingreso.
13. **Mejoras modulares** a un servicio ya construido (garaje extra, ala nueva en el hospital). Reutiliza el modelo existente y evita colocar otro edificio cada vez.
14. **Cobertura por zona/distrito** con prioridades (presupuesto distinto por distrito). Solo si más adelante hay distritos.

## 4. Cambios concretos propuestos sobre el código actual

Basado en una lectura de `servicios.js` (DEFS con `r`, `cob`, `en/ag/ba`; `calcular()`; `cobertura()`) y `sim.js` (crecimiento con factor `ok` de energía/agua; demanda R/C/I; ingreso por nivel):

| Cambio | Dónde | Detalle |
|---|---|---|
| Cobertura por calle | `servicios.js: calcular()` y `cobertura()` | Sustituir `Math.hypot` por distancia en el grafo de calles (precalcular al construir/demoler calles, invalidar con `mz.version`). |
| Capacidad | `DEFS` | Añadir campo `cap` (estudiantes, camas, vehículos). `calcular()` reparte la capacidad entre los lotes cubiertos más cercanos. |
| Estado por lote | `edificios.js` (info del lote) | Guardar `luz`, `agua`, `seg`, `sal`, `edu` (0–1) por lote, actualizado cada ciclo; el crecimiento (`_crecer`) y el ingreso (`ingreso()`) los usan. |
| Crecimiento ponderado | `sim.js: _crecer()` | Hoy `ok` solo mira energía y agua globales. Reemplazar por el promedio de los servicios **del propio lote**. |
| Vista de cobertura | `ui.js` + `materiales.js` | Capa de tinte sobre los lotes según el valor 0–1 de la categoría. |
| Panel de problemas | `ui.js` | Lista ordenada por gravedad con "ir a". |
| Agentes de servicio | `autos.js` | Nuevo tipo de vehículo con origen (edificio) y destino (lote) reutilizando la ruta de tráfico. Primero basura. |
| Guardado | `toSave()` | Guardar capacidad usada y eventos activos; las partidas viejas ya no cargan, así que no hay migración. |

## 5. Orden recomendado de trabajo

1. Cobertura por calle + vista de cobertura + capacidad (puntos 1, 2, 3).
2. Efectos reales por lote (4) + panel de problemas (5).
3. Redes de energía/agua simples (6).
4. Camiones de basura como primer agente de servicio (7), luego eventos (8) y presupuesto por servicio (9).
5. Educación por niveles (10), contaminación (11) y el resto.

## 6. Riesgos y decisiones abiertas

- **Rendimiento**: el mapa jugable ya está limitado a 3×3 parcelas. El cálculo por calle debe ser incremental y no ejecutarse cada fotograma; los agentes de servicio deben compartir el sistema de tráfico actual.
- **Claridad antes que realismo**: ambos juegos reciben críticas cuando el jugador no entiende *por qué* algo falla. Cada efecto debe poder verse en el inspector y en el panel de problemas.
- **Pregunta para el usuario**: ¿prefieres la red simple (energía y agua viajan por las calles) o dibujar tuberías y cables aparte como en Skylines? Recomiendo empezar por la simple.

*Nota: no pude verificar cifras exactas de cada juego en esta sesión; las comparaciones describen mecánicas generales y conocidas, no valores numéricos.*


---

# PARTE 2 — Calles, zonas y otros sistemas

## 7. Calles y tráfico

| Tema | SimCity 2013 | Cities: Skylines | Vallesol v3 hoy |
|---|---|---|---|
| Trazado | Curvas y rectas con rejilla suave; la calle define la capacidad y la densidad máxima (calle ancha = edificios más altos) | Libre, cualquier ángulo y curva, con guías; muchas jerarquías de vía (local, avenida, autopista, de un sentido) | Cualquier ángulo, perfiles diseñables (carriles, parqueo, ciclovía, tranvía, acera, árboles), puentes y cruces automáticos |
| Tráfico | Agentes con ruta; los atascos nacen de intersecciones y de vehículos de servicio lentos | Cada auto tiene origen, destino y carril; cambia de carril y se atasca por cuellos de botella; los semáforos y las rotondas importan; el camión o ambulancia pueden quedar bloqueados | Tráfico + peatones + semáforos ya implementados |
| Transporte público | Autobús, tranvía, metro como agentes con paradas; los viajeros "eligen" por tiempo | Líneas dibujadas por el jugador (bus, metro, tranvía, tren), paradas con cobertura peatonal, % de uso | Hay tranvía como parte del perfil; no hay líneas ni paradas |
| Mantenimiento | Costo por edificio | Costo por km de vía según el tipo; carreteras se deterioran poco | Sin costo de calle |

**Qué hace mejor Skylines:** la jerarquía de vías hace que el tráfico sea un problema de diseño (el jugador aprende que una calle local no debe ser la ruta de un camión). La ciudad "se lee": rojo = atasco.

**Propuestas para Vallesol**
1. **Capacidad y velocidad por tipo de vía.** Que cada perfil tenga límite de velocidad y capacidad (autos/min). Más carriles = más capacidad. Pocas líneas de código sobre `calles.js`/`autos.js` y se vuelve una decisión de diseño real.
2. **Vista de tráfico** (verde-amarillo-rojo por tramo) y contador de "autos atascados". Es la base de cualquier mejora futura.
3. **Rutas por costo** (distancia, velocidad, semáforos y congestión) en vez de la más corta: así los autos buscan alternativas y se reparten.
4. **Líneas de transporte público** dibujadas por el jugador con paradas y cobertura peatonal (radio 100–200 m a pie, por calle); suma al nivel de servicios y reduce autos.
5. **Costo de mantenimiento por tipo de vía** y por longitud, en el balance. Da peso a hacer una red eficiente.
6. **Jerarquía que influye en las zonas:** la densidad máxima permitida depende del tipo de calle frente al lote (calle local = baja densidad, avenida = alta). Ya existe el concepto en tus notas de diseño (biblia); falta conectarlo a la simulación.

## 8. Zonas y crecimiento

| Tema | SimCity 2013 | Cities: Skylines | Vallesol v3 hoy |
|---|---|---|---|
| Zonificar | Pintar junto a la calle; densidad según ancho de calle (la zona es un "ancho" del lote) | Pintar celdas hasta cierta profundidad desde la calle; baja/alta densidad por tipo | Zonas por parcela con niveles baja/media/alta, manzanas procedurales, calles automáticas al zonificar |
| Demanda | Barra R/C/I que mira empleo, población, bienes; tipos específicos (comercio de lujo, industria de recursos) | Tres barras (R, C, I) con subtipos (oficinas, comercio especializado, industria especializada) que dependen de recursos y educación | Demanda R/C/I por nivel; impuestos por nivel |
| Nivel del edificio | Sube con valor del suelo, servicios y riqueza; baja si faltan | **Nivel de edificio sube solo** si hay valor del suelo, servicios, educación y poca contaminación; si falta algo, baja o se abandona | Nivel fijado por la densidad de la zona; no hay evolución |
| Abandono | Edificios "abandonados" y luego derribados | Abandono por falta de servicios o demanda, con ícono | No hay abandono |
| Valor del suelo | Sí, influido por parques, policía y contaminación | Valor del suelo por celda (parques, servicios, ruido, contaminación) | No existe |
| Distritos/políticas | Pocas | Distritos con políticas (reciclaje, prohibir camiones, impuestos distintos) | No hay distritos |
| Especialización | Industrias y comercios por recurso (minería, petróleo, turismo, juego) | Industrias específicas (forestal, agrícola, petróleo, mineral), oficinas | Zonas genéricas |

**Qué hace mejor cada uno:** SimCity enseña que "la ciudad especializada" (turismo, minería) da identidad. Skylines hace que los edificios **evolucionen** con tiempo y servicios, lo que da la sensación de barrio vivo.

**Propuestas para Vallesol**
1. **Valor del suelo por lote** (0–100), que sube con parques, seguridad, educación, buena calle y baja con contaminación, basura y ruido. Es la pieza que une servicios, zonas e impuestos.
2. **Evolución de edificios.** Un edificio de nivel N puede **subir** si el valor del suelo y los servicios lo permiten y la demanda del nivel superior es positiva, y **bajar o abandonarse** si falla algo. Hoy el nivel lo decide la densidad al construir; esto añade vida sin quitar control.
3. **Abandono y reconstrucción**: ícono de alerta, demolición automática pasado un tiempo, y el lote vuelve a ser candidato (hay `_crecer()` para ello).
4. **Subtipos de zona** al estilo propio: comercio local/turístico, oficinas (necesitan educación), industria ligera/pesada/agrícola. Dan un uso a la educación y a las granjas que ya existen.
5. **Distritos con políticas** (impuestos, ruido nocturno, camiones prohibidos, reciclaje) como segunda fase.
6. **Densidad máxima según la vía** (ver 7.6) y **profundidad de zona** configurable para que las manzanas se vean distintas.
7. **Ordenar la demanda**: la demanda R/C/I ya existe; faltaría que el crecimiento use la demanda **y** el valor del suelo del lote (los lotes buenos crecen primero).

## 9. Economía y ciudadanos

| Tema | SimCity 2013 | Cities: Skylines | Vallesol v3 hoy |
|---|---|---|---|
| Habitantes | Agentes con casa, trabajo, compras; visibles e individuales | Ciudadanos individuales con edad, educación, trabajo y felicidad | Población agregada por edificio |
| Impuestos | Por zona y riqueza | Por tipo y nivel, con efecto en demanda | Por zona y nivel ya implementado |
| Presupuesto | Simple, con préstamos | Detallado: ingresos y gastos por servicio, préstamos, deslizador de presupuesto | Balance con ingreso − mantenimiento |
| Felicidad | Indicador general | Sí, con razones (ruido, basura, servicios, trabajo) | No existe |
| Comercio/Recursos | Fuerte: comercio entre ciudades, recursos y mercancías | Mercancías de industria a comercio por camiones; importar/exportar por puertos | Sin cadena de mercancías |

**Propuestas**
1. **Felicidad** por lote y global, con explicación en el inspector ("sin parque cercano", "mucho ruido", "sin trabajo cerca").
2. **Desglose del presupuesto** por categoría (energía, agua, basura, seguridad, salud, educación, calles) en el panel de balance; hoy se muestra un solo total de mantenimiento.
3. **Empleo cercano**: si la gente no encuentra trabajo a distancia razonable, sube la presión de tráfico y baja la felicidad; fortalece la relación R↔C/I que ya está en la demanda.
4. **Cadena de mercancías simple** (industria → comercio) como segunda fase; se ve en el tráfico de camiones.
5. **Préstamos** y metas de dinero para la partida (hoy el dinero solo baja o sube).

## 10. Entorno y otros sistemas

- **Contaminación y ruido** como mapas de superficie (aire, agua, ruido). Skylines los usa mucho; en Vallesol conectan con el valor del suelo y la felicidad.
- **Desastres y eventos** (incendio, tornado — ya hay antecedentes en v2): SimCity los usa para que los servicios importen.
- **Recursos naturales** (agua subterránea, petróleo, mineral, bosque, agricultura) que dan identidad al mundo; ya hay "tipos de mundo por semilla" y estilos.
- **Clima y estaciones** (lluvia, nieve), opcional y solo estético al principio.
- **Datos y gráficos**: historial de población, dinero, demanda, felicidad y servicios; ya hay una biblia visual para la UI.
- **Filtros y vistas** unificados: un menú de "capas" (cobertura, tráfico, valor del suelo, contaminación, felicidad) con la misma interfaz.

## 11. Plan global recomendado (servicios + calles + zonas)

1. **Cimientos de datos:** estado por lote (luz, agua, seguridad, salud, educación, valor del suelo, felicidad), una capa de vistas unificada y panel de problemas.
2. **Servicios:** cobertura por calle, capacidad, efectos reales, redes simples (secciones 3 y 4).
3. **Calles:** capacidad y velocidad por tipo, rutas por costo, vista de tráfico, costo de mantenimiento.
4. **Zonas:** valor del suelo, evolución y abandono, densidad según la vía, subtipos.
5. **Economía:** presupuesto detallado, felicidad, préstamos.
6. **Agentes de servicio y eventos:** basura, ambulancia, bomberos, incendios.
7. **Extras:** distritos y políticas, transporte público por líneas, mercancías, contaminación y clima.

**Preguntas abiertas para decidir:** (a) redes de energía/agua simples o tuberías dibujadas, (b) si los edificios pueden bajar de nivel y abandonarse (más realismo, más castigo), (c) si se quiere especialización por recursos en la región de 9×9 parcelas.

*Esta segunda parte describe mecánicas generales; no verifiqué cifras exactas ni leí `calles.js`/`edificios.js` línea por línea, así que cada propuesta debe revisarse contra el código antes de implementarla.*


---

# PARTE 3 — Lo que Vallesol v3 ya tiene, y qué añadir, quitar o cambiar en el código

Inventario hecho leyendo `src/` (servicios.js, sim.js, main.js, calles.js, autos.js, manzanas.js, edificios.js, inicio.js). Los números de línea son aproximados y cambian con cada edición.

## 12. Inventario: lo que ya existe

| Sistema | Qué hay hoy | Archivo |
|---|---|---|
| Simulación | Reloj, dinero (150 000 §), crecimiento cada ~1,1 s (hasta 3 lotes por ciclo), demanda R/C/I por nivel (baja/media/alta), impuestos por zona y nivel, ingreso diario = stock × peso × tasa/9 | `sim.js` |
| Servicios | 25 definiciones (energía ×6, agua ×3, basura ×2, policía, bomberos, 3 escuelas, 3 salud, 3 parques, 3 únicos), con costo, mantenimiento, capacidad global y radio | `servicios.js` (`DEFS`) |
| Cobertura | `calcular(pop, emp)`: bolsas globales de energía, agua y basura; cobertura % de pol/bom/edu/sal/par por radio en línea recta ponderado por habitantes+empleos×0,5; `cobertura(x,z)` para el inspector | `servicios.js` |
| Efecto en el crecimiento | Factor `ok` (0,55–1) = promedio de energía y agua globales; multiplica la probabilidad de construir | `sim.js` `_crecer()` |
| Valor del suelo (embrión) | `_valorSuelo(x,z)`: 0,45 + 0,11 por servicio cubierto − castigos por falta global de energía/agua; se publica como `V3.valorSuelo` y lo usan los edificios para variar el aspecto | `main.js` ~l.89 |
| Calles | Nodos y segmentos a cualquier ángulo, perfiles con diseñador (carriles 1–3, parqueo, ciclovía, tranvía, acera, árboles, mediana), calle/avenida/carretera/autopista/vía de tren, puentes, túneles, elevadas, componentes conectadas; cada tipo tiene `costo`, `mant` y `vel` | `calles.js` (`definirPerfil`, `TIPOS`, `_componentes`) |
| Tráfico | Autos y buses por carril con mano derecha, conectores curvos en cruces, semáforos reales, señales de alto, distancia entre autos, cebras, estacionados fijos; peatones por aceras; 3 modelos de vehículo | `autos.js` |
| Zonas | Pintar zona por parcela con densidad y estilo; manzanas y parcelas procedurales; edificio único por manzana cerrada; sin acceso = no se construye | `manzanas.js`, `sim.js` |
| Edificios | Generados por código (4 estilos), con obra, estado `listo` / `abandonado` (el estado existe pero nada lo activa), humo de chimeneas, parqueo | `edificios.js` |
| Región | 9×9 parcelas, compra con dinero, mapa jugable máx. 3×3, tipos de mundo por semilla | `main.js`, `region.js`, `inicio.js` |
| Interfaz | Menús de 3 niveles, panel de economía con impuestos y desglose de mantenimiento por categoría, chips de demanda, inspector, pausa y velocidad | `ui.js`, `main.js` `panelEco()` |
| Guardado | IndexedDB, exportar/importar | `inicio.js`, `main.js` `serializar()` |

## 13. Qué añadir, quitar o reforzar (por sistema)

**Reforzar** = mejorar algo que ya existe para que pese más en el juego (por ejemplo, que el valor del suelo y el estado `abandonado` por fin tengan efecto).

### 13.1 Servicios y cobertura — `servicios.js`
- **Reforzar** `calcular()` y `cobertura()`: reemplazar `Math.hypot` por distancia en el grafo de calles. `calles.js` ya tiene `_componentes()`, `cercano()` y `holgura()`; falta un Dijkstra desde la puerta de cada servicio, con tope `r`, cacheado por `mz.version`.
- **Añadir** `cap` (capacidad) en `DEFS` y el reparto entre lotes; hoy las escuelas, clínicas y hospitales solo tienen radio, así que un hospital atiende a toda una ciudad sin límite.
- **Añadir** `lote.srv = {luz, agua, seg, bom, sal, edu, par}` (0–1) escrito por `calcular()` y leído por `sim.js` y el inspector (`_inspeccionar`, main.js ~l.332).
- **Reforzar** energía/agua: dejar de ser solo una bolsa global; un lote sin camino por calles a una planta o bomba queda sin servicio (red simple).
- **Quitar** de `DEFS` el campo `ba` duplicado en reciclaje (capacidad) y modelarlo como reductor del consumo de basura; hoy suma capacidad igual que el vertedero.
- **Añadir** presupuesto por categoría (deslizador 50–120 %) que multiplique `mant` y la eficacia; ya existe el desglose por categoría en `panelEco()`.

### 13.2 Crecimiento y zonas — `sim.js`, `edificios.js`, `manzanas.js`
- **Reforzar** `_crecer()`: sustituir el `ok` global por el promedio de servicios del lote candidato (`lote.srv`) y el valor del suelo local; los lotes buenos se construyen antes. Hoy una ciudad sin agua frena por igual en todas partes.
- **Reforzar** `_valorSuelo` (main.js): pasarlo a un campo por lote, que se actualiza cada ciclo, y sumar contaminación, parques, ruido de calle y distancia a empleo; guardarlo para la vista de valor.
- **Añadir** evolución: una función `evolucionar()` en `sim.js` que cada N ciclos suba el nivel de un lote o lo marque `abandonado`. El estado `abandonado` ya existe en `edificios.js` (l.866) pero nada lo activa, así que falta solo el disparador y el efecto visual.
- **Añadir** subtipos de zona (`p.sub`) en `manzanas.js` y en `DENSITY`/`dens`: comercio local/turístico, oficinas, industria ligera/pesada/agrícola.
- **Reforzar** `_anillo()` y el cálculo de densidad: tomar el tipo de vía del frente (`TIPOS[...].cls`/`carriles`) como límite de densidad.
- **Quitar** (opcional) los `Math.random()` directos en `_crecer()` y usar un generador con semilla para que dos partidas con la misma región se comporten igual.

### 13.3 Calles y tráfico — `calles.js`, `autos.js`
- **Añadir** `cap` (autos/min) en `definirPerfil()`; ya hay `vel` y `carriles`, solo falta la capacidad y un contador de ocupación por cadena.
- **Añadir** un contador de congestión por cadena en `Trafico.update()` y una vista de color (verde/amarillo/rojo) sobre las calles.
- **Reforzar** `_elegir(car)` (autos.js): hoy elige giros sin costo; pasar a una ruta por costo (distancia/velocidad + penalización por cola y semáforo) con destino real (casa → trabajo → comercio).
- **Añadir** vehículos de servicio (basura, patrulla, ambulancia, bomberos) como nuevos `MODELOS`; el sistema de spawn (`_spawnCar`) ya maneja modelos con `max`.
- **Añadir** costo de mantenimiento de calles al balance: el campo `mant` ya existe en cada tipo, pero `calcular()` no lo suma.
- **Quitar** de autos.js el límite fijo de 360/200/40 vehículos por modelo y escalarlo según población y rendimiento.

### 13.4 Economía — `sim.js`, `main.js` `panelEco()`
- **Añadir** préstamos y una pestaña de historial (población, dinero, demanda).
- **Añadir** felicidad por lote (ruido, basura, servicios, empleo cercano) y una explicación en el inspector.
- **Reforzar** `ingreso()` para que multiplique el pago por `lote.srv` y el valor del suelo: servicios malos = menos impuestos.
- **Reforzar** el balance para incluir el mantenimiento de calles (13.3) y el de edificios únicos.
- **Quitar** el `dinero = 150000` fijo de `constructor`: debe venir de la dificultad elegida al crear la región (inicio.js).

### 13.5 Interfaz y herramientas — `ui.js`, `main.js`
- **Añadir** menú de capas: cobertura de cada servicio, tráfico, valor del suelo, contaminación, felicidad. Todas con la misma leyenda.
- **Añadir** panel de problemas con "ir a" (los 3 peores).
- **Añadir** anillo del radio de cobertura mientras se coloca un servicio (en `_ghost`/`_cursor`).
- **Reforzar** `_inspeccionar` para que muestre barras de servicios, capacidad y felicidad del lote.
- **Quitar** de `ui.js` los botones marcados `pronto` (en `_cir(..., pronto)`) que no tengan función todavía, o activarlos con las nuevas capas.

### 13.6 Datos y guardado
- **Añadir** a `toSave()` de `sim.js`: eventos activos, felicidad, préstamos y presupuestos; hoy solo guarda dinero, fecha e impuestos.
- **Reforzar** las claves de guardado con un número de versión; las partidas viejas ya no cargan bien, así que conviene marcar la versión desde ahora para no romper de nuevo.
- **Añadir** pruebas de rendimiento: con 3×3 parcelas y servicios con Dijkstra, medir ms por ciclo antes de activarlo.

## 14. Orden de implementación sugerido (con archivos)

1. `servicios.js` + `main.js`: cobertura por calle, `lote.srv`, anillo de radio, vista de cobertura.
2. `sim.js` + `edificios.js`: `_crecer()` con servicios locales, `evolucionar()`, abandono.
3. `calles.js` + `autos.js`: capacidad, congestión, vista de tráfico, mantenimiento de calles en el balance.
4. `sim.js` + `panelEco()`: felicidad, presupuesto por servicio, préstamos.
5. `autos.js`: vehículos de servicio (basura primero), eventos (incendio, accidente).
6. `manzanas.js`: subtipos de zona y densidad según la vía.
7. Extras: contaminación, distritos, transporte público por líneas, mercancías.

*Nota: el inventario viene de una lectura rápida de las funciones principales; antes de cambiar cada punto hay que leer el fragmento exacto, porque las líneas indicadas son orientativas.*


---

# PARTE 4 — Enfoque específico en Cities: Skylines 2 (CS2) y qué tomar para Vallesol

Fuentes oficiales consultadas: [servicios, distritos y políticas](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/city-services-districts-policies), [electricidad y agua](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/electricity-water) y el [diario de desarrollo de economía, parte 1](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/dev-diary-economy-part-one). Lo que no figura en esas páginas (nivel de edificios, abandono, valor del suelo en detalle) lo marco como "conocimiento general, sin verificar".

## 15. Cómo simula CS2 sus servicios (lo que cambió respecto al primero)

**Servicios = efecto pasivo + efecto simulado.**
- *Pasivo*: el edificio proyecta su efecto **a lo largo de las calles**, con tres valores: **alcance** (metros de calle), **capacidad** (a cuánta gente llega; se agota más rápido en zonas densas) y **magnitud** (efecto máximo, que se debilita hacia el borde). Cubre salud, bomberos (menos riesgo de incendio), policía (menos crimen), primaria, parques y asistencia social.
- *Simulado*: patrullas y vehículos que salen a atender, o ciudadanos que visitan el edificio, extienden el alcance.

**Eficiencia como motor de todo.** Cada edificio de servicio tiene una *eficiencia* que decide cuántos vehículos tiene disponibles, su capacidad y su velocidad. Baja si le falta **agua o electricidad** (si faltan ambas, deja de funcionar), si el personal está infeliz, enfermo o poco educado, o si se acaba el combustible o los medicamentos. Es una sola variable que une energía, agua, educación, felicidad y presupuesto.

**Presupuesto por categoría.** Un deslizador por servicio sube o baja eficiencia, mantenimiento y uso de vehículos a la vez. Además hay **tarifas** (parqueo, electricidad, agua, salud, basura, educación, boletos): tarifas bajas suben la felicidad y el uso.

**Distritos y políticas.** Se dibujan con nodos; un servicio asignado a distritos solo opera allí. Hay 7 políticas de distrito y 5 de ciudad, casi todas con compensaciones (ventajas y costos).

**Mejoras de edificio** de tres tipos: *operativas* (sin cambio visual), *extensiones* (ala nueva, garaje, turbina: más capacidad) y *subedificios* (estructuras aparte en el mismo lote). Cuestan y suben el mantenimiento.

**Comercio exterior.** Energía, agua, alcantarillado y casi todos los servicios se pueden importar/exportar por las conexiones exteriores; los servicios importados no tienen cobertura pasiva y responden lento, y hay una política que cobra una cuota por población.

### Energía
- La energía viaja **por las calles**: casi todas llevan cables de baja tensión que conectan solos a los edificios; los edificios fuera de calle necesitan conexión manual.
- **Dos niveles:** baja tensión (cable de calle, capacidad limitada) y alta tensión (líneas de las plantas y de importación), unidos por **transformadores** con capacidad propia.
- **Cuellos de botella reales:** cada línea y cable tiene capacidad máxima; si una zona demanda más de lo que sus pocas conexiones llevan, esos edificios se quedan sin luz aunque la ciudad tenga energía de sobra.
- Las plantas fósiles necesitan **combustible** (de industria local o importado, y si los camiones llegan tarde, la planta falla); solar depende de la hora, eólica del sitio, hidro del río, nuclear necesita mucha agua. La **demanda sube con el calor y el frío extremos**. Hay **baterías** que guardan el excedente.
- Compra automática a vecinos cuando hay déficit (caro) y venta de excedente.

### Agua y alcantarillado
- Tuberías de agua y de aguas negras **dentro de la calle**, conectadas solas; **sin límite de capacidad** (a diferencia de los cables).
- Fuentes: agua de superficie (río, lago, mar) y **aguas subterráneas** (depósitos que se agotan y se recuperan). Bombas de orilla, de pozo, avanzadas (≈10× la básica) y torres de agua.
- La ciudad genera casi tanto alcantarillado como consume agua. **Si falta alcantarillado**: se inundan los pisos bajos, la gente enferma y los negocios pierden eficiencia.
- **Salida de alcantarillado** barata contamina el agua del río; la **planta depuradora** la limpia y manda los sólidos a basura. La contaminación **sigue la corriente**; hay que poner la toma lejos de la salida.

### Economía (parte 1 del diario)
- La demanda residencial depende del tamaño y la riqueza de los hogares: la baja densidad es la más cara (un hogar paga todo) y los hogares ricos la piden; los estudiantes y hogares pobres piden alta densidad.
- Los hogares nacen según felicidad media, falta de vivienda, impuestos, cupos de escuela y empleos libres. Quien no puede pagar renta se va de la ciudad; el desempleo es limitado en el tiempo; los enfermos no trabajan.
- El comercio crece con el consumo de los hogares; las empresas **compran insumos, usan trabajadores y producen**, y los trabajadores más educados rinden más. Los sueldos suben para que se pueda pagar la vivienda.
- Se quitaron los subsidios del gobierno y subió el costo de mantenimiento de servicios para equilibrar.

## 16. Contraste con Vallesol v3 (qué copiar, qué no)

| CS2 | Vallesol v3 hoy | Valoración para Vallesol |
|---|---|---|
| Efecto pasivo por calle con alcance, capacidad y magnitud | Radio recto, todo o nada | **Copiar** (alta prioridad): `servicios.js` `calcular()` con Dijkstra por calle; el efecto decae con la distancia. |
| Eficiencia del edificio (agua+luz+personal+presupuesto) | Sin eficiencia; el servicio siempre funciona | **Copiar** una versión simple: `ef = luz × agua × presupuesto`; si la energía o el agua del lote fallan, el servicio rinde menos. |
| Deslizador de presupuesto por categoría | Mantenimiento fijo; ya hay desglose por categoría en `panelEco()` | **Copiar** (fácil): multiplicador 50–120 % sobre `mant` y `ef`. |
| Tarifas (agua, luz, basura…) | Solo impuestos de zona | **Copiar después**: tarifas que suben ingreso y bajan felicidad. |
| Energía por cables de calle con capacidad y transformadores | Bolsa global | **Copiar parcialmente**: red por calle sí; transformadores y alta/baja tensión solo si queda tiempo. Riesgo de tedio. |
| Cuellos de botella de red | No existen | **Copiar una versión sencilla**: cada componente de calles (ya existe `_componentes()`) tiene capacidad de energía = suma de plantas conectadas; los lotes de ese componente se reparten lo que haya. |
| Aguas negras separadas | No existen | **Copiar**: demanda de alcantarillado = consumo de agua; sin depuradora o salida, el lote enferma. La planta de la v3 se llama "Depuradora" pero solo suma agua. |
| Agua subterránea y contaminación que sigue la corriente | Bomba con capacidad fija | **Después**, y solo si el agua del terreno tiene flujo. |
| Combustible para plantas | Producen siempre | **No copiar todavía**: añade camiones y logística. |
| Baterías, clima, demanda por calor | No existen | **Opcional**: baterías sí (simple); demanda por clima solo si hay clima. |
| Mejoras de edificio (operativa/extensión/subedificio) | Sin mejoras | **Copiar una versión sencilla**: 1–2 extensiones por servicio que suben `cap` y `mant`. |
| Distritos y políticas | No existen | **Segunda fase**; empezar por 3–4 políticas de ciudad (reciclaje, tarifa de parqueo, horario de bares, filtros industriales). |
| Importar/exportar servicios | No existe | **Copiar** como "salvavidas": comprar energía o agua a precio alto cuando hay déficit; reduce la frustración de la v3 con 3×3 parcelas. |
| Hogares y empresas individuales con empleos y sueldos | Población agregada por edificio | **No copiar completo** (costo de simulación). Alternativa: tipos de hogar por lote (pobre/medio/rico) y empleos por nivel educativo agregados. |
| Edificio que sube/baja de nivel con valor del suelo | `_valorSuelo` y estado `abandonado` existen sin efecto | **Reforzar** (ver sección 13.2). |
| Tutorial y vistas de información claras | Hay chips y panel de economía | **Reforzar**: capas de información unificadas. |

## 17. Lecciones de CS2 (lo que salió mal y Vallesol debe evitar)
Basado en lo que se discutió públicamente tras su lanzamiento (conocimiento general, sin verificar cifras):
- **Simulación demasiado detallada para el rendimiento**: ciudadanos individuales con trayectos, educación, salud y trabajo pesaron mucho en el procesador. Vallesol corre en el navegador y con mapa 3×3: conviene **agregar por lote** y simular solo vehículos de servicio visibles.
- **Causas opacas**: si el jugador no entiende *por qué* hay desempleo o falta de ingresos, el sistema se siente roto. Regla para Vallesol: **cada indicador debe poder inspeccionarse** (barra con causas en el inspector).
- **Economía desbalanceada al principio** (ingresos que no cuadraban): conviene una **prueba de balance automática** (simular N días con y sin servicios y comprobar que el dinero tenga sentido).
- **Redes con capacidad** ganaron profundidad, pero también cuellos de botella difíciles de ver: si se añaden, hace falta la **vista de flujo** (cables y tuberías en color y con flechas), como hace CS2.

## 18. Plan de implementación basado en CS2 (para Vallesol v3)

| Orden | Qué | Archivos | Resultado visible |
|---|---|---|---|
| 1 | `lote.srv` + cobertura **pasiva por calle** con alcance, capacidad y decaimiento | `servicios.js`, `main.js` (`_inspeccionar`) | Vista de cobertura con degradado; capacidad que se agota en barrios densos |
| 2 | **Eficiencia** por servicio (luz × agua × presupuesto) y **deslizador de presupuesto** | `servicios.js`, `panelEco()` | Un servicio sin luz rinde menos; el jugador ajusta el gasto |
| 3 | Energía y agua **por componente de calle** con capacidad; sin red = sin servicio; vista de flujo | `servicios.js`, `calles.js` (`_componentes`) | Cuellos de botella legibles |
| 4 | **Alcantarillado** (demanda = agua), depuradora que de verdad trata, inundación/enfermedad si falta | `servicios.js`, `sim.js` | Cierra el ciclo del agua |
| 5 | Efectos en edificios: sin luz/agua = apagado y menos impuestos; evolución y abandono por valor del suelo | `sim.js`, `edificios.js` | La ciudad "responde" a los servicios |
| 6 | Mejoras de edificio (extensiones) y tarifas | `servicios.js`, `ui.js` | Crecer sin colocar otro edificio |
| 7 | Vehículos de servicio visibles (basura primero), importar/exportar energía y agua | `autos.js`, `servicios.js` | Ciudad viva y red de seguridad |
| 8 | Distritos y 3–4 políticas de ciudad | `manzanas.js`, `ui.js` | Segunda fase de profundidad |

**Decisión recomendada:** empezar por los pasos 1 y 2 (cobertura pasiva por calle y eficiencia con presupuesto). Son los que más acercan Vallesol a CS2 con el menor riesgo de rendimiento y se apoyan en datos que ya existen (`r`, `mant`, `_componentes()`).

*Nota: el estilo, nombres y arte de Vallesol se mantienen propios; de CS2 solo se toman ideas de mecánica.*


---

# PARTE 5 — Lista de lo que copiamos (ideas) y sus fases

**Fase 1 — Servicios que se sienten reales**
- Cobertura por distancia en calle, con alcance, capacidad y decaimiento.
- Capacidad por edificio (escuelas, salud) y barra de ocupación en el inspector.
- Vista de cobertura por servicio y anillo de radio al colocar.
- Eficiencia del servicio (luz × agua × presupuesto) y deslizador de presupuesto por categoría.

**Fase 2 — Redes y consecuencias**
- Energía y agua por componente de calle, con capacidad; sin red = sin servicio.
- Alcantarillado: demanda igual al agua usada; la depuradora trata de verdad.
- Efectos por lote: sin luz o agua se apaga y paga menos; sin seguridad o salud baja el valor del suelo.
- Panel de problemas con "ir a" y vista de flujo de redes.
- Comprar energía y agua a precio alto en déficit (red de seguridad).

**Fase 3 — Zonas vivas**
- Valor del suelo por lote.
- Edificios que suben de nivel, bajan o se abandonan.
- Crecimiento ponderado por servicios locales (no por bolsa global).
- Densidad máxima según el tipo de calle.
- Subtipos de zona y hogares por riqueza (sin ciudadanos individuales).

**Fase 4 — Calles y tráfico**
- Capacidad y velocidad por perfil de vía, vista de tráfico, rutas por costo.
- Mantenimiento de calles en el balance.
- Líneas de transporte público con paradas y cobertura peatonal.

**Fase 5 — Economía y profundidad**
- Tarifas (agua, luz, basura, parqueo), felicidad con causas, préstamos, historial.
- Mejoras de edificio (extensiones) y baterías.
- Vehículos de servicio visibles (basura primero), eventos (incendio, accidente).

**Fase 6 — Extras**
- Distritos con 3–4 políticas de ciudad.
- Contaminación y ruido, agua subterránea, mercancías, clima.

**No copiamos** (por rendimiento o por tedio): ciudadanos individuales, combustible con camiones, transformadores de alta/baja tensión (por ahora), importación con cuotas complejas.
