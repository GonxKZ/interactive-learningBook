# Cómo se dibuja la mesa de los tres colores

El montón es una **tira de papel impresa**, con una casilla por celda y su número al pie. Todo lo demás se apoya en ella, se levanta de ella o la perfora. No hay cajas dentro de cajas: hay un papel y lo que se le hace.

## Qué es cada cosa

| Pieza | De qué está hecha | Qué le pasa |
|---|---|---|
| Objeto | Una **solapa** que se levanta de sus casillas, tan ancha como celdas ocupa. Su nombre va en el lomo | Vive en pie. Al liberarse se dobla, queda a ras y se recorta: en la tira queda un agujero de verdad, y por él se ve la mesa |
| Cabecera | El borde izquierdo de la solapa, con un ojal | Los punteros que llegan se enganchan en el ojal |
| Campo | Una muesca con su nombre (`izq`, `der`) | De ella sale el hilo |
| Puntero | Un **hilo** de la muesca al ojal | Al escribir, el extremo se suelta, viaja y se engancha en el ojal nuevo. Un puntero que cuelga termina en el agujero, sin nada al otro lado |
| Raíz | Un **alfiler** clavado en el margen de arriba, con el nombre de la variable en una banderita. La forma de la cabeza distingue pila, global y registro | De él cuelga el primer hilo |
| Blanco | Papel sin imprimir | |
| Gris | La misma solapa con la trama de puntos del libro | La tinta entra por el ojal, desde el hilo por el que ha llegado el recolector |
| Negro | Tinta llena, con el nombre en hueco | La tinta sube hasta arriba cuando ha mirado su último campo |
| Escondido | Solapa blanca con todos los hilos saliendo de solapas negras | El hilo negro se destensa. Es la única señal: el recolector no lo sabe, y el dibujo tampoco grita |
| Recolector | La única **luz**. Está donde el recolector mira ahora: en un ojal, en una muesca, en una casilla | Recorre el hilo que sigue, y se ve de dónde viene |
| Cola de grises | Una tira estrecha a la izquierda con los nombres en el orden en que se mirarán | El primero sale cuando le toca |
| Barrera | Un muelle en la muesca que se está escribiendo | Al soltar o enganchar un hilo salta y sella de gris el ojal que le toca: el nuevo con la de inserción, el viejo con la de borrado. El color de quien sella es el del programa, porque el trabajo es suyo |
| Tiempo | Un **rollo de papel** al pie, con dos pistas: arriba el programa, abajo el recolector. Cada celda tocada es un trazo | Donde el programa está parado, su pista queda en blanco. Las pausas se miden con el dedo |

## Las cuatro maneras de seguir

- **Barrer.** La luz recorre la tira de izquierda a derecha por los ojales. Lo negro pierde la tinta; lo blanco se dobla y se recorta.
- **Compactar.** Primero cada solapa superviviente enseña en su base el número al que irá. Después se corrigen los hilos, que se quedan tensos hacia casillas todavía vacías. Al final las solapas se deslizan por la ranura de la tira, sin adelantarse.
- **Copiar.** La tira es la doble página del libro. Cada solapa se calca en la página de enfrente y en la de origen queda la esquina doblada con la dirección nueva (el reenvío). Las dos marcas de Cheney son dos cintas, y entre ellas quedan las solapas grises. Al terminar se pasa la página: la de origen se vuelve en blanco de una vez, con todo lo que nadie calcó.
- **Generaciones.** El edén es un bloc de hojas que se arrancan. Los dos espacios de supervivientes son sus dos cartulinas. La generación vieja es un libro cosido, y su tabla de tarjetas son las uñas del canto: una mancha en la uña por cada tarjeta sucia. El recolector pasa el dedo por el canto y abre solo por las manchadas.

## Lo que se toca

- Coger la punta de un hilo y llevarla a otro ojal es `enlazar`. Soltarla fuera es `null`. Coger la de un alfiler es `apuntar`.
- Tirar del bloc para sacar una solapa nueva es `crear`: se elige el ancho arrastrando.
- Tocar el alfiler del recolector es dar su siguiente paso. Mantenerlo pulsado es `completar`.
- El muelle se quita y se pone con la mano entre recolección y recolección. Con el recolector a medias está sujeto, y al intentarlo se cuenta por qué.
- En `esconder-un-objeto`, el hilo que el lector está moviendo es suyo: si lo suelta sobre una solapa negra se queda enganchado sin que salte nada.

