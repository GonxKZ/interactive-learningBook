# Cómo se dibuja la mesa `ocupacion`

Una doble página que es un armario de cuatro cuerpos. En la izquierda está el armario, que es donde se guardan los registros: cada warp que entra ocupa unos cajones de su cuerpo y no los suelta hasta que se va. En la derecha hay cuatro tiras de papel, una por cuerpo, que van saliendo hacia arriba como la cinta de un sismógrafo. En cada ciclo se imprime un cuadro en cada tira, con el número del warp que ha lanzado algo o en blanco si no ha lanzado nadie.

La lección se ve sin leer nada: un armario lleno con las tiras en blanco es una GPU ocupada que no hace nada, y uno medio vacío con las tiras llenas va a toda marcha.

Los textos y las cifras salen de `motor.piezas(estado)` y `motor.examinar(estado, id)`. Los cuadros de las tiras son `estado.sm.ultimos`, y los cajones, `repartoDe(programa, registros)`.

## Qué se ve

| Pieza | Qué es en el papel | Dónde está |
|---|---|---|
| `programa` | La etiqueta del armario: el nombre del kernel, y debajo un cajón abierto con lo que guarda cada hilo | Izquierda, arriba |
| `sm` | El armario entero, con el ciclo escrito en el canto | Izquierda |
| `parte-0` … `parte-3` | Un cuerpo del armario, con 64 cajones de 256 registros, y su tira de papel al otro lado del lomo | De una página a otra |
| `warp-…` | Los cajones que ha cogido, unidos por un tirador con su número. Los de un mismo bloque llevan la misma trama en los cuatro cuerpos | En su cuerpo |
| `resultado-…` | En unas cadenas, una bolita dentro del cajón por cada resultado. Si no ha llegado, es un aro vacío con los ciclos que le faltan | Dentro del warp |
| `resultados-…` | En una tesela, la cuadrícula de sus resultados. Los que no caben asoman por fuera del cajón | Dentro del warp |
| `numeros-…` | Dos tiras finas al borde de la cuadrícula, la fila de A y la columna de B. Los que vienen de camino están calados | Dentro del warp |
| `memoria` | Un mostrador debajo de los cuatro cuerpos, con una fila de papeletas: las peticiones pendientes. Su largo es lo que le queda por hacer. La que guarda un resultado que no cabía es casi cuatro veces más larga, y al atenderla sale por debajo, fuera del SM | Izquierda, abajo |
| `fuera` | Los bloques que esperan, en una pila de cuatro en cuatro junto a la puerta | Izquierda, al borde |
| `hechos` | Una regla vertical. Cada lanzamiento acabado deja su tira enrollada a la altura de los ciclos que ha tardado | Derecha, al borde |

### Los cajones

Los registros se dan en paquetes de 256, ocho para cada hilo. Un warp de 40 registros coge cinco cajones, y uno de 41, seis: el sexto se abre y se ve casi vacío, con uno de los ocho lleno y siete sin usar. Es la imagen de la primera escena. Los cajones que sobran al fondo de cada cuerpo quedan a la vista, y se ve que entre los cuatro harían sitio para otro warp y que ninguno solo lo tiene.

### Las tiras

Un cuadro lleno lleva el número del warp y la trama de su bloque. Uno vacío lleva un signo según lo que esperaba: un aro (un resultado), una papeleta (un número de la memoria), una papeleta doblada (sitio en la cola) o nada (no quedan warps). Se ven los últimos 48 ciclos.

Con un bloque, cada tira tiene un cuadro lleno y tres aros. Con cuatro, las cuatro tramas se alternan sin dejar huecos. Al mandar el quinto, su trama no aparece en ninguna tira hasta que acaban las otras cuatro, y entonces vuelven los tres aros. Nadie tiene que explicar que ha estado esperando.

## Qué se puede tocar

| Gesto | Qué hace |
|---|---|
| Tirar de una tira de papel | `{ tipo: 'seguir', hasta: 'un-ciclo' }`: sale un cuadro en las cuatro a la vez |
| Tirar más allá de un cuadro y soltar | `un-bloque`: el papel corre hasta que se abre una puerta y sale alguien |
| Arrancar la tira por el borde de la página | `el-final`: la tira se enrolla y va a la regla |
| Abrir un cajón más de un warp, o cerrar uno | `{ tipo: 'registros' }`. Cambian a la vez todos los warps. Los que ya no caben salen a la pila |
| Coger bloques de la pila, o devolverlos | `{ tipo: 'mandar' }`. El armario se vacía y se empieza otra vez |
| Cambiar la etiqueta del armario | `{ tipo: 'poner' }`. Hay once, cosidas por el lomo como las hojas de una muestra de telas |
| Cerrar un cajón que hace falta, o abrir uno en un kernel con tope | Vuelve a como estaba, y se lee por qué |
| Tocar un warp | Se abren sus cajones y se ve lo que tiene. Si espera, un hilo lo une a lo que espera |
| Tocar un cuadro de una tira | Se enciende el warp que lanzó, o lo que se esperaba en ese ciclo |
| Tocar una tira enrollada de la regla | Se desenrolla al lado de la de ahora, con las dos alineadas por el ciclo 0 |

