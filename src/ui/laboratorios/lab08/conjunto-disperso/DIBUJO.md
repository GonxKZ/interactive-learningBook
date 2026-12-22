# Cómo se dibuja la mesa del conjunto disperso

Dos tiras de papel enfrentadas y un hilo entre ellas. Cada casilla de `disperso` suelta un hilo hacia la casilla de `denso` que dice su número, y la tarjeta que haya allí suelta otro de vuelta. Si los dos forman un lazo cerrado, el valor está en el conjunto. Si el hilo vuelve a otro sitio, lo que decía la casilla era basura. Toda la mesa se entiende mirando si un lazo se cierra.

## Qué es cada cosa

| Pieza del motor | De qué está hecha | Qué le pasa |
|---|---|---|
| `denso` | Una **tira de cartón con ranuras**, una por casilla, con el índice impreso debajo | No cambia. Lo que se mueve son las tarjetas |
| `elemento-11` | Una **tarjeta de papel** de pie en su ranura, con el 11 en grande | Entra por arriba, y cuando le toca tapar un hueco sale de su ranura, pasa por delante de las demás y entra en la otra. Es la misma tarjeta: el lector la ve viajar |
| `denso/4` por encima de `n` | La tarjeta que se quedó, **tumbada** y con la tinta a media trama | Sigue ahí porque nadie la ha borrado. Al volver a subir `n` se escribe otra encima |
| `n` | Una **regleta** que corre por el canto de `denso`, con el número en su lengüeta | A su izquierda las tarjetas están de pie. Al vaciar, la regleta se va de golpe al cero y todas caen a la vez: vaciar cuesta lo mismo con tres que con tres mil |
| `disperso` | Otra tira, enfrente, con una **ventanita** por valor posible y dentro el índice escrito | Lo escrito por el programa va en tinta. Lo que dejó otro va a lápiz, con otra letra |
| `disperso/11` → `denso/0` | Un **hilo** que sale de la ventanita y se engancha en la ranura | Al seguirlo, la luz lo recorre |
| `denso/0` → `disperso/11` | El hilo de vuelta, de la tarjeta a su ventanita | Con los dos, el lazo queda tenso. Con uno solo, el hilo de vuelta se va a otra ventanita y se ve que no es la suya |
| `palabras/3` | Una **tira perforada**: 32 taladros por palabra, abiertos los de los valores que están | Al recorrerla, la luz pasa por debajo de punta a punta y solo asoma donde hay agujero |
| `casillas/9` | Un **guardarropa**: ranuras como las de `denso`, con las tarjetas salteadas y una muesca en la ranura que le tocaba a cada una | Buscar es ir de la muesca hacia la derecha hasta dar con la tarjeta o con una ranura vacía |
| `generaciones/3` | Un **disco de papel** que gira detrás de una ventana, como los de los libros de astronomía, con tantos sectores como generaciones caben | Al destruir, el disco avanza un sector. Con dos bits tiene cuatro, y en la cuarta vuelta enseña otra vez el 0. La escena `la-generacion-da-la-vuelta` es literalmente eso |
| `handles/2` | Un **resguardo** cortado por la línea de puntos: ranura y generación | Lo guarda el lector a un lado. Para usarlo se acerca a la ventana del disco: si los números coinciden, encaja |
| `memoria/linea-1040` | La **placa de silicio** que hay debajo de cada dieciséis casillas, con su dirección grabada en el canto | El papel está apoyado en ella. Cuando falta en la caché, la placa entera se enciende y sube, aunque solo se haya pedido una casilla |
| `cache` | Una **bandeja** de silicio delante, con 64 surcos de 8 huecos | Las placas que llegan dejan ahí su copia. La siguiente lectura sale de la bandeja y la placa de abajo no se enciende |
| `cuentas` | Cuatro **marcas de lápiz** en el margen: comparaciones, saltos, líneas y fallos, en palotes agrupados de cinco en cinco | Los palotes de la operación que acaba se tachan con una raya y empieza un renglón nuevo |

Lo único con luz es el dato que se está leyendo o escribiendo. Los fallos de caché no se tiñen de rojo: se ven porque se enciende una placa entera para usar cuatro bytes.

## Lo que se toca

- **Meter**: se coge una tarjeta del mazo de valores, a la izquierda, y se suelta sobre la tira. Va sola a la primera ranura libre, porque no se puede elegir otra.
- **Quitar**: se tira de una tarjeta hacia arriba. Al sacarla se ve qué tarjeta corre a taparla.
- **Preguntar**: se tira del hilo de una ventanita. O el lazo se tensa, o el hilo se va a otra tarjeta.
- **Vaciar**: se arrastra la regleta `n` hasta el cero. No se puede dejar en medio: si se suelta antes, vuelve.
- **Recorrer**: se pasa el dedo por el canto de la tira.
- **Destruir y usar**: el resguardo se lleva a la ventana de su ranura.
- **Enfriar**: se vuelca la bandeja de la caché.
- En `libre`, las esquinas de la hoja tienen tres lengüetas con las tres estructuras. Se pasa de una a otra y los mismos elementos se guardan de otra manera.

## Cómo sale del papel y en qué orden se descompone

