# Cómo se dibuja `lab02/fuera-de-orden`

Propuesta escrita para una lámina desplegable del libro. Nada de lo que hay aquí tiene cuerpo en un núcleo de verdad con esta forma, así que se hace de papel.

## La idea

Cada instrucción es una tira de papel con su texto. Al renombrarse se parte en dos: su **hueco** se queda abajo, en un carril, y la **tira** sube a trabajar. El carril es el búfer de reordenación. Tiene los huecos en el orden del programa, cada uno recortado con la forma de su tira, y solo se abre por la izquierda.

Arriba todo pasa en desorden: las tiras esperan en una mesa, salen por la puerta que les sirve y tardan lo que tardan. Al terminar, cada una cae en su hueco y lo tapa. Un hueco vacío en el extremo izquierdo no deja salir a nadie, por muchos tapados que haya detrás. Se ve de un vistazo que el orden está abajo y la prisa arriba, y que las dos cosas son la misma instrucción.

El carril mide lo que mide el búfer. Con 12 sitios se llena delante de quien lee, la entrada se detiene y arriba no queda nada que hacer. Esa quietud es lo que enseña `un-fallo-largo-en-medio`.

## Los nombres son hilos

A la izquierda, una hilera de etiquetas con los nombres del programa (`mapa-x-5`). A la derecha, el casillero de los registros físicos (`fis-x-32`). De cada etiqueta sale un hilo hasta su casilla.

Al renombrarse, una tira coge un hilo propio de cada registro que va a leer, y ese hilo ya no se mueve. Los hilos van por los pasillos que quedan entre las filas de casillas y entran en cada una por debajo. En línea recta tachan los números. Si escribe en `t0`, la etiqueta `t0` suelta su casilla y se engancha en una libre. En `el-mismo-nombre-dos-veces` se ve la etiqueta cambiar de sitio mientras la suma, que espera en la mesa, sigue atada a la casilla vieja. La casilla vieja no se vacía hasta que la instrucción que le quitó el nombre sale del carril: el hilo suelto queda enrollado en su hueco por si hay que volver atrás.

Una casilla sin calcular está calada. Cuando llega el valor se rellena, con la única luz de la lámina, y la luz corre por los hilos hasta las tiras que la esperaban. La que ya tiene todos sus hilos encendidos se levanta un poco de la mesa: puede salir.

## Lo que hay en la lámina

Entre paréntesis, la pieza del motor.

- **La entrada** (`frente`). Las tiras llegan por la derecha en fila, con un pliegue entre las que entran en el mismo ciclo. Si algo las detiene, lo que está lleno se marca y un hilo une los dos sitios.
- **La mesa** (`estaciones`). Una tira por sitio, hasta diez. Un Zen 4 tiene muchos más, y uno debajo de otro se saldrían de la lámina. Entonces se ven las nueve más viejas y las demás quedan en un taco, debajo, con el número de las que hay y de las que caben. Al tocarlo se abre como una baraja. En «En orden», una regla cruza la mesa y solo puede salir la de delante.
- **Las puertas** (`puerto-0`…). Una por puerto, con lo que sabe hacer escrito en el dintel. Detrás, una rampa con tantos escalones como ciclos tarda. En la de las sumas caben tres a la vez, una en cada escalón: ahí se ve la diferencia entre latencia y caudal en `cadena-o-abanico`. El divisor tiene la puerta estrecha y no deja entrar a otra división hasta que acaba.
- **El carril** (`bufer`, `rob-7`). La cabeza, a la izquierda.
- **La cola** (`cola`, `cola-2`). Un cajón con los accesos a la memoria. Un almacenamiento deja su dirección y su valor en una ficha, y una carga las repasa de abajo arriba antes de bajar a la memoria. Si encuentra la suya, el dato pasa de ficha a ficha.
- La caché y la memoria (`cache`, `linea-80`, `mem-2000`). Al pie, impresas en la propia página, no recortadas: son lo que queda.

## Lo que se tira

Cuando un salto estaba mal previsto, el carril se rasga justo detrás de él. Las tiras de ese trozo caen, de la más joven a la más vieja, y cada una devuelve su hilo: las etiquetas vuelven de casilla en casilla hasta donde estaban antes del salto. El mapa queda como si no hubiera pasado nada.

