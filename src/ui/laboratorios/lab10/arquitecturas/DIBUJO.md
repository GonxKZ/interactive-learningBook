# Cómo se dibuja `lab10/arquitecturas`

La lámina enseña una pecera y, debajo, la hoja de memoria del programa que la está moviendo. Se cambia de programa y la pecera no se mueve ni un píxel: lo que se cambia es la hoja. Todo el dibujo está al servicio de esa imagen.

La geometría irá en `geometria.ts`, sin React y con sus pruebas. De ahí salen el grabado de la página y el montaje en 3D, con las mismas medidas.

## 1. La página, en reposo

De arriba abajo:

1. **La pecera**, grabada, del ancho de la caja de texto y 104 px de alto. Es la caja cuadrada del modelo de partículas, la misma de la primera página del libro, vista de lado. Chispas, humo y metralla se distinguen por la forma: punto, círculo hueco y triángulo; la brasa, un punto con una rayita encima. El color no hace falta para nada.
2. **La hoja de memoria.** Cada fila es una línea de caché y cada columna, uno de sus 64 bytes. Una fila de arriba abajo, en orden de dirección. Un byte que no es de nadie se queda en blanco; uno que guarda algo lleva el gris de su campo.
3. **Cinco lengüetas** de papel que asoman por el borde derecho, con el nombre de cada programa: `objetos`, `tabla`, `variant`, `campos`, `ecs`. La sexta, `mezcla`, solo asoma en la escena que la usa. La del programa que se mira está a la altura de su hoja; las demás, detrás.
4. La tira de los fotogramas, al pie: el hilo con sus paradas que pone el banco.

Con las cinco lengüetas a la vista ya se entiende la idea sin tocar nada: una pecera, cinco maneras de guardarla.

### La hoja tiene un solo tamaño

Las filas miden lo mismo en los cinco programas, y la hoja mide lo que pide el que más ocupa. Así se comparan de un vistazo. Con 24 partículas, la memoria de `objetos` llena 33 filas y la de `campos`, 27, y de esas 27 el fotograma solo toca 16. Si cada hoja se ajustara a su contenido, parecerían iguales.

| Escena | Partículas | Filas del programa que más ocupa |
|---|---|---|
| `la-misma-pecera`, `que-lee-cada-fotograma`, `cuando-no-cabe`, `ecs-y-objetos-juntos` | 24 | 33, el de objetos |
| `el-campo-que-estorba` | 32 | 42 sin el campo y 58 con él, el de objetos |
| `un-tipo-mas` | 24 | 33 con tres clases y 34 con cuatro, el de objetos |
| `objetos-desperdigados` | 24 | 33 en los dos casos |
| `libre`, al abrirla | 24 | 40, el de objetos |

En la página ancha un byte mide 8 × 3,4 px y en el teléfono, 4,4 × 2,8: caben 86 filas y la pecera en el alto que hay para dibujar. Un byte suelto no se puede tocar con el dedo a ese tamaño, y por eso lo que se toca es la fila (con holgura: la más cercana) y el byte se toca cuando la fila ya ha salido.

## 2. Qué significa cada marca de la hoja

| Marca | Qué dice | De dónde sale |
|---|---|---|
| Fila en blanco | Memoria que el fotograma no ha tocado | `rastro.lineas` no la tiene |
| Fila sombreada a lápiz | La línea entera ha venido a la caché | `rastro.lineas` |
| Byte encendido, con el acento | Ese byte se ha leído o escrito | `leidos`, `escritos` |
| Byte sombreado y sin encender | Ha viajado y nadie lo ha usado | la diferencia entre las dos cosas |
| Muesca en el borde izquierdo | Ha faltado en L1. Doble si ha venido de la memoria | `fallos`, `desde` |
| Raya fina entre dos bytes | Ahí acaba un objeto o un array | `bloques` |

El sombreado sin encender es lo importante de la lámina. En `objetos` se ve gris por todas partes; en `campos` casi todo está encendido.

La luz se apaga al empezar el fotograma siguiente. En el paso a paso, cada partícula enciende sus bytes y los de las anteriores se quedan a media luz, así que al final se ve el camino entero.

## 3. Las cosas que salen del papel

Nada de esto tiene cuerpo: son números en una memoria. Todo es papel, y solo el dato tiene luz.

| `id` del sólido | `pieza` | Forma y material | Cuándo está |
|---|---|---|---|
| `mesa` | `pecera` | `caja` de `vidrio`, abierta por delante | siempre |
| `p-0` … | `particula-N` | `esfera` de `papel`; `luz` 1 si es la que se está moviendo | siempre. Es el mismo `id` en los cinco programas: por eso no se mueven al cambiar |
| `hoja-objetos` … | el programa | `hoja` de `papel`, una por programa, apiladas con 0,4 mm de separación; `aparte` hacia la derecha | siempre |
| `fila-3f0` … | `objetos/linea-3f0` | `hoja` de `carton` de 64 × 1, pegada a la hoja; `aparte` hacia quien mira | siempre |
| `bytes-3f0` | la misma | `caja` de `dato` con `copias` de 64 y `luces` sacadas de `leidos` y `escritos` | en filas tocadas |
| `sobre-7` | `objetos/objeto-7` | `hoja` con solapa, del largo de los bytes que pide el objeto | `objetos` y `mezcla` |
| `hilo-7` | `objetos/punteros` | `hilo` desde el puntero al sobre | `objetos` y `mezcla` |
| `ficha-chispa` … | `objetos/tabla-virtual-chispa` | `hoja` de `carton` con tres renglones impresos | programas que eligen función al ejecutarse |
| `columna-x` … | `campos/x` | tira de `papel` continua, sin cortes entre una partícula y la siguiente | `campos` y `ecs` |

