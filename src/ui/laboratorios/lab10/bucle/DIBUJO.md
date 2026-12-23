# Cómo se dibuja `lab10/bucle`

El tiempo es una tira de papel. El reloj la va soltando y el bucle la corta en pasos. Todo lo que enseña la mesa se ve en esa tira: si se corta en trozos iguales o desiguales, qué se hace con el pedazo que sobra y qué pasa cuando llega más tira de la que da tiempo a cortar.

## 1. La página, en reposo

De arriba abajo:

1. **El escenario**, grabado, del ancho de la caja y 150 px de alto: el suelo, la cornisa o el muro, y el personaje. Detrás de él queda, a lápiz fino, dónde estaba en cada paso. El último que ha enseñado la pantalla va en tinta.
2. **La tira del tiempo**, de izquierda a derecha, a la misma escala que el escenario: 5 m de carrera por segundo, así que cada milisegundo de tira mide lo que el personaje corre en él. Un paso y su avance quedan uno encima del otro. Lleva dos filas de marcas: arriba, los fotogramas de la pantalla; abajo, los cortes de los pasos.
3. **El pedazo que sobra**, sujeto con un clip al final de la tira. Es el acumulador, y su largo es el tiempo que guarda. Al lado, la muestra de lo que mide un paso.
4. **La tecla de saltar**, impresa en el margen, con su muesca en la tira donde se pulsó.

## 2. Un paso es un corte

| Bucle | Qué se ve en la tira |
|---|---|
| `atado` | No mira la tira. Pone un sello de 16,7 ms en cada fotograma, y los sellos se salen de su sitio o lo dejan vacío |
| `variable` | Un corte en cada fotograma: trozos de todos los tamaños |
| `semifijo` | Trozos iguales y uno más corto al final de cada fotograma |
| `fijo` | Todos los trozos iguales. El pedazo que sobra se queda en el clip y se pega a la tira siguiente |
| `interpolado` | Lo mismo, y el pedazo que sobra se pone encima del último trozo: dice en qué punto entre los dos últimos pasos hay que dibujar |

Con `interpolado`, el personaje de los dos últimos pasos está en dos hojas transparentes, y el que se ve en tinta es el de en medio. Al tirar del pedazo se mueve de uno a otro.

## 3. Las cosas que salen del papel

| `id` del sólido | `pieza` | Forma y material |
|---|---|---|
| `suelo`, `cornisa`, `muro` | `nivel` y lo suyo | `caja` de `carton`, desplegada de la página como en un libro de recortes |
| `personaje` | `pantalla` | `hoja` de `papel` recortada, de pie, con su pestaña pegada al suelo |
| `huella-12` | `paso-12` | la misma silueta, de papel vegetal, tumbada detrás |
| `tira` | `tiempo` | `hoja` de `papel` continua; `pliegues` en cada corte |
| `trozo-12` | `paso-12` | `hoja` del largo de su `dt` |
| `pedazo` | `acumulador` | `hoja` del largo de lo que guarda, con `luz` 1 |
| `muesca-4` | `fotograma-4` | un pliegue de la tira, más hondo cuanto más ha tardado |

El tiempo que queda por vivir es el dato, y es lo que tiene luz. Se la lleva cada trozo al cortarse y se apaga al acabar el paso.

## 4. Qué pasa en cada paso del motor

- **Leer el reloj.** La tira sale de la ranura lo que haya tardado el fotograma y se pega al pedazo que sobraba. Si hay tope, lo que pasa de él se rasga y cae.
- **Dar un paso.** Se corta un trozo, el personaje avanza y deja una marca. El corte y el avance duran lo mismo en pantalla.
- **Dibujar.** La silueta de tinta va a donde toca. En la pantalla no cambia nada hasta la marca siguiente de la fila de arriba.

Un salto que no llega se ve entero: el arco de huellas pasa por debajo del canto de la cornisa, y al tocarla se dibuja la altura que falta.

## 5. Qué se toca y todos sus casos

**Un trozo de la tira** sale con su huella y se dice cuánto dura, dónde deja al personaje y a qué velocidad. Se puede estirar o encoger con el dedo: se vuelve a jugar la partida desde ahí con ese paso y el arco nuevo se dibuja encima del anterior, sin borrarlo.

