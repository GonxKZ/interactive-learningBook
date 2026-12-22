# Cómo se dibuja la mesa `texto`

Es una caja de imprenta. Arriba está el texto, con una letra de plomo por cada punto de código. Abajo, los bytes, que son sobres pequeños de papel. Escribir es cortar en trozos el número de una letra y meter cada trozo en un sobre. Leer es abrir los sobres por orden y volver a juntarlos. Lo único con luz son los bits encendidos.

Es un montaje (`.equipo/interfaces/motor.md`): una función del estado del motor, sin cifras propias.

## Tinta

En la página de la izquierda hay una fila de letras de plomo, con su dibujo en la cara y su número en el costado. Un acento que se pega a la letra anterior es una pieza más estrecha, y encima de las dos hay una llave que dice que juntas son una letra. Debajo está el programa, impreso como un listado de Python.

En la de la derecha están los sobres. Cada uno tiene una solapa y un cuerpo. En la solapa va la marca, los primeros bits hasta el primer 0, y en el cuerpo, la carga. La solapa del que abre una letra es alta y tiene tantas muescas como bytes va a ocupar. La del que la sigue es baja. Se ve sin leer nada dónde empieza cada letra.

## Se levanta

Se toca una letra, un sobre o el lector, y el dibujo se despega de la hoja. Los sobres quedan de pie, con sus solapas a dos alturas, y proyectan su sombra como una fila de almenas.

## Se descompone

| Turno | Qué sale | Pieza | Qué se dice al aparecer |
|---|---|---|---|
| 1 | La letra de plomo, que se gira y enseña su número | `texto/punto-1` | Unicode da un número a cada signo. Eso es un punto de código. |
| 2 | El número en binario, una tira de papel | la misma pieza, sus cifras | Cuántos bits ocupa, que decide cuántos sobres hacen falta. |
| 3 | La plantilla con sus huecos | `texto/punto-1` y sus bytes | `110xxxxx 10xxxxxx`: lo que ya está escrito y lo que falta por poner. |
| 4 | La tira, cortada, que cae en los huecos | `bytes/byte-0/carga` y `bytes/byte-1/carga` | El primer trozo es más corto. Los demás llevan seis bits. |
| 5 | Las solapas, solas | `bytes/byte-0/marca` | Con ellas basta para saber dónde empieza cada letra, sin leer ninguna. |
| 6 | El lector y su bandeja | `lector`, `lector/lleva` y `lector/espera` | Todo lo que recuerda entre un byte y el siguiente. |
| 7 | Cuatro reglas con el mismo texto encima | `medidas` | Cuatro respuestas a cuánto mide. |

El turno 5 es el que hay que recordar. Se quitan los cuerpos y quedan solo las solapas, altas y bajas. Tapando el principio con la mano se sigue viendo por dónde se puede empezar a leer.

## Funciona

- **Escribir en UTF-8.** La tira con los bits de la letra se corta por donde manda la plantilla, de derecha a izquierda, de seis en seis. Los trozos caen en los sobres y se cierran las solapas. Una letra de ASCII cabe entera en un sobre, y no se corta nada.
- **Escribir en UTF-16.** Los sobres vienen de dos en dos, unidos por una faja, y no tienen solapa. El menos importante va delante. A un emoji se le resta 65 536 y lo que queda se parte en dos mitades de diez bits.
- **Escribir en Latin-1.** Un sobre por letra, con el mismo número. Si la letra no está entre las 256, el sobre no cierra y el programa se para. Los sobres que llevaba hechos caen fuera de la hoja y vuelven los que había en `b` antes de esa línea, o ninguno si es la primera. En Python pasa eso: si `encode` falla, `b` no cambia.
- **Leer.** El lector es una bandeja con ranuras. Llega un sobre y se mira la solapa. Si abre una letra, en la bandeja aparecen las ranuras de los que faltan. Cada sobre que llega vacía su carga en una. Con la última llena, la bandeja se levanta y cae la letra de plomo.
- **Un byte que no puede ir ahí.** La bandeja se vacía, en el texto se pone una letra de plomo con la cara rayada, el U+FFFD, y el sobre que ha llegado se vuelve a mirar como si empezara otra letra. Si el programa tenía que pararse, el sobre se queda a medio abrir y el listado se apaga desde esa línea.
- **Sin mirar.** La bandeja cuenta las muescas del primer sobre y vuelca los siguientes sin mirarles la solapa. El sobre `c0 ae` cae y sale un punto. Al lado, el que comprueba deja los dos sin abrir.
- **Cortar.** Se rasga la tira de sobres por donde dice la línea. Los de la izquierda se van.
- **Normalizar.** Las dos piezas de una «é» separada se funden en una, o al revés.
- En «Empezar por la mitad», las solapas de UTF-8 siguen diciendo dónde empieza cada letra. En UTF-16 las fajas se vuelven a poner de dos en dos desde el primer sobre que queda, y se ve que todas abrazan a dos que no eran pareja.
- En «Leído mal y guardado otra vez», cada vuelta deja debajo la tira de sobres anterior. Al final hay tres tiras, de 5, 7 y 11, y unos hilos dicen de qué byte sale cada uno.

