# Dibujo de `lab11/anillo`

## Lo que se ve

Doscientas fotos de verdad y un círculo que las reparte. Cada foto es un paisaje diminuto dibujado con los
dieciséis bytes de su propio MD5: los cuatro primeros, leídos del último al primero, dicen en qué ángulo del círculo
va, y con los otros doce salen la hora del día, la altura del horizonte, dos lomas y el sitio del sol. No hay dos iguales y nadie las ha
dibujado. Señalar una enseña qué byte pinta cada cosa, y así se entiende sin decirlo que el mismo nombre da
siempre el mismo sitio.

La imagen que se queda es la comparación. A la izquierda llega Zamora al círculo, muerde ocho trozos y se
lleva 41 fotos. A la derecha llega a la división y 165 fotos cruzan la mesa de un lado a otro a la vez.

## Las dos partes del dibujo

**El círculo.** Una corona fina. Cada tramo lleva la trama y el color del servidor que lo tiene, y termina en su
punto, que es una marca radial con la inicial de la ciudad. Por fuera, cada foto cuelga de su ángulo con un hilo.
La foto nunca se mueve del círculo, porque su posición no cambia: lo que cambia es la trama de su hilo. Al coger un
punto se levantan con él su tramo y sus fotos.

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

Cada hilo del círculo es la relación `apunta` de una foto con su punto. No se toca por separado.

## De qué está hecho y en qué orden se descompone

El reparto es una idea, así que es de papel: la corona es un disco recortado, los tramos son gajos sueltos encajados
en él, los álbumes son cuadernos cosidos y las fotos, cromos. La única luz es la de las fotos que están viajando.

1. El disco se levanta y se ve que son gajos. «Cada gajo va del punto anterior a este, y es del servidor que puso
   el punto.»
2. Los gajos se separan por servidor: los ocho de Lugo se apilan a un lado y se ve cuánto suman entre todos. «Uno
   es ancho y otro estrecho. Sumados, se compensan.»
3. Se abre un punto: sale la tira con su nombre, `lugo-3`, los dieciséis bytes de su MD5 y los cuatro primeros
   recortados, que son su ángulo.
4. Se coge una foto: sale su propia tira, `foto-17`, con sus cuatro bytes. Un hilo la une al primer punto que hay
   detrás. Girar el disco con el dedo enseña que el hilo salta de punto cuando se llega al siguiente.
5. Con copias, el mismo hilo sigue hasta el segundo y el tercer servidor distinto. Si pasa por un punto de una
   máquina que ya tiene copia, se lo salta y deja escrito por qué.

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

Todo son piezas. Ninguna lleva escrito que se pueda tocar: asoma una pestaña, o se mueve un pelo al pasar por encima.

- Las ciudades que no están en el grupo esperan en un sobre, al margen, cada una con su disco vacío. Se saca una y se
  deja sobre el círculo: `entrar`.
- Cada álbum tiene un cable que acaba en la pared. Al arrancarlo se cae de golpe: `caer`. Se puede arrancar también
  mientras otro entra o se va, y entonces lo que llevaba y aún no había entregado se queda en el suelo.
- Cada álbum tiene una cinta en el lomo. Al tirar de ella se cierra y empieza a entregar: `retirar`.
- El lector que usa el teclado recorre las piezas con las flechas. El cable y la cinta son piezas del álbum.
- En `libre`, los ajustes son el reparto, los puntos por servidor (1, 8, 16, 50, 100), las copias (1 a 3), si se
  saltan las máquinas repetidas y el ritmo. Son las tiras de papel del banco, y todos son configuración, menos los
  servidores, que entran y salen con la máquina en marcha.

## Medidas

Las del contrato: una página ancha deja unos 516 × 670 px, y al dibujo le tocan unos 400 px de alto. En un teléfono son
unos 310 × 480, y 360 para el dibujo.

**Una página, una historia (516 × 400 px).** El círculo a la izquierda, de 236 px de diámetro, con la corona de 14 px y
las marcas de los puntos de 16 px hasta 16 por servidor y de 7 px con más. Las fotos no caben colgadas alrededor: en el
círculo son rayas de 6 px con la trama de su servidor, y el paisaje se ve en el álbum. A la derecha, los álbumes, uno por
fila, en 268 px: la ciudad y la cifra en 60 px, y las fotos en una rejilla de 208 px con fotos de 10 px y 2 px de
separación, 17 por fila. Con cinco servidores cada álbum tiene 80 px, 6 filas y 102 fotos. Los que guardan más ponen las
fotos a 7 px, 23 por fila y 8 filas: 184. Las 200 de `libre` con dos o tres copias, a 6 px, 26 por fila y 9 filas: 234.
Con ocho servidores cada álbum baja a 50 px y las fotos a 5 px. La raya de lo que le tocaría a cada uno se dibuja en
cada fila, a la misma distancia del borde.

**Doble página, dos historias.** Una por página, cada una con las medidas de arriba y las dos avanzando a la vez. Es
como se ven `uno-mas-y-se-mudan-pocas`, `cien-puntos-por-servidor`, `se-va-uno-y-lo-paga-otro`, `tres-copias` y
`dos-copias-una-maquina`. El autor del capítulo tiene que pedir la doble página. Si no hay sitio, van una debajo de otra
y el círculo se reduce a 150 px.

**Teléfono (310 × 360 px).** El círculo de 150 px arriba, con el número de viajes en el centro. Debajo, los álbumes en
200 px: cinco filas de 40 px, con la ciudad y la cifra en 70 px y las fotos a 5 px, 34 por fila y 5 filas, 170. Al tocar
una fila se despega de la hoja y viene hacia el lector, con las fotos a 24 px.

Para leer una foto hay que cogerla: sale a 120 px con su tira de bytes. Con 100 puntos por servidor hay unos 500 puntos y
200 fotos, 700 piezas, y el banco pasa los pasos sin trayecto. El círculo se pinta entonces en un `canvas`, con la lista
paralela de piezas.

## En blanco y negro, en papel y quieto

Cada ciudad tiene trama e inicial además de color: Cádiz lisa, Lugo rayada a 45°, Soria punteada, Teruel cuadrícula,
Zamora rayada a 135°, Burgos a rayas verticales, Huelva a rayas horizontales, Ávila escamas. En papel salen los
fotogramas de la escena con los hilos de las fotos que se acaban de mover en trazo grueso. Con movimiento reducido
las fotos cambian de álbum sin trayecto y dejan medio segundo su contorno donde estaban.
