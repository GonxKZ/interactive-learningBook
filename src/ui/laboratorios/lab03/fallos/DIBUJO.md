# Cómo se dibuja `lab03/fallos`

Diseño por escrito, según `DIRECCION.md`: es una lámina de un libro, y lo que no tiene cuerpo se hace de papel. Cada sólido lleva el identificador de una pieza que ya existe en el motor o sale de un dato de `hechos`.

## La idea

**Un proceso es una hoja de papel, y la memoria, unas tarjetas que están debajo. Reservar dibuja una ventana a lápiz. Tocarla la recorta.**

La hoja de cada proceso lleva sus regiones como filas de ventanas. Mientras nadie usa una página, su ventana es un contorno de puntos con su dirección al lado: por mucho que se toque el papel, detrás no hay nada. La primera vez que el programa la usa, el sistema operativo recorta el contorno y desliza una tarjeta debajo. Desde entonces se mira por la ventana y se ve lo que hay en el marco.

Con ese gesto se entiende cada cosa de la mesa:

- **Reservar** solo gasta lápiz. La pila de tarjetas libres no baja.
- **La página de ceros** es un pliego blanco que ocupa todo el fondo. Leer donde nadie ha escrito recorta la ventana y deja ver el pliego. Cuatro ventanas, un solo pliego.
- **El permiso** es un papel vegetal pegado en la ventana. A través de él se lee, pero no se puede escribir. Escribir lo rasga, y el sistema operativo tiene que venir.
- **`fork`** pone la hoja del hijo encima de la del padre, con las mismas ventanas recortadas en los mismos sitios: por las dos se ve la misma tarjeta. Y pega vegetal en las dos.
- **Copiar al escribir**: al rasgarse un vegetal, la tarjeta se calca en otra y la copia se desliza debajo de esa hoja. La otra hoja sigue viendo la original.
- **Un archivo** es un cuadernillo aparte, en el margen. Un fallo mayor arranca de él un calco y lo trae hasta la mesa. Uno menor encuentra el calco ya puesto.
- **Una dirección de nadie** es papel liso, sin contorno. El que quiere recortar ahí rompe la hoja, y la hoja entera se retira.

Los datos son lo único con luz: brillan lo escrito en las tarjetas y lo que se está copiando.

## Qué hay en la lámina

| Pieza | De qué está hecha |
|---|---|
| `proceso-a` | La hoja, con su letra en una pestaña. Terminada por una señal, queda rasgada y vuelta, con el nombre de la señal. |
| `proceso-a/datos` | Una fila de ventanas con su nombre al margen. Trazo a lápiz si es privada, a tinta si es compartida. De un archivo, un cordel la une al cuadernillo. |
| `proceso-a/datos/pagina-1` | La ventana: de puntos, recortada o recortada con vegetal. |
| `ram` y `ram/marco-3` | La bandeja de debajo y sus tarjetas numeradas. Una tarjeta libre está boca abajo. |
| `ram/ceros` | El pliego blanco del fondo. Es más grande que cualquier tarjeta y no tiene número. |
| `archivo-notas-txt/pagina-0` | Una hoja del cuadernillo. Si la memoria tiene algo más nuevo, su esquina está doblada. |
| `fallo` | Las tijeras y la mano del sistema operativo. Solo están mientras se atiende un fallo, y su sitio dice por qué fase va: sobre la hoja (qué región es), sobre la bandeja (qué marco), sobre la ventana (apuntarlo) y fuera (repetir). |
| `cuentas` | Al pie, tres tiras del mismo ancho por página, una debajo de otra: reservado a lápiz, comprometido rayado y residente relleno. Se comparan de un vistazo. |

## Cómo se descompone

Al tocar la lámina se levanta en este orden, y cada pieza trae su texto (la `explicacion` de `examinar`):

1. Las hojas de los procesos se separan de la mesa y entre sí. De canto se ve qué ventanas están recortadas.
2. Los vegetales se despegan de sus ventanas y quedan flotando delante.
3. Las tarjetas suben de la bandeja. De cada una salen hilos rectos hasta las ventanas por las que se ve: uno si es de un proceso, dos o tres si se comparte. Ahí se cuentan Rss y Pss.
4. Debajo queda el pliego de ceros, con sus hilos.
5. Al lado se abre el cuadernillo del archivo, cada hoja frente al calco que hay en la bandeja.

