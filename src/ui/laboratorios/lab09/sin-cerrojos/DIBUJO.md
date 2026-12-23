# Cómo se dibuja la mesa `sin-cerrojos`

La memoria es una pared de casillas con una letra impresa en cada una. La letra es la dirección, y no se mueve nunca. Lo que cambia es la tarjeta que hay metida. Un hilo que guarda una dirección clava un alfiler en la casilla, y el alfiler no sabe qué tarjeta hay debajo.

Con eso, ABA se ve sin explicarlo. El hilo 1 clava su alfiler en la A. Alguien saca la tarjeta, la casilla queda vacía, y al rato hay otra tarjeta en la misma casilla. El alfiler no se ha movido. Cuando el hilo pregunta «¿sigue siendo la A?», la respuesta es que sí.

## Qué es cada cosa

| Pieza del motor | De qué está hecha | Qué le pasa |
|---|---|---|
| `nodo-a` | Una **casilla** de la pared, con su letra impresa en el marco, y dentro una **tarjeta** con el valor | Pedir un nodo mete una tarjeta. Liberarlo la saca y deja la casilla vacía, con el marco a la vista. Retirado, la tarjeta sigue dentro, inclinada y con el valor tachado a lápiz |
| Su `sig` | Un **hilo de coser** que sale de la tarjeta y va a la siguiente casilla | Se corta y se vuelve a coser al cambiar |
| `cabeza`, `final` | Dos **etiquetas** colgadas al borde de la pared, con la letra a la que señalan y su hilo | Solo se cambian con el troquel. En `publicado` hay una sola |
| Un CAS | Un **troquel**: una cartulina con la letra recortada, que el hilo pone encima de la etiqueta | Si la letra encaja, se ve entera por el hueco, y la etiqueta cambia. Si no encaja, se ve lo que hay de verdad, y el troquel vuelve a su hilo |
| El contador | Un **número** detrás de la letra, en la etiqueta y en el troquel | La letra encaja y el número no. Se ve en qué falla |
| `hilo-1` | Una **tira de papel** con lo que está haciendo, la línea que le toca y las direcciones que se ha guardado. Cada hilo tiene su trama | Tirando de ella se desenrolla la operación entera |
| `hilo-1/registro-viejo` | Un **alfiler** con la trama del hilo, clavado en la casilla | No se suelta aunque cambien la tarjeta. Si la casilla se queda vacía, el alfiler se queda clavado en el fondo |
| `hilo-1/peligro` | Un **banderín** en el marco de la casilla, con el número del hilo | Mientras esté, la tarjeta no se puede sacar. Quien lo intenta tira de ella y vuelve |
| `hilo-1/cajon` | Un **fajo** de letras al pie de la tira | La última liberada, la primera que se vuelve a usar |
| `retirados` | Una **pinza** en la que esperan las letras de lo que hay que tirar. De cada una cuelga un cartelito con los números de quienes lo impiden | Con RCU, los números se tachan conforme sale cada lector. Con el último, la tarjeta sale de su casilla |
| `epoca` | Un **taco de calendario** con el número en grande | Se arranca una hoja cuando todos los que están dentro han entrado con la de hoy. Un lector dormido la sujeta con el dedo |
| `fila` | Las operaciones en **una sola tira**, una detrás de otra | Se reordena sola mientras haya manera. Si lo devuelto cuadra pero lo guardado no, la tira se queda y se parte por el final. Cuando no hay manera, se queda en blanco |
| Memoria liberada | Un **agujero** en la página | Si un hilo sigue su alfiler hasta una casilla vacía, la página se rasga ahí y la historia se acaba |

Lo único con luz es el dato que se compara: lo que se ve por el hueco del troquel.

## Lo que se toca

- **Una tira**: el hilo da un paso. Si hay que comparar, el troquel baja, se ve por el hueco y sube.
- **Una casilla**: dice cuántas tarjetas han pasado por ella y quién tiene un alfiler clavado.
- **La pinza de lo que espera**, o el taco: se intenta liberar. Si no se puede, los cartelitos que lo impiden se dan la vuelta y enseñan el número.
- **La tira, hacia abajo**: se desenrolla la operación entera y tapa la pared. Hacia arriba, se vuelve a enrollar.
- **Un alfiler**: enseña a la vez la tarjeta que había cuando se clavó y la que hay ahora.

