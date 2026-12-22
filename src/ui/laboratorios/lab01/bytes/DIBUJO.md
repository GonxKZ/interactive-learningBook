# Cómo se dibuja la mesa `bytes`

La memoria es una tira de papel con dieciséis casillas numeradas y fijas. Un número es una fila de fichas cosidas con un hilo, y al guardarlo hay que descoserlas y repartirlas por la tira. El dibujo enseña ese reparto. Lo único con luz son los bits encendidos.

Es un montaje (`.equipo/interfaces/motor.md`): una función del estado del motor, sin cifras propias.

## Tinta

La tira cruza la página de lado a lado, con las direcciones impresas debajo, de `0x1000` a `0x100f`. Encima está la variable, `x`, con sus fichas cosidas de más a menos importante, como se escribe un número. Cada ficha es de un cartón más grueso cuanto más pesa su byte. Se ve sin leer nada cuál es la de los millares y cuál la de las unidades.

A la izquierda está el programa, impreso como un listado. En la esquina, la máquina: una caja pequeña con una flecha troquelada que dice por qué ficha empieza a repartir.

## Se levanta

Se toca una ficha, una casilla o la caja, y el dibujo se despega de la hoja. La tira queda tumbada y las fichas, de pie encima, con su sombra sobre los números de dirección.

## Se descompone

| Turno | Qué sale | Pieza | Qué se dice al aparecer |
|---|---|---|---|
| 1 | El hilo, que se corta entre ficha y ficha | `var-x` | Un `uint32_t` son cuatro bytes. En la memoria no hay nada que los una. |
| 2 | Las fichas, cada una con su peso | `var-x/byte-3` a `var-x/byte-0` | Cuánto vale ese byte dentro del número. |
| 3 | La casilla a la que irá la primera | `memoria/byte-0` | Tiene una dirección y ocho bits. No sabe de qué número son. |
| 4 | La caja de la máquina, abierta | `maquina` | Dentro solo hay una decisión: por qué extremo se empieza. |
| 5 | Las lentes de leer, una por tipo, apiladas | `lecturas` | Los mismos bytes, mirados con cada tipo. |
| 6 | La hoja con lo que dice C | `norma` | Qué regla se ha aplicado y si el resultado está definido. |

El turno 4 es el que hay que recordar. Se le da la vuelta a la flecha de la caja y las cuatro fichas cambian de sitio a la vez, pero ninguna se gira. Las dos cifras de cada una siguen en su orden.

## Funciona

- **Guardar.** Cada ficha baja por su propio hilo a la casilla que le toca, una detrás de otra, cada 220 ms. En la máquina little-endian los hilos se cruzan todos. En la big-endian caen rectos.
- **Copiar un texto.** Las letras bajan ya convertidas en fichas, sin cartón que las distinga, porque ninguna pesa más que otra.
- **Leer con `memcpy`.** Las casillas se calcan con papel carbón y los calcos suben a la variable nueva. La tira se queda como estaba.
- **Leer con un puntero.** No sube nada. Una lente con el nombre del tipo se posa encima de las casillas. Si el tipo no es el que se usó al escribir, o la dirección no es múltiplo del tamaño, el borde de la lente es de puntos y en la hoja de la norma se enciende la línea que lo dice. Si son trozos de un número que empieza en otra casilla, la norma no lo aclara: solo la mitad del borde es de puntos, y en la hoja se lee «no está claro».
- **Armar el número a mano.** Cada byte sube por una escalera con tantos peldaños como posiciones lo mueve la cuenta: 24, 16, 8 o ninguno. Arriba se juntan. La caja de la máquina no interviene, y se queda apagada.
- **`htons`, `htonl` y `htobe64`.** Las fichas de la variable giran en corro, sin salir de ella. En una máquina big-endian no se mueven.
- Al terminar de guardar y de leer queda dibujado el camino de cada byte, con su hilo. Comparar las dos máquinas es comparar dos trenzas.

## Qué sale del motor

