# Cómo se verá la mesa SIMT

Es una lámina desplegable del libro, a doble página, y sigue la dirección visual: en reposo, un grabado; al tocar una pieza, se levanta de la hoja. Aquí queda fijado qué se ve, cuánto mide y qué se toca. El dibujo se escribirá como un montaje del motor (`estado → sólidos`), con los identificadores de `simt/motor.ts`.

## Qué vería alguien que mirase ahí dentro

Un telar. A la izquierda, el kernel, impreso como cualquier listado. De la línea que toca sale una sola orden, y baja a la vez por 32 hilos de urdimbre. Los carriles que la siguen tiran de su hilo; los que no, lo dejan flojo. Cada instrucción añade una pasada a la tela, y la tela que queda es la historia entera del kernel: donde todos trabajan es tupida, y donde se separan se le ven los huecos.

Esa tela es la imagen de la mesa. Con `cuadrados` sale lisa. Con `pares`, un ajedrezado con dos bandas. Con `vueltas`, una tela que se deshilacha hasta quedar en un solo hilo, el del carril 5. Se entiende qué es divergir antes de leer la palabra.

De izquierda a derecha:

1. **El kernel.** El listado, con su letra y sus números de línea. La línea que se lanza se levanta un poco. Al margen de cada una, una raya: tan larga como veces se ha lanzado, y rellena en la parte que han aprovechado los carriles.
2. **La máscara.** 32 casillas encima de la urdimbre. Es lo que devuelve `__activemask()`, y se puede leer en hexadecimal.
3. **La urdimbre.** 32 hilos, uno por carril, con el valor de sus variables escrito abajo.
4. **La tela.** Una pasada por instrucción lanzada, de abajo arriba. Al tocar una pasada, el kernel vuelve a ese momento.

Con varios warps hay varios telares pequeños, uno al lado de otro, y un solo peine que va de uno a otro: el SM, que en cada ciclo solo puede dar una pasada. Cuando un warp espera a la memoria, su telar se queda quieto y el peine pasa al siguiente. Si todos esperan, el peine da una pasada en blanco, y esa pasada también queda en la tela.

## De qué está hecho

- El kernel, la máscara y la tela son de papel e hilo: nada de eso tiene cuerpo en el chip. El rótulo lo dice una vez.
- El SM, cuando se abre `de-la-rejilla-al-hilo`, sí es silicio, con sus dos sitios para bloques. Los bloques son sobres de papel que entran en él, y cada sobre se abre en warps.
- Los datos, en el color de acento, solo mientras un carril los usa.

## Medidas

**A 1440 px** (doble página, 1200 px útiles):

| Zona | Ancho | Detalle |
|---|---|---|
| Kernel | 440 px | hasta 22 líneas de 22 px, letra de código a 15 px |
| Margen de cuentas | 80 px | raya de 6 px de alto |
| Máscara y urdimbre | 640 px | 32 columnas de 20 px; casilla de 16 × 16 px; variables a 12 px |
| Tela | 640 px, 330 px de alto | pasadas de 6 px; con más de 55 se comprimen hasta 2 px, y al acercarse recuperan su alto |

Con dos warps, cada telar mide 312 px, con columnas de 9 px y las variables solo del carril señalado. Con cuatro o más se dibujan las telas y las máscaras, y el telar entero del que lanza.

**A 320 px** (288 px útiles): el kernel en una página y el telar en la siguiente, con la línea en curso repetida arriba. 32 columnas de 9 px, pasadas de 4 px. Se toca por columnas de cuatro carriles, de 36 px, y con el dedo puesto se elige el carril exacto arrastrando. El listado no se desplaza a los lados: las líneas largas se parten con sangría.

## Qué se toca

- **Una línea del kernel**: se escribe encima. Es el propio listado, no una caja aparte. Si algo no se entiende, el motivo aparece al margen, a la altura de su línea, y la tela no cambia hasta que el kernel vuelve a estar bien (`ejecutar`).
- **El peine**: da una pasada (`lanzar`). Si se lleva a otro warp que está listo, lanza ese. Mantenerlo apretado sigue hasta el final (`terminar`).
- **Un carril**: se levanta su hilo y se ve su camino entero por el listado, línea a línea, separado del de los demás.
- **Una condición**: enseña con dos cintas quién va por cada lado y con un nudo dónde se juntan. El nudo se puede seguir hasta su línea.
- **La tira de los datos**, encima de la urdimbre: se ordena arrastrándola. Es la escena `juntar-a-los-iguales` hecha con la mano.
- **La lengüeta «hasta Pascal | desde Volta»**: cambia la planificación. Con la pila, los grupos que esperan quedan debajo, en un montón de hojas, y solo se puede coger la de arriba.