La medida: un byte es 1 de ancho, y una fila, 64. `metros` se queda en 1e-3, porque no hay tamaño real que respetar y se dice en la nota de la lámina.

### El sobre y la tira

Son las dos maneras de guardar, y tienen que reconocerse de lejos.

- Un objeto es un sobre. Tiene su solapa (la cabecera de `malloc`), su remite (el puntero a la tabla virtual) y dentro van todas las cosas de una partícula: también el color y la edad, que nadie pidió. Sacar una partícula es abrir un sobre.
- Un array por campo es una tira. Todas las `x` seguidas, sin cortes. Sacar una partícula es poner el dedo a la misma altura en siete tiras.
- La tabla en C y el `variant` son sobres pegados unos a otros, todos del tamaño del más grande. En los de las chispas se ve el hueco rayado de los 12 bytes que no usan.
- **El ECS** son tiras cortas, un juego por clase, sujetas con una pinza de papel que lleva escrito qué componentes tiene.

## 4. Qué pasa en un paso

Con el ritmo de `fotograma`:

1. Se apaga la luz del anterior (120 ms).
2. La luz recorre la hoja en el orden de `visitas`. No va a velocidad constante: tarda en cada fila lo mismo, así que un programa con el doble de filas tarda el doble en acabar. Con más de 48 filas se agrupan.
3. Al acabar, las partículas van a su sitio nuevo, todas a la vez.

Con el ritmo de `visita`, un paso es una partícula. El dato sale de cada byte leído, sube por la hoja hasta su partícula y vuelve a los bytes que escribe. En `objetos` hace antes dos paradas: el puntero, y la tabla virtual. Esas paradas son la mitad de la explicación, así que no se saltan ni con el movimiento rápido.

Los sucesos `visita` y `fotograma` del motor traen todo lo que hace falta. El dibujo no calcula ningún número.

## 5. Qué se toca, qué contesta y todos sus casos

### Una partícula

Viene hacia el lector, crece hasta 40 px y se le escriben al lado `x`, `y`, `vx`, `vy`, el empujón y el brillo, cada uno con sus 32 bits. A la vez se encienden en la hoja las filas de las que sale. Si se cambia de lengüeta con la partícula en la mano, la partícula no se mueve y las filas encendidas son otras.

| Caso | Qué se ve |
|---|---|
| Normal | De 1 fila (la tabla, si cae bien) a 7 (los arrays por campo) |
| Un objeto partido entre dos filas | Se encienden las dos, y el sobre se ve cortado por el cambio de línea |
| Dos partículas en la misma fila | La otra partícula se perfila a lápiz: «esta ha venido con ella» |
| Su sistema no la toca (ECS, una chispa y `amortiguar`) | La luz pasa de largo y su tira se queda a oscuras |
| Dos partículas en el mismo sitio de la pecera | Se coge la de delante; la otra asoma detrás y se coge después |

### Una fila de la hoja

La fila se despega, viene hacia el lector y se estira hasta el ancho de la página: 64 casillas con sus campos impresos. En el teléfono sale en dos mitades de 32. Encima, los bytes usados; debajo, a lápiz, de quién es cada uno.

| Caso | Qué se ve |
|---|---|
| Usada en parte | «34 de 64 bytes usados», y los que sobran, rayados |
| Usada entera | Las 64 casillas encendidas. Pasa en medio de una tira de `campos` |
| Sin tocar | Sale en blanco: «Sin tocar», y qué hay guardado |
| Con lo del dibujo y nada más | Igual, y la nota dice quién la lee: el que pinta la escena |
| Tablas virtuales | Es del ejecutable: tres direcciones por clase |
| La última de un array | El final está vacío o es de otro array, y se distingue |
| Fallo en L1, en L2 o ninguno | De dónde ha venido, con su muesca |
| Tocada otra vez después de haberla echado de L1 | Las veces que ha faltado, en número |

### Un sobre, una tira, una ficha o los punteros

Tirar de un sobre lo saca con su hilo. Al abrirlo salen sus campos en el orden de la memoria, y los que el fotograma no usa se quedan dentro. Tirar de los punteros levanta todos los hilos a la vez: con los objetos recién creados van paralelos, y con los desordenados se cruzan. Es la mejor imagen de la escena `objetos-desperdigados` y merece que el gesto sea lento.

La ficha de una clase tiene un renglón por función. Al tocarla se encienden los sobres que la usan.

### Una lengüeta

