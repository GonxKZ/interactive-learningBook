# Cómo se dibuja `lab06/llamar-sin-saber-a-quien`

## Qué se ve

Cuatro tiras de papel clavadas en la misma doble página, una por lenguaje. Cada tira es memoria de verdad: casillas de un byte, con sus dos cifras impresas, agrupadas en palabras de ocho. Las palabras que guardan una dirección tienen un ojal, y del ojal sale un **hilo** cosido hasta el sitio al que lleva. Eso es un puntero, y es lo único que une unas piezas con otras.

Una llamada es una luz pequeña (el dato, con su único color) que entra por la lista y va de ojal en ojal por el hilo. Las cuatro luces salen a la vez y avanzan un tramo por paso. La de Rust llega a la función cuando la de Java todavía va por la clase. No hace falta leer nada para verlo: hay hilos cortos e hilos con muchas puntadas.

Lo que tiene que quedarse en la cabeza: **los cuatro dibujos llevan la misma información, cosida en un sitio distinto**. En C y C++ el hilo a la tabla sale del objeto. En Rust sale de la lista. En Java sale de la cabecera, da una puntada más, y quien tira de él no es el bucle: es un trozo de código de la JVM que está en otro sitio, el reparto.

## De qué está hecha cada pieza

| Pieza del motor | Papel |
|---|---|
| `F/lista` | Tira larga y estrecha, con el canto troquelado entre elementos |
| `F/objeto-N` | Ficha recortada con la silueta de su figura (círculo, rectángulo o triángulo) asomando por arriba, para saber cuál es sin leer. Debajo, sus bytes |
| `…/trozo`, `…/sobra-N` | El papel sobrante alrededor del recorte, más gris y sin imprimir. Se arranca y se pone al lado para contar cuánto era |
| `…/relleno` | Casillas tachadas a lápiz |
| `F/tabla-X`, `F/clase-X` | Cartulina más gruesa, grapada a la página: no se mueve, y todos los objetos de su tipo le tienen cosido un hilo |
| `F/metodo-X-Y` | Ficha de archivador, con la pestaña de su nombre |
| `F/funcion-X-Y`, `F/sumar` | Tira de listado impreso, con sus instrucciones. La que toca está subrayada |
| `java/reparto` | Otra tira de listado, más corta, grapada aparte y con un borde distinto, porque no es del programa: la pone la JVM. Los hilos a la clase, a la tabla y a la ficha del método salen de ella |
| `java/busqueda` | Un volante de dos renglones prendido de la etiqueta `rax`, con las dos interfaces que se buscan. Solo está si `Forma` es una interfaz |
| `F/ajuste-X-Y` | Una lengüeta pegada delante de la función, con una sola línea: `sub rdi,0x10` |
| `F/procesador/R` | Etiquetas colgando de un cordel, una por registro. La luz se para en ellas entre paso y paso. «Adónde va la llamada» va en papel vegetal, sin nombre de registro: al saltar se posa sobre `rip`. Si la mesa libre deja quitar todas las figuras, no hay bucle y `rip` vale 0: ahí se escribe «Parado» |
| `F/suma` | Una cinta de sumadora que va saliendo por el borde de la página |
| `F/cuentas` | La nota al margen de cada tira: palotes por lectura, tachados de cinco en cinco |

Al tocar una ficha, se despega de la página y gira lo justo para que se vea el canto: arriba los campos, debajo cada byte con su valor en hexadecimal, y a un lado lo que significa. Un segundo toque abre la palabra en sus ocho bytes, en el orden en que están en la memoria, y une cada uno con la cifra que le toca de la dirección. Ahí se ve el orden al revés de x86.

## Qué se toca

- **El ojal que toca.** Tirar de un hilo es `tocar` esa palabra: si es la que el procesador leería ahora, la luz corre por el hilo hasta el otro extremo. Si no, el hilo se tensa, vuelve, y la página dice desde qué registro se puede seguir. El lector hace de procesador.
- **El borde de la tira** (`avanzar`): mueve solo ese lenguaje, para adelantarse y volver a mirarlo despacio.
- **La figura de la lista**, en la escena libre: se arrancan y se pegan recortes. Las medidas se escriben a lápiz encima de la silueta.
- **La lengüeta de C++**, en `ajuste-de-this`: se despega de la función. Sin ella, la misma luz entra 16 bytes más allá y cae en el papel sobrante del trozo siguiente, que no era de nadie. Es la imagen de la escena.
- **La cartulina de la tabla**, en `donde-guarda-cada-uno-la-tabla`: se tira de su borde y crece un renglón por función. En C, el que crece es cada objeto, a la vez, y la página se queda pequeña.

