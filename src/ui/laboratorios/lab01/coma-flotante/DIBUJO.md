# Cómo se dibuja la mesa `coma-flotante`

Los números de coma flotante que existen se pueden contar, y entre dos seguidos no hay ninguno. El dibujo es eso: una regla plegable de papel con muescas y un alfiler que solo entra en las muescas. Lo único con luz son los bits encendidos y el hilo del resultado exacto.

Es un montaje (`.equipo/interfaces/motor.md`): una función del estado del motor, sin cifras propias.

## Tinta

La regla cruza la doble página de lado a lado, un poco inclinada, como las de carpintero. Está hecha de tramos unidos por remaches, y cada tramo es una ventana, de una potencia de dos a la siguiente. Todos los tramos tienen las mismas muescas, y cada uno mide el doble que el anterior. Solo los dos primeros, el de los subnormales y el siguiente, miden lo mismo. Al mirarla se ve sin leer nada que las muescas se apiñan junto al cero y se separan al alejarse.

Encima cuelga un hilo con una plomada: el resultado exacto. La punta cae casi siempre entre dos muescas. Al lado está clavado el alfiler, con el número que se guarda.

En la página izquierda están el programa, impreso como un listado, y debajo las variables. Cada variable es una tira de casillas partida en tres por dos cortes: signo, exponente y fracción.

## Se levanta

Se toca la plomada, el alfiler, una muesca o una casilla, y el dibujo se despega de la hoja. La regla se pone de canto y proyecta la sombra de sus dientes sobre el párrafo. La pieza tocada queda delante.

## Se descompone

| Turno | Qué sale | Pieza | Qué se dice al aparecer |
|---|---|---|---|
| 1 | El hilo con la plomada | `regla/exacto` | El resultado con todas sus cifras. Si no cae en una muesca, no se puede guardar. |
| 2 | Las dos muescas vecinas, recortadas en cartulina | `regla/abajo` y `regla/arriba` | Los dos únicos números que se pueden elegir. |
| 3 | El alfiler | `regla/elegido` | El que se queda, y la regla de redondeo que lo ha elegido. |
| 4 | La tira de la variable, que se separa por sus dos cortes | `var-s/signo`, `var-s/exponente` y `var-s/fraccion` | El exponente dice en qué ventana está el número. La fracción dice en qué muesca de ella. |
| 5 | Los tramos de la regla, que se sueltan de sus remaches y se ponen uno encima de otro | `regla` | Tienen las mismas muescas. Lo que cambia es el ancho. |
| 6 | La mesa de cálculo, con las dos tiras de significando y el registro | `camino/a`, `camino/b` y `camino/registro` | Lo que hace el circuito, etapa a etapa. |
| 7 | Las tres últimas casillas del registro, de otro papel | `camino/registro/guarda`, `/redondeo` y `/pegajoso` | Con estas tres basta para saber hacia qué muesca ir. |

El turno 5 es el que hay que recordar. Con los tramos apilados y estirados al mismo ancho, las muescas coinciden una a una, y se entiende qué quiere decir que la coma flote.

## Funciona