## Tinta y papel

En reposo es un grabado: la tira vista desde arriba y un poco de frente, con las solapas levantadas unos 25°, los hilos en línea fina y las tres tintas ya distintas en blanco y negro (papel, trama, lleno). Es el fotograma 0 de la escena. Al tocarlo, las solapas terminan de levantarse, los hilos ganan sección y sombra, y se enciende la luz del recolector.

La vista es un montaje: una función del estado que da la tira, las solapas (`objeto-a`), los hilos (`objeto-a/izq`), los alfileres (`raiz-x`) y las cintas (`recolector/escaneo`). Los identificadores son los de las piezas del motor, así que una solapa que cambia de página viaja, porque sigue siendo la misma.

## Medidas

La lámina va en una página del libro, no en una columna. En la página grande, el dibujo dispone de unos **516 × 400 px**; la tira del tiempo y la leyenda se reparten el resto. En un teléfono, de unos **310 × 360 px**, y la leyenda pasa a la página siguiente. El alto no cambia de un paso a otro.

**Página grande (516 × 400), con hasta 40 celdas en un renglón:**

- Franja de alfileres: 44 px. Franja de hilos: 96 px. Tira: 516 px de ancho y 72 de alto. Con 32 celdas, cada casilla mide 16 px; con 36, 14.
- Solapa de 3 celdas: 48 × 56 px en pie, con el nombre en 16 px. Los campos son dos muescas en el borde de arriba, sin rótulo: `izq` y `der` se leen al señalar la solapa, porque a 16 px no caben.
- Debajo, la cola de grises en una línea de 28 px, con los nombres en el orden en que se mirarán.
- Rollo del tiempo: 72 px, dos pistas de 24. Los números de celda van cada 4 casillas en cifras de 11 px.
- Quedan 80 px de aire, que se los queda la franja de hilos cuando hay más de seis.

**Página grande, con más de 40 celdas:** dos renglones de tira. Con 48, 24 casillas de 21 px; con 64, 32 de 16; con 72, 36 de 14. Cada renglón mide 60 px y lleva encima su propia franja de hilos, de 48. Al copiar, los dos renglones son las dos mitades: el calco baja de una a otra. Los hilos entre renglones van por el margen izquierdo, uno por canal de 6 px.

**Teléfono (310 × 360):**

- Casillas de 19 px, 16 por renglón: 32 celdas son dos renglones de 64 px y 64 celdas son cuatro de 52. Una solapa que no cabe en su renglón se parte por la línea de casillas y lleva el mismo nombre en los dos trozos, unidos por una línea de puntos.
- Alfileres en 36 px. Rollo en 40, que se desliza con el dedo dentro de su marco. La página nunca se mueve de lado.
- La cola de grises no se dibuja aparte: cada solapa gris lleva en el lomo el número de su turno.
- El primer toque en una solapa la elige y despliega `izq` y `der` a 44 px de alto por encima de la tira.
- A partir de seis hilos a la vez, los que no tocan al objeto elegido se quedan en trazo fino.

**Lo que se va a la otra página.** El programa no cabe al lado de la tira y no hace falta: la instrucción que toca ya la dice la leyenda. El listado entero se imprime en la página de enfrente, como cualquier listado del libro, con la línea siguiente señalada en el margen. En un teléfono va en la página anterior. Las escenas que comparan dos historias (`barrera-satb`, `insercion-o-borrado`, `barrido-y-huecos`, `copiar-o-barrer`, `el-orden-de-las-copias`, `los-jovenes-mueren-pronto` y `generaciones-y-cartas`) piden doble página: una historia en cada una, a la misma altura. En un teléfono van una detrás de otra y se comparan pasando la hoja.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido, cada paso cambia el estado sin trayecto y un trazo discontinuo une el sitio de antes con el de ahora. En papel se imprimen los `fotogramas` de cada escena uno debajo de otro, con su narración, y en las comparaciones una historia en cada página. Los tres colores se distinguen por la trama, y un objeto escondido lleva la palabra al pie de su solapa.

## Lo que hay que probar primero

1. Que el gris y el negro se distingan con casillas de 16 px y a un metro de la pantalla.
2. Que diez hilos cruzados se sigan con la vista. Si no, se destaca el camino desde las raíces hasta el objeto señalado y los demás bajan a trazo fino.
3. Que pasar la página, al copiar, se entienda sin leer: es el momento más bonito de la mesa.
