# Cómo se dibuja `lab03/reemplazo`

Diseño por escrito, según `DIRECCION.md`: es una lámina de un libro, y lo que no tiene cuerpo se hace de papel. Cada sólido lleva el identificador de una pieza que ya existe en el motor o sale de un dato de `atendidas`.

## La idea

**La memoria es una cuerda de tender con tantas pinzas como marcos, y la historia, un pautado de hilos sobre la página.** Cada página es un hilo horizontal y el tiempo corre de izquierda a derecha. Cada petición es un nudo en el hilo de su página. Mientras la página está en la memoria, sobre su hilo va pegada una tira de papel; cuando sale, la tira se corta con tijera y queda solo el hilo. Una línea vertical marca el ahora, y por ella pasan como mucho tantas tiras como pinzas hay.

Con un solo dibujo se entiende cada política, porque cada una es una manera de mirarlo:

- **FIFO** corta la tira que empezó más a la izquierda.
- **LRU** corta la que tiene su último nudo más a la izquierda.
- **La óptima** corta la que tiene su próximo nudo más a la derecha. Los nudos que faltan están a la vista, a lápiz.
- **El conjunto de trabajo** es una hoja de papel vegetal detrás del ahora: una tira sin ningún nudo debajo del vegetal se despega sola.
- **El reloj** no mira el dibujo entero, y por eso existe: solo tiene una pestaña por tira. En la línea del ahora, las tiras entran en una rueda de cartulina con tantas ranuras como marcos, y la aguja va de ranura en ranura.

La anomalía de Belady se ve sin leer nada: con cuatro marcos, cada tira se corta justo antes de su nudo siguiente. La hiperpaginación es un pautado hecho trizas al lado de otro entero.

Los datos son lo único con luz: brillan el nudo que se está atendiendo y el contenido que baja del disco.

## Qué hay en la lámina

| Pieza | De qué está hecha |
|---|---|
| `proceso-a/peticion-3` | Nudo en el hilo. Prieto si acertó, con una arandela si falló, a lápiz si está por llegar, con un cabo hacia abajo si es para escribir. |
| `memoria/marco-0` | La pinza que sujeta la tira en la línea del ahora, con el número del marco. Un marco libre es una pinza vacía. |
| `…/bit-de-uso` | Una pestaña en la punta de la tira: levantada a 1, plana a 0. |
| `…/bit-de-modificada` | La tira va rayada a lápiz desde la petición que escribió hasta que se guarda. |
| `disco/a-1` | El carrete del que sale el hilo, en el margen izquierdo. Si le falta lo último escrito, el rayado aparece solo en contorno; si lo ha perdido, una rotura en el papel y el rótulo «Ha perdido 1 escritura». |
| `manecilla` | Aguja de papel de la rueda. Solo con los dos relojes. |
| `proceso-a/conjunto-de-trabajo` | El papel vegetal detrás del ahora. Se estira por su borde izquierdo. |
| `cuentas` | Al pie, una sola tira de tiempo a escala: un acceso a memoria mide 100 ns y una espera al disco, 10 ms. A esa escala los accesos no se ven, y un rótulo lo dice. |

## Cómo se descompone

Al tocar la lámina se levanta en este orden, y cada pieza trae su texto (la `explicacion` de `examinar`):

1. El pautado se despega de la página y las tiras quedan por encima de los hilos.
2. La línea del ahora se abre como un corte: se ven de frente las pinzas, cada una con la punta de su tira.
3. Cada tira separa lo que lleva encima: la pestaña de uso, el rayado de modificada y el número de la página.
4. Con reloj, las puntas se cierran en rueda y la aguja se coloca en su ranura.
5. Al fondo salen los carretes del disco. Tocar uno enseña qué guarda y si le falta algo.

Tocar una pieza suelta dice qué es, de qué depende (`relaciones`) y qué le hizo estar así: la petición que la trajo, la última que la usó y, si ha salido, cuál ocupó su sitio.

## Qué se mueve

- **Un fallo**: la página baja por su hilo desde el carrete hasta el ahora y la tira empieza ahí. Dura lo que la espera al disco en la tira de tiempo.
- **Una salida**: la tira se corta. Si estaba sucia, antes el rayado vuelve por el hilo hasta el carrete.
- **Una página de ceros**: la tira empieza en el ahora, en blanco, sin que baje nada del carrete.
- **La aguja**: gira una ranura por paso y baja la pestaña al pasar.

Los resortes se interrumpen si el lector da otro paso. Con movimiento reducido el estado cambia de golpe y el último cambio queda marcado con un contorno.

## Qué se toca

- Cualquier hilo, a la derecha del ahora: pide esa página (`pedir`). Mantener pulsado o la tecla `e`, para escribir.
- El borde del papel vegetal: `cambiar-ventana`.
- El nombre de un proceso, delante de sus hilos: `suspender` y `reanudar`. Sus hilos quedan atenuados y sus nudos dejan de llegar.
- En `libre`, una pinza más o una menos en la línea del ahora, y la lista de peticiones, que se escribe a lápiz como en los libros: `1,2w,3`. Las dos cosas empiezan una historia nueva.
- Antes de revelar, en `contra-el-que-sabe-el-futuro`, el lector corta él mismo la tira que echaría: es su apuesta.

## Medidas

**1.440 px**, doble página con 1.120 px útiles. Carretes de 72 px en el margen, pautado de 880 px y rueda o columna de pinzas de 168 px. Hilos cada 40 px con uno a seis; cada 18 px en `todo-el-dia-moviendo-paginas`, con dieciséis. Tira de 20 px (10 px con dieciséis), nudos de 12 px (8 px), peticiones cada 56 px (18 px con cuarenta y ocho). En las comparaciones, los dos pautados van uno encima del otro y comparten el eje del tiempo: así los nudos coinciden en vertical y solo cambian las tiras. Con reloj, la rueda mide 168 px de lado.

**320 px**, una página con 288 px útiles. Carretes de 40 px y pautado de 248 px con seis peticiones a la vista, 41 px cada una, que sigue al ahora; una miniatura de 24 px de alto encima enseña la historia entera y se arrastra. Hilos cada 44 px, que es también la zona táctil. Con dieciséis hilos se agrupan por proceso, cada grupo de 44 px con cuatro tiras de 8 px, y pulsar uno lo abre a tamaño completo. La rueda va debajo, de 200 px. Las comparaciones van una debajo de otra.

## En reposo, en papel y sin ver

En reposo es un grabado del pautado entero, que ya cuenta la historia completa. La tira, el rayado, la arandela y el nudo a lápiz bastan en blanco y negro. El color solo dice de qué proceso es cada hilo, que además lleva su letra. Con teclado, las flechas arriba y abajo cambian de hilo, izquierda y derecha cambian de petición, e Intro abre la ficha. Quien no lo ve recibe los textos de `pruebas/lab03/reemplazo/relatos/`.

Como mucho hay 48 peticiones, 16 carretes y 12 marcos con sus bits a la vista: menos de 200 piezas.
