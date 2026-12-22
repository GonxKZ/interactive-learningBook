# Cómo se dibuja la mesa `cerrojos`

Un cuarto de papel con una puerta, y dentro solo cabe uno. Los hilos llegan leyendo cada uno su tira de instrucciones. Al lado cuelga un fuelle de papel con tantos pliegues como pasos faltan para que entren dos. Cada jugada quita o añade un pliegue. Cuando ya no puede pasar, el fuelle se rasga y cae.

El fuelle es lo que hace jugar. En `comprobar-y-entrar` empieza con cuatro pliegues y se cierra en cuatro toques. En `peterson` no hay fuelle, solo el rasgón, y lo primero que hace cualquiera es probar a llevarle la contraria.

Como los pliegues son ya la respuesta, el fuelle está tapado con una tira de papel hasta que el lector contesta la pregunta de la escena. No sale en `cola-con-turno`, `cada-uno-en-su-sitio` ni `dormir-en-vez-de-girar`, que llevan cuentas y no buscan nada.

## Qué es cada cosa

| Pieza del motor | De qué está hecha | Qué le pasa |
|---|---|---|
| `hilo-1` | Una **tira de papel** con sus líneas impresas. Cada hilo tiene su trama (puntos, rayas, cuadrícula, liso) | Un listón baja por ella. Si el hilo da vueltas, el listón oscila entre el principio y el final de su línea; si duerme, la tira se dobla por la mitad |
| `hilo-1/linea-3` | Una **línea del listado**. Las que comparten condición van bajo un solo `if`, con la sangría de siempre | Al hacerse, lo leído o lo escrito sale a su derecha |
| `hilo-1/bufer` | Un **canalón** al pie de la tira, con las escrituras en tarjetas | Solo en x86. La tarjeta cae de la línea al canalón, y de ahí a la memoria cuando se la empuja. Mientras está en él, su hilo la lee de ahí y los demás no la ven |
| `lugar-turno` | Una **casilla** con un número en grande | El número se cambia pasando una hoja, como en un marcador de cartón. Salen hilos de coser hacia quienes la leen dando vueltas, y dan un tirón cuando cambia |
| `cerrojo-a` | Una **llave de cartón** colgada de su clavo | Quien la coge se la lleva a su tira. El clavo se queda vacío, y quien la espera se queda debajo |
| `dentro` | El **cuarto**: una caja sin tapa con la puerta en el canto | Al entrar, la ficha del hilo pasa por la puerta. Si hay dos, las paredes se abomban y la caja se abre por las esquinas |
| `dormidos` | Una **balda** con las tiras dobladas, por orden de llegada | Un aviso desdobla la primera. Si no hay nadie, el aviso cae al suelo y se queda ahí a la vista |
| `meta-dos-dentro`, `meta-atasco` | Un **fuelle** con un pliegue por cada paso que falta | Se cierra al acercarse, se estira al alejarse y se rasga cuando ya no hay camino |
| `entradas`, `relecturas`, `llamadas` | **Rayas a lápiz** en el margen, de cinco en cinco | Se añade una por cada vez. El cerrojo de `exchange` no lleva las de `relecturas`: quien espera escribe en cada vuelta, y la cuenta dependería de lo que dure la espera |

Lo único con luz es el dato que se lee o se escribe.

## Tres maneras de ponerlo en la página

El motor es uno, pero el dibujo cambia según quién hace qué.

1. **Dos tiras enfrentadas**, si cada hilo tiene su papel: `comprobar-y-entrar`, `despues-de-ti`, `dekker`, `peterson`, `peterson-sin-orden`, `panaderia`, `despertar-perdido` y `uno-espera-al-otro`. La memoria va en medio, donde las dos la alcanzan.
2. **Una sola tira y una ficha por hilo**, si todos hacen lo mismo: `cola-con-turno`, `cada-uno-en-su-sitio` y `dormir-en-vez-de-girar`. Repetir cuatro veces el mismo listado no enseña nada, y así se ve quién va por dónde. A la derecha, la memoria. En MCS cada hilo tiene su propia cartulina con `espera` y `detras`, y un hilo de coser va de cada una a la siguiente: la cola se ve porque está cosida.
3. **Una mesa redonda**, para `filosofos`. Cinco platos y cinco tenedores entre ellos. Coger uno lo acerca a su plato. Cuando los cinco han cogido el de la izquierda, los tenedores han girado todos a la vez y no queda ninguno en el centro. El interbloqueo se ve sin leer nada.

El orden de memoria solo se imprime en `peterson-sin-orden`, que es donde importa. En las demás sale al tocar la línea.

## Lo que se toca

