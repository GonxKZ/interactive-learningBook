# Cómo se dibuja `lab02/prediccion`

Propuesta escrita para una lámina desplegable del libro. Todo es papel: una cinta que cruza la página, una rendija cortada en ella y, debajo, lo que recuerda el predictor.

## La idea

Los saltos llegan por una cinta que corre hacia la izquierda, como la de una caja registradora vieja. En el centro hay una rendija. A la derecha de la rendija la cinta está en blanco: esos saltos aún no han ocurrido y la mesa no los enseña. A la izquierda queda lo que ya se sabe. El predictor tiene que decidir el dibujo de la cinta en la rendija, antes de que pase.

Cada salto es una muesca en el borde de la cinta: hacia arriba si se toma y hacia abajo si no. La apuesta se dibuja con el otro medio borde. Si acierta, las dos mitades encajan y la cinta sigue recta. Si falla, no encajan: la cinta se rasga, se tira el trozo que ya había entrado, de tantos dientes como ciclos cuesta, y hay que empalmar. En un vistazo a la cinta entera se ven las rasgaduras. Con los números ordenados sale limpia y con los desordenados parece mordida.

## De dónde sale la apuesta

Debajo de la rendija está la memoria del predictor, y un hilo une siempre la rendija con el sitio que ha decidido. El hilo es lo que se lee: enseña el camino desde la dirección del salto hasta el contador.

- **Regla fija** (`apuesta`). No hay memoria. El hilo sale de la propia instrucción y se ve si el salto va hacia atrás o hacia delante.
- **Un bit** (`contador-3`). Una hilera de pestillos con dos posiciones.
- **Dos bits.** Cada contador es una bola en un tobogán de cuatro escalones con una loma en medio. Un resultado la empuja un escalón. Para pasar al otro lado hacen falta dos empujones seguidos desde el fondo, y se ve por qué una salida suelta no cambia nada.
- **gshare** (`historia`). Las últimas muescas de la cinta se copian en una ficha que se posa encima de los bits de la dirección. Donde las dos coinciden queda un hueco, y donde difieren, un punto: es el XOR, hecho a la vista. Los puntos señalan el contador.
- **TAGE** (`tabla-1` a `tabla-4`). Cuatro reglas de distinta longitud se alinean con el borde derecho de la cinta y tapan 4, 8, 16 y 32 muescas. Cada una busca su etiqueta en su tabla. Las que la encuentran se encienden, y decide la más larga. La suplente se queda con el hilo en fino, y si opina lo contrario se ve la discusión.
- **La pila** (`pila`). Un montón de tarjetas con direcciones. `jal` pone una y `ret` se la lleva. Si está llena, entra una por arriba y cae otra por debajo, fuera de la mesa.

Al resolverse el salto, el aprendizaje recorre el mismo hilo al revés: la bola rueda, la ficha pierde la muesca más vieja y gana la nueva, y TAGE escribe una etiqueta donde antes había un hueco.

## Lo que se toca

- La cinta se arrastra: es la línea de tiempo. Se puede llevar hasta una rasgadura y ver quién apostó.
- Un salto del programa (`sitio-0`) deja en la cinta solo sus muescas y apaga las de los demás. Así se ve que `bnez` va perfecto y que todo el desorden es de `blt`.
- Un contador señala todas las veces que ha decidido y de qué salto eran. Cuando son de dos saltos distintos, se ve el choque.
- El número de contadores, la historia y la pila se cambian en el propio dibujo: se despliega la tabla y salen otros tantos contadores.
- En `engana-al-predictor`, las muescas las hace quien lee, con dos teclas o tocando el borde de arriba o el de abajo de la cinta. La apuesta empieza tapada con una tarjeta. Se puede levantar antes de decidir, y entonces es fácil ganar. Un marcador cuenta por separado los aciertos con la tarjeta puesta y levantada.

## El movimiento

Un salto entero dura 700 ms: el hilo baja a la memoria (0 a 180), la apuesta aparece en la rendija (180 a 260), pasa la muesca de verdad (260 a 420), encaja o rasga (420 a 520) y el aprendizaje vuelve por el hilo (520 a 700). En las escenas de salto en salto el tiempo se comprime a 180 ms y solo se animan la cinta y la rasgadura. Con movimiento reducido la cinta avanza sin deslizarse y el hilo cambia de sitio en el acto.

## Medidas

**1.440 px**, el libro abierto. La cinta cruza las dos páginas por encima del lomo y la lámina se despliega hasta 1.280 × 680. Cinta de 96 px de alto a todo lo ancho, con la rendija en el píxel 860 y muescas de 20 px: caben 43 a la izquierda. Debajo, el programa (260 px) y la memoria del predictor (980 px). Tabla de 16 contadores en dos filas de ocho, de 112 × 76. TAGE, cuatro columnas de 200. En una comparación A/B, las dos cintas van una sobre otra, alineadas por el número de salto, y comparten el programa: los fallos de una y de otra se comparan en vertical.

**768 px.** Una página cada vez. Muescas de 16 px y 32 a la vista. El programa, plegado a la instrucción actual.

**320 px** (296 útiles). Cinta de 72 px con muescas de 16 px y la rendija en el píxel 232: caben 14. Debajo, solo el contador que decide y sus dos vecinos, de 92 × 64. La tabla entera se abre al tocarla, en cuatro columnas de 68. TAGE enseña las reglas apiladas, de 28 px, y abre la tabla que manda. Los dos bordes que se tocan para decidir miden 296 × 48. Las cuentas van en una línea: «16 fallos de 32».

## Sin color, sin pantalla y sin JavaScript

- Tomado y no tomado se distinguen por el lado de la muesca y por la letra S o N que lleva dentro. Un fallo rompe la línea, así que se ve en blanco y negro.
- La cinta existe también como tabla: número, instrucción, apuesta, resultado y quién decidió.
- En papel sale la cinta completa de cada fotograma. `el-array-ordenado` imprime las dos, una encima de otra.
