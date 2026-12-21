# Cómo se verá la mesa de los bancos

La vista se construye cuando esté decidida la dirección visual (`docs/guias/direccion-visual.md`). Esto fija lo que no depende de ella: qué se ve, dónde está cada cosa, cuánto mide y qué se puede tocar.

## Qué vería alguien que mirase ahí dentro

Un cruce de cables. Arriba salen 32 hilos de cobre, uno por carril. Abajo hay 32 columnas de memoria, una por banco. En medio, una rejilla de 32 × 32 cruces en la que cada carril puede tocar cualquier columna, y una regla que no se puede saltar: en cada pasada, una columna solo deja pasar una palabra.

Ese es el dibujo. No hay puertas ni ventanillas pintadas: la cola se ve porque en una misma columna de la rejilla hay varios cruces y solo uno se cierra.

De arriba abajo, en una sola pieza continua:

1. **Los carriles.** 32 marcas numeradas. Cada una lleva la palabra que pide. Mientras espera es un contorno; cuando recibe su palabra se rellena.
2. **La rejilla de cruces.** Fila = carril, columna = banco. Un punto en cada cruce pedido. Los de la pasada en curso se cierran (punto lleno y cable encendido de arriba abajo); los que esperan quedan como anillo; los ya servidos, como un punto pequeño.
3. **La cola de cada banco.** Una barra de bloques bajo cada columna, un bloque por palabra distinta que le han pedido. Es un histograma que baja un bloque en cada pasada. La altura de la barra más alta es la respuesta a todas las preguntas de la mesa.
4. **La memoria.** 32 columnas por 64 filas: las 2048 palabras del modelo, todas, una celda cada una. Las pedidas se ven encendidas en su sitio. Aquí se entiende el relleno, porque al añadir una columna las filas de la matriz se ven correrse un banco cada una y la columna leída pasa de vertical a diagonal.

Con el paso como deslizador, la rejilla es lo que hace pararse a quien pasa por detrás: de 1 a 64, los 32 puntos dibujan rectas que se pliegan sobre el borde, cada paso con su figura, y al llegar a 16 y a 32 se desploman todos sobre dos columnas y sobre una. Las figuras salen de `carril · paso mod 32`, sin nada añadido.

Debajo del deslizador va la curva medida en la RTX 4070 (`pruebas/lab12/bancos/medidas.json`), con el paso actual marcado. El lector arrastra por la curva y ve arriba por qué hay un pico justo ahí.

## Medidas

**A 1440 px** (hueco ancho, 1040 px útiles):

| Zona | Alto | Detalle |
|---|---|---|
| Carriles | 44 px | 32 columnas de 26 px; número a 12 px, palabra a 13 px en letra de código |
| Rejilla | 416 px | cruces de 26 × 13 px; punto de 9 px |
| Colas | hasta 128 px | bloque de 26 × 4 px; con más de 8 bloques, la altura exacta va escrita encima |
| Memoria | 256 px | celdas de 26 × 4 px |
| Curva y deslizador | 120 px | alineados con la rejilla |

La ficha de la pieza señalada se abre a la derecha, en los 200 px que quedan, sin tapar la rejilla.

**A 320 px** (288 px útiles): 32 columnas de 9 px. Los carriles y la rejilla se mantienen enteros (288 × 256 px, cruces de 9 × 8 px, puntos de 5 px). Los números se escriben de cuatro en cuatro y el señalado siempre. La memoria baja a celdas de 9 × 3 px. Se toca por filas: al apoyar el dedo se elige el carril más cercano, y arrastrar en horizontal cambia su palabra de banco en banco. El objetivo táctil es la fila entera, de 288 px de ancho, y con el dedo puesto una lupa enseña a doble tamaño las tres filas de alrededor.

## Qué se toca

- **Un carril de la rejilla**, arrastrando en horizontal: pide la palabra de otro banco (`pintar`). En vertical dentro de la memoria: la misma columna, otra fila.
- **El borde derecho de la matriz**, tirando: añade o quita columnas de relleno (`rellenar`). Las filas se corren mientras se tira.
- **La curva medida**, arrastrando: cambia el paso (`elegir`).
- **El dado**: `sortear`.
- **Una barra de la cola**: sirve una pasada. Pulsar dos veces, todas.

Teclado: la rejilla es una lista de 32 filas; arriba y abajo eligen carril, izquierda y derecha cambian de banco, Mayúsculas salta de ocho en ocho, Intro sirve una pasada.

## Movimiento

- En cada pasada, un pulso baja por el cable de cada cruce cerrado hasta la columna, y la palabra sube hasta su carril. Una palabra que piden varios carriles sube una vez y se reparte en el cruce: se ve que es una sola lectura.
- Las barras de la cola bajan un bloque a la vez que se cierra su cruce.
- Al cambiar el paso, los puntos se deslizan por su fila con un resorte que se puede interrumpir. Con movimiento reducido, saltan.

## Sin color

Pedida, servida y en curso se distinguen por la forma: anillo, punto pequeño, punto lleno con cable. La cola usa altura. La palabra compartida por varios carriles lleva un trazo que une sus cruces.

## Piezas

La vista dibuja unas 2200 celdas, así que la memoria va en `canvas` y los carriles, los cruces pedidos y las barras en SVG, con los identificadores del motor: `carril-5`, `banco-5`, `banco-5/palabra-37`, `pasada-2`. La lista paralela para el lector de pantalla recorre los 32 carriles con el `valor` que da `examinar`: «Carril 16. Espera la palabra 32 del banco 0».

## En papel

Los `fotogramas` de cada escena: la petición antes de servir y la última pasada, una al lado de otra, y debajo la curva medida entera.
