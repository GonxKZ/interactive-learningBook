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
| `s1-cuenta-s2` | Una regla de papel que el líder tiene por cada uno, con dos muescas: hasta dónde le ha confirmado que coinciden y desde cuál le mandará. Dice lo que el líder cree, aunque el otro haya vuelto con el cajón vacío | `papel` |
| `cable-s1-s2` | Un hilo. Cortado, cuelgan los dos cabos. Una nota que sale por él llega al cabo y cae, y quien la mandó no se inmuta | `hilo` |
| `mensaje-s1-s2-3` | Una nota doblada que corre por el hilo. El pliegue dice qué es: esquina doblada, petición de voto; sobre, entradas; triángulo, respuesta | `papel` |
| `cliente` | Un taco de comandas al pie de la página. La comanda contestada lleva un taladro, y lo conserva aunque su orden se pierda: queda una comanda taladrada con una letra que ya no está en ninguna tira | `papel` |

El mandato se distingue por la trama de la ficha y por el número, nunca solo por el tono.

## En qué orden se descompone y qué se dice

1. El letrero se despega y se separa de su caja. «Lo que se ve es lo que ha aplicado. Lo que recuerda está
   debajo.»
2. Sale el cajón. «Está en el disco: mandato, voto y registro. Si se apaga, solo queda esto.» Al apagar un
   servidor en esta posición, todo lo demás se dobla y cae, y el cajón se queda.
3. La tira del registro se desenrolla sobre la página, ficha a ficha. Cada una dice en cuántos de los cinco está
   y si este servidor sabe que está confirmada. Las cinco tiras quedan alineadas por posición: donde dos registros
   se separan, se ve el escalón.
4. La papeleta. «Votó a S3 en el mandato 2. No puede votar a otro hasta que empiece el siguiente.»
5. Si es líder, sus cuatro reglas se colocan sobre las tiras de los demás. Al recibir un no, la muesca retrocede
   una posición delante del lector. Si el no es de alguien que ya le había confirmado esa posición, la muesca no se
   mueve, y la tira de debajo se ve vacía.
6. La nota abierta. Tocar una en vuelo la detiene y la despliega: mandato, posición anterior, entradas,
   confirmado. Cada campo señala la pieza de la que salió.

## Lo que se toca

- Coger una nota y soltarla en su destino: `entregar`. Tirar de ella hacia atrás: `retrasar`, 1 ms por cada 2 px.
  Sacarla del hilo: `perder`. Rasgarla en dos: `duplicar`.
- Pasar el dedo de través sobre un hilo: `cortar`. Juntar los cabos: `reparar`. Dibujar una raya que separe unos
  letreros de otros: `partir`.
- Tumbar un letrero: `apagar`. Las notas que iban hacia él caen al llegar. Levantarlo: `encender`. Si antes se le vacía el cajón, vuelve con el disco vacío.
- Consumir la mecha con el dedo: `adelantar`.
- Arrancar una comanda del taco y llevarla a un letrero: `pedir`. Si no es el líder, se la devuelve.
- La hoja de las reglas es una solapa en el margen con las nueve impresas. Tachar una con el lápiz la quita y
  empieza la historia de nuevo. De debajo de la regla tachada asoma entonces una tira doblada, la historia que lo rompe:
  al tirar de ella se recorre lo que cabe en cuatro mandatos, y en el margen queda escrito cuántas situaciones se han
  mirado.
- Con teclado, las piezas se recorren en el orden de la lista de piezas y cada una ofrece sus acciones por su nombre.

## Medidas

Las del contrato: una página ancha deja unos 516 × 670 px, y al dibujo le tocan unos 400 px de alto. En un teléfono son
unos 310 × 480, y 360 para el dibujo.

Una página, una historia (516 × 400 px). A la izquierda, en 212 px, los cinco letreros en un círculo de 72 px de
radio. Cada uno mide 72 × 44 px y su cajón, 14 más. Entre dos vecinos quedan 85 px de centro a centro, así que no se
tocan. Las notas miden 14 px y los hilos, 1,5. A la derecha, en 292 px, las cinco tiras del registro alineadas, una por
fila de 44 px: el nombre en 24 px y fichas de 20 px hasta 13 posiciones, 284 px. La figura 7 del artículo tiene 12.
Debajo de las tiras, la línea de tiempo en milisegundos, de 40 px de alto y a lo ancho de la página.

Doble página, dos historias. Una por página, cada una con las medidas de arriba, y las dos avanzan juntas por el
reloj. El autor del capítulo tiene que pedir la doble página. Si no hay sitio, van en dos páginas seguidas.

Teléfono (310 × 360 px). Los letreros arriba, con el mismo círculo, en 188 px de alto. Debajo, las tiras: cinco filas
de 26 px, con el nombre en 24 y fichas de 21, 13 posiciones en 273 px, con la letra dentro y el mandato solo como trama
hasta tocarla. Quedan 42 px para la línea de tiempo.

Lo que se toca mide 44 px como poco: una nota de 14 px tiene alrededor una zona sensible, y si dos se pisan gana la que
está más cerca del dedo. Cinco servidores con doce entradas, diez hilos y ocho notas son unas 130 piezas.

## Quieto, impreso y sin color

Los `fotogramas` se imprimen con las notas a mitad de su hilo y una flecha con su hora de salida y de llegada. La
letra encendida es negra sobre blanco; la apagada, hueca. Con movimiento reducido, las notas aparecen en su sitio de
cada paso y dejan medio segundo una marca donde estaban.
