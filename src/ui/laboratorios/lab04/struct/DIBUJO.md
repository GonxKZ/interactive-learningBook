# Cómo se dibuja `lab04/struct`

## Qué se ve

Una tira de memoria vista de cerca, con cada byte del tamaño de una casilla que se puede tocar. Los miembros son piezas macizas que se encajan en la tira. Donde no encajan queda el hueco, y el hueco se ve de verdad: es la tira desnuda, con los bytes grabados y tachados, sin color ni relleno. Alguien que pase por detrás ve piezas de distinto largo que solo se dejan poner en ciertas marcas, y un sitio del que nadie se ocupa.

Debajo, la misma struct repetida se pone en fila sobre las líneas de caché, cada vez más pequeña, hasta que un millón de copias caben en la pantalla como un tejido. El dibujo del relleno, que en la tira era un hueco de siete casillas, se convierte ahí en una trama que ocupa casi la mitad de la tela. Es la imagen que tiene que quedarse.

## Las tres alturas

1. **La declaración** (`codigo`). El texto de C, con una línea por miembro. Cada línea está unida a su pieza por un hilo que solo se ve al señalar una de las dos.
2. **La regla** (`regla`). La tira de bytes. Arriba, las marcas de alineación del miembro que se está colocando: con un `double` en la mano se encienden los múltiplos de 8 y se apagan los demás. Cada byte lleva su número debajo, en la letra de números. Un campo de bits abre su unidad en 8, 16, 32 o 64 celdas dentro de la misma casilla.
3. **El tejido** (`array`). Filas de 64 bytes, una por línea de caché. Cada elemento conserva los tonos de sus miembros y los huecos se quedan sin pintar. Los elementos partidos entre dos filas llevan una costura en los dos bordes.

Un miembro que lleva otros dentro se abre al tocarlo: la tira se separa por sus costuras y aparecen los suyos, con sus propios huecos.

## Qué se toca

- **Arrastrar una pieza** por la tira cambia el orden. Las demás se apartan con un resorte mientras se arrastra y el tamaño se vuelve a contar en cada posición, antes de soltarla. Suelta, envía `mover-miembro`. Con teclado: flechas para elegir pieza, Espacio para cogerla, flechas para moverla.
- **Tirar del borde derecho del tejido** cambia cuántos elementos hay (`cambiar-elementos`), de 1 a diez millones, en pasos de una potencia de dos.
- **Pulsar la palabra `packed`** en la declaración la pone y la quita. Las piezas se juntan, y las que han perdido su alineación se quedan torcidas un par de grados: no están sobre su marca.
- **Escribir en la declaración**, en la escena `libre`: añadir una línea, cambiar un tipo o borrar un miembro envía `cambiar-declaracion`. Si no se puede compilar, la línea dice por qué y la tira se queda como estaba.

## Movimiento

- Colocar un miembro: la pieza sale de su línea de código, baja hasta el primer byte libre, se desliza hasta la primera marca que le vale y encaja. El tramo por el que se ha deslizado se queda vacío. Ese deslizamiento es la explicación de la alineación.
- Redondear: el borde derecho de la struct avanza hasta la siguiente marca.
- Pasar de la tira al tejido: la struct se aleja y se repite. Es la misma pieza todo el rato, sin fundido.
- Con movimiento reducido, cada cosa aparece en su sitio y el tramo recorrido se marca con un trazo fino.

## Medidas

**1.440 px** (columna útil 1.200). Declaración a la izquierda, 300 px. Regla a la derecha, 876 px: casillas de 36 × 56 px, 24 por fila; una struct más larga sigue en la fila siguiente y cada fila empieza en un múltiplo de 8. Tejido debajo, a todo el ancho: 64 bytes en 1.200 px son 18,75 px por byte, ocho filas de 28 px. Al alejarse, cada fila baja hasta 1 px de alto y caben 400 líneas.

**320 px** (columna útil 288). Declaración arriba, a todo el ancho. Regla en filas de 8 bytes: casillas de 36 × 48 px, con el número del primer byte a la izquierda. La fila de 8 hace que la alineación de un `double` se vea como «la columna de la izquierda». Tejido en filas de 64 bytes a 4,5 px por byte. Nada se desplaza de lado.

**Comparación A/B.** A 1.440 px, las dos reglas una encima de otra y alineadas por el byte 0, para que el hueco que falta se vea como un escalón. A 320 px, una debajo de otra con los mismos números de byte.

## Sin color y sin pantalla

Cada miembro tiene su trama además de su tono, y su nombre dentro cuando cabe (a partir de 3 casillas) o encima con una guía. Los huecos no llevan trama: llevan la casilla tachada. En papel se imprimen los fotogramas de la escena con el tejido de ocho líneas.

Por debajo de 800 piezas, SVG. El tejido alejado, en `canvas`, con la lista accesible de las ocho primeras líneas y los totales.
