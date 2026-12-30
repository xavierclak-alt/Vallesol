# Transporte público

Menú **Transporte**: pestañas Calles, Autopistas, Tren, Autobús, Tranvía y Metro, además del panel **Líneas**.

## Cómo se crea una línea: primero las paradas, luego la línea
**Paso 1 · Paradas sueltas.** En el menú de cada transporte elige «Paradas de…» (o «Estaciones de…», «Muelles de…») y haz clic junto a una calle, vía u orilla. La parada queda sola, con su nombre y su costo (por ejemplo 1.200 Ⓥ la de bus y 2.500 Ⓥ la de tranvía), sin necesidad de una línea. Deben ir separadas al menos 30 m.

**Paso 2 · Unirlas en una línea.** Elige «Línea de… (unir paradas)» y toca las paradas ya colocadas, en orden. Pulsa Enter, vuelve a tocar la última o usa «Terminar línea» para cerrarla. Una misma parada puede estar en varias líneas: así se hacen los transbordos. La línea en sí no cuesta nada aparte (solo el mantenimiento y, en monorriel y teleférico, la viga o el cable entre estaciones).

- Si las paradas no se pueden unir por calle o vía, la línea no se crea y **las paradas se conservan**.
- Borrar una línea o sacar una parada de ella no demuele la parada; **Demoler** sobre la parada sí la quita de todas sus líneas (y una línea que se queda con menos de 2 paradas se cancela).
- La herramienta **Mover** también mueve paradas sueltas o compartidas.
- Bus con parqueo en esa acera: la bahía se pinta **roja** y ahí no se aparca.

### Crear la línea al estilo Cities: Skylines
Con la herramienta de línea, un clic sobre una parada existente la reutiliza; un clic en la calle (o vía u orilla) **crea la parada allí mismo** y la une a la línea. Mientras trazas se ve la ruta siguiendo las calles. En autobús, tocar otra vez la **primera** parada cierra la línea en círculo. **Clic derecho o Esc** quita la última parada (si se creó para esta línea, se demuele y se devuelve su costo).

### Panel de cada línea
Nombre, color, **vehículos** (deslizador), **precio del billete** (Ⓥ 2 es lo normal: más caro, menos pasajeros; más barato, más gente pero menos ingreso), **horario** (todo el día, solo de día, solo de noche: la línea cuesta un 30 % menos pero lleva menos gente) y, abajo, pasajeros por día, ingreso y costo de esa línea.

### Diseños de paradas y estaciones
Cada parada de **autobús, tranvía y tren** tiene varios diseños, que eliges en el panel Líneas (para las nuevas, y por parada en su fila):
- **Autobús:** marquesina curva (por defecto), voladizo, estación «tubo» de BRT y marquesina sencilla.
- **Tranvía:** cubierta ondulada (por defecto), cubierta mariposa y refugio sencillo.
- **Tren:** edificio de ladrillo con torre de reloj (por defecto), sala de cristal con bóveda y apeadero de madera.

Los edificios de estación de tren tienen **puerta exterior**, plazoleta de losas y un **camino peatonal** hasta la acera de la calle más cercana (si hay una a menos de 220 m).

### Cocheras y talleres
Cada línea de autobús, tranvía, metro o tren lleva **2 vehículos sin cochera**. Para más, construye una **cochera** (bus 8.000 Ⓥ, +10 plazas; tranvía 10.000 Ⓥ, +6) o unos **talleres** (metro 20.000 Ⓥ, +8; tren 25.000 Ⓥ, +6) en un solar libre de 24 × 16 m junto a una calle (o a la vía, en tren). Las plazas se reparten entre todas las líneas de ese tipo; si no alcanzan, el panel de la línea avisa y solo circulan los que caben. Demoler la cochera quita sus plazas.

En **Transporte → Líneas** tienes los botones de los dos pasos, la lista de líneas (nombre, color, vehículos, paradas, espera por parada) y las **paradas sueltas**, que puedes renombrar, visitar o demoler.

![Marcadores de estaciones](img/marcadores.jpg)

## Bus
Marquesina, banco y señal en cada acera, con bahía pintada. Los buses se ven circulando y la cobertura de una parada es de unos 150 m. Se paran con las puertas abiertas para los pasajeros.

![Parada de bus](img/bus.jpg)

## Tranvía
Va por la franja de tranvía de las calles con ese perfil, con andén de isla.

![Tranvía](img/tranvia.jpg)

## Tren
Estaciones sobre las vías de tren, con andén de losa y marquesina. El tren es una **locomotora con 3 coches** y otra locomotora. La vía es **doble**, y en cada extremo de la línea el tren cambia de vía en diagonal.

![Tren](img/tren.jpg)

## Metro
- El túnel y las estaciones están a unos 9 m de profundidad, con **dos vías**.
- Hay **6 diseños de estación** (clásico, hierro, moderno, isla, palacio y roca) y **7 tamaños de acceso**. Se eligen por parada en el panel Líneas.
- Las entradas son visibles en la acera, con peatones que bajan por la escalera.

![Metro](img/metro.jpg)

## Pasajeros
Esperan en el andén, suben y bajan cuando el vehículo está detenido y solo del lado donde está el tren.

## Vistas de transporte
- **T:** muestra las rutas y los marcadores de todas las líneas.
- **X:** vista subterránea con túneles, estaciones y trenes del metro.
- Con una herramienta de transporte activa también se ve la vista de transporte.

![Vista de transporte](img/vista-transporte.jpg)
![Vista subterránea](img/vista-subterranea.jpg)

## Carga
Los **trenes de carga**, el **puerto** y el **aeropuerto** mueven mercancías. Ver [Edificios especiales](Edificios-especiales.md).

![Tren de carga](img/tren-carga.jpg)

## Peatones en las estaciones de tren
- La gente llega caminando por el camino exterior (desde la calle hasta la puerta de afuera), entra a la estación y sale al andén; al bajar del tren, hace el recorrido al revés.
- En el panel de Líneas, cada parada de tren muestra «🚶 N s» (tiempo a pie desde la calle) o «⚠ sin acceso peatonal». Menos de 3 min: viene toda la gente; hasta 5 min: 70 %; más: 45 %; sin camino: 40 %.