| En el dibujo | De dónde sale |
|---|---|
| Lo que hay en cada casilla y con qué tipo se escribió | `memoria`: `valor` y `huella` |
| Las fichas que ya han llegado a una variable | `variables[…].llegados` |
| A qué casilla va cada ficha | `pesoDelLugar(orden, cuantos, lugar)` |
| Las lentes de leer | la pieza `lecturas` y sus partes |
| La línea encendida en la hoja de la norma | `reglas` |

## Medidas

Cada casilla mide 10 × 14 × 0,8 unidades y cada ficha, 9 × 13, con un grueso de 0,8 a 3,2 según su peso. La tira entera mide 164.

A 1440 px la tira ocupa las dos páginas, 1120 px, con casillas de 68 × 92 px. El lomo cae entre `b[7]` y `b[8]`. Los ocho bits de una casilla se abren debajo de ella, en una fila de 8 × 22 px.

A 320 px hay una sola página y la tira se dobla en cuatro filas de cuatro casillas, de 68 × 60 px, con la dirección de la primera escrita al margen. Los hilos de las fichas pasan de fila por el borde, por donde está doblado el papel. De las lentes se enseña una, y se cambia tirando de la que asoma detrás. Los bits se abren a todo lo ancho, de 34 × 40 px.

Al comparar, a 1440 px hay una tira en cada página, de 16 casillas en dos filas de ocho. A 320 px van una debajo de otra, y solo se dibujan las casillas que se han escrito.

## Tocar

- Pulsar una casilla la abre en sus ocho bits. Pulsar un bit le da la vuelta y cambian a la vez todas las lecturas que lo usan.
- La flecha de la caja se gira con el dedo.
- El número del programa se reescribe a lápiz. El tipo asoma por una ventanilla troquelada, y se cambia tirando de la tira que hay detrás.
- Una línea que guarda o que lee tiene un clavo en la tira, en el sitio donde empieza. Se arrastra a otra casilla.
- Empujar la primera ficha hacia la tira mueve un byte. Tocar una línea la ejecuta entera.
- Con el teclado, las flechas recorren las piezas y el espacio hace lo mismo que el dedo. Todas las zonas que responden miden 44 px o más.

## Por qué ha pasado, y qué habría pasado

| Se toca | Contesta | Se puede cambiar |
|---|---|---|
| Una casilla escrita | Qué línea la escribió, qué byte del número era y cuánto pesaba | El orden de la máquina |
| Una variable leída | De qué casillas vino cada uno de sus bytes | La manera de leer |
| La línea encendida de la norma | Qué exigía C y qué se ha encontrado | El sitio donde se lee, o `memcpy` en vez del puntero |

## Los casos, y la prueba que cubre cada uno

Las pruebas están en `src/domain/laboratorios/lab01/bytes/`. La mesa está comparada además con el procesador, con GCC y con los detectores de Clang en `pruebas/lab01/bytes/`.

| Caso | Prueba |
|---|---|
| Cada tipo, en los dos órdenes, vuelve a dar su número | `motor.propiedades.ts`, «la máquina que guarda un número lo recupera igual…» |
| Leer a mano no depende de la máquina | `motor.propiedades.ts`, «pasar al orden de la red y leer a mano…» |
| Cada regla de C sobre un acceso | `motor.prueba.ts`; `pruebas/lab01/bytes/bytes.prueba.ts`, «lo que C permite leer con un puntero…» |
| Un número que no cabe a partir de esa casilla | `motor.prueba.ts` |
| Cada pregunta contesta lo que ha pasado, y ninguna otra cosa | `escenarios.prueba.ts` |

## Lo que hay que vigilar

- El grueso de las fichas es el único sitio donde se ve su peso. Si no se distingue a 320 px, se escribe al lado, `× 256²`.
- Los hilos cruzados no pueden tapar los números. Pasan siempre por detrás de las fichas.
- El borde de puntos de una lectura que C no define se distingue sin color.
- Con movimiento reducido no hay trayectos: se ven los hilos ya tendidos.
- Impresa, la lámina enseña las dos máquinas con sus hilos, una encima de otra.
