# Cómo se dibuja `lab04/asignadores`

## Qué se ve

Una lámina en una sola página. Arriba, impreso, el programa que pide y libera. Debajo, cinco tiras de papel iguales, una encima de otra, cada una con su manera de repartir. Un bloque es un recorte que se encaja en la tira y ocupa de verdad sus bytes. En la arena los recortes entran uno detrás de otro y nadie recoge los que mueren; en el pool todas las ranuras miden lo mismo y a los recortes pequeños les sobra ranura; en las parejas la tira se dobla por la mitad una y otra vez; en el slab cada trozo de tira es de alguien; en las listas los huecos se abren, se cierran y se enlazan con hilos.

Alguien que pase por detrás ve cinco maneras de aprovechar la misma tira con los mismos recortes, y ve cuál se está llenando de restos. Esa es la imagen que tiene que quedarse.

Un asignador no tiene cuerpo, así que todo es papel (`papel` para los datos, `carton` para las cabeceras y las cuentas, `hilo` para los enlaces). Lo único con luz son los bytes que el programa ha pedido: al apagarse la luz de un recorte se ve qué queda ocupado sin que nadie lo use. En reposo es un grabado; al tocar un bloque, su recorte se levanta con lo que lleva pegado (cabecera, datos y sobra), cada parte con su rótulo escrito al lado.

## Las cuatro partes

1. **El programa** (`programa`). Una tira de órdenes en C, impresa encima de las otras: `a = malloc(100)`, `free(b)`. Se ven tres, con la que se está atendiendo en medio, y al tocarlas se despliega entera. Una orden que no cupo se queda tachada, con cuántos asignadores la rechazaron.
2. **La tira** (una pieza raíz por asignador). Los bytes, a escala. Dentro de cada bloque se distinguen tres materiales: la cabecera, maciza y estrecha; los datos, con el tono del bloque; y lo que sobra, la tira desnuda vista por la ventana del recorte. Un hueco es la tira, sin nada encima. Lo que murió en la arena es el mismo recorte sin tono, con su nombre tachado a lápiz.
3. **La barra de cuentas**. Una regla impresa, del largo de la tira, con cuatro tramos (`Lo que pidió el programa`, `De más dentro de los bloques`, `Fuera de los bloques y sin poder usarse`, `Libres`) que siempre suman lo mismo. Encima, una llave marca la mayor petición que cabría: es lo que más sorprende, porque se encoge aunque quede mucho libre.
4. **El sistema**, solo en `glibc`. El montón tiene un borde derecho que se mueve. Al otro lado está el sistema operativo, y cada `brk` empuja o recoge ese borde. Las páginas que ocupan memoria física llevan peso (trama densa); las que no, solo el contorno. Un bloque con `mmap` es una tira aparte que entra y sale entera.

## Qué se toca

- **Pedir**: al margen asoma una tira en blanco. Se tira de ella hasta el largo que se quiera, de 1 byte al terreno entero, y en cada asignador se dibuja a lápiz dónde caería, o se marca la llave si no cabe. Al soltarla se corta y se envía `pedir`.
- **Liberar**: tirar de un recorte hasta sacarlo (`liberar`). Sale de las cinco tiras a la vez.
- **Vaciarlo todo** (`liberar-todo`), con la lengüeta del canto: en la arena el puntero vuelve al principio y barre los recortes de una pasada; en los demás se van de una en una.
- **Tirar del borde de un recorte**, en las escenas de glibc, es `cambiar`. Si no puede crecer, el recorte salta a otro sitio y deja un hilo desde la dirección vieja hasta la nueva.
- **Desplegar una tira** la pone sola, a tamaño grande, y permite ir movimiento a movimiento. `terminar` acaba la petición de golpe.
- Con teclado: las flechas recorren bloques y huecos en orden de dirección, Suprimir libera, Intro abre la ficha, y P lleva a la palanca.

## Movimiento

