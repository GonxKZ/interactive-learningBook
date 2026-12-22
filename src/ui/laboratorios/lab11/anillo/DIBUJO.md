# Dibujo de `lab11/anillo`

## Lo que se ve

Doscientas fotos de verdad y un círculo que las reparte. Cada foto es un paisaje diminuto dibujado con los
dieciséis bytes de su propio MD5: los cuatro primeros dicen en qué ángulo del círculo va, y con los otros doce
salen la hora del día, la altura del horizonte, dos lomas y el sitio del sol. No hay dos iguales y nadie las ha
dibujado. Señalar una enseña qué byte pinta cada cosa, y así se entiende sin decirlo que el mismo nombre da
siempre el mismo sitio.

La imagen que se queda es la comparación. A la izquierda llega Zamora al círculo, muerde ocho trozos y se
lleva 41 fotos. A la derecha llega a la división y 165 fotos cruzan la mesa de un lado a otro a la vez.

## Las dos partes del dibujo

**El círculo.** Una corona fina. Cada tramo lleva la trama y el color del servidor que lo tiene, y termina en su
punto, que es una marca radial con la inicial de la ciudad. Por fuera, cada foto cuelga de su ángulo con un hilo.
La foto nunca se mueve del círculo, porque su posición no cambia: lo que cambia es la trama de su hilo. Un clic en
un punto enciende su tramo y sus fotos.

**Los álbumes.** Uno por servidor, debajo. Dentro, las fotos que guarda, en rejilla. El alto de la rejilla es la
carga, así que el desequilibrio se ve como un perfil de tejados. Una raya cruza todos los álbumes a la altura de lo
que le tocaría a cada uno. Cuando una foto se muda, la que viaja es esta: sale de un álbum y entra en otro
siguiendo el borde del círculo, hacia delante, que es como se busca.

Con el reparto por resto, el círculo se abre en una tira con las posiciones en fila y, debajo, un peine de tantos
dientes como servidores: cada foto cae por el diente de su resto. Al pasar de cuatro dientes a cinco se ve cómo
el peine entero se corre.

## Piezas

| Pieza | Dónde se dibuja |
|---|---|
| `circulo` | La corona |
| `punto-lugo-3` | Su marca radial y el tramo que acaba en ella |
| `servidor-lugo` | Su álbum, con la ciudad, la carga y la raya de lo justo |
| `foto-17`, `foto-17-bis`, `foto-17-ter` | La foto dentro del álbum. Las copias llevan una o dos esquinas dobladas |
| `division` | El peine |
| `mudanza` | El letrero del servidor que entra o sale, con lo que falta |
| `viajes` | El contador del centro del círculo |
| `perdidas` | Una bandeja vacía al final de los álbumes, donde caen los contornos de las fotos perdidas |

Los hilos del círculo no son piezas: son la relación `apunta` de cada foto con su punto.

## De qué está hecho y en qué orden se descompone

El reparto es una idea, así que es de papel: la corona es un disco recortado, los tramos son gajos sueltos encajados
en él, los álbumes son cuadernos cosidos y las fotos, cromos. La única luz es la de las fotos que están viajando.

1. **El disco se levanta** y se ve que son gajos. «Cada gajo va del punto anterior a este, y es del servidor que puso
   el punto.»
2. **Los gajos se separan por servidor**: los ocho de Lugo se apilan a un lado y se ve cuánto suman entre todos. «Uno
   es ancho y otro estrecho. Sumados, se compensan.»
3. **Se abre un punto**: sale la tira con su nombre, `lugo-3`, los dieciséis bytes de su MD5 y los cuatro primeros
   recortados, que son su ángulo.
4. **Se coge una foto**: sale su propia tira, `foto-17`, con sus cuatro bytes. Un hilo la une al primer punto que hay
   detrás. Girar el disco con el dedo enseña que el hilo salta de punto cuando se llega al siguiente.
5. **Con copias**, el mismo hilo sigue hasta el segundo y el tercer servidor distinto. Si pasa por un punto de una
   máquina que ya tiene copia, se lo salta y deja escrito por qué.

## Lo que se toca

- Arrastrar una ciudad de la lista al círculo la mete: `entrar`. Soltarla fuera no hace nada.
- Tirar del enchufe de un álbum la apaga de golpe: `caer`. Pulsar «Retirar» en su letrero: `retirar`.
- Con teclado, cada álbum es un botón con esas dos acciones en su menú.
- En `libre`, los ajustes son el reparto, los puntos por servidor (1, 8, 16, 50, 100), las copias (1 a 3), si se
  saltan las máquinas repetidas y el ritmo. Todos son configuración, menos los servidores, que entran y salen con la
  máquina en marcha.

## Medidas

**1.440 px** (ancho útil 1.280 px, alto 760 px). Círculo de 440 px de diámetro a la izquierda, corona de 18 px,
marcas de 26 px con hasta 16 puntos por servidor y de 12 px con más. Fotos del círculo de 10 px. A la derecha, cinco
álbumes de 144 px con fotos de 24 px en cinco columnas y 4 px de separación: 82 fotos ocupan 17 filas, 476 px. Con
137 fotos, el máximo de las escenas, la rejilla pasa a siete columnas de 16 px y ocupa 400 px. Al comparar, cada
historia usa 624 px: círculo de 300 px y álbumes debajo, de 116 px, con fotos de 14 px.

**320 px** (ancho útil 288 px). Círculo de 264 px con el contador en el centro, sin fotos fuera: sus sitios son
rayas de 1 px. Los álbumes van debajo, uno por fila, en horizontal: la ciudad y la cifra en 72 px y las fotos en una
rejilla de 208 px con fotos de 12 px, que se agranda a 44 px al tocar la fila. Las historias que se comparan van una
debajo de otra y avanzan juntas.

Con 100 puntos por servidor hay unos 500 puntos y 200 fotos, 700 piezas: cabe en SVG. Con 200 puntos y tres copias
se pasa de 800, y entonces el círculo se pinta en un `canvas` con la lista paralela de piezas.

## En blanco y negro, en papel y quieto

Cada ciudad tiene trama e inicial además de color: Cádiz lisa, Lugo rayada a 45°, Soria punteada, Teruel cuadrícula,
Zamora rayada a 135°, Burgos a rayas verticales, Huelva a rayas horizontales, Ávila escamas. En papel salen los
fotogramas de la escena con los hilos de las fotos que se acaban de mover en trazo grueso. Con movimiento reducido
las fotos cambian de álbum sin trayecto y dejan medio segundo su contorno donde estaban.