- **Separar.** Las dos tiras de los operandos se abren por sus cortes. De un sobre sale la casilla del 1 que no está guardado y se pone delante del significando. En un subnormal sale un 0.
- **Alinear.** El significando del número más pequeño corre por su carril a la derecha, una casilla cada 60 ms. Lo que se sale pasa a las tres casillas de más. A partir de la tercera cae en la del pegajoso, que se queda encendida si cae algún 1. Si la tira se sale entera, corre de una vez y un contador de papel dice cuántas posiciones han sido.
- **Operar.** Las casillas bajan al registro. Si se restan y son iguales, se apagan todas.
- **Normalizar.** El registro corre hasta que hay un 1 delante de la coma, y la pestaña del exponente cambia lo mismo. Si topa con el tope del menor exponente, se para antes: ahí empieza un subnormal.
- **Redondear.** El hilo cae sobre la regla, con las dos muescas ampliadas, y el alfiler va a una. En un empate, la muesca que tiene el último bit a 0 está marcada con un punto, y el alfiler va a esa.
- **Juntar.** El 1 de delante vuelve a su sobre y las tres tiras se cierran.
- Al acabar una línea del programa, el valor sube a su variable y queda un segundo alfiler, hueco, en el sitio que tendría el número sin haber redondeado nunca. La distancia entre los dos es el error acumulado, y se ve crecer o encogerse línea a línea.
- Al comparar, las dos tiras se ponen una encima de otra a contraluz. Si todas las casillas coinciden, la luz pasa. Los dos casos raros se cuentan aparte: 0 y −0 no coinciden y son iguales, y un `NaN` coincide consigo mismo y no es igual.
- Un infinito es el último remache, sin nada detrás. Un `NaN` no tiene sitio en la regla: el alfiler se queda clavado fuera, en el margen.
- En «Dividir entre dos hasta que no quede nada» no se ve el camino. La tira de `x` se queda quieta y la casilla del 1 que no está guardado asoma de su sobre. Dos veces baja el exponente y la fracción no se mueve. A la tercera se acaba el exponente, el 1 entra en la tira, todo corre una casilla y la última cae fuera. La plomada marca lo que tendría que haber y el alfiler se separa de ella. Al final queda una casilla encendida.
- Con los subnormales apagados, el primer tramo de la regla se dobla hacia atrás y entre el cero y el primer número queda un hueco vacío.

En «Todos los números de 8 bits» no hay cuenta. La regla está entera a la vista, porque solo tiene 256 patrones, y el alfiler la recorre dejando una marca de lápiz en cada muesca. Al lado crecen siete montones de fichas, uno por zona, que son el recuento.

## Qué sale del motor

| En el dibujo | De dónde sale |
|---|---|
| En qué parte del hueco cuelga la plomada | `lugarEnElHueco(estado)`, una fracción exacta de 0 a 1 |
| Las dos muescas y el alfiler | `reglaDe(estado)` |
| El alfiler hueco | `exacto` de cada variable |
| Tramo y muesca de un número | `decodificar(formato, patron)`: `exponente` y `significando` |
| Muescas vecinas en la lupa | `siguienteEnLaRegla(formato, patron, ±1)` |
| Tiras del camino | `mirarCuenta(estado).etapas`, las `hechas` primeras |
| Cinco sellos al pie | `avisos` y sus partes |
| Montones de fichas | `censoHasta(formato, patron)` |

El ancho de un tramo no puede ser el de verdad: en `float` hay 254 tramos y el último sería 2²⁵³ veces el primero. La regla entera se dibuja a escala solo con 8 bits. Con los demás formatos se enseñan a escala el tramo donde cae el número y sus dos vecinos, y los otros van plegados, con su número de tramos escrito en el pliegue. Nunca se estira un tramo sin decirlo.

## Medidas

La regla mide 200 unidades de largo, 14 de alto y 0,8 de grueso. Las casillas son de 5 × 8 × 0,8 y el alfiler, de 22 de largo con la cabeza de 2.

A 1440 px la regla ocupa las dos páginas, 1120 px, y el lomo cae en un remache. En una muesca ampliada, el hueco entre dos marcas mide 180 px. Las 32 casillas de un `float` caben en una fila, de 26 × 40 px, con 8 px en cada corte. Las 64 de un `double` van en dos filas: signo, exponente y los 20 primeros bits de la fracción arriba, y los otros 32 abajo.

A 320 px hay una sola página. La regla va arriba, de 288 px, y enseña solo el hueco ampliado y las dos marcas, con el tramo escrito debajo. Las casillas de un `float` van en cuatro filas de ocho, de 34 × 40 px, y las de un `double`, en ocho filas de ocho de 34 × 30 px. El camino enseña una etapa cada vez. Los números con muchas cifras se parten por grupos y nunca se recortan.

Al comparar, a 1440 px hay una regla con dos alfileres y dos programas, uno en cada página. Si los formatos son distintos hay dos reglas paralelas con el mismo cero, y se ve que las marcas no coinciden. A 320 px van una debajo de otra.

## Tocar

