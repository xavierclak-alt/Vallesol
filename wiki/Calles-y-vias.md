# Calles y vías

Las calles se trazan a **cualquier ángulo**, con curvas, y cada una tiene un **perfil** que define sus franjas: carriles, estacionamiento, ciclovía, tranvía, acera o paseo, árboles y mediana. El asfalto es la calle; la acera la pone cada perfil.

![Menú de vías](img/ui-vias.jpg)

## Cómo trazar
Menú **Transporte → Calles**. Elige un perfil y usa uno de los modos de trazo de la caja de opciones:
- **Recta**: clic en cada punto; doble clic o Enter termina.
- **Curva** y **Continua**: trazos suavizados.
- **Cuadrícula**: arrastra un rectángulo y se genera una trama de calles.
- **Rotonda**: clic en el centro y clic en el radio.
- **Mover cruce**: mueve un cruce existente (no mueve las vías fijas de la región).
- **Isleta**: en las avenidas con mediana, decide si la isleta sigue de largo o se abre.
- **Semáforo**: pone o quita un semáforo en un cruce.

### Ajustes
- **Carriles:** 2, 4, 6 u 8; en calles de un sentido, 1, 2, 3 o 4. Si hay edificios pegados a la calle y el ancho nuevo no cabe, el juego lo rechaza en vez de derribarlos.
- **Altura:** a nivel, túnel, elevada, segundo piso y tercer piso. Re Pág y Av Pág cambian de nivel.
- **Snap de ángulo:** libre, 5°, 10°, 15°, 30°, 45° o 90°. La tecla G lo activa y desactiva.
- **Puente / elevada:** el estilo de puente o de viaducto.
- **Paralelas / manzana:** traza a la vez una calle paralela a cierta distancia (24 a 120 m).
- **Líneas del terreno:** curvas de nivel y cuadrícula de ayuda.

Al trazar, un **fantasma** muestra el resultado y el costo; en rojo, si algo lo impide.

## Perfiles de calle
Calle, calle con estacionamiento, calle con ciclovía, avenida (mediana arbolada), bulevar, calle con tranvía, callejón, paso peatonal, pasaje peatonal, paseo adoquinado y malecón, entre otros. Hay un **diseñador de perfiles** para armar el tuyo, franja por franja.

![Callejón](img/callejon.jpg)
![Pasaje peatonal](img/pasaje.jpg)

## Cruces
Los cruces se resuelven solos: cebras, semáforos o altos según el caso, aceras que se igualan y, en las avenidas, la mediana termina en punta. Un cruce no lleva estacionamiento a menos de 7 m de la esquina.

![Acera continua en un cruce](img/acera-cruce.jpg)

## Opciones de un cruce
Toca un cruce sin ninguna herramienta elegida y se abre su ficha. Dice lo lleno que va y qué puedes hacer; cada control muestra su precio y lo lleno que quedaría.
- **Semáforo**: las calles se turnan.
- **Alto en todas**: todos paran y pasan por orden.
- **Pasa primero una calle**: esa no para; las demás esperan un hueco.
- **Rotonda**: avisa antes si hay que derribar edificios.
- **Abrir o cerrar la isleta**: solo donde cruza una avenida con mediana.
- **Mover el cruce**: arrástralo y las calles lo siguen.

Si tocas una rotonda puedes volverla un cruce normal, o poner un árbol o un obelisco en el centro. Casi todo se puede deshacer con el botón de deshacer. Donde llega una rampa o una autopista no hay opciones, porque el tráfico pasa sin parar.

## Rotondas
Una rotonda tiene isleta con árboles y un solo sentido de giro. Las calles se conectan trazándolas hasta su anillo.

![Rotonda](img/rotonda.jpg)

## Puentes y viaductos
Sobre el agua se construyen puentes solos. Puedes elegir entre **10 estilos**: viga, cajón, arco de concreto, arcos de piedra, caballete de madera, celosía, atirantado, colgante, arco de acero y pasarela peatonal. Cada estilo tiene su costo y su largo máximo.

![Puentes](img/puentes.jpg)
![Más puentes](img/puentes-celosia.jpg)

Las vías **elevadas** (hasta tres pisos) y los **túneles** se eligen en el ajuste de altura. Los puentes llevan terraplén en los accesos y barrera en el borde.

![Paso elevado](img/paso-elevado.jpg)

## Autopistas e intercambios
En **Transporte → Autopistas** hay autopista e intercambios prefabricados: diamante, trébol, trompeta, turbina y apilado. El intercambio es un **objeto** que se coloca y se conecta solo:
- Si hay un extremo libre de autopista cerca, se gira hacia él.
- Con R y T lo giras, con `[` y `]` cambias el tamaño y «Auto» vuelve al giro automático.
- En una pantalla táctil, el primer toque coloca la vista previa y ✓ construye.

![Intercambio diamante](img/intercambio.jpg)
![Intercambio trébol](img/intercambio-trebol.jpg)

En los nodos con rampa el tránsito es libre: sin semáforos ni cebras.

## Tráfico
Los autos circulan por la derecha, respetan semáforos y altos, y se frenan donde hay congestión. Los vehículos de emergencia llevan luces y sirenas.