Cambia la hoja. Lo que tiene el lector en la mano se conserva si existe en el programa nuevo (una partícula, siempre) y vuelve a su sitio si no. Desde el teclado, las lengüetas son un grupo y se cambia con las flechas.

### La escala (solo en `cuando-no-cabe` y en `libre`)

Tres cajones de papel, uno dentro de otro, con lo que cabe en L1, L2 y L3, y cinco tiras que crecen con cada paso. La regla del borde es logarítmica y lo dice: cada raya es el doble. Una tira que ya no cabe en un cajón se sale por encima de su borde y se dobla sobre el siguiente. Al tocarla, cuántas líneas son y cuántas veces se pasa por ellas.

| Caso | Qué se ve |
|---|---|
| Todas caben en L1 | Cinco tiras en el cajón pequeño |
| Unas caben y otras no | Lo que se busca con la escena: la de `objetos` se sale con 422 partículas y la de `campos`, con 1160 |
| Ninguna cabe en L3 | Salen de los tres cajones |
| El ECS pasa varias veces | La tira lleva marcadas a lápiz las pasadas |

## 6. Cada escena

| Escena | Qué cambia en la lámina | Qué se tiene que recordar |
|---|---|---|
| `la-misma-pecera` | Nada más: se prueban las lengüetas | La pecera quieta mientras cambian las hojas |
| `que-lee-cada-fotograma` | Dos hojas, `objetos` y `campos`, una al lado de otra; en el teléfono, una encima de otra | El gris que sobra a la izquierda |
| `el-campo-que-estorba` | La segunda hoja se estira delante del lector: entran 32 bytes en cada sobre | En `campos` y en `ecs`, la parte encendida se queda igual |
| `cuando-no-cabe` | La hoja deja sitio a la escala | La tira de `objetos`, la primera en salirse |
| `un-tipo-mas` | Entran las brasas. Cada lengüeta lleva escritas las líneas de código que ha costado | El `variant`, que no crece ni un byte |
| `objetos-desperdigados` | Los hilos se cruzan | Las mismas filas encendidas y otro camino |
| `ecs-y-objetos-juntos` | Asoma la sexta lengüeta: su hoja tiene tiras arriba y sobres abajo | Que caben en el mismo programa |
| `libre` | Todos los mandos: cuántas partículas (tira), qué clases (fichas que se meten en la pecera), bytes de más (se tira del borde de un sobre), desordenar (se revuelven los hilos) | |

Los mandos de `libre` son piezas del dibujo. Tienen además su campo o su casilla impresa al margen, para el teclado y el lector de pantalla.

## 7. Los tiempos medidos

`medidas.json` no entra en el simulador. Va en la página siguiente como un grabado aparte: nanosegundos por partícula según cuántas hay, con todas las repeticiones dibujadas y la máquina en el pie. Tres rayas verticales marcan dónde calcula el motor que se sale de L1, L2 y L3 cada programa. La curva y las rayas van juntas para que se vea si la curva se dobla donde dice la raya, y el texto cuenta lo que haya salido.

## 8. Tamaños y casos de la propia lámina

- **Página ancha** (516 px útiles): pecera arriba, hoja debajo, lengüetas a la derecha. Con dos historias, dos hojas una al lado de otra, con los bytes a la mitad de ancho.
- **Teléfono** (320 px): la misma columna. Las lengüetas pasan al borde de abajo, con el nombre en horizontal. Con dos historias van una encima de otra y una fila mide 1,6 px. Ahí se comparan las manchas, y para leer los bytes se tira de la fila, que sale del mismo tamaño que siempre. La pecera es la misma en las dos y se dibuja una sola vez.
- **Sin movimiento**: los mismos estados, sin trayecto. El camino de la luz se dibuja como una línea a lápiz con flechas que une las filas en su orden.
- **Impresa**: el paso final de cada escena, con las dos hojas si las hay. El acento se imprime como negro lleno y el sombreado como raya, así que se entiende en una impresora de un color.
- **Sin WebGL**: el grabado con sus piezas, que se tocan igual y se explican en la nota al margen.
- **Teclado**: pecera, hoja y lengüetas son tres paradas. Dentro de la hoja, las flechas van de fila en fila y Av Pág salta de bloque en bloque.
- **Lector de pantalla**: la hoja es una tabla con una fila por línea de caché («Línea 0x103c0 (objetos), 34 de 64 bytes usados, ha venido de la memoria»). La pecera es un grupo con sus partículas.

## 9. Una prueba por caso

En `geometria.prueba.ts`:

- la partícula `n` está en el mismo sitio en los cinco programas, en todos los pasos de `la-misma-pecera`;
- cada byte encendido es de una línea sombreada, y encendidos y sobrantes suman 64;
- ninguna fila se dibuja fuera de la hoja en ninguna escena, en los dos anchos;
- los bloques no se pisan, y el hueco entre dos objetos es el de `malloc`;
- con los punteros desordenados salen los mismos sobres y los mismos hilos, con otros extremos;
- una clase sin ninguna partícula tiene ficha y no tiene sobres;
- con una sola partícula y con 48 la hoja mide lo mismo;
- cada caso de las tablas de este documento aparece en algún paso de alguna escena, y si no, la prueba lo dice.