En reposo es un grabado: `denso` arriba, `disperso` abajo, tres lazos entre las dos y la regleta en su sitio. Es el fotograma 11 de `dos-que-se-senalan`, y el pie dice qué se ve.

1. **Se levantan las tarjetas** y aparece la regleta. Rótulo: «`n` cuenta cuántas valen. Sin ella habría que borrar las que sobran».
2. **`disperso` baja** y los hilos se estiran entre las dos tiras. «Aquí se mira primero. Sin esta tira habría que buscar en la otra casilla por casilla».
3. **Se suelta un lazo** y se señala el hilo de vuelta. «Es la comprobación. Sin ella, lo que hubiera escrito otro programa pasaría por bueno».
4. **Las dos tiras se despegan de las placas** y se ven debajo las líneas de 64 bytes. «Leer una casilla trae la línea entera: dieciséis casillas».
5. **La bandeja de la caché sale hacia el lector**, con las copias que hay dentro.

Con cada pieza sale solo su rótulo; el anterior se queda más pequeño junto a su pieza. Al cerrar, se recorre al revés.

## Cuando son 4096

Con 4096 valores posibles, `disperso` mide 256 líneas y no cabe extendida. Se pliega **en acordeón, un pliegue por línea de 64 bytes**, y solo se abren los pliegues en los que hay algo escrito o por los que pasa la operación. Los demás quedan cerrados y su canto se ve: 256 hojas de grosor frente a las 8 del mapa de bits. Ahí está la pregunta de `recorrer-solo-lo-que-hay`: la tira perforada es finísima y hay que abrirla entera; el tocho de `denso` y `disperso` es enorme y para recorrerlo se abre un solo pliegue.

## Dos historias

Van una encima de otra, con la misma escala y la misma regla de líneas traídas al pie, así que lo que queda a la derecha de cada una es lo que ha costado de más. En `quitar-mientras-recorres` hay una pequeña ventana corredera que señala la casilla que se mira: hacia delante, la tarjeta que tapa el hueco entra **por detrás** de la ventana cuando esta ya se ha ido, y el lector ve cómo se escapa.

## Medidas

**1440 px** (columna de 1080):

- Dieciséis casillas por renglón, 56 px cada una: tiras de 896 px, centradas, con 92 px a cada lado para el mazo y los resguardos.
- Tarjeta de 48 × 72 px, con el número en 28 px. Ventanita de `disperso` de 48 × 40, con el índice en 20 px y el valor al pie en 13 px.
- Entre las dos tiras, 200 px para los hilos. Cada lazo sale por su propia vertical y se cruza con los demás en ángulo, nunca superpuesto: los de ida se arquean a la derecha y los de vuelta a la izquierda, con 10 px de separación.
- Placas de 896 × 24 px, con la dirección en 13 px. Bandeja de la caché de 1080 × 96: 64 surcos de 15 px, cada uno con 8 huecos de 9 px.
- Palotes en el margen derecho, en cuatro renglones de 28 px.
- Acordeón: 3 px por pliegue cerrado hasta 64 pliegues; de ahí en adelante, 0,75 px, y el número de líneas escrito en el canto. Como máximo, seis pliegues abiertos.

**320 px** (columna de 288):

- Las tiras siguen teniendo dieciséis casillas por renglón, a 18 px: 288 justos, una línea de caché a lo ancho de la pantalla. Tarjeta de 16 × 44 px con el número en 13 px; los de tres y cuatro cifras van girados.
- Al tocar la tira se abre una lupa de papel de cinco casillas a 48 px: se elige y se tira de la tarjeta dentro de ella. Fuera de la lupa no hay nada que tocar con menos de 44 px de alto.
- 120 px para los hilos. Con más de cinco lazos se dibujan tensos el de la operación y el elegido, y los demás quedan en trazo fino.
- La bandeja de la caché se abre en dos renglones de 32 surcos de 9 px. Los palotes pasan a una línea debajo, con su palabra.
- Los resguardos y el mazo van en una fila que se desliza con el dedo dentro de su marco. La página no se mueve de lado.
- Las dos historias van una debajo de otra, cada una con su regla.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido el estado cambia sin trayecto, y la ranura de la que ha salido una tarjeta conserva su contorno a puntos hasta el paso siguiente. En papel se imprimen los `fotogramas` de cada escena con su narración. La basura se distingue por la letra a lápiz y por el lazo abierto; las casillas que no cuentan, por la tarjeta tumbada; nada depende del color.

## El montaje

Una función del estado del motor. Cada sólido lleva el identificador de su pieza, y por eso `elemento-6` viaja de `denso/4` a `denso/1`. Los hilos son sólidos `hilo/ida-11` e `hilo/vuelta-11` y pertenecen a las piezas `disperso/11` y `denso/0`. Las placas, los surcos de la bandeja y las ranuras son `copias` de un solo sólido, porque no cambian de sitio; su luz sale de la última línea tocada. Con 4096 valores hay unos 90 sólidos y las copias.

## Lo que hay que probar primero

1. Que un lazo abierto se distinga de uno cerrado sin leer nada, a 320 px.
2. Que se entienda que la tarjeta tumbada sigue ahí y no cuenta. Si parece un error de dibujo, hay que cambiarla.
3. Que el acordeón se lea como tamaño. Es la imagen que se recuerda de la mesa.