## Cómo sale del papel y en qué orden se descompone

En reposo es un grabado de `todo-parece-igual` en el paso 12: la pared, el alfiler del hilo 1 en la A y, en la A, el 4.

1. **Salen las casillas.** «Una dirección es un sitio. Que el sitio sea el mismo no dice nada de lo que hay dentro».
2. **Se separan las tarjetas** y quedan los hilos cosidos entre ellas. «Esta es la pila. No hay nadie guardando la puerta».
3. **Se levanta el troquel.** «Comparar y cambiar es un solo gesto. Entre mirar por el hueco y poner la letra nueva no cabe nadie».
4. **Se saca el alfiler.** «Y esto es lo que el hilo sabe: una letra. Con esa letra decide».
5. Según la escena, **el número**, **el banderín**, **el taco** o **los cartelitos**. «Cuatro maneras de que la letra vuelva a querer decir algo».

## Dos historias

Las cinco escenas que comparan enseñan los mismos pasos con dos remedios. Van una al lado de otra a doble página, o una encima de otra en un teléfono. Lo que hay que cuidar es el momento en que se separan: en `estoy-mirando-esto`, el hilo 2 abre su fajo para pedir un nodo, y en una historia sale la A y en la otra no hay nada.

En `un-lector-dormido` la diferencia se ve de lejos: cuatro letras en la pinza de un lado y una en la del otro.

## Medidas

La lámina va en una página del libro: 516 px de ancho y 400 de alto en la ancha, 288 y 360 en el teléfono. Se ha probado con papel plano en una página suelta, con las nueve escenas en un paso sacado del motor, las dos historias de `un-lector-dormido` y dos operaciones desenrolladas. Nada se sale por la derecha, y sobra sitio por abajo: lo que más ocupa en el teléfono es la tira abierta de `libre`, con 313 px de los 360. Sin abrir nada, el máximo son 244.

**A 1.440 px (página de 516):**

- Las tiras se reparten el ancho, de dos en dos o de tres en tres, con 8 px de separación. El código va a 11 px con renglones de 15, y cuatro renglones bastan para el paso más largo.
- Casillas de 56 × 60, a 70 una de otra: caben seis en un renglón. La letra del marco va a 11 px y el valor a 19.
- Las etiquetas de la cabeza y del final miden 62 × 44 y van a la izquierda, una debajo de otra.
- Al pie, la pinza de lo que espera y la fila de operaciones. Con cinco operaciones, la fila ocupa dos renglones.

**A 320 px (página de 288):**

- Las tiras van una debajo de otra. Solo enseña su código la del último hilo que se ha movido; las demás se quedan en un renglón de 22 px con la operación y los alfileres.
- Casillas de 44 × 52, a 49 una de otra: caben cuatro. `un-lector-dormido` usa cinco y baja a un segundo renglón.
- La tira abierta tapa la pared entera. El código a 10 px, con renglones de 13.
- Lo que se toca mide 44 px como poco. Una tira cerrada mide 22, así que su zona sensible se alarga por arriba y por abajo, y si dos se pisan gana la del hilo al que le toca.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido el estado cambia sin trayecto, y el troquel se queda puesto un paso para que se vea si encaja. En papel se imprimen los `fotogramas` con su narración. Los hilos se distinguen por la trama y por el número en la cabeza del alfiler; lo retirado, por la inclinación y la tachadura; lo liberado, por la casilla vacía. Nada depende del color.

## El montaje

Una función del estado del motor. Las casillas son `caja` de cartón y no cambian de sitio en toda la historia; las tarjetas, las tiras y las etiquetas, `hoja`; los `sig`, `hilo`. Cada tarjeta lleva en su identificador la casilla y la vez que es (`nodo-a`, segunda), así que al volver la A se ve entrar una tarjeta distinta y no la de antes. La escena con más piezas, `libre` con la cola, tiene unos 50 sólidos.

## Lo que hay que probar primero

1. Que el alfiler se lea como «guarda la letra» y no como «sujeta la tarjeta». Es toda la mesa. Si se confunde, hay que clavarlo en el marco y no en la tarjeta.
2. Que por el hueco del troquel se vea la letra de la etiqueta y no una copia: que alguien diga «encaja» sin que nadie se lo cuente.
3. Que una casilla vacía no parezca una casilla sin estrenar. El marco gastado y el alfiler clavado en el fondo tienen que bastar.
