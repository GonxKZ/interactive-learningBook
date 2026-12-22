# Cómo se dibuja `lab04/struct`

## Qué se ve

Una lámina desplegable a doble página. En la izquierda, impresa, la declaración en C. En la derecha, una tira de papel con una casilla por byte, grabada como una regla. Cada miembro es un recorte del largo exacto de su tipo que se encaja en la tira. Donde no encaja queda la tira desnuda, con sus bytes numerados y tachados. Alguien que pase por detrás ve recortes de distinto largo que solo se dejan poner en ciertas marcas, y un sitio del que nadie se ocupa.

Debajo, la misma struct repetida se pone en fila sobre las líneas de caché, cada vez más pequeña, hasta que un millón de copias parecen un tejido. El relleno, que en la tira era un hueco de siete casillas, es ahí una trama que ocupa casi la mitad de la tela. Es la imagen que tiene que quedarse.

Una struct no tiene cuerpo: todo es `papel`, con las marcas de alineación en `grabado` y `hilo` entre cada línea de código y su recorte. Lo único con luz son los bytes que guardan un valor. En reposo es un grabado. Al tocar un miembro se levanta su recorte, se separa por sus costuras lo que lleve dentro y aparece escrito al lado por qué ha caído ahí.

## Las tres alturas

1. **La declaración** (`codigo`). El texto de C, con una línea por miembro, impreso en la página. Al tocar una línea tira de su hilo y el recorte se mueve un poco.
2. **La regla** (`regla`). La tira de bytes. Con un `double` en la mano se marcan a lápiz los múltiplos de 8 y se borran los demás. Un campo de bits abre su unidad en 8, 16, 32 o 64 celdas dentro de la misma casilla.
3. **El tejido** (`array`). Filas de 64 bytes, una por línea de caché. Cada elemento conserva la trama de sus miembros, y los huecos se quedan sin imprimir. Los elementos partidos entre dos filas llevan una costura en los dos bordes. Una struct que acaba en un miembro flexible no tiene tejido, porque C no deja ponerla en un array: en su sitio, la tira sigue por la derecha con el borde sin cortar.

Un miembro que lleva otros dentro es un recorte con solapa: al abrirla aparecen los suyos, con sus propios huecos y con la alineación contada desde el principio de la solapa.

## Qué se toca

- **Arrastrar un recorte** por la tira cambia el orden. Los demás se apartan mientras se arrastra, y el tamaño se vuelve a contar en cada posición, antes de soltarlo. Suelto, envía `mover-miembro`. Con teclado: flechas para elegir, Espacio para cogerlo, flechas para moverlo.
- **Tirar del borde del tejido** cambia cuántos elementos hay (`cambiar-elementos`), de 1 a diez millones, de potencia de dos en potencia de dos.
- **La palabra `packed`**, en la declaración, es una lengüeta: se saca y se mete. Al sacarla, los recortes se juntan, y los que pierden su alineación se quedan torcidos un par de grados, porque no están sobre su marca.
- **Escribir en la declaración**, en la escena `libre`, envía `cambiar-declaracion`. Si no se puede compilar, la línea dice por qué y la tira se queda como estaba.

## Movimiento

- Colocar un miembro: el recorte sale de su línea, baja hasta el primer byte libre, se desliza hasta la primera marca que le vale y encaja. El tramo por el que se ha deslizado se queda vacío. Ese deslizamiento es la explicación de la alineación.
- Redondear: el borde derecho de la struct avanza hasta la siguiente marca.
- Pasar de la tira al tejido: la struct se aleja y se repite. Es el mismo recorte todo el rato, sin fundido.
- Con movimiento reducido, cada cosa aparece en su sitio y el tramo recorrido queda marcado a lápiz.

## Medidas

**1440 px** (doble página, 1200 px útiles). Declaración en la página izquierda, 300 px. Regla en la derecha, 876 px: casillas de 36 × 56 px, 24 por fila; una struct más larga sigue en la fila siguiente, y cada fila empieza en un múltiplo de 8. Tejido debajo, cruzando el lomo: 64 bytes en 1200 px son 18,75 px por byte, ocho filas de 28 px. Al alejarse, cada fila baja hasta 1 px de alto y caben 400 líneas.

**320 px** (una página, 288 px útiles). Declaración arriba, a todo el ancho. Regla en filas de 8 bytes: casillas de 36 × 48 px, con el número del primer byte a la izquierda. En filas de 8, la alineación de un `double` se ve como la columna de la izquierda. Tejido en filas de 64 bytes a 4,5 px por byte. Nada se desplaza de lado.

**Comparación A/B.** A 1440 px, las dos reglas una encima de otra, alineadas por el byte 0: el hueco que falta se ve como un escalón. A 320 px, una debajo de otra con los mismos números de byte.

## Sin color y sin pantalla

Cada miembro tiene su trama, y su nombre dentro cuando cabe (a partir de 3 casillas) o encima con una guía. Los huecos llevan la casilla tachada. En papel se imprimen los fotogramas de la escena con el tejido de ocho líneas.

Los recortes son sólidos con el `id` de su pieza (`miembro/caja/ancho`), así que al cambiar el orden viajan. Los elementos del tejido van con `copias`. Todo lo que se toca está también en una lista de botones, en el orden de los bytes.
