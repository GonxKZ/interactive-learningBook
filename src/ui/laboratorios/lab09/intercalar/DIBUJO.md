# Cómo se dibuja la mesa `intercalar`

Cada variable es una cuerda tendida, y cada escritura, una tarjeta colgada de ella. Cada hilo lleva en cada cuerda una pinza que marca hasta dónde sabe. Puede leer la tarjeta de su pinza o cualquiera de su derecha, y la pinza corre hasta la que lee. No vuelve nunca a la izquierda.

Con eso se ven sin explicarlas las tres cosas que cuestan. `relaxed` mueve una pinza y deja quietas las demás. `acquire` abre el sobre que trae la tarjeta y corren todas a la vez. Y una lectura atrasada es, sencillamente, una pinza que nadie ha empujado.

## Qué es cada cosa

| Pieza del motor | De qué está hecha | Qué le pasa |
|---|---|---|
| `hilo-2` | Una **tira de papel** con sus líneas impresas. Cada hilo tiene su trama (puntos, rayas, cuadrícula, liso) y sus pinzas llevan la misma | Un listón de cartón baja por ella: lo hecho queda encima, y lo que falta, debajo |
| `hilo-2/linea-1` | Una **línea del listado**, con el orden en una lengüeta que asoma por debajo | Al hacerse aparece a la derecha lo leído o lo escrito. Una línea saltada se pliega y deja ver su canto |
| `variable-x` | Una **cuerda** con su nombre en un extremo | Crece hacia la derecha. En las atómicas es un cordón; en las normales, un hilo de coser |
| `variable-x/inicial`, y cada línea que escribe | Una **tarjeta** colgada, con el valor en grande y la trama de quien la escribió | Nace en la línea y viaja hasta su sitio. Si queda delante de otra, las de su derecha se apartan |
| `Lleva consigo`, de una escritura | Un **sobre** detrás de la tarjeta. Dentro va una copia de las pinzas de quien escribió | Con `release` se cierra con lacre. Una suma coge el sobre de la tarjeta anterior y lo pone en la suya. Un `store` corriente cuelga una tarjeta sin sobre |
| `hilo-2/sabe-x` | Una **pinza de papel** en la cuerda de `x`, con la trama del hilo 2 | Corre a la derecha al leer, al escribir y al abrir un sobre. Si le toca una tarjeta que ya ha dejado atrás, topa y vuelve |
| `hilo-2/registro-r1` | Una **casilla a lápiz** al pie de la tira | Se borra y se escribe |
| Una operación que lee y escribe | Dos tarjetas **grapadas** por el canto | Entre ellas no cabe otra. Si se intenta, se ve la grapa |
| `variable-m`, un cerrojo | Un **cordón con un nudo corredizo**, que dice «Libre» o «Echado» | Tomado, el nudo aprieta la tira del hilo que lo tiene. La del que espera cuelga sin llegar |
| `fila-seq-cst` | Una **tira de billetes numerados** debajo de las cuerdas, uno por operación `seq_cst` | Se van cortando en orden. Cuando una elección cerraría el círculo, la tira se dobla sobre sí misma, y se ve qué billete tendría que ir delante de sí mismo |
| `finales/r1-0-r2-0` | Una **etiqueta** al pie, una por final | Boca abajo mientras la escena tenga una pregunta sin contestar, porque casi todas preguntan qué finales salen. Al contestar se dan la vuelta. De pie, todavía puede salir. Doblada hacia atrás, ya no. Las que estos órdenes prohíben están tachadas |
| `carrera` | Un **rasgón** que va de una línea a la otra | Todas las tarjetas se vuelven del revés, en blanco. Los valores desaparecen de la página entera, porque ya no los hay |

Lo único con luz es el dato que se está leyendo o escribiendo.

## Lo que se toca

- **La línea que le toca a un hilo.** Si solo puede ir de una manera, el listón baja. Si puede ir de varias, las tarjetas posibles se levantan un poco de su cuerda y se toca una.
- **Una tarjeta que no se puede leer** también se toca. La pinza hace el intento y topa, y la nota al margen dice con qué: la tarjeta que ya se vio, la grapa o la fila doblada.
- **La lengüeta de un orden.** Se tira de ella y asoman las que admite esa línea. Es configuración: al elegir otra, la historia vuelve al paso 0 y las etiquetas de los finales se levantan o se tachan en ese momento. Ver qué etiqueta cambia al mover una sola lengüeta es lo mejor de `libre`.
- **El listón entero**, hacia abajo: el hilo hace todo lo que le queda, leyendo lo último (`terminar`).
- **Una etiqueta de final.** Se encienden las líneas que lo hacen posible, y la nota dice si lo permiten C++, la fila `seq_cst` de la norma, x86-64 y ARMv8. Si está tachada, dice también qué línea se topa por el camino y con qué.
- **Un sobre** se abre sin leerlo, para ver qué lleva.

