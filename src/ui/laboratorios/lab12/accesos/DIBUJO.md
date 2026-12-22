# Cómo se verá la mesa de los accesos

Es una lámina desplegable del libro, a doble página, y sigue la dirección visual: en reposo, un grabado; al tocar una pieza, se levanta de la hoja. Aquí queda fijado qué se ve, cuánto mide y qué se toca. El dibujo se escribirá como un montaje del motor (`estado → sólidos`), con los identificadores de `accesos/motor.ts`.

## Qué vería alguien que mirase ahí dentro

Una carretera corta entre dos sitios. A la derecha, los chips de memoria soldados alrededor de la GPU. A la izquierda, el warp, con 32 huecos esperando. Entre los dos, un bus de 128 hilos de cobre por el que solo pasan cajas de 32 bytes. Da igual que se pida un `float`: llega la caja entera, y lo que no se usa ha viajado igual.

De izquierda a derecha, en una sola pieza continua:

1. **El warp.** Una regleta de 32 huecos numerados. Cada uno lleva escrita la dirección que pide. Vacío mientras espera; con el dato dentro cuando llega.
2. **La L2.** Una bandeja de silicio con sitio para los sectores que han viajado. De ella salen los hilos hacia los carriles que usan cada sector. Los hilos cruzan un marco fino con el rótulo «L1 del SM»: lo que un warp ya ha traído se queda ahí, y la mesa no lo cuenta aparte.
3. **El bus.** Los 128 hilos de cobre. Un sector ocupa el bus un ciclo del reloj de la memoria, y se dibuja con ese largo: 4 bytes por cada chip y por cada uno de los dos medios ciclos.
4. **La memoria global.** Solo las líneas que toca la lectura, cada una como una tira de 128 bytes con tres dobleces, que marcan sus cuatro sectores. Las palabras pedidas van en el color de los datos. Las demás están ahí, en gris, y viajan con ellas.

A medida que llegan las cajas, se apilan al pie de la página en dos montones: los bytes usados y los que han viajado para nada. El segundo montón es el argumento de la mesa. Con los datos seguidos no existe; con paso 8 es siete veces más alto que el primero.

## De qué está hecho

- Los chips, el cobre y el silicio de la L2, de su material. Los chips de memoria se dibujan como un grupo: la proporción entre chip y sector no se puede respetar, y el rótulo lo dice.
- Las líneas y los sectores son de papel, porque son una manera de contar bytes. Los dobleces separan los sectores, así que se puede arrancar uno sin llevarse la tira.
- Los datos pedidos, en el color de acento. Un dato que comparten varios carriles es uno solo hasta que se reparte.

## Medidas

**A 1440 px** (doble página, 1200 px útiles):

| Zona | Ancho | Detalle |
|---|---|---|
| Warp | 200 px | 32 huecos de 200 × 15 px; número a 12 px y dirección a 13 px en letra de código |
| L2 | 160 px | sectores de 72 × 15 px, en dos columnas; con más de 64, en montones de cuatro con el número escrito |
| Bus | 200 px | la caja que viaja mide 72 × 15 px |
| Memoria | 512 px | cada línea, 512 × 15 px: 4 px por byte, 128 px por sector, 16 px por `float` |
| Montones | toda la página, 72 px de alto | un trazo por cada 32 bytes, con el total en cifras |

Con más de 24 líneas, las que no tienen carriles activos se pliegan de ocho en ocho y dejan ver el canto. Con paso 64 se dibujan las 32 separadas por su distancia real, a escala, en una tira de 24 px encima de la memoria: ahí se ve que los datos están lejos y que eso no cambia el número de viajes.

**A 320 px** (288 px útiles): una página, de arriba abajo. El warp ocupa ocho filas de cuatro carriles, de 72 × 24 px. La memoria va a 2,25 px por byte: cada línea, 288 × 24 px, y cada sector, 72 px, que es el tamaño mínimo de lo que se toca. La L2 y el bus se juntan en una franja de 40 px por la que cae la caja. Los montones van al pie, a lo ancho. Si hay más de seis líneas, se pliegan las que no participan en el paso actual.

## Qué se toca

- **Un sector de la memoria**: si está pedido, viaja (`traer-sector`). Si no, se levanta y cuenta qué lleva dentro y quién lo usa.
- **Una línea**: el warp mira en cuál caen sus carriles (`mirar-linea`). Los hilos aparecen al tocarla.
- **El hilo de un carril**, tirando de su punta: cambia la dirección que pide (`pintar`). La punta se engancha a los múltiplos del tamaño del dato.
- **La separación entre dos datos**, estirándola como un fuelle: cambia el paso (`leer`). Todos los hilos se abren a la vez.
- **El principio del vector**, empujándolo: lo desplaza de cuatro en cuatro bytes.
- **La partícula**, un recorte con sus ocho campos: al doblarla por un campo se reparte en ocho tiras, y al revés. Es el paso de un array de structs a un vector por campo, y se ve que son los mismos bytes en otro orden.
- **El warp ya servido**: repite la lectura (`repetir`), y se ve que no sale ninguna caja.

Con teclado: arriba y abajo recorren carriles, izquierda y derecha mueven su dirección, `Intro` hace el paso siguiente. La lista paralela para el lector de pantalla lee el `valor` de cada pieza: «Carril 9 del warp 0. Espera 4 bytes desde 0x00090».

## Movimiento

- Al mirar una línea, los hilos de sus carriles se tensan y la tira se levanta por los sectores que hacen falta. Los otros dos o tres se quedan pegados al papel.
- Un viaje: el sector se corta por el doblez, cruza el bus y se posa en la L2. Los datos pedidos suben cada uno por su hilo. Lo que sobra cae al montón de los bytes sin usar.
- Si el sector ya estaba en la L2, los hilos salen de ella y el bus no se mueve. Esa quietud es lo que enseña `desalineado-por-cuatro-bytes`.
- Con movimiento reducido, las mismas etapas sin trayecto.

## Lo medido

Al pie, impresa, la curva de la RTX 4070 Laptop con los pasos 1 a 64 (`pruebas/lab12/accesos/medidas.json`) y encima la que sale de contar sectores. Las dos bajan juntas hasta el paso 8 y siguen planas. Desde el paso 36 se separan, y con el 64 se vuelven a juntar. El tramo separado lleva su nota al margen: «Esto lo hemos medido y no sabemos explicarlo». No se suaviza ni se recorta.

Las cuatro lecturas al azar que salieron torcidas por algo ajeno a ellas están en `contraste.prueba.ts`, con su nombre. No van en la lámina.

## Sin color

Pedido, en camino, traído y nunca pedido se distinguen por la forma: contorno, caja en el bus, relleno liso y rayado fino. El montón de los bytes sin usar va rayado.

## En papel

Los `fotogramas` de cada escena, uno debajo de otro, con los montones al pie de cada uno.