- **Una tira**, o la ficha del hilo: da un paso. Si no puede, el listón hace el intento y vuelve, y la nota dice a qué espera.
- **La primera tarjeta del canalón**: se empuja y cae en la memoria. Las de detrás no se mueven, porque salen por orden.
- **El fuelle**: se tira de él y el piloto da un paso por el camino más corto. Al tocar el otro fuelle, cambia lo que se busca.
- **Un hilo de coser** entre una casilla y quien la lee: se enciende la línea que está dando vueltas.
- **La llave**: dice quién la tiene y quién la espera.

## Cómo sale del papel y en qué orden se descompone

En reposo es un grabado de `peterson` con los dos hilos ante la puerta y uno dentro.

1. **Se levantan las tiras.** «Cada hilo hace sus líneas en orden. Entre dos líneas cabe cualquier cosa que haga el otro».
2. **Bajan las casillas.** «Esto es lo único que comparten. Un hilo no ve al otro: ve estos números».
3. **Se separa el cuarto.** «Aquí solo puede haber uno. El cuarto no lo impide. Lo tienen que impedir las líneas de arriba».
4. **Se descuelga el fuelle.** «Todos los caminos posibles, contados. Los pliegues que quedan son los pasos que faltan».
5. En `peterson-sin-orden`, **sale el canalón** de debajo de cada tira. «Y esto es lo que Peterson no podía saber: la escritura está hecha y todavía no ha llegado».

## Dos historias

Van una al lado de otra a doble página, o una encima de otra en un teléfono, con el mismo número de paso. El fotograma que hay que cuidar es el último de `cada-uno-en-su-sitio`: a la izquierda, las cartulinas de MCS, con un solo hilo de coser entre cada dos; a la derecha, una casilla de la que tiran tres.

## Medidas

La lámina va en una página del libro. En la ancha hay 516 px y 400 de alto; en el teléfono, 288 y 360. Se ha probado con papel plano en una página suelta: las doce escenas que cuentan algo, con sus segundas historias, sacadas del motor y a mitad de recorrido. Ninguna se sale por la derecha. La más alta ocupa 361 px de los 400 en la ancha (`dekker`) y 348 de los 360 en el teléfono (`cada-uno-en-su-sitio`). Ahí no queda sitio para una línea más.

**A 1.440 px (página de 516):**

- Con dos tiras, 252 px cada una y 12 de separación. Con una sola tira para todos, 300 px, y la memoria a su derecha.
- Línea de 20 px con el código a 11 px. La condición de un bucle doble, como la de Peterson, no cabe en un renglón y ocupa dos.
- Casillas de 36 × 32 con el número a 16 px y el nombre debajo, a 10.
- El orden de memoria va en una lengüeta de 14 px detrás del código, y solo se imprime en `peterson-sin-orden`.

**A 320 px (página de 288):**

- Dos tiras de 138 px, con el código a 10 px. A 10,5 ya no cabe `eligiendo[1].store(1);` y el punto y coma se va solo al renglón siguiente.
- La lengüeta del orden y las tarjetas del canalón no se parten: si no caben, bajan enteras.
- En `cada-uno-en-su-sitio`, las cuatro cartulinas van en fila y miden 48 px de ancho. «espera» y «detras» se escriben una sola vez, en el margen. Con los nombres en cada una, la lámina medía 396 px y se cortaba por abajo.
- El valor de un hilo que da vueltas dice también qué está leyendo. En la cabecera de la tira se escribe solo «Dando vueltas», y lo demás sale al tocarla.
- Lo que se toca mide 44 px de alto como poco. Una línea de un renglón mide 16, así que su zona sensible se alarga por arriba y por abajo, y si dos se pisan gana la que le toca al hilo.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido el estado cambia sin trayecto, y el fuelle deja a puntos el tamaño que tenía. En papel se imprimen los `fotogramas` con su narración. Los hilos se distinguen por la trama y por su número; el atasco, porque los dos listones quedan cruzados con una cinta; que haya dos dentro, por las paredes abiertas. Nada depende del color.

## El montaje

Una función del estado del motor. Las tiras y las casillas son `hoja`; el cuarto, las llaves y las fichas, `caja` de cartón; lo cosido, `hilo`. El fuelle es una `hoja` plegada con tantos dobleces como diga la búsqueda, con un tope de doce: con más, los pliegues dejan de contarse de un vistazo, y se escribe el número. La escena con más piezas es `cada-uno-en-su-sitio`, con unos 45 sólidos.

## Lo que hay que probar primero

1. Que se entienda el fuelle sin explicación: que alguien que acaba de llegar busque el toque que quita un pliegue.
2. Que el canalón no parezca parte de la memoria. Si parece la misma cosa, `peterson-sin-orden` no se entiende.
3. Que la mesa redonda se vea girar cuando se cogen los cinco tenedores.