## Qué sale del motor

| En el dibujo | De dónde sale |
|---|---|
| Las letras de plomo y la llave que las junta | `texto` y `letrasDe(texto)` |
| Solapa y cuerpo de cada sobre | `partir(byte)`: `marca` y `carga` |
| De qué letra es cada sobre, al escribir | `cortes` |
| Los sobres a los que se vuelve si la línea falla | `previo` |
| La bandeja, sus ranuras y lo que lleva | `lector`: `faltan`, `llevo`, `minimo`, `maximo` y `desde` |
| Las letras que ya han salido y los trozos perdidos | `leidos`, con su `motivo` |
| Las cuatro reglas | `medir(texto)` |

## Medidas

Una letra de plomo mide 12 × 16 × 10 unidades y un sobre, 9 × 12 × 0,6, con la solapa de 7 si abre letra y de 3 si la sigue.

A 1440 px caben 16 sobres por fila, de 60 × 80 px, y la solapa se lee sin ampliar, con cifras de 13 px. Las letras de plomo son de 72 × 96 px. Con más de 16 bytes hay otra fila, y nunca se parte una letra entre dos filas si cabe entera en la siguiente.

A 320 px hay una sola página. Los sobres van de cuatro en cuatro, de 68 × 76 px, que es el largo de la letra más larga. La bandeja del lector ocupa todo el ancho, 288 px, con cuatro ranuras. Las cuatro reglas van una debajo de otra, con el número a la derecha.

Al comparar, a 1440 px hay una tira de sobres en cada página, y arriba, el mismo texto. A 320 px van una debajo de otra, y al tocar un sobre se ilumina también el que le corresponde en la otra tira.

La letra tiene que verse con la fuente de quien lee, porque un emoji no está en la del libro. Si el sistema no la tiene, en la cara de la pieza va su número.

## Tocar

- El texto se reescribe a lápiz, encima de las letras de plomo. Los bytes también, en hexadecimal.
- Pulsar un bit de un sobre le da la vuelta. El lector vuelve a empezar, y se ve hasta dónde llega el destrozo.
- El nombre de la codificación asoma por una ventanilla troquelada en la línea del listado. Lo que se hace con los fallos, por otra.
- En la línea que corta se arrastra la marca del rasgado de un sobre a otro.
- Empujar un sobre hacia la bandeja lo lee. Tocar una línea la ejecuta entera.
- Con el teclado, las flechas recorren las piezas y el espacio hace lo mismo que el dedo. Todas las zonas que responden miden 44 px o más.

## Por qué ha pasado, y qué habría pasado

| Se toca | Contesta | Se puede cambiar |
|---|---|---|
| Una letra leída | De qué sobres ha salido | La codificación con la que se lee |
| Una letra rayada | Qué byte la ha estropeado y qué se esperaba en su sitio | Los bits de ese byte |
| Un sobre | Si abre letra o la sigue, y cómo se sabe | Sus bits |
| Una de las cuatro reglas | Qué lenguaje contesta eso cuando se le pregunta el largo | El texto |

## Los casos, y la prueba que cubre cada uno

Las pruebas están en `src/domain/laboratorios/lab01/texto/`. La mesa está comparada además con CPython, con el lector de los navegadores y con uno en C en `pruebas/lab01/texto/`.

| Caso | Prueba |
|---|---|
| El primero y el último punto de cada largo | `codigos.prueba.ts`, «el primero y el último de cada largo» |
| Los ocho motivos por los que un trozo no se lee | `codigos.prueba.ts`, «dice por qué no puede leer un trozo…»; `_pruebas/casos.txt` con sus palabras |
| Se acaban los bytes con una letra a medias | `motor.prueba.ts`, «se para también si la letra se corta al final…» |
| Medio par de UTF-16, al principio, en medio y al final | `codigos.prueba.ts`, «junta los pares y da por perdido el que va suelto» |
| Una letra que esa codificación no puede escribir | `motor.prueba.ts`, «si escribir falla, `b` se queda como estaba antes de esa línea» |
| Un texto vacío, y uno de 32 puntos | `_pruebas/casos.txt` |
| Empezar a leer por cualquier byte | `motor.propiedades.ts`, «en UTF-8, se empiece donde se empiece…» |
| Lo guardado dos veces se arregla deshaciendo el camino | `escenarios.prueba.ts` |
| Cada pregunta contesta lo que ha pasado, y ninguna otra cosa | `escenarios.prueba.ts` |

## Lo que hay que vigilar

- La altura de la solapa dice si un byte abre letra. En UTF-16 y en Latin-1 no hay solapas, y no se pueden dibujar a medias para que hagan juego.
- La letra rayada se distingue sin color de una letra de verdad, y también del signo U+FFFD escrito a propósito por el lector, que lleva su número en el costado.
- Ningún punto que no se ve, como el espacio, deja la pieza en blanco: la cara lleva su nombre. En una frase va con su número, «[U+0083]».
- Con movimiento reducido no hay trayectos: se ve cada letra ya repartida.
- Impresa, la lámina enseña una letra de cada largo con sus sobres abiertos, y al lado la bandeja con una letra a medias.
