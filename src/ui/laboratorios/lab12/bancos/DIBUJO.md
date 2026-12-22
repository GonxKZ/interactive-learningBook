# Cómo se verá la mesa de los bancos

Es una lámina desplegable del libro, a doble página: en reposo, un grabado; al tocar una pieza, se levanta de la hoja. Aquí queda fijado qué se ve, cuánto mide y qué se toca. El dibujo se escribirá como un montaje del motor (`estado → sólidos`), con los identificadores de `bancos/motor.ts`.

## Qué vería alguien que mirase ahí dentro

Un cruce de cables. Arriba salen 32 hilos de cobre, uno por carril. Abajo hay 32 columnas de memoria, una por banco. En medio, una rejilla de 32 × 32 cruces en la que cada carril puede tocar cualquier columna, y una regla que no se puede saltar: en cada pasada, una columna solo deja salir una palabra.

La cola se ve porque en una misma columna de la rejilla hay varios cruces y solo uno se cierra. No hace falta dibujar a nadie esperando.

De arriba abajo, en una sola pieza continua:

1. **Los carriles.** 32 marcas numeradas, cada una con la palabra que pide. Mientras espera es un contorno; cuando recibe su palabra se rellena.
2. **La rejilla de cruces.** Fila = carril, columna = banco. Un punto en cada cruce pedido. Los de la pasada en curso se cierran, con el cable encendido de arriba abajo; los que esperan quedan como anillo; los ya servidos, como un punto pequeño.
3. **La cola de cada banco.** Un montón de fichas de papel bajo cada columna, una por palabra distinta que le han pedido. Baja una en cada pasada. La altura del montón más alto contesta todas las preguntas de la mesa.
4. **La memoria.** 32 columnas por 64 filas: las 2048 palabras del modelo, una celda cada una. Las pedidas van en su sitio con el color de los datos. Aquí se entiende el relleno: al añadir una columna, cada fila de la matriz se corre un banco y la columna que se lee pasa de vertical a diagonal.

Al cambiar el paso, los 32 puntos de la rejilla dibujan rectas que se pliegan sobre el borde, cada paso con su figura, y al llegar a 16 y a 32 se desploman sobre dos columnas y sobre una. Las figuras salen de `carril · paso mod 32`, sin nada añadido. Es la imagen con la que se queda quien pasa la hoja.

Al pie va impresa la curva medida en la RTX 4070 Laptop (`pruebas/lab12/bancos/medidas.json`), con una muesca en el paso que se está viendo. La nota al margen dice con qué se midió: 16 warps que repiten la misma carga.

## De qué está hecho

- Los cables, de cobre. Las columnas de memoria, de silicio, en corte. La rejilla de cruces existe en el chip, pero NVIDIA no publica cómo es: se dibuja como un esquema y el rótulo lo dice.
- Las colas son de papel, porque en el chip no hay fichas: son una manera de contar.
- Los datos, en el color de acento, solo mientras alguien los pide o los usa.

## Medidas

**A 1440 px** (doble página, 1200 px útiles; la lámina ocupa 1040 y el margen, 160):

| Zona | Alto | Detalle |
|---|---|---|
| Carriles | 44 px | 32 columnas de 26 px; número a 12 px, palabra a 13 px en letra de código |
| Rejilla | 416 px | cruces de 26 × 13 px; punto de 9 px |
| Colas | hasta 128 px | ficha de 26 × 4 px; con más de 8, la altura exacta va escrita encima |
| Memoria | 256 px | celdas de 26 × 4 px |
| Curva | 120 px | alineada con la rejilla |

Lo que se cuenta de la pieza tocada se escribe en el margen, a su altura y unido a ella por un filete.