Con teclado: tabulador para ir de pieza en pieza en el orden de `piezas(estado)`; en una tira, flecha arriba para un ciclo, avanzar página para un bloque y fin para llegar al final; en la etiqueta y en la pila, flechas. Cada gesto se prueba con el ratón, con el teclado y con el dedo.

## Medidas

| | 1440 px (doble página) | 320 px (una página) |
|---|---|---|
| Lámina | 1232 × 640 | 288 × 560 |
| Armario | 560 × 400, cuatro cuerpos de 132 | 288 × 232, cuatro cuerpos de 68 |
| Cajón | 32 × 24, en 16 filas de 4 | 16 × 14, en 16 filas de 4 |
| Warp de 2 cajones (512 registros) | 64 × 24, con el número a 12 | 32 × 14, con el número a 10 |
| Warp de 23 cajones (tesela de 12) | Seis filas, con la cuadrícula de 12 × 12 a 8 | Seis filas, sin cuadrícula; se abre al tocarlo, a 288 de ancho |
| Tiras | Cuatro de 112 × 480, cuadros de 112 × 20: 24 ciclos a la vista, y el resto al tirar hacia abajo | Cuatro de 68 × 192, cuadros de 68 × 16: 12 ciclos |
| Número del warp en la tira | 13 | 11 |
| Mostrador de la memoria | 560 × 40 | 288 × 28 |
| Pila de fuera | 48 de ancho, 24 por bloque | Una fila encima del armario, 24 por bloque |
| Regla | 96 × 480 | 288 × 56, tumbada |
| Zona que se toca | 44 × 44 como mínimo | 44 × 44 como mínimo |

A 320 px un warp de 32 × 14 no se puede tocar con el dedo. Se coge el más cercano dentro de 44, y con el dedo puesto se pasa de uno a otro deslizándolo.

La trama es la que distingue los doce bloques, y el número va siempre escrito: no hace falta ver ningún color.

## Cómo se mueve

Un ciclo tarda 240 ms: la bolita sale del cajón, pasa el lomo y se imprime en la tira. Hasta que acabe un bloque, 600 ms, dure lo que dure, con el papel corriendo. Hasta el final, 1200 ms. Lo que cambia de un programa a otro es la altura a la que queda la tira en la regla. Al salir un bloque sus cajones se cierran, y el que entra los abre después: se ve que no pueden estar los dos.

Con movimiento reducido no corre nada: aparece la tira con sus últimos cuadros y el armario como ha quedado.

## Los casos

Cada uno tiene su prueba en `src/domain/laboratorios/lab12/ocupacion/`.

1. Los tres topes: los registros, los 48 warps y los dos a la vez. Los otros dos que tiene un SM, 24 bloques y 100 KiB de memoria compartida, no se alcanzan con los kernels de la mesa y se comprueban en `almacen.prueba.ts`.
2. Un registro más que no cambia nada, uno que echa a ocho warps y el máximo, 255.
3. Un bloque que pierde tres ciclos de cada cuatro, cuatro que no pierden ninguno y cinco en los que el último espera.
4. Las cuatro maneras de perder un ciclo, y las cuatro clases de instrucción.
5. Un bloque que acaba sin nadie fuera, con uno fuera y con varios, y dos que acaban a la vez.
6. Un warp que ha acabado y espera a los otros tres de su bloque.
7. Un warp que está listo y tiene delante a otro de un bloque que entró antes.
8. Los once kernels, uno a uno, con los bloques que caben y con doce.
9. Los resultados que no caben, cuando van, cuando vuelven y cuando están.
10. Un kernel con tope al que se le piden más registros, uno al que se le quitan los que necesita y un número de bloques imposible.
11. Volver a mandar los mismos bloques, y seguir cuando ya no queda ninguno.
12. Un cambio del lector en medio de la historia, que después sigue por donde iba.

Lo que tarda cada kernel, y a qué hora acaba cada bloque, se compara con la tarjeta en `pruebas/lab12/ocupacion/`.
