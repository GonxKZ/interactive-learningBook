# Cómo se dibuja `lab03/reemplazo`

Diseño por escrito, a la espera de `docs/guias/direccion-visual.md`. Todo lo que se nombra existe ya en el motor: cada marca del dibujo es una pieza de `examinar` o un dato de `atendidas`.

## La idea

Un telar. Cada página es un hilo horizontal y el tiempo corre de izquierda a derecha. Cada petición es un punto sobre el hilo de su página. Mientras la página está en la memoria, su hilo es una cinta gruesa; cuando sale, la cinta se corta y queda el hilo fino. Una línea vertical marca el ahora, y por ella pasan como mucho tantas cintas como marcos hay.

Con un solo dibujo se entiende cada política, porque cada una es una manera de mirarlo:

- **FIFO** corta la cinta que empezó más a la izquierda.
- **LRU** corta la que tiene su último punto más a la izquierda.
- **La óptima** corta la que tiene su próximo punto más a la derecha. Los puntos que faltan están a la vista, en hueco.
- **El conjunto de trabajo** es una ventana de cristal detrás del ahora: una cinta sin ningún punto dentro de la ventana se corta sola.
- **El reloj** no mira el dibujo entero, y por eso existe: solo tiene un bit por cinta. En la línea del ahora, las cintas entran en una rueda con tantos dientes como marcos, y la manecilla va de diente en diente.

La anomalía de Belady se ve sin leer nada: con cuatro marcos, cada cinta se corta justo antes de su punto siguiente. La hiperpaginación es un telar hecho trizas al lado de otro entero.

## Qué hay en el dibujo

| Pieza | Cómo se ve |
|---|---|
| `proceso-a/peticion-3` | Punto sobre el hilo. Lleno si acertó, con anillo si falló, hueco si está por llegar, con una muesca hacia abajo si es para escribir. |
| `memoria/marco-0` | La cinta que cruza el ahora, con el número del marco dentro. Un marco libre es un hueco con el contorno a trazos. |
| `…/bit-de-uso` | Un remate en la punta de la cinta: relleno a 1, solo el contorno a 0. |
| `…/bit-de-modificada` | La cinta lleva trama diagonal desde la petición que escribió hasta que se guarda. |
| `disco/a-1` | El carrete del que sale el hilo, en el margen izquierdo. Si le falta lo último escrito, tiene la misma trama en hueco; si lo ha perdido, una grieta y el rótulo «Ha perdido 1 escritura». |
| `manecilla` | Aguja de la rueda. Solo con los dos relojes. |
| `proceso-a/conjunto-de-trabajo` | La ventana detrás del ahora. Se estira por su borde izquierdo. |
| `cuentas` | Debajo, una sola barra de tiempo a escala: un acceso a memoria mide 100 ns y una espera al disco, 10 ms. A esa escala los accesos no se ven, y un rótulo lo dice. |

## Qué se mueve

- **Un fallo**: la página baja por su hilo desde el carrete hasta el ahora y la cinta empieza ahí. Dura lo que la espera al disco en la barra de tiempo.
- **Una salida**: la cinta se corta. Si estaba sucia, antes la trama vuelve por el hilo hasta el carrete.
- **Una página de ceros**: la cinta empieza en el ahora sin que baje nada del carrete.
- **La manecilla**: gira un diente por paso y apaga el remate al pasar.

Los resortes se interrumpen si el lector da otro paso. Con movimiento reducido el estado cambia de golpe y el último cambio queda marcado con un contorno.

## Qué se toca

- Cualquier hilo, a la derecha del ahora: pide esa página (`pedir`). Mantener pulsado o la tecla `e`, para escribir.
- El borde de la ventana: `cambiar-ventana`.
- El nombre de un proceso, delante de sus hilos: `suspender` y `reanudar`. Sus hilos quedan atenuados y sus puntos dejan de llegar.
- En `libre`, el mango de marcos encima del ahora y la lista de peticiones, que se escribe como en los libros: `1,2w,3`. Las dos cosas empiezan una historia nueva.
- Antes de revelar, en `contra-el-que-sabe-el-futuro`, el lector corta él mismo la cinta que echaría: es su apuesta.

## Medidas

**1.440 px.** Ancho útil de 1.120 px. Carretes de 72 px, telar de 880 px y rueda o columna del ahora de 168 px. Hilos cada 40 px con uno a seis; cada 18 px en `todo-el-dia-moviendo-paginas`, con dieciséis. Cinta de 20 px (10 px con dieciséis), puntos de 12 px (8 px), peticiones cada 56 px (18 px con cuarenta y ocho). En las comparaciones, los dos telares van uno encima del otro y comparten el eje del tiempo: así los puntos coinciden en vertical y solo cambian las cintas. Con reloj, la rueda mide 168 px de lado.

**320 px.** Ancho útil de 288 px. Carretes de 40 px y telar de 248 px con una ventana de seis peticiones, 41 px cada una, que sigue al ahora; una miniatura de 24 px de alto encima enseña la historia entera y se arrastra. Hilos cada 44 px, que es también la zona táctil. Con dieciséis hilos se agrupan por proceso, cada grupo de 44 px con cuatro cintas de 8 px, y pulsar uno lo abre a tamaño completo. La rueda va debajo, de 200 px. Las comparaciones van una debajo de otra.

## Sin color, sin ratón y en papel

La cinta, la trama, el anillo y el hueco bastan en blanco y negro. El color solo dice de qué proceso es cada hilo, que además lleva su letra. Con teclado, las flechas arriba y abajo cambian de hilo, izquierda y derecha cambian de petición, e Intro abre la ficha. En papel sale el telar entero, que ya cuenta la historia completa sin fotogramas sueltos.

Como mucho hay 48 peticiones, 16 carretes y 12 marcos con sus bits a la vista: menos de 200 piezas, en SVG.