Tocar una pieza suelta dice qué es, de qué depende (`relaciones`) y qué orden la dejó así.

## Qué se mueve

- **Un fallo menor**: las tijeras recorren el contorno, la tarjeta se desliza y las tijeras se van. El programa, un lápiz apoyado en la ventana, espera quieto y después escribe.
- **Un fallo mayor**: lo mismo, con el viaje al cuadernillo en medio. El lápiz espera mucho más, y no hay ninguna animación que lo disimule: se queda parado.
- **Las vecinas**: las tijeras cortan de una vez toda la fila que tiene ya su calco en la bandeja.
- **`fork`**: la hoja nueva cae encima de la otra y todas las ventanas coinciden.
- **Devolver** (`olvidar`): la tarjeta vuelve a la bandeja boca abajo y la ventana se cierra. El contorno de puntos sigue ahí. **Soltar** borra también el contorno.
- **Quedarse sin tarjetas**: la bandeja está vacía, y la mano retira entera la hoja con más ventanas recortadas.

Los resortes se interrumpen si el lector da otro paso. Con movimiento reducido el estado cambia de golpe y el último cambio queda marcado con un contorno.

## Qué se toca

- Una ventana: el programa la lee. Mantener pulsado o la tecla `e`, para escribir en ella. En el papel liso también se puede, y termina mal.
- El borde de la hoja: arrastrar dibuja una región nueva (`reservar`). Al soltar se elige si es de un archivo y si se comparte.
- La pestaña del proceso: `fork` y `terminar`.
- Una fila: `soltar`. Una ventana recortada, arrastrada hacia fuera: `olvidar`.
- Una hoja del cuadernillo: la lee otro programa (`leer-de-fuera`), y su calco se queda en la bandeja.
- En `libre`, una tarjeta más o una menos en la bandeja y la regla del compromiso. Las dos cosas empiezan una historia nueva.
- Antes de revelar, en `rss-frente-a-pss`, el lector señala las tarjetas que cree que hay: es su apuesta.

## Medidas

**1440 px**, doble página con 1120 px útiles. A la izquierda, la hoja del proceso, de 560 px, con ventanas de 72 × 48 px y filas de hasta diez (de 48 px si pasa de siete). A la derecha, la bandeja, de 392 px, con tarjetas de 88 × 56 px en cuatro columnas: caben 16. El cuadernillo, de 136 px, va en el margen exterior. Con dos o tres procesos, las hojas se escalonan 40 px en diagonal, y tocar una pestaña trae la suya delante. En las comparaciones, una historia encima de otra con la misma escala.

**320 px**, una página con 288 px útiles. La hoja ocupa el ancho, con ventanas de 52 × 44 px, cinco por fila, que es también la zona táctil. La bandeja va debajo, con cuatro tarjetas de 64 × 44 px por fila. El cuadernillo se queda plegado como una lengüeta de 44 px a la derecha y se abre al tocarlo o al empezar un fallo mayor. Con varios procesos se ve una hoja cada vez, y las pestañas de las otras asoman arriba. Los hilos solo se dibujan para la ventana o la tarjeta que se toca. Las comparaciones van una debajo de otra.

De una región de más de 64 páginas solo existen como piezas las que tienen algo. La fila se dibuja con un corte de papel en medio y el número de páginas que faltan.

## En reposo, en papel y sin ver

En reposo es un grabado de la hoja y la bandeja, con cada ventana en su estado. Puntos, corte y vegetal se distinguen en blanco y negro. El color solo dice de qué proceso es cada hoja, que además lleva su letra. Con teclado, las flechas recorren las ventanas, el tabulador pasa a la bandeja y al cuadernillo, e Intro abre la ficha. Quien no lo ve recibe los textos de `pruebas/lab03/fallos/relatos/`.

Como mucho hay 16 ventanas por proceso, tres procesos, 16 tarjetas y 8 hojas de archivo: menos de 100 piezas.
