# Cómo se ve `lab02/cache`

Una fila es una línea, en la caché y en la memoria, y las dos llevan la misma regla. Por eso el byte 24 cae siempre en la columna del 24, esté donde esté la línea. De ahí sale todo lo demás: traer una línea es copiar una fila entera, y fallar por columnas es usar un número de cada fila y volver a empezar.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| El programa | `programa`, `programa/linea-N` | Su código, con el renglón que se ejecuta marcado |
| El núcleo | `nucleo` | Lo que lleva sumado o leído, y los ciclos. Debajo, una raya por acceso: baja si acertó y alta si falló |
| La dirección | `direccion` y sus partes | Una tira cortada en dos o tres, con sus bits y el número que dan. Cada trozo tiene su filo: liso el de la etiqueta, doble el del conjunto y de puntos el del byte |
| Un nivel | `nivel-N` | Un bloque de filas con la regla encima. La L2 dice si ha acertado o ha fallado en cuanto se le pregunta |
| Un conjunto | `nivel-N/conjunto-M` | Las filas que comparten número. El que se mira lleva el mismo filo doble que su trozo de la dirección |
| Una vía | `…/via-V` | El hueco. Vacío se ve el papel hundido |
| Una copia | `nivel-N/copia-L` | La fila puesta en su hueco, con la etiqueta delante. El subrayado de la etiqueta es liso si es la que se busca y de puntos si no |
| La próxima en salir | en el valor de la vía | Una punta negra a la izquierda |
| Una línea sucia | en el valor de la vía | La esquina doblada, y en la memoria el número viejo tachado |
| Lo ya usado | | Un trazo gris debajo de cada número que el programa ha pedido desde que entró la línea |
| Lo que va de camino | las partes de `camino` | La fila, entre la L1d y lo que tiene debajo, con una flecha que dice si sube o baja |
| La caché sin conjuntos | `gemela` | Una fila de números de línea, ordenados por cuándo se usaron |
| La memoria | `memoria`, `memoria/linea-L` | Las mismas filas. Una barra al canto dice que hay copia en la L1d, y partida, que solo la hay en la L2 |

Si un programa tiene más de 64 datos, las filas de la memoria se hacen pequeñas y la tinta de cada casilla sube lo que vale su número. En tres matrices van en tres columnas, con su nombre.

Una caché de más de 16 conjuntos no cabe entera. Se ve en pequeño, con una columna por conjunto y un punto por hueco, y debajo salen solo los conjuntos en los que cae el programa. En `ocho-que-se-estorban` es lo que hay que ver: una columna llena y 504 huecos vacíos.

Si en cada línea hay un solo dato, como en `persecucion-de-punteros`, una fila de ocho casillas estaría casi vacía. Ahí cada línea es una ficha, y van varias por renglón.

## Qué se enciende al tocar

Al tocar un trozo de la dirección se enciende lo que elige: el conjunto, las etiquetas con las que se compara o la casilla del byte, en la regla, en la caché y en la memoria. Tocar una línea de la caché enciende la suya de la memoria, y al revés.

En la mesa libre se puede leer la línea de al lado, leer otra que cae en el mismo conjunto y escribir un 99.

## Qué viaja

| Paso | De dónde a dónde |
|---|---|
| Se pide un dato | La dirección sale del renglón que se ejecuta |
| Llega una línea | De la fila de la memoria, o de la L2, a su vía |
| Se echa una sucia | De su vía a su fila de la memoria, antes de que suba la otra |
| Contesta | El número, de su casilla al núcleo |

Con un paso por acceso va todo en el mismo, por ese orden. Con una vuelta del bucle por paso solo viajan las líneas.

## Cuánto ocupa

Nunca más de lo que deja la página. Lo que no cabe se mueve dentro de su ventana, que mide siempre filas enteras y deja a la vista la fila de la que se habla. Donde hay más filas, el borde es una línea quebrada, como en un plano. Encoge primero el código, después la memoria, después la L2, y la L1d la última.

- **Página de portátil, 454 × 278 px.** Las vías van de dos en dos: cada renglón es un conjunto y cada mitad, una vía. La clave de los signos no cabe, y cada pieza dice el suyo al tocarla.
- **Teléfono, 278 × 360 px, o media página en una comparación.** Una vía debajo de otra.
- **Cuatro programas a la vez.** Arriba, por dónde va cada uno, con el mismo reloj. Debajo, cuatro cachés estrechas con las casillas en pequeño: se ve qué se usa y no se leen los números.

En papel no hay ventanas y sale entera.
