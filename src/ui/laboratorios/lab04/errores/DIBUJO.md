# Cómo se dibuja `lab04/errores`

## Qué se ve

Una lámina a doble página. En la izquierda, el programa en C, línea a línea. En la derecha, una tira de papel que es la memoria, y unos hilos que salen de las variables y se clavan en ella con una chincheta. Liberar un bloque le quita el recorte a la tira, y el hilo se queda clavado donde estaba. Eso es un puntero viejo, y se ve sin leer nada: un hilo tenso que lleva a un sitio vacío. Cuando en ese sitio se encaja el recorte de otro, el hilo viejo lleva a él. Esa es la imagen que tiene que quedarse.

Nada de esto tiene cuerpo, así que todo es de papel: `papel` los datos, `carton` las cabeceras, `hilo` los punteros y los enlaces de la lista de libres. Tienen luz los bytes que ha escrito el programa. Los que quedan en un bloque liberado siguen impresos, sin luz: están, y no son de nadie.

Cada protección añade una sola cosa a esa tira, y se tiene que ver cuál:

- **Nada** (`nada`): la tira, con las cabeceras entre los datos y la lista de libres enhebrada por dentro de los huecos.
- **AddressSanitizer** (`sombra`): papel de calco encima de las zonas rojas y, debajo de la tira, otra ocho veces más corta, con un cuadrado por cada ocho bytes. Ocho casillas de arriba se pliegan en una de abajo. Ese pliegue es la división entre ocho.
- **MemorySanitizer** (`valores`): los bytes sin valor están troquelados. Se ve la mesa por el agujero.
- **Handles** (`generaciones`): cuatro fichas de guardarropa, cada una con un número de sello. El programa tiene el resguardo, con el mismo número o con uno viejo.
- **CHERI** (`capacidades`): la chincheta lleva pegada una reglita con el largo del bloque y un lacre. La reglita es el límite y el lacre es la etiqueta. El barrido rompe lacres.

## Las partes

1. **El programa** (`programa`). La línea que toca está a la altura de la tira. Al margen de cada línea ejecutada, a lápiz, lo que hace mal (`Uso tras liberar`), y al lado, un sello por cada protección que ha dicho algo. Una línea con un error y sin ningún sello es lo más importante de la página: ahí no se ha enterado nadie.
2. **Las variables** (`…/variables`). Una lengüeta por variable, con su hilo.
3. **La memoria** (`…/memoria`). Los trozos, en filas de ocho bytes. Cada byte enseña sus dos cifras y, al acercarse, su letra.
4. **Lo que añade cada protección**: las listas (`nada/listas`), la sombra (`sombra/bytes`), la cuarentena, la tabla.

## Qué se toca

- **Un hilo** (`…/variable/p`): se tensa y se enciende el trozo al que lleva. Si está caducado, se ve quién fue el dueño y quién es ahora.
- **Un byte de la sombra**: los ocho bytes de arriba se levantan, y al lado aparece la cuenta con sus números de verdad: `(dirección >> 3) + 0x7fff8000`.
- **Escribir una línea**: en la escena `libre` hay un renglón en blanco debajo de la última línea. Se compone con piezas que ya están en la página: tocar una variable y un byte de la tira escribe `v[5] = …`; sacar un recorte escribe `free`; tirar de la tira en blanco, `malloc`. Envía `ejecutar` con esa instrucción.
- **Cambiar de protección**: son hojas del desplegable, una detrás de otra, con el mismo programa a la izquierda. Pasar la hoja enseña el mismo instante con otra protección. En `cada-una-ve-lo-suyo` y en `libre` están las cinco.

## Movimiento

- **Liberar**: el recorte se levanta y se va. Los ocho primeros bytes de lo que queda cambian: ahí acaba de escribir el asignador su enlace. El hilo de la variable no se mueve.
- **Volver a entregar**: el recorte nuevo cae en el hueco, y los dos hilos vibran a la vez.
- **Una escritura que se sale**: la tinta avanza byte a byte y mancha lo que hay detrás. Si pisa una cabecera, el número de la cabecera cambia delante del lector.
- **Una doble liberación**: el hilo de la lista de libres da la vuelta y se clava en su propio bloque. Los dos bloques siguientes salen de ahí.
- **Un aviso**: el papel de calco se tensa, la línea recibe su sello y la hoja de esa protección se queda quieta mientras las demás siguen.
- **La cuarentena**: el recorte liberado no se va. Se queda boca abajo en su sitio.
- Con movimiento reducido, cada cosa aparece en su sitio y lo que ha cambiado se rodea a lápiz.

## Medidas

**1440 px** (doble página, 1200 px útiles). Programa a la izquierda, 420 px, con renglones de 28 px. Tira a la derecha, 740 px: 32 bytes por fila a 22 × 30 px cada uno. Los 256 bytes del montón caben en ocho filas, 300 px. La sombra, debajo de cada fila, con un cuadrado de 22 px centrado bajo sus ocho bytes. Con cinco protecciones se ve una hoja y asoman las pestañas de las otras cuatro, con lo que ha dicho cada una.

**320 px** (una página, 288 px útiles). Arriba, la línea que toca y la anterior; al tocarlas se despliega el programa. La tira, en filas de 8 bytes a 34 × 34 px, que además es el grupo de la sombra: el cuadrado de sombra va al final de cada fila. Las variables, en un renglón que se dobla. Nada se desplaza de lado.

**Comparación A/B.** Las dos tiras una encima de otra con el programa en medio. La que se para se queda en gris y enseña la línea en la que paró.

## Sin color y sin pantalla

Vivo, liberado y en cuarentena se distinguen por el recorte: encajado, ausente con los bytes a lápiz, y boca abajo. La zona roja lleva trama de calco. Un byte sin valor es un agujero. En papel se imprimen los fotogramas de cada escena, con los hilos dibujados y el sello en su línea.

Cada trozo es un sólido con el `id` de su pieza (`nada/trozo/8`), y los bytes van con `copias`. Todo lo que se toca está también en una lista de botones: primero las variables y después la memoria, en orden de dirección.

No se enseña a aprovechar ninguno de estos errores. La lámina acaba siempre en qué los ve y qué no.