**A 320 px** (288 px útiles): 32 columnas de 9 px. Los carriles y la rejilla se mantienen enteros (288 × 256 px, cruces de 9 × 8 px, puntos de 5 px). Los números se escriben de cuatro en cuatro y el señalado siempre. La memoria baja a celdas de 9 × 3 px. Se toca por filas: al apoyar el dedo se elige el carril más cercano, y arrastrar en horizontal cambia su palabra de banco en banco. Lo que se puede tocar es la fila entera, de 288 px de ancho, y con el dedo puesto una lente de papel enseña a doble tamaño las tres filas de alrededor. Lo que se cuenta va debajo de la rejilla.

## Qué se toca

- **El hilo de un carril**, tirando de él en horizontal: pide la palabra de otro banco (`pintar`). En vertical, dentro de la memoria: la misma columna, otra fila.
- **El borde derecho de la matriz**, tirando: añade o quita columnas de relleno (`rellenar`). Las filas se corren mientras se tira. Si la matriz ya tiene las filas barajadas, el borde no cede, y al lado se lee por qué.
- **La tira del paso**, un papel que asoma bajo la curva y se desliza por ella: cambia el paso (`elegir`), y la rejilla se pliega a la vez.
- **El mazo de peticiones**, en la esquina: al coger una hoja, cada carril pide una palabra al azar (`sortear`).
- **El montón de un banco**: sirve una pasada (`servir`). Mantenerlo apretado sirve las que quedan (`servir-todas`).

Con teclado: arriba y abajo eligen carril, izquierda y derecha cambian de banco, `Mayúsculas` salta de ocho en ocho, `Intro` sirve una pasada. La lista paralela para el lector de pantalla recorre los 32 carriles con el `valor` que da `examinar`: «Carril 16. Espera la palabra 32 del banco 0».

## Movimiento

- En cada pasada, un pulso baja por el cable de cada cruce cerrado hasta la columna, y la palabra sube hasta su carril. Una palabra que piden varios carriles sube una vez y se reparte en el cruce: se ve que es una sola lectura.
- Los montones bajan una ficha a la vez que se cierra su cruce.
- Al cambiar el paso, los puntos se deslizan por su fila con un resorte que se puede interrumpir. Con movimiento reducido, cambian de sitio sin trayecto.
- Si se cambia la petición a medias, los carriles servidos se vacían a la vez, antes de que se mueva ningún hilo. Es otra carga, y se tiene que notar.

## Sin color

Pedida, servida y en curso se distinguen por la forma: anillo, punto pequeño y punto lleno con cable. La cola usa la altura. La palabra que comparten varios carriles lleva un trazo que une sus cruces.

## Piezas

La memoria tiene 2048 celdas y va en un solo lienzo. Los carriles, los cruces pedidos y los montones se dibujan uno a uno, con los identificadores del motor: `carril-5`, `banco-5`, `banco-5/palabra-37`, `pasada-2`.

## Casos que tiene que pasar

Cada uno será una prueba de la geometría (`geometria.ts`), y los marcados con ▣, también una captura.

| Estado | Qué tiene que verse |
|---|---|
| Paso 1, sin servir ▣ | 32 anillos en la diagonal y todos los montones de una ficha |
| Paso 0 desde la palabra 5 ▣ | 32 anillos en la columna 5, unidos por un trazo, y una sola ficha |
| Paso 32, tras 10 pasadas ▣ | la columna 0 con 10 puntos pequeños y 22 anillos; el montón mide 22 |
| Columna 0 con 0, 1 y 4 de relleno | la columna leída, vertical; en diagonal; y en una diagonal que da cuatro vueltas |
| Columna 0 barajada | la diagonal, con la matriz del mismo ancho que sin relleno |
| Petición a medias a la que se le cambia un carril | ningún punto pequeño, y el montón de cada banco otra vez entero |
| Cuatro palabras de un banco con pocos carriles y una de otro con muchos | el montón más alto es el del primero, aunque su columna tenga menos anillos |
| Todo lo anterior a 320 px | nada se sale de los 288 px, y cada fila se puede tocar |

## En papel

Los `fotogramas` de cada escena: la petición antes de servir y la última pasada, una al lado de otra, y debajo la curva medida entera.
