# Cómo se dibuja `lab04/errores`

## Qué se ve

Una lámina en una sola página. Arriba, tres renglones del programa en C: el anterior, el que toca y el siguiente. Debajo, una tira de papel que es la memoria, y unos hilos que salen de las variables y se clavan en ella con una chincheta. Liberar un bloque le quita el recorte a la tira, y el hilo se queda clavado donde estaba. Eso es un puntero viejo, y se ve sin leer nada: un hilo tenso que lleva a un sitio vacío. Cuando en ese sitio se encaja el recorte de otro, el hilo viejo lleva a él. Esa es la imagen que tiene que quedarse.

Nada de esto tiene cuerpo, así que todo es de papel: `papel` los datos, `carton` las cabeceras, `hilo` los punteros y los enlaces de la lista de libres. Tienen luz los bytes que ha escrito el programa. Los que quedan en un bloque liberado siguen impresos, sin luz: están, y no son de nadie.

Cada protección añade una sola cosa a esa tira, y se tiene que ver cuál:

- **Nada** (`nada`): la tira, con las cabeceras entre los datos y la lista de libres enhebrada por dentro de los huecos.
- **AddressSanitizer** (`sombra`): papel de calco encima de las zonas rojas y, debajo de cada fila, dos cuadrados de sombra, uno por cada ocho bytes. Ocho casillas de arriba se pliegan en una de abajo. Ese pliegue es la división entre ocho.
- **MemorySanitizer** (`valores`): los bytes sin valor están troquelados. Se ve la mesa por el agujero.
- **Handles** (`generaciones`): cuatro fichas de guardarropa, cada una con un número de sello. El programa tiene el resguardo, con el mismo número o con uno viejo.
- **CHERI** (`capacidades`): la chincheta lleva pegada una reglita con el largo del bloque y un lacre. La reglita es el límite y el lacre es la etiqueta. El barrido rompe lacres. Un puntero guardado dentro de un bloque ocupa la fila entera y lleva también su lacre, que se rompe a la vez que el de la variable.

## Las partes

1. **El programa** (`programa`). Se ven tres renglones, con el que toca en medio, y al tocarlos se despliega entero encima de la tira. Debajo de la línea que tiene un error, a lápiz, cuál es (`Uso tras liberar`), y a su derecha, un sello por cada protección que ha dicho algo. Una línea con un error y sin ningún sello es lo más importante de la página: ahí no se ha enterado nadie.
2. **Las variables** (`…/variables`). Una lengüeta por variable, con su hilo.
3. **La memoria** (`…/memoria`). Los trozos, en filas de dieciséis bytes. Cada byte enseña sus dos cifras y, al acercarse, su letra.
4. **Lo que añade cada protección**: las listas (`nada/listas`), la sombra (`sombra/bytes`), la cuarentena, la tabla.

## Qué se toca

- **Un hilo** (`…/variable/p`): se tensa y se enciende el trozo al que lleva. Si está caducado, se ve quién fue el dueño y quién es ahora.
- **Un byte de la sombra**: los ocho bytes de arriba se levantan, y al lado aparece la cuenta con sus números de verdad: `(dirección >> 3) + 0x7fff8000`.
- **Escribir una línea**: en la escena `libre` hay un renglón en blanco debajo de la última línea. Se compone con piezas que ya están en la página: tocar una variable y un byte de la tira escribe `v[5] = …`; sacar un recorte escribe `free`; tirar de la tira en blanco, `malloc`. Envía `ejecutar` con esa instrucción.
- **Cambiar de protección**: son hojas del desplegable, una detrás de otra, con el mismo programa arriba. Pasar la hoja enseña el mismo instante con otra protección. En `cada-una-ve-lo-suyo` y en `libre` están las cinco.

## Movimiento