| Caso | Qué se ve |
|---|---|
| Un paso normal | Su trozo, su avance y los números |
| El primero del paso variable, de 0 ms | Una raya sin ancho: «todavía no ha pasado nada de tiempo» |
| Uno de menos de 0,1 ms, en el semifijo | Un hilo de papel. La nota cuenta de dónde sale: 0,01 no se puede escribir exacto en binario |
| El que choca con la cornisa | La huella se queda pegada a su lado |
| El que atraviesa el muro | Dos huellas, una a cada lado, unidas por una raya que cruza el muro por dentro |
| Uno con la tecla esperando | La muesca de la tecla se une con el trozo que la usa |

**El pedazo que sobra** se compara con la muestra de un paso al cogerlo.

| Caso | Qué se ve |
|---|---|
| Vacío | El clip solo |
| Menos de un paso | Lo que falta, a lápiz |
| Un paso «menos una pizca» | Los dos papeles parecen iguales. Al acercarse, a uno le falta un pelo: es el redondeo, y por eso no se ha dado ese paso |
| Más de uno, a mitad de fotograma | Se ven los cortes que van a venir |

**Un fotograma** se despliega como un acordeón: lo que ha tardado en dar pasos, en dibujar y en esperar a la pantalla. Casos: el que no da ningún paso, el que da varios, el que tiene un tirón, el que tira tiempo por el tope y el que está a medias.

**La tecla** se pulsa. Si ya estaba pulsada, no pasa nada y se dice. Si el personaje está en el aire, se gasta sin saltar.

**El borde de la tira**, junto a la ranura, se puede sujetar con el dedo: es el tirón. Al soltarlo sale toda la tira que se había retenido.

## 6. Cada escena

| Escena | Qué se tiene que recordar |
|---|---|
| `un-paso-por-fotograma` | Dos personajes con el mismo programa, y uno llega al borde de la página cuando el otro va por la mitad |
| `paso-variable` | Los dos arcos, uno encima de otro, y el canto de la cornisa en medio |
| `el-tiron` | La huella de delante y la de detrás del muro, sin nada entre las dos |
| `el-ultimo-trozo` | Los arcos iguales a simple vista, y los 2 mm al acercarse |
| `paso-fijo` | Uno, dos, dos, uno, dos, dos: el pedazo que crece hasta que da para otro corte |
| `entre-dos-pasos` | Arriba, el personaje quieto tres o cuatro imágenes y luego un salto; abajo, resbalando |
| `no-da-tiempo` | La tira amontonándose en la ranura. Con el tope, los pedazos rasgados en el suelo |
| `una-decima-de-mas` | Arriba, dos trozos y el dibujo que caben en la imagen por el canto de un papel. Abajo, los mismos asoman un poco y la imagen siguiente se la salta |
| `libre` | Las cinco maneras de cortar son cinco lengüetas. Cambiar de una a otra vuelve a jugar la misma partida. Lleva además lo que dura el paso, lo que cuesta calcularlo, lo que cuesta dibujar, el monitor y el tope |

Con dos historias, los escenarios van uno encima de otro con la misma escala y el mismo cero, para que se puedan comparar los arcos.

## 7. Tamaños

- **Página ancha:** escenario de 516 × 150 px y tira de 516 × 90. Una partida de 800 ms ocupa 4 m, a 129 px el metro. Un trozo de 10 ms mide 6 px.
- **Teléfono:** 310 px para lo mismo. Un trozo de 10 ms mide 4 px y se coge con holgura; al salir mide 60. Con dos historias se comparten el suelo y la tira.
- **Sin movimiento:** las huellas ya cuentan la partida. El paso de una etapa a otra es de golpe.
- **Impresa:** el arco completo con sus huellas y la tira entera cortada, que es la mejor versión de esta lámina.
- **Lector de pantalla:** la tira es una lista de fotogramas, cada uno con sus pasos.

## 8. Una prueba por caso

- los trozos de un fotograma suman lo que dice el motor, y con el pedazo que sobra, lo que marca el reloj;
- cada huella está encima del final de su trozo;
- con dos historias, un mismo instante cae en la misma columna;
- la silueta de tinta está siempre entre las dos últimas huellas, o encima de una;
- un paso que atraviesa el muro dibuja la raya, y uno que choca, no;
- cada caso de este documento sale en algún paso de alguna escena. El trozo de menos de 0,1 ms es la excepción: solo sale al cambiar los ajustes de la libre, por ejemplo con el semifijo, pasos de 10 ms y la pantalla a 50 Hz.