- Pulsar una casilla le da la vuelta y cambia ese bit. El alfiler salta a su muesca nueva. Con el último bit de la fracción va a la de al lado, y con el último del exponente, a la misma muesca del tramo de al lado.
- El número de un dato se reescribe a lápiz sobre el listado: `0,1`, `1/3`, `1e-3`, `inf`, `NaN` o los bits en hexadecimal. El 1 de `s = x + 1` forma parte de la línea y va en tinta: no se borra, y sus bits no se pulsan.
- El signo de la operación está calado en el listado. Por el hueco asoma una tira con los cuatro.
- Al pie de la regla hay dos tiras más: la del redondeo, con cuatro posiciones, y la de los subnormales, con dos.
- Tirar de la plomada hacia abajo hace la etapa siguiente. Tocar una línea del programa la ejecuta entera.
- Pulsar una muesca dice qué número es, cuáles son sus vecinos y a qué distancia están.
- Con el teclado, las flechas recorren las piezas y el espacio hace lo mismo que el dedo. Todas las zonas que responden miden 44 px o más.

## Por qué ha pasado, y qué habría pasado

| Se toca | Contesta | Se puede cambiar |
|---|---|---|
| El alfiler | Qué regla de redondeo lo ha llevado ahí y cuánto se ha movido | El modo de redondeo, sin tocar los números |
| La casilla del pegajoso | Qué bits se han caído y de qué operando eran | El operando pequeño, hasta que no caiga ninguno |
| El alfiler hueco | Qué líneas han ido separando los dos | El orden de las líneas, pasando a la otra historia de la escena |
| Una comparación falsa | En qué casilla se distinguen las dos tiras | Cualquiera de los datos |
| Un sello de aviso | Qué línea lo encendió | La operación de esa línea |
| El hueco vacío junto al cero | Qué números habría ahí con subnormales | La tira de los subnormales |

## Los casos, y la prueba que cubre cada uno

Las pruebas están en `src/domain/laboratorios/lab01/`. La mesa entera está comparada además con un procesador, con LLVM y con la biblioteca de C en `pruebas/lab01/coma-flotante/`.

| Caso | Prueba |
|---|---|
| El resultado cae justo en una marca | `coma-flotante/motor.prueba.ts`, «si cae justo en una marca lo dice…» |
| Cae en medio: menos de la mitad, la mitad justa o más, en los cuatro modos | `comun/camino.prueba.ts`; `_pruebas/casos.txt` con sus palabras |
| Al subir se pasa a la potencia de dos siguiente | `_pruebas/casos.txt`, `0x3fffffff + 0x33800000` |
| Un número tan pequeño que no queda ninguno de sus bits | `_pruebas/casos.txt`, `1 + 1e-30` |
| Se pasa del mayor número, con cada modo | `_pruebas/casos.txt`, `3e38 + 3e38` |
| Subnormales, encendidos y apagados | `motor.prueba.ts`, «sin subnormales, entre el cero…»; `_pruebas/casos.txt` |
| 0 y −0 | `motor.prueba.ts`, «las comparaciones, los cambios y las acciones» |
| Infinitos y `NaN` en las cuatro operaciones | `comun/camino.prueba.ts`; `_pruebas/casos.txt`, los primeros |
| Un programa entero, con copias y comparaciones | `motor.propiedades.ts`, «bit a bit, línea a línea…» |
| Lo que valdría sin redondear | `motor.propiedades.ts`, «es la suma exacta de lo que se escribió…» |
| Se escribe algo que no es un número, o un bit que no existe | `motor.prueba.ts`, «lo que no se puede hacer se explica…» |
| Cada pregunta contesta lo que ha pasado, y ninguna otra cosa | `escenarios.prueba.ts` |

Quedan fuera la raíz cuadrada, la multiplicación con suma en un solo redondeo (FMA), los decimales de la norma y los `long double` de 80 bits. La lámina lo dice en su última línea.

## Lo que hay que vigilar

- El hilo del resultado exacto no puede parecer clavado en una muesca si no lo está. Si cae a menos de 2 px de una, se amplía hasta que se separe.
- El alfiler lleno y el hueco se distinguen sin color.
- Los tramos plegados llevan escrito cuántos son.
- Con movimiento reducido no hay trayectos: se ve cada etapa terminada.
- Impresa, la lámina enseña la regla con la plomada y el alfiler, y al lado las siete etapas en viñetas.