- **Liberar**: el recorte se levanta y se va. Los ocho primeros bytes de lo que queda cambian: ahí acaba de escribir el asignador su enlace. El hilo de la variable no se mueve.
- **Volver a entregar**: el recorte nuevo cae en el hueco, y los dos hilos vibran a la vez.
- **Una escritura que se sale**: la tinta avanza byte a byte y mancha lo que hay detrás. Si pisa una cabecera, el número de la cabecera cambia delante del lector.
- **Una doble liberación**: el hilo de la lista de libres da la vuelta y se clava en su propio bloque. Los dos bloques siguientes salen de ahí.
- **Un aviso**: el papel de calco se tensa, la línea recibe su sello y la hoja de esa protección se queda quieta mientras las demás siguen.
- **La cuarentena**: el recorte liberado no se va. Se queda boca abajo en su sitio.
- Con movimiento reducido, cada cosa aparece en su sitio y lo que ha cambiado se rodea a lápiz.

## Medidas

**Página ancha** (516 px de ancho, y el dibujo hasta 400 de alto). De arriba abajo:

- El programa, 72 px: tres renglones de 24. La línea más larga de las escenas tiene 43 letras, que a 14 px son unos 360. Quedan 130 a la derecha para los sellos.
- Las variables, 36 px: hasta cuatro lengüetas.
- Los hilos, 24 px. Al llegar a la tira van por delante de ella, y se clavan en el primer byte del trozo.
- La tira: 16 bytes por fila, a 28 px cada uno, con un corte de 8 px en medio y 44 px a la izquierda para el número del primero. Son 500 px. Cada fila mide 30 px y deja 4 hasta la siguiente. Con sombra, 14 más.

Solo se dibujan las filas que usa la escena, y se sabe cuántas son antes de empezar, así que el alto no cambia. La que más tiene sin protección es `un-byte-de-mas`: 80 bytes, cinco filas, 170 px. En CHERI, `saltar-la-zona-roja`: seis filas, 204 px. Con AddressSanitizer, dos bloques de 24 bytes con sus zonas rojas son seis filas, 288 px con la sombra. Ese es el dibujo más alto, 420 px; ahí el programa se queda en dos renglones y vuelve a caber en 400. Las cuatro casillas de la tabla de handles van en una fila, a 120 × 72 px.

En `libre` se puede llegar a los 256 bytes, que son 16 filas. Hay sitio para seis. Las de los trozos que la línea no toca se pliegan en una franja de 12 px por trozo, con su nombre, y se abren al tocarla.

Con cinco protecciones se ve una hoja, y asoman las pestañas de las otras cuatro con lo que ha dicho cada una.

**Teléfono** (310 px de ancho, y el dibujo hasta 360 de alto). El programa se queda en la línea que toca, y si no cabe se dobla: 40 px. Las variables, un renglón de 32. La tira, en filas de 8 bytes a 32 px, con 40 a la izquierda para el número: 296 px. Cada fila mide 28 de alto, y el cuadrado de sombra se pone en el número de la izquierda. Un bloque de 24 bytes con sus zonas rojas son seis filas, 168 px. Se ve abierto el trozo que toca la línea, y los demás, plegados en su franja. Nada se desplaza de lado.

**Dos historias a la vez.** El banco las pone una al lado de otra, a media página cada una: 258 px. Ahí la tira va en filas de 8 bytes a 26 px y los sellos bajan debajo de la línea. La que se para se queda en gris y enseña la línea en la que paró.

## Sin color y sin pantalla

Vivo, liberado y en cuarentena se distinguen por el recorte: encajado, ausente con los bytes a lápiz, y boca abajo. La zona roja lleva trama de calco. Un byte sin valor es un agujero. En papel se imprimen los fotogramas de cada escena, con los hilos dibujados y el sello en su línea.

Cada trozo es un sólido con el `id` de su pieza (`nada/trozo/8`), y los bytes van con `copias`. Todo lo que se toca está también en una lista de botones: primero las variables y después la memoria, en orden de dirección.

No se enseña a aprovechar ninguno de estos errores. La lámina acaba siempre en qué los ve y qué no.
