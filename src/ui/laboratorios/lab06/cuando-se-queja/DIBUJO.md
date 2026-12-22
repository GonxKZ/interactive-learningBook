# Cómo se dibuja `lab06/cuando-se-queja`

## Qué se ve

Seis tiras de papel, una por lenguaje, extendidas sobre la doble página como en un taller de encuadernación. De izquierda a derecha cruzan cuatro columnas: **escribirla, compilarla, usarla y ejecutarla**. En cada tira va escrita la misma función, a la manera de su lenguaje.

Las tiras avanzan juntas, columna a columna. Cuando un lenguaje se queja, **su tira se rasga ahí** y del corte cuelga una etiqueta con lo que dijo el compilador. Lo que quedaba a la derecha no llega a imprimirse.

De la etiqueta sale un hilo rojo hasta la línea que señala. En unas tiras el hilo vuelve hacia dentro de la función; en otras va a la línea de abajo, la que la usa.

Lo que tiene que quedarse en la cabeza: **el fallo es el mismo; cambia cuándo se rasga el papel y a quién señala el hilo**.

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
| `franjas/L/queja` | La etiqueta del corte, con el error copiado tal cual y un taco de renglones detrás tan grueso como todo lo que escribió |

## Qué se toca

- **Un sello de la hoja maestra**: se estampa o se levanta. Es la acción `pedir`, y las seis tiras vuelven enteras a la primera columna.
- **La carta del tipo**: se cambia por otra de la baraja, o se le da la vuelta para que empaten. Es la acción `usar`. Las tiras que ya estaban rasgadas al compilar siguen rasgadas.
- **Una etiqueta**: se despliega y se lee el primer error. El taco de detrás tiene el grueso de todo lo que escribió: el de `rustc`, con sus consejos, abulta más que el de `tsc`, de una línea.
- **Una columna**: pasan por ella todas las tiras que falten. Es la acción `momento`.
- **El margen de una tira**: se abre una solapa con lo que gana y lo que paga ese lenguaje.

## Movimiento

- **Compilar en Rust, Java y TypeScript**: la tira se pone sobre la hoja maestra y se comparan los renglones con los sellos. Si a un renglón le falta el suyo, la tira se rasga por esa columna.
- **Compilar en C++**: los renglones que dependen de `T` se quedan a lápiz. En la columna siguiente la carta entra debajo, el lápiz se repasa a tinta y se ve si falta algo.
- **Usar con un tipo**: donde se pide, las muescas de la carta se encajan en los sellos. Rust y Java miran además la firma.
- **Ejecutar en Python**: un dedo de papel baja renglón a renglón y solo toca los que se ejecutan. Si las cartas no empatan, se salta el que falla y la tira llega entera.
- Con movimiento reducido, las tiras aparecen ya rasgadas en su columna.

## Medidas

**1440 px, doble página.** Dos páginas útiles de 620 × 760 px con el lomo en medio.

- La hoja maestra y la carta ocupan una cabecera de 1240 × 132 px. Las columnas son de 296 px, y el lomo cae entre la segunda y la tercera.
- Seis tiras de 92 px de alto, con 12 px entre una y otra: 612 px. Cada una enseña el nombre, el renglón que importa y la etiqueta. Al abrirla crece a 214 px, con la función entera a 13 px, y las demás se recogen a 72.
- El renglón más largo, la cabecera de Java con las dos restricciones, tiene 67 caracteres: 523 px a 13 px. Cabe en dos columnas.
- La etiqueta mide 280 px y admite tres renglones de 40 caracteres. Los errores más largos se cortan ahí y se leen enteros al desplegarla.

**320 px, una página.** Ancho útil, 288 px. Las columnas pasan a ser cuatro hojas, y se pasa de una a otra.

- En cada hoja, seis tiras de 64 px con el nombre, el estado y la primera línea del error: 456 px con la separación. La hoja maestra y la carta quedan fijas arriba, en 88 px.
- Al tocar una tira se abre a página completa, con el código a 13 px y 36 caracteres por renglón. La cabecera de Java se parte en dos.
- Sellos, muescas y etiquetas, de 44 × 44 px como poco.

**Comparación.** Dos juegos de seis tiras. A 1440 px, uno en cada página, con las columnas a 140 px. A 320 px, el segundo es una hoja que se levanta sobre el primero.

## Sin color y sin pantalla

- El corte de la tira se ve por la forma del papel. El hilo acaba en una punta de flecha.
- En papel se imprimen los pasos de `fotogramas`. En el último están las seis tiras, cada una cortada en su sitio.
- El orden de lectura es función, tipo y tiras, el de `piezas`. Cada tira se lee entera antes de pasar a la siguiente.

## Qué necesita del motor de montajes

- Papel que se rasgue por una columna y deje un borde irregular.
- Un hilo entre una etiqueta y un renglón que siga bien puesto cuando la tira se abre.
- Una cabecera fija mientras se pasan las hojas.
