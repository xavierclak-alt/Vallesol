# El sistema procedural a fondo

En Valletrópolis casi nada está dibujado a mano. El terreno, los ríos, las calles, las manzanas, los lotes, los edificios, los árboles y hasta las aceras y los suelos de cada lote se **generan con reglas** a partir de pocos datos. Esta página explica cada capa, en el orden en que se encadenan.

La regla de oro es el **determinismo**: con la misma semilla y las mismas decisiones se obtiene siempre el mismo resultado. Por eso una partida guardada solo necesita guardar tus decisiones (calles, lotes, reglas) y no cada edificio.

```
semilla → región (terreno, agua, rutas) → red de calles → manzanas → parcelas/lotes → edificios → suelos, árboles, obras → vida (gente, tráfico)
```

## 1. La región
Al crear una región, el juego usa la **semilla** y unos pocos ajustes (tipo de mundo, relieve, nivel del mar, estilo) para construir un mundo entero. La región se divide en parcelas de 1.280 m; en pantalla jugable hay como máximo 3×3 a la vez, con un terreno de 161×161 celdas de 8 m por parcela.

### Relieve y forma
- Un **ruido fractal** (varias capas de ruido suave) da el relieve base: llanura, colinas o montañoso.
- La **forma del mundo** decide dónde hay tierra y agua: continental, isla, archipiélago, costa, valle, montaña, llanura o istmo. El modo automático elige uno según la semilla.
- Las costas se deforman para que haya bahías y penínsulas.

### Hidrología (generador de segunda generación)
Es lo que hace que los ríos tengan sentido:
1. Se **erosiona** el relieve para suavizar pendientes imposibles.
2. Se **inunda** el terreno por prioridad, para saber hacia dónde escurre el agua.
3. Se calcula el **flujo acumulado** (cada celda manda su agua a la vecina más baja) en una rejilla de 192×192 celdas de 60 m.
4. Donde el flujo es grande nace un **río**, que corta una rejilla fina de 480×480 celdas de 24 m. El agua solo aparece donde el terreno es bajo; aguas arriba quedan cauces secos.
5. Alrededor del agua se forma una **llanura aluvial** y se mide la **humedad** (distancia al agua).

### Qué crece dónde
- El **bosque** depende de la humedad: más denso cerca del agua, más ralo en lo seco.
- Se colocan unos **8 pueblos** y se trazan **rutas** entre ellos con un algoritmo de camino mínimo (A\*) que evita pendientes y el mar. Salen autopistas, carreteras y vías de tren.
- La **parcela inicial** se elige entre los pueblos.
- Los **puentes** aparecen solos donde una ruta cruza el agua, con el estilo según el largo.

## 2. La red de calles
Una calle es una **cadena de nodos** que se suaviza y se remuestrea para que las curvas sean limpias.
- Cada calle tiene un **perfil**: una lista de franjas (carril, estacionamiento, ciclovía, tranvía, acera, paseo, árbol, mediana, muro). La malla de la calle se construye **franja por franja**, así que cualquier perfil nuevo se dibuja solo.
- Los **cruces** se calculan donde se encuentran las cadenas: cebras, semáforos o altos, aceras que se igualan, mediana en punta, estacionamiento que se retira.
- Las **rotondas, intercambios y puentes** son generadores propios: una rotonda crea el anillo y la isleta; un intercambio coloca rampas y las une con el extremo más cercano; un puente elige estilo, pilares y terraplén.
- El **terreno se adapta**: se talla un corredor plano bajo la calle y, si hace falta, se levantan muros de contención.
- Los **nombres** de calles y barrios se generan según el estilo de la región.

## 3. Las manzanas
Las manzanas **no están dibujadas**: salen del espacio libre entre calles.
1. Se **rasteriza** el terreno libre en una cuadrícula.
2. Se **erosiona y dilata** esa máscara para quitar astillas.
3. Un algoritmo de contornos (marching squares) saca el **polígono** de cada manzana.
4. Ese polígono se **parte en parcelas** que siguen la fachada de la calle, con esquinas y cuñas en las puntas.

Si trazas o borras una calle, las manzanas se recalculan solas.