Las flechas del grafo no están todas a la vez, porque con ocho sucesos hay más de veinte. Siempre se ve la última lectura y la última sincronización. Al tocar un suceso salen las suyas, cada una con su verbo escrito encima: *lee de*, *se sincroniza con*, *va antes en el programa que*.

## Cómo sale del papel y en qué orden se descompone

En reposo es un grabado: dos tiras arriba y dos cuerdas abajo con sus tarjetas. Es el fotograma 3 de `la-bandera`, cuando el sobre acaba de abrirse.

1. **Se levantan las tiras** y las cuerdas quedan debajo. «Cada hilo hace sus líneas en orden. Eso es lo único que se sabe de antemano».
2. **Las cuerdas se separan** y bajan las tarjetas. «Las escrituras de una variable tienen un orden, y todos ven el mismo. Entre dos variables no hay ninguno».
3. **Salen las pinzas**, una por hilo y cuerda. «Aquí está lo que sabe cada uno. Sin ellas, un hilo podría leer el 1 y después el 0».
4. **Se despega el sobre** y se ven dentro las pinzas copiadas. «Lo que sabía quien escribió. Con `relaxed`, la tarjeta viaja sin sobre».
5. **Se desenrolla la tira de billetes**, si hay `seq_cst`. «Un solo orden para todas estas. Es lo más caro, y lo único que impide los dos ceros».

## Dos historias

Van una al lado de otra a doble página, o una encima de otra en un teléfono, con el mismo número de paso. Como solo se separan al final, hasta ese paso las dos se mueven igual, y entonces una pinza corre en una y se queda quieta en la otra. Ese es el fotograma que hay que cuidar: la nota señala la pinza en las dos.

## Medidas

La lámina va en una página del libro. En la ancha hay 516 px y 400 de alto; en el teléfono, 288 y 360. Se ha probado con papel plano en una página suelta: siete escenas en su paso más lleno, sacadas del motor, y un programa con dos cerrojos y seis líneas por hilo. Ninguna se sale por la derecha. La más alta ocupa 373 px de los 400 en la ancha (los dos cerrojos) y 353 de los 360 en el teléfono (`la-cadena-de-tres`), así que en el teléfono no queda sitio para una línea más.

**A 1.440 px (página de 516):**

- Las tiras se reparten el ancho: 254 px con dos hilos, 167 con tres y 123 con cuatro, con 8 de separación.
- Línea de 29 px con el código a 11 px y el orden en su lengüeta, a 10. Si no caben en un renglón, la lengüeta baja al siguiente y la línea mide 39.
- Cuerdas cada 53 px, con el nombre en 52 a la izquierda. Tarjetas de 38 × 31, a 46 una de otra: caben diez. `contador-con-carrera`, la que más escribe, llega a siete.
- Pinzas de 11 × 12 que cuelgan debajo de la tarjeta. Dentro no caben con el valor en grande.
- Los nombres de los registros se escriben una vez, delante de las etiquetas, y cada etiqueta lleva solo los valores: `1 0 1 1`. Miden 20 px de alto, y las dieciséis de los dos testigos ocupan dos renglones. Con los nombres en cada una ocupaban seis.

**A 320 px (página de 288):**

- Las tiras van de dos en dos, de 140 px, también con tres y cuatro hilos. El código largo se parte en dos renglones y la lengüeta baja al siguiente.
- Cuerdas cada 43 px, con el nombre en 44. Tarjetas de 32 × 31, a 40 una de otra: caben seis. Si hay más, las que ya ha dejado atrás todo el mundo se recogen en un mazo a la izquierda, que se abre al tocarlo. Solo le hace falta a `contador-con-carrera`.
- Las dieciséis etiquetas de los dos testigos ocupan cuatro renglones.
- Lo que se toca mide 44 px de alto como poco. Una línea de un renglón mide 27, así que su zona sensible se alarga por arriba y por abajo, y si dos se pisan gana la que le toca al hilo.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido el estado cambia sin trayecto, y la pinza que se ha movido deja su contorno a puntos en el sitio anterior. En papel se imprimen los `fotogramas` con su narración. Los hilos se distinguen por la trama y por el número escrito en cada pinza; los finales prohibidos, por la tachadura; la carrera, por el rasgón y las tarjetas en blanco. Nada depende del color.

## El montaje

Una función del estado del motor. Las tarjetas llevan el identificador de la línea que las escribió, así que viajan de la tira a la cuerda. Las pinzas llevan el de `hilo-2/sabe-x`, y por eso corren. El sobre es un sólido de la misma pieza que su tarjeta. Las cuerdas y las flechas son `hilo`; lo demás, `hoja` y `caja` de papel y de cartón. La escena con más piezas, `contador-con-carrera`, tiene unos 60 sólidos.

## Lo que hay que probar primero

1. Que se entienda la pinza sin leer nada: que alguien que mira el paso 4 de `paso-de-mensaje` diga «ese aún no se ha enterado».
2. Que el sobre no parezca un adorno. Si no se ve que dentro van las pinzas, hay que dibujarlas asomando.
3. Que la tira doblada de la fila se lea como imposible y no como un error de dibujo.