## Movimiento

- **Leer**: la luz va por el hilo desde el ojal hasta la casilla de destino, a velocidad constante de papel (un hilo largo tarda más en verse, y la nota al margen avisa de que en la máquina no es así). Las lecturas de un mismo paso salen a la vez: en Rust, dos luces en paralelo.
- **Saltar**: la tira del bucle se retira hacia atrás y la de la función sube a su sitio. Al volver, deja su número en la cinta de la suma. En Java hay dos saltos: el bucle se retira, sube el reparto, y después sube la función encima. En C++ con dos bases también son dos, porque la lengüeta del ajuste va delante.
- **`resta`**: la etiqueta `rdi` se desliza 16 casillas hacia la izquierda sobre la ficha, contándolas. No aparece en otro sitio: recorre la distancia.
- **Copiar en el bucle** (`final`, plantilla, genérico): el listado de `area` se recorta y se pega dentro del de `sumar`. Los hilos a las tablas se aflojan y caen: siguen cosidos, pero ya no los usa nadie. En `plantilla` y `generico` no hay hilos.
- Con movimiento reducido, el hilo recorrido se queda marcado con un trazo doble y la luz aparece en el destino.

## Medidas

**1440 px, doble página.** Cada página útil mide 620 × 760 px, con 60 px de lomo. C y C++ en la izquierda, Java y Rust en la derecha, cada tira de 620 × 370 px.

- Casilla de un byte: 18 × 26 px. Palabra de ocho: 144 px, más 6 px de separación.
- Tres columnas por tira. **Lista** (150 px): una palabra por renglón; en Rust, dos seguidas en 300 px, y su columna de objetos se estrecha, porque ese ancho de más es lo que paga. **Objetos** (170 px): fichas de 2 a 5 renglones de 26 px. **Tablas y código** (260 px): cartulinas arriba y listados debajo, en letra de 13 px.
- Los hilos van por los pasillos de 20 px entre columnas, y nunca por encima de un número.
- El procesador ocupa una banda de 34 px al pie de cada tira, con cuatro etiquetas de 144 px.
- Con dos bases, la ficha del objeto se parte en dos hojas pegadas, con la costura en el byte 16. El ojal de la lista llega a la segunda hoja.

**320 px, una página.** Ancho útil, 288 px. Una tira cada vez; las otras tres asoman por el borde derecho como lengüetas de 44 px de alto con su nombre y, siempre a la vista, su luz sobre una línea de puntadas: la carrera se sigue viendo aunque solo se lea una.

- Casilla de 28 × 30 px, en renglones de ocho: 224 px, con 44 px a la izquierda para los tres últimos dígitos de la dirección. Una casilla sola no se toca: se toca el renglón, de 44 px con su margen.
- El orden es el del recorrido, de arriba abajo: el elemento de la lista, el objeto, la tabla, la función. Los hilos bajan por el margen izquierdo.
- La lista enseña el elemento de esta llamada y uno a cada lado; las demás figuras van en una tira de siluetas de 32 px encima, que se toca para mirar cualquiera.
- La clase de Java tiene de 8 a 13 renglones: los cinco heredados van en un solo renglón doblado, que se despliega.

**Comparación.** A 1440 px, una historia en cada página, con las mismas tiras a la misma altura para que el escalón se vea al cruzar el lomo. A 320 px, una hoja transparente encima de la otra: se pasa y se ven las diferencias en el mismo sitio.

## Sin color y sin pantalla

- Cada papel de memoria tiene su trama: rayado fino en las tablas, liso en los objetos, punteado en lo que sobra. La luz es un disco lleno; su recorrido, un trazo doble.
- En papel se imprimen los fotogramas de la escena: en `una-llamada-cuatro-caminos`, los pasos 0, 1, 2, 3 y 7, con las cuatro luces en su sitio.
- El orden de lectura es franja, lista, objetos, tablas, funciones, procesador, suma y cuentas, que es el de `partes`.

## Cuántas piezas

Con las cuatro franjas y tres figuras hay 190 piezas, 272 si cada figura tiene dos bases y 442 con ocho figuras y cuatro funciones. Cabe en SVG y HTML. Los bytes no son piezas: se dibujan con la palabra, y solo existen sueltos cuando se abre una.

## Qué necesita del motor de montajes

- Hilo cosido entre dos puntos de dos piezas, que siga a las dos si se mueven, con una holgura que se pueda cambiar.
- Una luz que recorra un hilo o el borde de una pieza.
- Una tira que cambie de largo por el centro sin deformar lo impreso, para las tablas que crecen.