Entonces la lámina se queda un momento quieta y se enciende una línea en la caché. Está impresa en la página, así que no se cae con las tiras. En la otra mitad de la comparación la línea encendida es otra. `lo-que-se-tira` no necesita más texto que ese.

## Lo que se toca

- El borde derecho del carril se arrastra: el búfer crece o encoge y la historia se vuelve a calcular.
- Una tira contesta qué le falta y quién se lo debe. Si se tira de ella, se levantan sus hilos y las tiras que hay al otro lado.
- Una etiqueta enseña todas las casillas que ha tenido, con la instrucción que se las dio.
- Una puerta se arranca o se copia. Una rampa se alarga o se acorta por escalones.
- La regla de la mesa se pone y se quita: en orden o fuera de orden. Las etiquetas se pegan a su casilla con una chincheta: con renombrado o sin él.
- El programa se escribe en el margen. Cada línea lleva a sus tiras, que en un bucle son varias.
- El hilo de la explicación, al pie, tiene una parada por cada ciclo en el que ocurre algo. Entre dos paradas separadas por una espera larga se imprime el número de ciclos que se han saltado.

## El movimiento

Un ciclo dura 520 ms y se puede soltar en cualquier punto. Las cosas pasan en el orden en que las cuenta el motor: sale por la izquierda quien puede (0 a 120), caen en su hueco las que han acabado y corre la luz por los hilos (80 a 240), salen las que ya lo tienen todo (200 a 340), se parten las nuevas y cambian de casilla las etiquetas (300 a 440), y entran las siguientes (400 a 520). Los ciclos en los que solo se espera pasan en 60 ms cada uno, con el número de ciclo corriendo.

Con movimiento reducido todo cambia de sitio en el acto y lo que ha cambiado se perfila.

## El cuadro

Debajo de la lámina, impreso, crece el cuadro de los libros: una fila por instrucción y una columna por ciclo, con F, D, E, R y W. Sale de los mismos datos que las tiras. En la fila se ve el rato que una instrucción ha pasado terminada y sin poder salir, que es la distancia entre su R y su W.

## En la página

**1.440 px**, el libro abierto. En la página izquierda, el texto y el programa al margen. La lámina ocupa la derecha y se despliega hacia fuera hasta 1.280 × 720. La entrada mide 150 px, la mesa 420, las puertas con sus rampas 360 y el casillero 250, en filas de ocho casillas de 22 px, con pasillos de 6 entre las filas para los hilos. Enseña el banco que usa la escena, enteros o coma flotante. El carril va debajo a todo lo ancho, con 12 huecos de 92 px. Con más sitios los huecos se estrechan: a 320 miden 3 px y enseñan solo si están tapados, y al acercarse a un tramo se vuelven a leer. En una comparación, dos láminas de 620 px una encima de otra, con el ciclo alineado.

**768 px.** Una página cada vez. La lámina ocupa la suya entera y el texto queda en la anterior, a una vuelta de hoja.

**320 px** (296 útiles). Arriba van las puertas, en una fila de cuatro, de 70 px, con la rampa hacia arriba. Debajo está la mesa, con tiras de 296 × 26 una bajo otra y seis a la vista. Y al pie, el carril, en dos filas de seis huecos de 46 × 30 con solo el número y la operación. Los nombres y las casillas no se dibujan todos: al tocar una tira se abre su solapa con sus dos hilos y su destino. La caché y la cola, en otra hoja transparente que se pasa por encima. La comparación se reparte en dos páginas, y al pasar de una a otra se conserva el ciclo.

## Sin color, sin pantalla y sin JavaScript

- Un hueco vacío es un contorno y uno tapado está relleno. Una tira que espera tiene los hilos punteados, y continuos cuando llega el dato. Una tirada se imprime tachada. No hace falta el color.
- En papel y sin JavaScript salen los fotogramas de la escena, cada uno con su cuadro hasta ese ciclo.
- Para el lector de pantalla, tres listas: las que esperan y a quién, las que están en marcha y hasta cuándo, y el carril en orden. Cada ciclo se anuncia con la narración del motor.
