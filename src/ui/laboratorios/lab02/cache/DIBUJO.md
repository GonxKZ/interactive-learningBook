# Cómo se ve `lab02/cache`

Sigue la dirección «un libro animado»: un grabado en la página que se levanta, se descompone y funciona. La vista es un montaje, `montaje(estado) → sólidos`, con los tipos de `src/domain/montaje/montaje.ts`. Todo lo que se dibuja sale de `examinar`, y nada más.

## La imagen que se queda

**Una dirección es una tira perforada, y la caché es una cerradura.** La tira se corta en tres por sus bits. El trozo de en medio tiene unos agujeros que solo encajan en los dientes de un estante. El trozo de la izquierda se desliza sobre las etiquetas de ese estante, y la luz pasa por los agujeros únicamente si la etiqueta es la misma. El de la derecha dice qué casilla de la línea se ilumina. No hay ninguna cuenta que creerse: se ve encajar.

La segunda imagen es la de las copias. Una línea de la memoria es una tira de papel con sus números. Cuando la caché la pide, de esa tira se levanta otra igual y viaja. La original se queda. Desde ese momento hay dos, y al escribir en una se ve que ya no dicen lo mismo.

## De qué está hecho

| Qué | Pieza | Sólido y material |
|---|---|---|
| La caché | `nivel-1`, `nivel-2` | Una losa de `silicio` con canales. El papel se apoya en ella: la organización es una idea, el sitio donde vive no |
| Un estante | `nivel-1/conjunto-N` | Un canal de la losa. A su izquierda, una llave de `cobre` con tantos dientes como bits eligen el conjunto: diente alto es 1, diente bajo es 0 |
| Un hueco | `nivel-1/conjunto-N/via-M` | El fondo del canal, hundido. Vacío se ve el silicio |
| Una copia de una línea | `nivel-1/copia-N` | Una `hoja` de `papel` larga y baja. A la izquierda, una pestaña con la etiqueta perforada; detrás, una casilla por dato |
| Un dato | `…/dato-N` | Un troquel en la tira con su número impreso. Lleva `luz` solo el que se está leyendo o escribiendo |
| Línea sucia | «sucia» en el valor de la vía | La esquina derecha de la hoja doblada hacia arriba, y el número nuevo en tinta de acento |
| La próxima en salir | «la próxima en salir» en el valor de la vía | La tira asoma dos unidades fuera de su canal, hacia quien mira |
| La memoria | `memoria`, `memoria/linea-N` | Un archivador de `carton` al fondo, con sus tiras de pie. Una línea copiada en alguna caché tiene la suya inclinada hacia delante |
| La dirección | `direccion` y sus tres partes | Una tira de `papel` con un agujero por cada 1. Los tres trozos son tres hojas desde el principio, juntas hasta que se cortan |
| El núcleo | `nucleo` | Una pastilla de `resina` con una ventanilla donde se lee el registro |
| Lo que va de camino | las partes de `camino` | La misma hoja, en el aire. Al llegar conserva el `id`, y por eso el motor la mueve sin cortes |
| La caché sin conjuntos | `gemela` | Un solo carril de `papel`, sin silicio, que no se levanta más que un dedo: no existe en ninguna máquina, sirve para comparar |
| El programa | `programa/linea-N` | El código del propio texto de la página. La línea que se ejecuta se subraya, y de ella sale la dirección |

La única luz es la del dato. En cada instante hay como mucho un dato encendido por programa, así que seguirlo es seguir lo que pasa.

## Medidas del montaje

La unidad es lo que ocupa un byte a lo ancho. Una línea de 64 bytes mide 64 × 1,2 × 7. La pestaña de la etiqueta añade 14 por la izquierda.

- Vía `v` del conjunto `c`: `en: [v × 84, 0, c × 10]`. Todas las vías de un conjunto están en el mismo estante, una al lado de otra.
- Segundo nivel: la misma losa 26 unidades más atrás y 6 más abajo. La memoria, 60 más atrás y a la altura del suelo.
- Dirección: a 22 de altura, delante de la losa, con un bit cada 5 unidades.
- Pose del grabado: `grados: 24, altura: 46`. La luz de la página viene de arriba a la izquierda, y con grados negativos las caras de delante quedan a oscuras. Mira al centro de la losa, y la distancia sale del ancho que ocupa.
- Una caché de más de 16 conjuntos se pinta con `copias` (una sola losa con todos sus huecos) y encima van solo los conjuntos que existen como pieza.

## Los cuatro momentos

1. **Tinta.** La losa con sus estantes, dos o tres tiras puestas, el archivador detrás y la dirección entera delante. Es el fotograma 0 o el 1 de la escena, y se entiende impreso: se leen los números de las tiras.
2. **Se levanta.** La losa sube primero y las tiras quedan apoyadas en ella. El programa sigue siendo el texto de la página.
3. **Se descompone.** Los estantes se separan hacia arriba, de atrás adelante. De cada vía salen sus tres cosas en este orden: la pestaña de la etiqueta, la esquina de sucia y la tira de datos. El texto de cada una es su `explicacion`.
4. **Funciona.** Un paso del motor, un movimiento. La tabla siguiente dice cuál.

## Qué se mueve con cada suceso