- **Buscar**: una lupa recorre los huecos en el orden de la política. En cada uno la pieza que se va a colocar se presenta encima y se ve cuánto falta o cuánto sobra. Con «el más justo», la mejor candidata se queda marcada mientras la lupa sigue.
- **Partir**: un corte limpio y el resto se separa un par de píxeles. En las parejas, un corte por la mitad cada vez, y se cuentan.
- **Fundir**: los dos huecos se tocan y el tabique cae. Si no se pueden juntar (sin fusión, o parejas que no lo son), el tabique tiembla y se queda. En `mitades-y-mas-mitades` se dibuja encima el árbol de cortes, para ver que los dos huecos cuelgan de ramas distintas.
- **La caché del hilo**: una pila de fichas al lado de la tira, por tamaños. Al liberar, la ficha sube; al pedir, baja la de arriba. El trozo de la tira conserva su contorno: para el montón sigue ocupado.
- **`brk` y `munmap`**: el borde se mueve con su peso. En `quien-fija-la-cima`, al liberar el octavo bloque, una historia recoge 800 KiB de una vez y la otra intenta recoger, choca con `z` y se queda.
- Con movimiento reducido, cada cosa aparece en su sitio y lo recorrido se marca con un trazo.

## Medidas

**Página ancha** (516 px de ancho, y el dibujo hasta 400 de alto). El programa, arriba: tres renglones de 22 px. Debajo quedan 334, y se reparten según cuántas tiras haya:

- **Cinco asignadores.** Cada uno tiene 66 px: 16 para su nombre y su cuenta, y dos filas de 22. Con 4096 bytes son 2048 por fila, a 0,24 px por byte; con 2048, el doble. A esa escala se ve la forma del reparto, y tocar una tira la abre sola.
- **Uno solo.** La barra de cuentas ocupa 40 px. Con 1024 bytes, cuatro filas de 256 a 1,95 px por byte, donde una cabecera de 8 bytes mide 16 px y se puede tocar. Con 512, dos filas. Con 2048, ocho filas más bajas, de 32 px. Con 4096, ocho filas de 512 bytes.

Una pieza de menos de 12 px no se toca directamente: al acercarse se abre una franja ampliada de 128 bytes.

**Teléfono** (310 px de ancho, y el dibujo hasta 360 de alto). El programa se convierte en una sola línea con la orden de ahora, y al tocarla se despliega. Las tiras se pliegan en acordeón, en filas de 512 bytes (0,6 px por byte) de 20 px de alto: cuatro filas con 2048 bytes y ocho con 4096. Se enseña una, con las otras cuatro reducidas a su barra de cuentas, y se cambia de una a otra tocando su barra o con las flechas.

**El montón de glibc** va de 48 bytes a casi un mebibyte. La escala es por páginas (una celda de 7,5 px por página, 64 por fila) y las piezas pequeñas se abren en la franja ampliada. En las escenas de bloques pequeños se enseña solo el principio, y un corte dibujado avisa de lo que falta hasta la cima.

**Dos historias a la vez.** El banco las pone una al lado de otra, a media página cada una: 258 px. Las filas son de 128 bytes, a 2 px por byte, y las del mismo número quedan a la misma altura. En `quien-fija-la-cima` las celdas van en filas de 32 páginas, y se ve cómo un montón pierde filas y el otro no.

## Sin color y sin pantalla

Cada bloque lleva su nombre dentro cuando mide más de 28 px, o encima con una guía. Los materiales se distinguen por trama y por relieve: cabecera maciza, datos con la trama del bloque, sobra desnuda, muerto tachado. En papel se imprimen los fotogramas de cada escena, con la barra de cuentas y la orden en curso.

Los huecos y los bloques son sólidos con el `id` de su pieza (`arena/bloque/a`), así que un bloque que se funde o se muda viaja en vez de aparecer. Las casillas del pool y los objetos del slab van con `copias`. Todo lo que se toca está también en una lista de botones, en el orden de las direcciones.
