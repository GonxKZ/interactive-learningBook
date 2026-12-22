# Cómo se dibuja `lab06/una-lista-de-numeros`

## Qué se ve

Mil números escritos cuatro veces. Cada lista es una plancha de papel milimetrado en la que **un cuadrito es un byte**, y todas están a la misma escala. La de C++ y la de Rust son un bloque compacto, lleno de tinta. La de Java tiene un bloque igual y, además, un campo tres veces y media mayor de cajitas de cartulina, cada una con doce cuadritos grises y cuatro con tinta. La de C es casi toda margen: trozos de 32 cuadritos con cuatro escritos.

La comparación se ve sin leer una cifra: es la superficie de papel que ha hecho falta para la misma tinta.

Lo que tiene que quedarse en la cabeza: **la tinta es la misma en las cuatro; lo que cambia es el papel**.

## De qué está hecha cada pieza

| Pieza del motor | Papel |
|---|---|
| `F/lista` | Un marbete de tres renglones con un hilo cosido a la primera casilla del arreglo. En Java está pegado a la plancha; en C++ y Rust va fuera, sobre la mesa, porque suele estar en la pila |
| `F/arreglo` | La plancha de papel milimetrado, perforada cada 64 cuadritos |
| `F/arreglo/L`, `F/sueltos/L`, `F/hechas/L` | Una tira de 64 cuadritos entre dos perforaciones. Es lo que se arranca de una vez |
| `F/elemento/N` | Las casillas del elemento. Con tinta si es un número, con un ojal si es una dirección |
| `F/suelto/N` | En Java, una cajita con tapa: en la tapa, la marca y la clase; dentro, el número. En C, un recorte con mucho margen. En Rust, un cuadrito de otra plancha |
| `F/hechas` | Un casillero de madera de cartón con 256 huecos ya rotulados, de −128 a 127. No crece nunca |
| `F/cuentas` | La nota al margen: superficie pedida, tiras arrancadas y cambios de tira |

## Qué se toca

- **Un número.** Se levanta de la plancha y muestra sus bytes a tamaño de lectura, en el orden de la memoria. Si lleva un hilo, al tirar de él se levanta también su caja, esté donde esté.
- **El valor**, en la escena libre: se borra con goma y se escribe otro a lápiz (`cambiar`). Al pasar de 127 a 128, el hilo se descose del casillero y nace una cajita nueva. Es el gesto de la mesa.
- **Dos números** a la vez: se ponen uno al lado del otro con un `==` en medio (`comparar`). En Java se ven los dos hilos, y se juntan o no en la misma caja.
- **Una tira**: se arranca por la perforación, y con ella salen todos los números que llevaba.
- **El `Option`** de Rust: se le quita y se le pone como una funda. En `&u8` la funda no abulta. En `u64` hace falta un cuadernillo el doble de ancho, con la marca en la primera hoja.

## Movimiento

- **Sumar**: una luz recorre la plancha. Al entrar en una tira que no se había traído, la tira entera se arranca y pasa a la bandeja del procesador, al pie de la página. Las que ya están en la bandeja no se mueven. En Java y en C la luz baja además por el hilo y arranca la tira de la caja.
- **Creados en otro orden**: los hilos se cruzan. La luz salta de una punta a otra del campo de cajas, y la bandeja recibe tiras de las que solo se usa un número.
- **`None`**: el cuadrito que no se usa nunca se imprime en hueco, y ahí se pone. Los bytes que no significan nada van con trama de puntos y no se pueden leer.
- Con movimiento reducido, las tiras traídas se marcan con una esquina doblada y no viajan.

## Medidas

**1440 px, doble página.** Página útil de 620 × 760 px. Con mil números, un cuadrito mide 3 px y una tira de 64 bytes, 192 × 3 px. Se apilan en columnas de 192 px con 12 px de separación.

- C++ y Rust: 4016 bytes, 63 tiras, una columna de 189 px de alto.
- Java: 18 008 bytes, 282 tiras, 846 px. Va en dos columnas de 423 px.
- C: 40 016 bytes, 626 tiras, 1878 px. Va en tres columnas de 626 px.
- C ocupa la página izquierda entera. En la derecha, C++ y Rust van arriba, uno al lado del otro, y Java debajo.
- Al acercarse, un cuadrito pasa a 18 × 26 px con sus dos cifras, igual que en la mesa anterior.

**320 px, una página.** Ancho útil, 288 px. Un cuadrito de 4 px y tiras de 64 × 4 = 256 px, con 32 px a la izquierda para la dirección. C++ mide 252 px de alto; Java, 1128; C, 2504.

- La lista de C no cabe en una pantalla, y eso se aprovecha: se pasa la hoja y sigue. Un índice de 44 px al pie enseña las cuatro planchas en miniatura, a escala, con la hoja actual marcada.
- Un cuadrito no se toca. Se toca una franja de once tiras, de 44 px, que se abre en una lupa con sus números a 28 × 30 px por byte.

**Comparación.** A 1440 px, una historia en cada página. A 320 px, una encima de la otra en papel vegetal, alineadas por la primera casilla del arreglo.

## Sin color y sin pantalla

- Con tinta, un cuadrito lleno; cabecera, rayado; margen de `malloc`, vacío con el borde punteado; byte que no significa nada, puntos.
- En papel se imprimen los pasos 0, 1 y 4. La superficie es la comparación, así que en papel funciona igual.
- El orden de lectura es lista, arreglo, números sueltos, cajas ya hechas y cuentas, el de `partes`.

## Cuántas piezas

Con mil números hay unas 1100 piezas, porque la más pequeña es la línea. Las planchas se dibujan en un lienzo y las líneas se recorren con las flechas. Al abrir una, cada número se examina por su puesto (`F/elemento/N`, `F/suelto/N`), aunque la línea no lo enumere entre sus partes. Las escenas de cuatro a ocho números tienen menos de cien piezas y van enteras en SVG, número a número.

## Qué necesita del motor de montajes

- Papel perforado que se arranque por una línea y deje el hueco.
- Muchas piezas iguales en un lienzo que respondan al toque y al teclado como si fueran piezas sueltas.
- El hilo cosido y la luz que lo recorre, los mismos de `llamar-sin-saber-a-quien`.