`suceso.movimientos` trae lo ocurrido en orden, y `suceso.piezas`, lo que ha cambiado. Los tiempos son para el ritmo `movimiento`, a velocidad normal.

| Suceso | Qué se ve | Tiempo |
|---|---|---|
| petición | De la línea de código sale la dirección. Dos cortes la separan en tres | 0,7 s |
| `consulta` | El trozo del conjunto baja junto a las llaves y encaja en la de un estante, que avanza. El de la etiqueta pasa por encima de sus vías. En la que coincide, la luz cruza los agujeros. Si ninguna coincide, el trozo se queda al final del estante, a oscuras | 0,9 s |
| `eleccion` | La vía elegida se hunde un poco. Si está ocupada, su tira asoma | 0,3 s |
| `expulsion` | Limpia: la tira se levanta, se da la vuelta y se encoge hasta desaparecer. Sucia: queda en el aire, con la esquina doblada, y espera | 0,5 s |
| `envio` | Lo que baja llega a la tira de la memoria, y los números que cambian giran como en un marcador | 0,6 s |
| `relleno` | De la tira de la memoria se despega una copia, que vuela y se tiende en su hueco. Con ella vienen los ocho números, y solo uno va encendido | 0,8 s |
| `escritura` | El número de la casilla gira y la esquina se dobla. En la memoria no se mueve nada | 0,5 s |
| `fin` | La casilla que dice el desplazamiento suelta su dato, que sube al núcleo. La ventanilla suma | 0,6 s |

Con ritmo `acceso` todo cabe en 0,6 s: solo se ven la tira que entra, la que sale y el dato. Con ritmo `vuelta`, en 0,5 s, entran juntas todas las tiras de la vuelta.

## Cada escena

| Escena | Lo que hay que ver sin leer nada |
|---|---|
| `partir-una-direccion` | La llave que encaja. Se mira de cerca, con la losa a media página |
| `por-filas-o-por-columnas` | Dos losas con el mismo reloj. En una, las ocho casillas de la tira se encienden seguidas. En la otra, cada tira da un número y se va |
| `el-salto-de-64` | Las mismas dieciséis tiras en las dos. En una se encienden todas las casillas y en la otra una por tira |
| `tres-motivos-para-fallar` | La losa y, delante, el carril de la caché sin conjuntos. En el fallo de conflicto, la línea que falta está a la vista en el carril |
| `ocho-que-se-estorban` | La losa real: 64 estantes de 8. Un estante lleno, uno que no para de entrar y salir, y 504 huecos vacíos alrededor. Se empieza viéndola entera y se baja al estante 0 |
| `escribir-sin-prisa` | La esquina doblada y el 0 de la memoria, que no cambia mientras el de la caché va por 36. Al llegar `c` se ve bajar la tira |
| `cuatro-recorridos` | Cuatro losas en fila, como cuatro calles de una carrera, con un solo reloj. Por filas acaba cuando el de las columnas va por el acceso 17 |
| `por-bloques` | Las tiras de `b` con una marca por cada vez que se usan antes de salir: una en un programa, 64 en el otro |
| `persecucion-de-punteros` | Un hilo de cada nodo al siguiente. Hasta que no llega la tira no se ve adónde va el hilo |
| `transponer-a-teselas` | Las tiras de `a` tumbadas y las de `b` de pie. Se encienden trozos cuadrados |
| `libre` | Todo, con los mandos al lado |

## Con las manos

- Tocar un agujero de la dirección, en `libre`, cambia ese bit y pide la dirección nueva (`leer`). Es la mejor manera de entender para qué sirve cada trozo.
- Tocar una casilla de la memoria la lee. Con la tecla de escribir, o con un toque largo, se edita su número (`escribir`).
- Tocar una tira de la caché enciende la suya en la memoria, y al revés.
- Arrastrar sobre el reloj rebobina. Las tiras deshacen su camino.
- Con teclado: las piezas se recorren en el orden de `piezas` y `partes`, Intro abre y Escape sale.

## Medidas en la página

**A 1440 px.** El dibujo ocupa 880 × 560 y sobresale un 20 % por los lados al levantarse. El código va a su izquierda, en 300 px, con la letra del texto de código. Debajo, el reloj y la narración, a todo el ancho. En una comparación, las dos losas van juntas, 580 px cada una, y el código de cada una encima.

**A 320 px.** La losa se mira más desde arriba (`altura: 68`) y enseña un estante a lo ancho, con la vía activa entera y la otra asomando. La memoria queda detrás, como canto. El código se pliega a la línea que se ejecuta y la de antes. En una comparación, una losa encima de la otra, con el mismo reloj entre las dos. Lo que se toca mide 44 px o más. Ningún rótulo baja de 12 px.

## Sin algo

- **Sin movimiento:** los mismos estados, sin trayecto. Lo que ha cambiado lleva un filete durante un segundo.
- **Sin WebGL o impreso:** los `fotogramas` de la escena, en tinta, con su narración debajo.
- **Sin color:** un acierto es un agujero por el que pasa la luz; un fallo, el trozo a oscuras y su nombre escrito; una línea sucia, la esquina doblada. Ninguno depende del color.
- **Sin ver la pantalla:** la narración dice qué línea, qué vía y por qué. Está escrita para leerse sola.
