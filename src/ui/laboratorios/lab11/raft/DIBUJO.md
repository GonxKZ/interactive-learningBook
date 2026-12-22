# Dibujo de `lab11/raft`

## Lo que se ve

Cinco letreros de papel de pie en la página, en círculo, unidos por hilos. Cada servidor es un letrero con una caja
debajo. Por los hilos corren notas dobladas. Cuando una orden queda confirmada, su letra se enciende en el letrero
de quien lo sabe, y es la única luz de la lámina. Al terminar, los cinco dicen la misma palabra.

Lo que se recuerda es un letrero que se contradice con otro: uno dice «AB» y el de al lado, «AC». Pasa cuando se
quita una regla, y con todas puestas no hay manera de conseguirlo.

Ningún servidor de Raft tiene cuerpo: es un acuerdo entre programas. Por eso todo es de papel, y la luz es el dato.

## De qué está hecho

| Pieza | Qué es en el dibujo | Material |
|---|---|---|
| `s1` | Un letrero de pie, con su nombre impreso en el canto. El líder lleva un banderín | `carton` |
| `s1-letrero` | La cara del letrero: una ventanilla recortada por orden. Las aplicadas dejan pasar la luz | `papel`, con `luz` en cada letra encendida |
| `s1-disco` | El cajón de la base. Se abre tirando de su pestaña | `carton` |
| `s1-voto` | Una papeleta con el nombre de a quién votó, clavada en el fondo del cajón | `papel` |
| `s1-entrada-3` | Una ficha de la tira del registro. Lleva la letra grande y el mandato pequeño | `papel`, con la trama de su mandato |
| `s1-plazo` | Una mecha de papel en el borde del letrero que se acorta con el tiempo | `papel` |
| `s1-cuenta-s2` | Una regla de papel que el líder tiene por cada uno, con dos muescas: hasta dónde coinciden y con cuál probará | `papel` |
| `cable-s1-s2` | Un hilo. Cortado, cuelgan los dos cabos | `hilo` |
| `mensaje-s1-s2-3` | Una nota doblada que corre por el hilo. El pliegue dice qué es: esquina doblada, petición de voto; sobre, entradas; triángulo, respuesta | `papel` |
| `cliente` | Un taco de comandas al pie de la página. La comanda contestada lleva un taladro | `papel` |

El mandato se distingue por la trama de la ficha y por el número, nunca solo por el tono.

## En qué orden se descompone y qué se dice

1. **El letrero se despega y se separa de su caja.** «Lo que se ve es lo que ha aplicado. Lo que recuerda está
   debajo.»
2. **Sale el cajón.** «Está en el disco: mandato, voto y registro. Si se apaga, solo queda esto.» Al apagar un
   servidor en esta posición, todo lo demás se dobla y cae, y el cajón se queda.
3. **La tira del registro se desenrolla sobre la página**, ficha a ficha. Cada una dice en cuántos de los cinco está
   y si este servidor sabe que está confirmada. Las cinco tiras quedan alineadas por posición: donde dos registros
   se separan, se ve el escalón.
4. **La papeleta.** «Votó a S3 en el mandato 2. No puede votar a otro hasta que empiece el siguiente.»
5. **Si es líder, sus cuatro reglas** se colocan sobre las tiras de los demás. Al recibir un no, la muesca retrocede
   una posición delante del lector.
6. **La nota abierta.** Tocar una en vuelo la detiene y la despliega: mandato, posición anterior, entradas,
   confirmado. Cada campo señala la pieza de la que salió.

## Lo que se toca

- **Coger una nota** y soltarla en su destino: `entregar`. Tirar de ella hacia atrás: `retrasar`, 1 ms por cada 2 px.
  Sacarla del hilo: `perder`. Rasgarla en dos: `duplicar`.
- **Pasar el dedo de través sobre un hilo**: `cortar`. Juntar los cabos: `reparar`. Dibujar una raya que separe unos
  letreros de otros: `partir`.
- **Tumbar un letrero**: `apagar`. Levantarlo: `encender`. Si antes se le vacía el cajón, vuelve con el disco vacío.
- **Consumir la mecha con el dedo**: `adelantar`.
- **Arrancar una comanda del taco y llevarla a un letrero**: `pedir`. Si no es el líder, se la devuelve.
- **La hoja de las reglas** es una solapa en el margen con las nueve impresas. Tachar una con el lápiz la quita y
  empieza la historia de nuevo. Al pie, «buscar la historia que lo rompe» recorre lo que cabe en cuatro mandatos y
  dice cuántas situaciones ha mirado.
- Con teclado, las piezas se recorren en el orden de la lista de piezas y cada una ofrece sus acciones por su nombre.

## Medidas

**1.440 px** (doble página, 1.280 × 760 px útiles). Los cinco letreros en un círculo de 210 px de radio con centro en
la página izquierda, cada uno de 112 × 64 px, con las notas de 18 px y los hilos de 1,5 px. En la página derecha, las
cinco tiras del registro alineadas, una por fila: 44 px de alto, fichas de 34 px y hasta 13 posiciones, 442 px. La
figura 7 del artículo tiene 12. Al pie, la línea de tiempo en milisegundos a lo ancho de las dos páginas.

**320 px** (una página, 288 px útiles). Los letreros en círculo de 104 px de radio, de 64 × 40 px, con las notas de
12 px y una zona de toque de 44. Debajo, las tiras: fichas de 21 px, 13 posiciones en 273 px, con la letra dentro y
el mandato solo como trama hasta tocarla. Las historias que se comparan van en dos páginas seguidas y avanzan juntas
por el reloj.

Cinco servidores con doce entradas, diez hilos y ocho notas son unas 130 piezas.

## Quieto, impreso y sin color

Los `fotogramas` se imprimen con las notas a mitad de su hilo y una flecha con su hora de salida y de llegada. La
letra encendida es negra sobre blanco; la apagada, hueca. Con movimiento reducido, las notas aparecen en su sitio de
cada paso y dejan medio segundo una marca donde estaban.
