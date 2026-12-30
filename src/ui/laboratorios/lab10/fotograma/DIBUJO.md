# Cómo se dibuja `lab10/fotograma`

Arriba, los pases de un fotograma, unidos por hilos. Debajo, la memoria de la tarjeta a lo largo del tiempo: cada recurso es una tira de papel tan larga como su vida y tan alta como los MiB que ocupa. Compartir memoria es encajar las tiras para que la hoja sea más baja.

## 1. La página, en reposo

1. **Los pases**, en fila, de izquierda a derecha en el orden en que se mandan. Cada uno es una tarjeta con un grabado diminuto de lo que hace: la escena vista desde la lámpara, la profundidad en grises, las normales. Se reconocen antes de leer su nombre.
2. **Los hilos**, de quien escribe a quien lee, con el color del recurso en tono de tinta.
3. **La hoja de memoria**, debajo y con las mismas columnas: la tira de un recurso empieza debajo del primer pase que lo usa y acaba debajo del último. El alto está a escala: 8 MiB son 20 px. Una raya a lápiz marca lo que hace falta a la vez en el peor momento, y las tiras no pueden bajar de ahí.
4. **El reloj de la tarjeta**, al pie: cada pase, de cuándo empieza a cuándo acaba. Los que coinciden se ven uno encima de otro.

La misma columna es el mismo pase en los tres dibujos. Es la regla que hace que la lámina se lea de un vistazo.

## 2. Las cosas que salen del papel

| `id` del sólido | `pieza` | Forma y material |
|---|---|---|
| `tarjeta-iluminar` | `pase/iluminar` | `hoja` de `carton`, de pie, con su pestaña |
| `hilo-normales-iluminar` | `recurso/normales` | `hilo` con `arco` |
| `tira-normales` | `recurso/normales` | `caja` de `papel`: largo, su vida; alto, sus MiB; el grosor crece al señalarla |
| `lomo` | `memoria` | regla de `carton` en el borde, en MiB |
| `clip-…` | `barrera/…` | un clip de `aluminio` que sujeta el principio de un pase al final de otro |
| `cajon` | `aparte` | cajón de `papel` fuera de la hoja: la historia y la imagen |
| `obra` | `tarjeta` | la imagen del fotograma, que se va pintando |

Es la única de las cuatro mesas en la que casi todo son imágenes de verdad. Los grabados de las tarjetas salen de una escena propia, dibujada una vez, y cada pase enseña lo que ha añadido.

La luz es el dato que se escribe: entra en la tira cuando empieza el pase que la escribe y la llena hasta el final. Un pase que lee antes de tiempo se encuentra la tira a medio llenar.

## 3. Qué pasa en cada fase

- **Declarar.** Cae una tarjeta, con sus hilos sueltos por el lado de lo que escribe. Cuando llega quien lo lee, el hilo se engancha. Aún no hay memoria: debajo, la hoja está en blanco.
- **Descartar.** Se ven los hilos que han quedado sueltos. La tarjeta que solo tiene hilos sueltos se cae, y al caer suelta los suyos. Una tira de otra.
- **Repartir.** Las tiras bajan a la hoja de una en una y encajan. Con `sin-compartir`, se amontonan.
- **Ejecutar.** El reloj avanza, la tira que se escribe se llena de luz y la obra cambia.

## 4. Qué se toca y todos sus casos

**Un pase** sale con lo que lee a un lado y lo que escribe al otro. Se puede arrastrar entre dos vecinos para cambiar el orden.

| Caso | Qué se ve |
|---|---|
| Se puede mover | Los hilos se estiran, y las tiras de abajo se alargan o se acortan mientras se arrastra |
| Usa lo del vecino | El hilo entre los dos se tensa y no deja pasar |
| Está en un extremo | No hay hueco al otro lado |
| Lo ha quitado el grafo | Tumbado debajo de la fila. Al tocarlo se dice qué escribía y que no lo lee nadie |
| No lee nada, o no escribe nada | Los dos primeros y el último: un solo lado con hilos |

**Una tira de la memoria** enseña qué guarda, cuánto ocupa, desde cuándo y hasta cuándo. Se levanta y se ve quién estaba antes en ese sitio.

| Caso | Qué se ve |
|---|---|
| Sola en su sitio | Papel en blanco debajo |
| Hereda el sitio de otra | La de antes, debajo, y el clip que obliga a esperar |
| La escribe un pase y no la lee nadie | Vive una columna. Pasa con el color cuando solo se miran las normales |
| Sobrevive al fotograma | No está en la hoja: está en el cajón, y no se mueve |
| Tendría que sobrevivir y no lo hace | Está en la hoja, y encima hay otra |

**Un clip** se puede quitar.

| Caso | Qué se ve |
|---|---|
| Hacía falta | El pase se adelanta y lee una tira a medio llenar. La parte que falta de la obra sale con lo que hubiera antes |
| Otro clip ya obligaba a esperar | No cambia nada. Se dice que en otra tarjeta, o con otros tiempos, podría cambiar |
| Era de memoria compartida | El que hereda pinta encima de lo que otro está leyendo todavía |

**La raya del mínimo** nombra al pase que más necesita a la vez y enciende sus recursos.

## 5. Cada escena

| Escena | Qué se tiene que recordar |
|---|---|
| `que-necesita-cada-pase` | La tira de la profundidad, que llega hasta las partículas |
| `dos-en-el-mismo-sitio` | Las tiras amontonadas a la izquierda y encajadas a la derecha |
| `el-pase-que-nadie-mira` | Las tarjetas cayéndose una detrás de otra al poner una nueva |
| `una-barrera-de-menos` | La tira de las normales a medio llenar y las manchas en los rincones de la obra |
| `el-mismo-trabajo-en-otro-orden` | La franja de las sombras se acorta y la raya no se mueve |
| `lo-que-sobrevive` | El fantasma de otra imagen en la luz del segundo fotograma |
| `libre` | Efectos que se ponen y se quitan como tarjetas de una baraja, y clips que se retiran |

## 6. Tamaños

- **Página ancha:** hasta doce columnas de 42 px. La hoja de memoria mide lo que pide la escena sin compartir, 87,5 MiB, que son 219 px, y no cambia de alto al compartir.
- **Teléfono:** la página se gira: el tiempo va de arriba abajo, los pases en la columna izquierda y la memoria a la derecha, con los MiB a lo ancho. Doce filas de 26 px.
- **Sin movimiento:** cada fase es una imagen. La caída de los pases se enseña con números en el orden en que se han quitado.
- **Impresa:** los tres dibujos con el fotograma acabado, y los pases quitados, en línea de puntos.
- **Lector de pantalla:** una tabla de pases con lo que leen, lo que escriben, a quién esperan y cuándo empiezan.

## 7. Una prueba por caso

- cada tira empieza y acaba debajo de los pases que dice el motor;
- dos tiras no se tapan nunca, y la más alta llega al pico que dice el motor;
- la raya del mínimo no está nunca por encima de la hoja;
- lo que ha caído no tiene hilos ni tira;
- un pase se dibuja a la misma altura que otro en el reloj solo si no coinciden en el tiempo;
- cada caso de este documento sale en algún paso de alguna escena o se puede alcanzar en `libre`.
