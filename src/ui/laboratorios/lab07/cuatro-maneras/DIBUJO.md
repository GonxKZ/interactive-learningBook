# Cómo se dibuja la mesa de las cuatro maneras

Es una **página con el mismo recorte pegado varias veces**: el programa va impreso en la página de enfrente y cada lenguaje tiene su tira con los mismos objetos. Al avanzar una línea, todas las tiras se mueven a la vez y se ve cuál hace qué. El lector compara de un vistazo, sin cambiar de página.

## Qué es cada cosa

| Pieza | De qué está hecha | Qué le pasa |
|---|---|---|
| Programa | Tipografía de la página, como cualquier listado del libro. La línea que toca lleva un señalador de papel en el margen | El señalador baja una línea. Una línea que escribe el lector se mete como una tira pegada entre dos renglones |
| Lenguaje | Una tira horizontal con su nombre en la pestaña izquierda | Si el programa no compila, la tira de Rust no llega a despegarse: se queda impresa, con el código del error estampado encima |
| Bloque `{ }` | Un **pliegue** de la tira. Lo que se declara dentro cuelga de él | Al cerrar la llave, el pliegue se cierra de verdad y sus variables se van dentro. Quien tenía dueño ahí se va con él |
| Variable | Una **pinza** en el borde de arriba, con su nombre | Desaparece al cerrarse su pliegue. En Rust, una variable movida se queda abierta y vacía, y su nombre sale tachado |
| Objeto | Una **ficha de cartón** con su nombre, con una muesca por campo | Mientras alguien la sujeta, está colgada. Cuando se destruye, el nombre se rasga. Cuando se devuelve su memoria, cae y deja su hueco en la tira |
| Puntero que manda | Un **cordón** con nudo: `unique_ptr`, `shared_ptr`, `Box`, `Rc` y toda referencia de Java o de Python | Al mover, el nudo pasa de una pinza a otra sin que la ficha baje |
| Puntero que no manda | Un hilo suelto, sin nudo, que solo toca la ficha: `weak_ptr`, `Weak`, `T *`, `&T` y cualquier puntero de C | La ficha puede caer y el hilo se queda señalando el hueco |
| Contador | Un disco con números que gira dentro de una ventanita de la ficha. En C++ y en Rust hay dos discos: fuertes y débiles | Gira un número cada vez. Con el cero, el cordón se suelta |
| Bloque de control | Con `make_shared`, media ficha pegada a la otra media. Con `new`, un papelito aparte | Se ve por qué `make_shared` retiene la memoria: no se puede devolver media ficha |
| Archivo | Una pestaña de archivador en la esquina de la ficha, abierta o cerrada | En C, `free` tira la ficha y la pestaña se queda abierta en la tira |
| Recolector | La **luz** de la página. Sale de las pinzas y recorre los cordones | Ilumina lo que alcanza. Lo que se queda a oscuras cae de una vez |
| Fuga | Una ficha en la tira sin ningún cordón que llegue desde una pinza | No cae. La sombra es la única señal; el dibujo no la rodea ni la pinta de rojo |

En C la ficha está apoyada, no colgada: nada la sujeta y nada la tira. Eso explica C mejor que un párrafo.

## Los cuatro conjuntos

Debajo de cada tira hay **cuatro renglones de puntos**, uno por conjunto, con una columna por objeto: lo que se va a usar, lo que se alcanza, lo que alguien sujeta y lo que ocupa memoria. Un punto lleno dice que el objeto está en el conjunto. Una columna con el último lleno y el primero vacío es memoria que ya no sirve, y se reconoce al pasar la vista: es el dibujo de la escena `cache-que-nunca-olvida`, y el del ciclo.

Al señalar un punto se destaca la ficha, y al señalar el nombre de un renglón se destacan todas las suyas.

## Lo que se toca

