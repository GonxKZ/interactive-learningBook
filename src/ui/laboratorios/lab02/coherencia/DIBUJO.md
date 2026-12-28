# Cómo se ve `lab02/coherencia`

Sigue la dirección «un libro animado», como `lab02/cache`, y comparte con ella el material, la unidad y la hoja que hace de línea. La vista es `montaje(estado) → sólidos`, y todo sale de `examinar`.

## La imagen que se queda

**Una hoja y un solo lápiz.** Cada línea es una hoja de papel con sus números impresos. Puede haber varias hojas iguales, una por caché, y entonces ninguna lleva lápiz. Para escribir hace falta el lápiz, y solo lo lleva una hoja cuando es la única. Cuando un núcleo lo pide, las demás se dan la vuelta y quedan boca abajo.

Con eso los cinco estados se leen en el papel sin saber qué letra tienen. Son tres cosas que se ven:

- el **lápiz**, si la copia es la única;
- la **esquina doblada**, si esta copia responde de que la memoria esté atrasada (la misma señal que la línea sucia de `lab02/cache`);
- la **lengüeta levantada**, si es esta copia la que contesta cuando alguien la pide.

| Estado | Lápiz | Esquina doblada | Lengüeta levantada | Hoja |
|---|---|---|---|---|
| M | sí | sí | sí | boca arriba |
| O | no | sí | sí | boca arriba |
| E | sí | no | sí | boca arriba |
| S | no | no | no | boca arriba |
| I | no | no | no | boca abajo, o no hay hoja |

La letra va impresa en la lengüeta. Quien no la recuerde la puede deducir, que es lo que se quiere enseñar.

## De qué está hecho

| Qué | Pieza | Sólido y material |
|---|---|---|
| Un núcleo | `nucleo-N` | Una losa pequeña de `silicio` con su bandeja delante. La bandeja es su caché |
| Una copia | `nucleo-N/linea-L` | Una `hoja` de `papel` en la bandeja, con la proporción 8 a 1 de los 64 bytes. La lengüeta sale por arriba |
| Una variable | `…/dato-V` | Una casilla de la hoja, de un octavo de ancho, con su nombre y su número |
| El resto de la línea | `…/resto` | Las casillas que nadie usa, en blanco. Viajan con las otras, y por eso se dibujan |
| Una copia caducada | «caducado» en el valor | La hoja boca abajo. Su número se transparenta, al revés |
| El bus | `red` | Un cordón de lado a lado que pasa por una anilla en cada núcleo y en la memoria. Lo que cuelga de él pasa por delante de todos |
| La red, con directorio | `red` | No hay cordón. Entre los que hablan se tiende un hilo, y solo entre ellos |
| Un mensaje | `mensaje-N` | Un volante de `papel` con su nombre (`GetS`, `GetM`, `Inv`…). Si lleva datos, lo que viaja es la propia hoja |
| La memoria | `memoria`, `memoria/linea-L` | El archivador de `carton` de `lab02/cache`, con una hoja por línea. Si está atrasada, su hoja está inclinada hacia atrás |
| Lo que sabe el directorio | el valor y las partes de `memoria/linea-L` | Una ficha delante de cada hoja, con una muesca por núcleo. De la muesca de quien la tiene sale un hilo hasta su hoja |
| La tabla | `tabla`, `tabla/m/leer`… | Impresa en la página, sin relieve. Encima corre una ventana de `papel` con un troquel del tamaño de una casilla |
| El programa | `nucleo-N/programa/K` | El código, sobre cada núcleo. Se subraya la línea que se está haciendo |

La única luz es la del dato que se lee o se escribe. El mensaje no brilla: se ve porque se mueve.

## Medidas del montaje

La unidad es la de `lab02/cache`, lo que ocupa un byte a lo ancho. Una hoja mide 64 × 1,2 × 7.

- Núcleo `n` de `N`: `en: [(n − (N − 1) / 2) × 84, 0, 0]`. Con cuatro, dos filas de dos: en una sola no se leen los números.
- Varias líneas en la misma bandeja: una detrás de otra, cada 10 unidades, con las lengüetas escalonadas.
- El cordón va 14 por detrás de las bandejas y a 8 de altura. La memoria, 34 por detrás.
- Pose del grabado: `grados: 0, altura: 52`. Se mira de frente, porque lo que importa es comparar las hojas entre sí.

## Los cuatro momentos

1. **Tinta.** Los núcleos con sus hojas, el cordón y el archivador. En el fotograma se distinguen las hojas boca arriba de las que están boca abajo, y se lee qué número tiene cada una.
2. **Se levanta.** Sube el archivador, después las bandejas, y el cordón se tensa entre todos.
3. **Se descompone.** De cada hoja se separan la lengüeta con la letra, el lápiz si lo hay y las ocho casillas. Al lado de cada cosa, su `explicacion`.
4. **Funciona.** Un paso del motor, un gesto. Con `ritmo: 'mensaje'` se ve cada volante. Con `'operacion'`, solo dónde acaba la hoja.

