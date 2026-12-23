# Cómo se dibuja `lab06/cuando-se-queja`

## Qué se ve

Seis tiras de papel, una por lenguaje, extendidas sobre la página como en un taller de encuadernación. De izquierda a derecha cruzan cuatro columnas: **escribirla, compilarla, usarla y ejecutarla**. En cada tira va escrita la misma función, a la manera de su lenguaje.

Las tiras avanzan juntas, columna a columna. Cuando un lenguaje se queja, **su tira se rasga ahí** y del corte cuelga una etiqueta con lo que dijo el compilador. Lo que quedaba a la derecha no llega a imprimirse.

La de TypeScript es la única que no se rasga al quejarse. La etiqueta de `tsc` queda cosida al borde con dos puntadas, y la tira sigue hasta la última columna. Si allí falla, se rasga como la de Python y cuelga una segunda etiqueta, la de Node.

De la etiqueta sale un hilo rojo hasta la línea que señala. En unas tiras el hilo vuelve hacia dentro de la función; en otras va a la línea de abajo, la que la usa.

Lo que tiene que quedarse en la cabeza: **el fallo es el mismo; cambia cuándo se rasga el papel, si se rasga, y a quién señala el hilo**.

## De qué está hecha cada pieza

| Pieza del motor | Papel |
|---|---|
| `funcion` | La hoja maestra, arriba a la izquierda. Dos sellos dicen lo que usa: comparar y mostrar |
| `funcion/comparar`, `funcion/mostrar` | Cada sello. Estampado si está pedido; solo el hueco del sello, si la función lo usa y se lo calla |
| `tipo` | Una carta de baraja con el nombre del tipo, a la derecha de la hoja maestra |
| `tipo/comparar`, `tipo/mostrar` | Dos muescas en su canto. Llena y firmada si lo tiene y lo declara; llena y sin firma si solo lo tiene; vacía si no |
| `franjas/L` | La tira de cada lenguaje |
| `franjas/L/linea-N` | Un renglón de la tira |
| `franjas/L/llamada` | El renglón de abajo, que se pega a la tira al llegar a la tercera columna |
| `franjas/L/queja-al-M` | La etiqueta, con el error copiado tal cual y un taco de renglones detrás tan grueso como todo lo que escribió. `M` es el momento: `compilar`, `usar` o `ejecutar`. Todas cuelgan de un corte menos las dos de `tsc`, que van cosidas |

## Qué se toca

- **Un sello de la hoja maestra**: se estampa o se levanta. Es la acción `pedir`, y las seis tiras vuelven enteras a la primera columna.
- **La carta del tipo**: se cambia por otra de la baraja, o se le da la vuelta para que empaten. Es la acción `usar`. Las tiras que ya estaban rasgadas al compilar siguen rasgadas, y la etiqueta que `tsc` cosió entonces sigue cosida.
- **Una etiqueta**: se despliega y se lee el primer error. El taco de detrás tiene el grueso de todo lo que escribió: el de `rustc`, con sus consejos, abulta más que el de `tsc`, de una línea.
- **Una columna**: pasan por ella todas las tiras que falten. Es la acción `momento`.
- **El margen de una tira**: se abre una solapa con lo que gana y lo que paga ese lenguaje.

## Movimiento

- **Compilar en Rust, Java y TypeScript**: la tira se pone sobre la hoja maestra y se comparan los renglones con los sellos. Si a un renglón le falta el suyo, la tira se rasga por esa columna. A la de TypeScript le cosen la etiqueta y sigue.
- **Compilar en C++**: los renglones que dependen de `T` se quedan a lápiz. En la columna siguiente la carta entra debajo, el lápiz se repasa a tinta y se ve si falta algo.
- **Usar con un tipo**: donde se pide, las muescas de la carta se encajan en los sellos. Rust y Java miran además la firma.
- **Ejecutar en Python y en TypeScript**: un dedo de papel baja renglón a renglón y solo toca los que se ejecutan. Si las cartas no empatan, se salta el que falla y la tira llega entera.
- Con movimiento reducido, las tiras aparecen ya rasgadas en su columna.

## Medidas

El dibujo va en una página, porque el libro todavía no pone un bloque a doble página. Son unos 516 px de ancho, y de alto `var(--alto-de-dibujo)`: unos 400 en la página ancha y 360 en el teléfono (`interfaces/laboratorios.md`). Seis tiras con su código no caben, así que cada una enseña dónde va y qué ha dicho, y el código se lee al abrirla.

**Página ancha, 516 × 400 px.**

- Arriba, la hoja maestra y la carta, una al lado de otra: 516 × 56 px. Debajo, los nombres de las cuatro columnas, en 16 px.
- Seis tiras de 50 px con 5 px entre una y otra: 325 px. En total, 397.
- En cada tira, el nombre ocupa 92 px y las cuatro columnas, 40 px cada una. Quedan 264 px para la etiqueta: dos renglones a 11 px, unos 78 caracteres. Los errores más largos se cortan ahí y se leen enteros al desplegarla.
- El hilo va de la etiqueta a la columna del nombre si señala dentro de la función, y al borde de abajo de la tira si señala la llamada. Con la tira abierta llega al renglón exacto.
- Una tira abierta tapa las otras cinco, que se quedan en una pestaña de 12 px. Dentro va la función entera, a 12 px. El renglón más largo, la cabecera de Java con las dos restricciones, tiene 67 caracteres: 482 px.

**Teléfono, 310 × 360 px.**

- La hoja maestra y la carta, en 48 px. Seis tiras de 48 px con 4 px entre una y otra, 308 px. En total, 356.
- En cada tira, el nombre va encima de las cuatro columnas, en 112 px, y la etiqueta ocupa el resto, con un renglón y medio de error.
- Al abrir una tira, el código va a 12 px y 40 caracteres por renglón. La cabecera de Java se parte en dos.
- Los sellos y las muescas miden 20 px y se tocan en 44 × 44.

**Comparación.** Dos juegos de seis tiras, cada uno en la mitad del ancho: el nombre, las cuatro columnas y la etiqueta doblada, que se abre al tocarla. En el teléfono, el segundo es una hoja que se levanta sobre el primero.

## Sin color y sin pantalla

- El corte de la tira se ve por la forma del papel, y las puntadas de la etiqueta de `tsc`, por el trazo. El hilo acaba en una punta de flecha.
- En papel se imprimen los pasos de `fotogramas`. En el último están las seis tiras, cada una como ha acabado.
- El orden de lectura es función, tipo y tiras, el de `piezas`. Cada tira se lee entera antes de pasar a la siguiente.

## Qué necesita del motor de montajes

- Papel que se rasgue por una columna y deje un borde irregular, y una etiqueta que se cosa sin rasgarlo.
- Un hilo entre una etiqueta y un renglón que siga bien puesto cuando la tira se abre.
- Una tira que se abra sobre las demás sin mover la página.