- Llevar el nudo de un cordón de una pinza a otra es mover. Tirar del cordón desde el nudo saca otro igual: es compartir. Pellizcar el hilo sin nudo es observar o tomar prestado.
- Abrir una pinza es soltar. Doblar la tira por el pliegue es cerrar el bloque.
- Tocar la ficha la despieza: cabecera, contadores, campos y archivo, cada uno con su explicación.
- Tocar la luz, en Java, hace pasar al recolector. Solo está ahí si la escena lo permite.
- Todo lo que se hace se escribe en el programa, en los cinco lenguajes a la vez. Quien no quiera arrastrar puede escribir la línea.

## Tinta y papel

En reposo es la lámina impresa: las tiras vistas de frente, las fichas en línea y trama, los cordones con el nudo como un punto negro y los hilos sueltos de puntos. Al tocarla, las tiras se despegan en abanico, las fichas cogen grosor y cuelgan de verdad.

El montaje es una función del estado y usa los identificadores del motor: `cpp/objeto-a`, `cpp/variable-p`, `cpp/objeto-a/cuentas`. El mismo objeto en dos lenguajes son dos piezas, y al señalar una se marca también la otra con la misma línea vertical, porque están en la misma columna.

## Medidas

La lámina va en una página del libro. En la página grande, el dibujo dispone de unos **516 × 400 px**, y en un teléfono de unos **310 × 360**. El alto no cambia de un paso a otro: las tiras tienen su sitio reservado desde el principio, y un objeto que cae deja el hueco.

**Página grande (516 × 400):**

- Una tira por lenguaje, de 516 px de ancho: 76 px de alto con cinco, 96 con cuatro, 128 con tres. Con uno o dos, 180.
- Pestaña con el nombre a la izquierda: 56 px. A la derecha, 84 px para los cuatro conjuntos: cuatro renglones de puntos, con un punto de 8 px por objeto. Quedan 376 px para las fichas.
- Ficha de 60 × 36 px, con el nombre en 15 px y el disco del contador en la esquina. Caben cinco en fila; con más, las que no toca la línea actual se solapan como un mazo, que se abre al tocarlo.
- Pinzas en el borde de arriba, en una franja de 20 px. Cordones de 2 px con nudo de 6; hilos sueltos de 1 px.
- El nombre de los cuatro renglones de puntos se imprime una vez, encima de la primera tira.

**Teléfono (310 × 360):**

- Tiras de 310 px de ancho: 68 px de alto con cinco lenguajes, 86 con cuatro. La pestaña se gira y ocupa 20 px.
- Ficha de 48 × 32 px: el nombre y el disco. Los campos salen al tocarla, a 44 px de alto, por encima de las demás tiras.
- De los cuatro renglones de puntos quedan dos, el primero y el último, que dicen si sobra memoria. Los otros dos salen al tocar la tira.
- Ningún cordón cruza de una tira a otra, así que no hace falta más ancho.

**Lo que se va a la otra página.** El listado no cabe al lado de las tiras. Se imprime en la página de enfrente, en el lenguaje de la tira señalada o en el primero, con la línea que toca marcada en el margen. En un teléfono va en la página anterior, y la leyenda repite la línea que se está ejecutando. Las escenas que comparan dos historias (`el-ultimo-apaga-la-luz`, `raii-y-shared-ptr-ciclo`, `rc-ciclo-y-weak` y `cache-que-nunca-olvida`) usan uno o dos lenguajes, así que las dos historias caben una encima de otra, a 200 px cada una.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido, cada línea cambia las tiras de golpe y una marca en la pestaña dice cuáles han cambiado. En papel salen los fotogramas de cada escena con su narración, y el programa entero al lado. El nudo y el hilo suelto se distinguen por la forma, no por el color.

## Lo que hay que probar primero

1. Que se vea a la primera quién cuelga y quién está apoyado. Es la idea de la mesa.
2. Que cinco tiras a la vez no cansen. Si cansan, se pliegan las que hacen lo mismo que otra, con las dos pestañas juntas: el motor ya agrupa lo que ocurre igual.
3. Que mover y compartir se distingan con el dedo en un teléfono, con fichas de 48 px.