## Qué se mueve con cada paso

| Lo que pasa | Qué se ve | Tiempo |
|---|---|---|
| Lee o escribe sin preguntar | Se enciende la casilla. Al escribir, el número gira y la esquina se dobla. De E a M no se mueve nada más, y se nota que el cordón está quieto | 0,4 s |
| Sale una petición | El volante se cuelga del cordón y recorre todas las anillas. Cada caché levanta su hoja, si la tiene, y mira. Con directorio va derecho al archivador | 0,7 s |
| Contesta una caché | Baja su lengüeta y sale la hoja que viaja. Si se queda copia, se ve despegarse una de otra. Si no, se va la misma | 0,8 s |
| Contesta la memoria | Del archivador se despega una copia | 0,8 s |
| Se invalida una copia | La hoja se da la vuelta en su bandeja. Si tenía lápiz, el lápiz ya va de camino | 0,4 s |
| Reenvío, invalidación y acuse del directorio | Hilos que se tienden de uno en uno, y un volante por cada hilo. Los acuses vuelven a quien pidió, que no escribe hasta que los tiene todos | 0,6 s cada uno |
| La memoria se pone al día | La hoja del archivador vuelve a ponerse derecha y su número gira | 0,5 s |
| Se usa una casilla de la tabla | La ventana corre hasta ella. Si se usan dos, dos ventanas | a la vez que lo demás |

La hoja que viaja es la misma pieza antes de salir, por el camino y al llegar, porque el motor le conserva el `id` (`nucleo-N/linea-L`, con un mensaje por `padre`).

## Cada escena

| Escena | Lo que hay que ver sin leer nada |
|---|---|
| `dos-lectores` | Dos hojas iguales, ningún lápiz. En la segunda lectura no se mueve el cordón |
| `alguien-escribe` | La hoja del 1 se da la vuelta. Cuando vuelve a leer, la que le llega sale de la bandeja de al lado |
| `sin-avisar-a-nadie` | Dos dibujos iguales. En uno el cordón se mueve ocho veces y en el otro cuatro |
| `dos-contadores-una-linea` | Una hoja que va y viene. En cada bandeja solo se enciende su casilla, y la otra viaja sin que la mire nadie |
| `dos-contadores-dos-lineas` | Dos hojas quietas, cada una con su lápiz |
| `falso-compartir-mesi` | Las dos cosas anteriores a la vez, con el mismo reloj. A la izquierda no para, a la derecha no se mueve nada desde el tercer paso |
| `el-que-tiene-el-dato` | La esquina doblada que no se endereza. Con MOESI, la hoja del archivador sigue inclinada hasta el final y todas las copias salen de la misma bandeja |
| `muchos-nucleos` | Cuántas hojas se levantan para mirar. Con el cordón, las de todos. Con el directorio, una |
| `libre` | Todo, con la tabla delante |

## Con las manos

- Tocar una casilla de una hoja hace que ese núcleo la lea. Escribir un número encima la escribe. Son las acciones `pedir` del motor.
- Tirar de la hoja fuera de la bandeja la echa. Si estaba atrasada la memoria, se ve bajar.
- Tocar un núcleo le da el turno. Así se construye el orden que uno quiera, y se puede buscar el que menos mueve la línea.
- Tocar una casilla de la tabla señala las copias que están en ese estado, y al revés.
- Con teclado: las piezas se recorren en el orden de `piezas` y `partes`, Intro abre y Escape sale. Las letras L y E, sobre una casilla, leen y escriben.

## Medidas en la página

**A 1440 px.** El montaje ocupa 880 × 520 y la tabla va debajo, impresa a todo el ancho de la columna, con la narración al lado. En una comparación, dos montajes de 580 px con el mismo reloj y una sola tabla entre los dos si el protocolo es el mismo.

**A 320 px.** Con tres o cuatro núcleos no cabe todo a lo ancho, y se desliza con el dedo. Si además la pantalla es baja, o la letra va al doble, la tabla pasa al lado de la máquina. Cada una ocupa entonces todo el ancho, porque un trozo de tabla que asoma por el borde no se puede leer. Ningún rótulo baja de 11 px, y lo que se toca mide 24 px o más.

## Sin algo

- **Sin movimiento:** los mismos estados sin trayecto. Lo que ha cambiado lleva un filete durante un segundo, y queda escrito de dónde ha salido la hoja.
- **Sin WebGL o impreso:** los `fotogramas` de la escena, en tinta, con su narración debajo.
- **Sin color:** el lápiz, la esquina, la lengüeta y la cara de la hoja se distinguen por la forma. La letra está siempre.
- **Sin ver la pantalla:** la narración dice quién pide, quién contesta y cómo queda cada copia.
