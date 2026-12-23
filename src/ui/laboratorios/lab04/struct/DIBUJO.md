# Cómo se dibuja `lab04/struct`

## Qué se ve

Una lámina en una sola página. Arriba, impresa, la declaración en C. Debajo, una tira de papel con una casilla por byte, grabada como una regla. Cada miembro es un recorte del largo exacto de su tipo que se encaja en la tira. Donde no encaja queda la tira desnuda, con sus bytes numerados y tachados. Alguien que pase por detrás ve recortes de distinto largo que solo se dejan poner en ciertas marcas, y un sitio del que nadie se ocupa.

Al pie, la misma struct repetida se pone en fila sobre las líneas de caché, cada vez más pequeña, hasta que un millón de copias parecen un tejido. El relleno, que en la tira era un hueco de siete casillas, es ahí una trama que ocupa casi la mitad de la tela. Es la imagen que tiene que quedarse.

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

**Página ancha** (516 px de ancho, y el dibujo hasta 400 de alto). La declaración, arriba, con renglones de 20 px: las de seis miembros son ocho, 160 px. La regla, en filas de 16 bytes: casillas de 28 × 36 px, con 44 px a la izquierda para el número del primer byte y un corte de 8 px en medio. Las structs más largas de las escenas miden 40 bytes y ocupan tres filas, 132 px. El tejido se queda con lo que sobra, que nunca baja de 100 px: 64 bytes por fila, a 7,5 px cada uno, en cuatro filas de 24. Al alejarse, cada fila baja hasta 1 px de alto y caben cien líneas de caché. Las demás se cuentan al lado.

**Teléfono** (310 px de ancho, y el dibujo hasta 360 de alto). Renglones de 16 px. La regla, en filas de 8 bytes: casillas de 33 × 28 px, con el número a la izquierda. En filas de 8, la alineación de un `double` se ve como la columna de la izquierda. El tejido, en tres filas de 64 bytes a 4,5 px por byte. Nada se desplaza de lado.

**Dos historias a la vez.** El banco las pone una al lado de otra, a media página cada una: 258 px. Las dos reglas van en filas de 8 bytes a 26 px y empiezan a la misma altura, así que el hueco que falta se ve como una fila de menos.

## Sin color y sin pantalla

Cada miembro tiene su trama, y su nombre dentro cuando cabe (a partir de 3 casillas) o encima con una guía. Los huecos llevan la casilla tachada. En papel se imprimen los fotogramas de la escena con el tejido de ocho líneas.

Los recortes son sólidos con el `id` de su pieza (`miembro/caja/ancho`), así que al cambiar el orden viajan. Los elementos del tejido van con `copias`. Todo lo que se toca está también en una lista de botones, en el orden de los bytes.
