# Cómo se dibuja `lab04/asignadores`

## Qué se ve

Cinco solares iguales, uno encima de otro, y un programa que les pide sitio a los cinco a la vez. Cada bloque es una pieza que ocupa de verdad sus bytes. En la arena las piezas caen una detrás de otra y nadie recoge las que mueren; en el pool todas las casillas miden lo mismo y las piezas pequeñas bailan dentro; en las parejas el suelo se parte por la mitad; en el slab cada página es de alguien; en las listas los huecos se abren, se cierran y se enlazan entre sí.

Alguien que pase por detrás ve cinco maneras de aprovechar el mismo suelo con la misma lluvia de piezas, y ve cuál se está llenando de escombros. Esa es la imagen que tiene que quedarse.

## Las cuatro partes

1. **El programa** (`programa`). Una columna de órdenes en C: `a = malloc(100)`, `free(b)`. La que se está atendiendo queda a la altura de los solares y las demás pasan por encima y por debajo. Una orden que no cupo se queda tachada, con cuántos solares la rechazaron.
2. **El solar** (una pieza raíz por asignador). Una tira de bytes a escala. Dentro de cada bloque se distinguen tres materiales: la cabecera, maciza y estrecha; los datos, con el tono del bloque; y lo que sobra, el suelo desnudo visto a través de la pieza. Un hueco es suelo. Lo que murió en la arena es la misma pieza sin tono, con su nombre tachado.
3. **La barra de cuentas**. Una regla del largo del solar con cuatro tramos (`Lo que pidió el programa`, `De más dentro de los bloques`, `Fuera de los bloques y sin poder usarse`, `Libres`) que siempre suman lo mismo. Encima, una llave marca la mayor petición que cabría: es lo que más sorprende, porque se encoge aunque quede mucho libre.
4. **El sistema**, solo en `glibc`. El montón tiene un borde derecho que se mueve. Al otro lado está el sistema operativo, y cada `brk` empuja o recoge ese borde. Las páginas que ocupan memoria física llevan peso (trama densa); las que no, solo el contorno. Un bloque con `mmap` es un solar aparte que aparece y desaparece entero.

## Qué se toca

- **Pedir**: una palanca de tamaño, de 1 byte al terreno entero, en pasos que crecen. Al moverla, en cada solar se dibuja en trazo fino dónde caería la pieza, o se enciende la llave si no cabe. Al soltarla se envía `pedir`.
- **Liberar**: tocar una pieza y sacarla del suelo (`liberar`). Sale de los cinco solares a la vez.
- **Vaciarlo todo** (`liberar-todo`): en la arena el puntero vuelve al principio y barre las piezas de una pasada; en los demás se van de una en una.
- **Tirar del borde de una pieza**, en las escenas de glibc, es `cambiar`. Si no puede crecer, la pieza salta a otro sitio y deja un hilo desde la dirección vieja hasta la nueva.
- **Abrir un solar** lo pone solo, a tamaño grande, y permite ir movimiento a movimiento. `terminar` acaba la petición de golpe.
- Con teclado: las flechas recorren bloques y huecos en orden de dirección, Suprimir libera, Intro abre la ficha, y P lleva a la palanca.

## Movimiento

- **Buscar**: una lupa recorre los huecos en el orden de la política. En cada uno la pieza que se va a colocar se presenta encima y se ve cuánto falta o cuánto sobra. Con «el más justo», la mejor candidata se queda marcada mientras la lupa sigue.
- **Partir**: un corte limpio y el resto se separa un par de píxeles. En las parejas, un corte por la mitad cada vez, y se cuentan.
- **Fundir**: los dos huecos se tocan y el tabique cae. Si no se pueden juntar (sin fusión, o parejas que no lo son), el tabique tiembla y se queda. En `mitades-y-mas-mitades` se dibuja encima el árbol de cortes, para ver que los dos huecos cuelgan de ramas distintas.
- **La caché del hilo**: una pila de fichas al lado del solar, por tamaños. Al liberar, la ficha sube; al pedir, baja la de arriba. El trozo del solar conserva su contorno: para el montón sigue ocupado.
- **`brk` y `munmap`**: el borde se mueve con su peso. En `quien-fija-la-cima`, al liberar el octavo bloque, una historia recoge 800 KiB de una vez y la otra intenta recoger, choca con `z` y se queda.
- Con movimiento reducido, cada cosa aparece en su sitio y lo recorrido se marca con un trazo.

## Medidas

**1.440 px** (columna útil 1.200). Programa a la izquierda, 208 px. Solares a la derecha, 968 px: con 2048 bytes, 0,47 px por byte; con 4096, dos filas de 2048. Cada solar mide 72 px de alto, con su nombre y su cuenta encima (24 px) y 16 px de separación: los cinco caben en 560 px. Un solar abierto ocupa el ancho entero, con 1024 bytes a 1,17 px por byte y 160 px de alto, y las cabeceras de 8 bytes se ven y se tocan.

**320 px** (columna útil 288). El programa se convierte en una sola línea con la orden de ahora, y al tocarla se despliega. Los solares se pliegan en filas de 512 bytes (0,56 px por byte), cuatro filas de 20 px cada uno. Se enseñan de uno en uno, con los otros cuatro reducidos a su barra de cuentas, y se pasa de uno a otro deslizando o con las flechas. Una pieza de menos de 12 px no se toca directamente: al acercar el dedo se abre una franja ampliada de 128 bytes.

**El montón de glibc** va de 48 bytes a casi un mebibyte. La escala es por páginas (una celda por página, 64 por fila) y las piezas pequeñas se abren en una lupa a escala de bytes. En las escenas de bloques pequeños se enseña solo el principio, y un corte dibujado avisa de lo que falta hasta la cima.

**Comparación A/B.** Los dos solares uno encima de otro, alineados por el byte 0. En `quien-fija-la-cima`, los dos bordes derechos quedan uno sobre otro, para que se vea cómo uno se va y el otro no.

## Sin color y sin pantalla

Cada bloque lleva su nombre dentro cuando mide más de 28 px, o encima con una guía. Los materiales se distinguen por trama y por relieve: cabecera maciza, datos con la trama del bloque, sobra desnuda, muerto tachado. En papel se imprimen los fotogramas de cada escena, con la barra de cuentas y la orden en curso.

Las piezas pasan de 300 con cinco solares abiertos: `canvas` para los solares, con la misma lista de piezas accesible en el orden de las direcciones, y SVG para un solar abierto.
