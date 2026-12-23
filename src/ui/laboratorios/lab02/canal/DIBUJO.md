# Cómo se dibuja `lab02/canal`

Propuesta escrita para una lámina desplegable del libro. Un cauce no se puede tocar en un chip, así que se hace de papel: tiras, compuertas y un cuadro que se va imprimiendo.

## La idea

El cuadro de instrucciones por ciclos y el cauce son el mismo dibujo. La columna del ciclo actual es la máquina, grande y con todo su detalle. A su izquierda, los ciclos que ya pasaron, encogidos a una celda por instrucción y etapa. Con cada golpe de reloj la columna se comprime hasta quedar en una celda impresa y la máquina avanza un sitio a la derecha. Quien ha mirado diez ciclos ha visto dibujarse el cuadro de los libros y sabe de qué está hecho.

Las cinco etapas se apilan de arriba abajo en el orden WB, MEM, EX, ID, IF: la instrucción más vieja arriba y la más joven abajo, como en las filas del cuadro. Una fila del cuadro mide 28 px y una etapa, 92, así que cada fila se une a su etapa con una cinta de papel que se ensancha. Las cintas no se cruzan nunca, porque el orden es el mismo a los dos lados. Donde hay un hueco, se separan.

Un hueco es un hueco. Cuando una instrucción repite ID, las que van por delante suben y ella se queda: entre las dos se abre una franja vacía del alto de una etapa. Esa franja sube con las demás hasta salir por WB, y en el cuadro queda como una diagonal blanca. El riesgo de datos se ve antes de leer su nombre, porque separa el papel.

## Lo que hay dentro de cada etapa

Todo sale del estado del motor. Entre paréntesis, la pieza.

- **IF** (`etapa-if`). La dirección del contador de programa y la palabra de 32 bits que sale de la memoria de instrucciones, bit a bit.
- **ID** (`etapa-id`). La misma palabra, cortada por sus campos. Los cinco bits de `rs1` y los de `rs2` bajan por un cable hasta su casilla del banco de registros (`reg-x-5`), y el número que hay allí sube hasta ID/EX.
- **EX** (`etapa-ex`). Dos números entran en la ALU y sale uno. En cada entrada hay una aguja, como la de una vía de tren: o viene del banco o viene de un atajo (`adelantamiento`). El valor viejo que se leyó en ID sigue escrito, tachado, al lado del que se usa.
- **MEM** (`etapa-mem`). La dirección señala su palabra en la tira de memoria (`mem-2000`) y el dato sube o baja.
- **WB** (`etapa-wb`). El valor cae en su casilla del banco.
- Los cuatro registros del cauce (`entre-id-ex`…) son compuertas entre etapas. Cuentan en letra pequeña lo que guardan. En el golpe de reloj se abren las cuatro a la vez.

El banco de registros y la memoria van debajo de la máquina, porque son lo que queda cuando el programa termina.

## El movimiento

Un golpe dura 480 ms a velocidad normal y se puede interrumpir en cualquier punto.

1. Las compuertas se abren y cada palabra sube a la etapa siguiente (0 a 220 ms).
2. Dentro de cada etapa ocurre lo suyo: el número va del banco a la ALU, de la ALU a la compuerta, de la memoria al registro (180 a 420 ms). Un atajo es un trazo corto y directo, y se nota que no da el rodeo.
3. La columna se cierra y deja su celda en el cuadro (360 a 480 ms).

Un salto que se toma tira lo que hay detrás: las palabras de IF e ID se quedan sin tinta, solo con el contorno, y suben así, vacías, hasta salir. Con movimiento reducido no hay trayectos: cambia el estado y se marca lo que ha cambiado.

## Lo que se toca

- El borde de la columna actual se arrastra a izquierda y derecha: es la línea de tiempo. No hay otro mando para avanzar, salvo el hilo de la explicación impreso al pie, con una parada por ciclo.
- Una celda del cuadro lleva a ese ciclo y señala su instrucción.
- Los atajos son una tira de papel pegada por encima de las compuertas. Se arranca y se vuelve a pegar. Cambia la configuración y empieza otra historia.
- La lengüeta del salto (`se sabe aquí`) asoma por el borde de una etapa y se cambia a la ranura de ID, EX o MEM.
- La instrucción del programa se edita en su fila. Si hay un error, la línea dice cuál.
- Una burbuja contesta quién la causó, y una línea la une con la culpable.

## Medidas

**1.440 px**, el libro abierto. El texto y el programa van en la página izquierda, y la lámina se despliega desde la derecha hasta 1.280 × 720. Programa al margen, 216 px. Cuadro: hasta 14 ciclos de 36 px, filas de 28 px. Cintas: 60 px. Máquina: 440 px de ancho, cinco etapas de 92 px y compuertas de 12. Banco y memoria debajo, dos filas de casillas de 88 × 32 px. En una comparación A/B, dos bloques de 628 px con cuadros de 6 ciclos y las máquinas de 340 px, alineados por ciclo.

**768 px.** Una página cada vez, y la lámina ocupa la suya. El programa pasa encima, plegado a la instrucción que entra. Cuadro de 8 ciclos.

**320 px** (296 útiles). Máquina de 220 px, cintas de 20 y un cuadro de dos ciclos, de 28 px, a su izquierda. Con las cintas, basta para ver el hueco. Etapas de 84 px con una sola línea de números; los 32 bits se agrupan en hexadecimal y se abren al tocar la etapa. Banco en dos columnas de 144 px con los registros que usa el programa. El cuadro entero está en la página siguiente, girado: los ciclos bajan y las instrucciones van en columnas de 32 px. La comparación se reparte en dos páginas, y al pasar de una a otra se conserva el ciclo.

## Sin color, sin pantalla y sin JavaScript

- Cada causa de hueco tiene su trama: puntos (datos), puntos dobles (carga y uso), rayas (control), cuadrícula (estructural).
- Cada etapa lleva su sigla en la celda del cuadro. Lo que llega por un atajo lleva una flecha corta.
- En papel salen los fotogramas de la escena: el cuadro completo hasta ese ciclo, con la máquina en la última columna.
- La lista de instrucciones y la de registros existen también como tabla para el lector de pantalla, y cada ciclo se anuncia con la narración del motor.