Con teclado: arriba y abajo recorren las líneas; izquierda y derecha, los carriles; `Intro` da una pasada. La lista paralela para el lector de pantalla lee lo que cuenta `narrar`, y el `valor` de cada carril: «Carril 1 del warp 0. Espera su turno, en la línea 9».

## Movimiento

- Una orden sale de la línea y baja por los hilos a la vez. Los carriles apagados aflojan el suyo antes, no después: la máscara decide y la orden obedece.
- Al separarse, la urdimbre se abre en dos planos. El que lanza queda delante. Al juntarse, los dos planos se cierran en la misma pasada.
- En `esperarse-unos-a-otros`, la tela del carril 0 crece con pasadas iguales, y las 31 de detrás no se mueven. A la segunda pasada idéntica la lámina se para, y dice por qué no va a cambiar nada.
- Con movimiento reducido, las mismas etapas sin trayecto.

## Lo medido

Al pie, dos telas del mismo kernel, una encima de otra: la que calcula la mesa y la que se leyó en la RTX 4070 Laptop con `__activemask()`. En los 311 kernels sin salidas a medias ni atómicos dentro de un bucle son iguales. La lámina enseña también dos parejas que no lo son. En la de `buscar`, los que encuentran algo se esperan en la tarjeta y salen juntos: pasa en 42 de 147, y lo decide el compilador. En la de un bucle con un `atomicAdd` dentro, la tela de la tarjeta sale del bucle deshecha en grupos y la de la mesa, entera: pasa en 63 de 71.

## Sin color

Carril activo, apagado, esperando en un nudo, en la barrera y acabado se distinguen por la forma: hilo tenso con relleno, hilo flojo, nudo, tope recto y cabo cortado. Un carril sin hilo es una columna vacía.

## Piezas

Con 126 hilos en tres bloques, que es el caso más cargado con dos vectores, hay unas 480 piezas (192 carriles y 252 elementos). Se dibujan una a una. La tela no son piezas: es la historia de los pasos, y va en un solo lienzo.

## Casos que tiene que pasar

Cada uno será una prueba de la geometría (`geometria.ts`), y los marcados con ▣, también una captura.

| Estado | Qué tiene que verse |
|---|---|
| `cuadrados`, acabado ▣ | tres pasadas de lado a lado, sin un hueco |
| `pares` con 32 hilos, acabado ▣ | diez pasadas; en seis solo hay hilo en la mitad de los carriles, alternos |
| `pares` y `mitades` con 64 hilos, a la vez | dos telares por historia; en la segunda, ninguna pasada con huecos |
| `vueltas` con los datos de `uno-largo` ▣ | la tela se queda en un solo hilo, el del carril 5, y en la última pasada vuelven los otros 31 |
| Un `if` dentro de otro | dos nudos, uno dentro del otro, y se deshace antes el de dentro |
| `sumar`, en la barrera | los carriles que han llegado hacen tope a la misma altura |
| una barrera a la que solo llega parte del warp | los que llegan hacen tope, los demás se quedan donde estaban y el motivo escrito. La lámina no sigue |
| Un bloque de 40 hilos ▣ | un telar entero y otro con 8 hilos y 24 columnas vacías |
| `cadena`, todos los warps esperando | el peine deja pasadas en blanco, tantas como ciclos sin lanzar |
| `relevo` con la pila ▣ | la lámina parada en el carril 0, los otros 31 en la hoja de debajo y el motivo escrito |
| `relevo` por hilo | los dos grupos se turnan y el kernel acaba |
| Un kernel sin sentencias | el listado y la urdimbre, sin tela |
| Un kernel mal escrito | el motivo junto a su línea, y la tela de antes intacta |
| Un índice fuera del vector | la lámina se para, y se dice qué hilo ha sido |
| Más de 55 pasadas | la tela cabe en sus 330 px, y al acercarse cada pasada recupera su alto |
| Todo lo anterior a 320 px | nada se sale de los 288 px, y cada carril se puede elegir |

## En papel

Los `fotogramas` de cada escena y, debajo, la tela entera. En papel es donde mejor se ve.