## 4. Parcelas y lotes
En Valletrópolis se zonifica **dibujando lotes**; el generador se encarga del resto:
- **Varios lotes** reparte una franja entre dos clics. Admite *llenar cuadra*, *cuadra entera* o *fondo fijo*.
- Una manzana cerrada se **parte** en piezas convexas, con cabeceras y dos filas espalda con espalda, respetando servicios y edificios ya puestos.
- Los lotes vecinos se tocan y a veces dejan un **callejón**. Los lotes de las esquinas tienen prioridad.
- Un lote se descarta con un **motivo** visible si no tiene acceso a la calle, si choca con algo o si el valor del suelo no alcanza.

## 5. Los edificios
Cada edificio se genera **a partir del polígono de su lote** y de unas pocas reglas.

### Qué edificio sale
El tipo se elige por **zona, densidad, barrio y región**, con pesos y una semilla propia del lote. Por eso dos lotes iguales no dan el mismo edificio, pero el mismo lote siempre da el mismo.
- **Baja densidad:** casas, casas en hilera, restaurantes, mercados, concesionarios, hoteles, talleres, silos, fábricas y almacenes, entre otros.
- **Media y alta:** edificios de apartamentos y oficinas, y torres con basamento. Lotes de 36 m o más y densidad media o alta pueden dar **edificios de manzana** con patio.
- **Mixto:** una pila (comercio abajo, vivienda arriba) o anexos (comercio al frente, vivienda o industria atrás).

### Cómo se construye
1. Un **volumen** que sigue la huella del lote (con retranqueo, huella y pisos según las reglas).
2. **Fachadas** con una textura según el estilo, y relieve automático: cornisas, pilastras, impostas, miradores, costillas de metal y vidrio, esquivando puertas y escaparates.
3. **Techos**: a cuatro aguas, a dos aguas, falda sobre cualquier polígono, plano, ático o mansarda.
4. **Puertas, garajes, locales con letrero y azoteas.**
5. **Cierre contra los vecinos**: en las cuadras cerradas los edificios se pegan a las medianeras y a la acera.

### Estilo
Cada barrio (celdas de unos 230 m) tiene un **estilo dominante** (55 % de los edificios) y el resto se mezcla. Los estilos dependen de la región (norteamericano, caribeño, europeo, asiático, mediterráneo, latinoamericano, de Medio Oriente) y hay más de 17 de fachada. Puedes forzar el aspecto de un edificio concreto desde su panel.

### Reglas de seguridad
Un auditor automático revisa piezas que flotan, edificios fuera del lote, enterrados o que se pisan con el vecino. Además, las supertorres no pueden ser más de 15 veces más altas que anchas.

## 6. Suelos, árboles y obras
- **Suelos:** cada lote crea su propio suelo según su uso (césped con camino y entrada de autos, plaza con losas y jardineras, patio de concreto) y lo **une con la calle** con una franja de hasta 9 m, con rampas de asfalto sobre la acera donde hay garaje.
- **Árboles:** una instancia por especie, con la especie elegida por posición y clima. Si un árbol toca una pared, se reduce o se quita.
- **Obras:** un edificio nuevo pasa por 6 fases con grúa, andamios y camiones.

## 7. La vida encima
Sobre todo esto circulan **autos, buses, trenes, peatones y ciclistas**, también generados: los peatones son figuras articuladas de 11 tipos, con perros y cochecitos que entran a los edificios; de cerca usan un modelo detallado y de lejos figuras planas que el propio juego dibuja al empezar (ver Novedades). Los vehículos usan 15 modelos, con luces y sirenas.

## 8. Qué se guarda
La partida guarda solo lo que decidiste (calles, lotes, reglas, servicios, líneas) más el estado de la simulación. El resto se **regenera al cargar**, por eso una versión nueva del juego puede cambiar el aspecto de una ciudad guardada.

## 9. Las ciudades reales
Los mapas de Santo Domingo, Harrisburg y Nueva York usan el mismo sistema, pero las calles y los edificios grandes vienen de datos reales. Los lotes de relleno y las casas siguen siendo procedurales.
