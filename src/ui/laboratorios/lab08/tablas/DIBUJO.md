# Cómo se dibuja la mesa de las tablas

Un casillero de papel con una regla perforada encima. La regla es lo primero que se mira y lo que más se recuerda: dieciséis ventanitas que se comparan de un golpe con una plantilla, y solo donde la luz pasa por las dos se abre un cajón. En la tabla de listas no hay regla. Hay un hilo que sale del casillero, da la vuelta por media página y acaba en un nodo que no estaba donde uno creía.

## Qué es cada cosa

| Pieza del motor | De qué está hecha | Qué le pasa |
|---|---|---|
| `huella` | Una **tira de papel** con los bits de la huella perforados. Se corta en dos por una línea de puntos: los que dicen el sitio y los siete de la etiqueta | Al empezar una operación, sale de la clave. El trozo del sitio baja hasta su grupo y el de la etiqueta se convierte en la plantilla |
| `control` y `grupos/0` | Una **regla de cartulina** con dieciséis ventanitas por grupo, y en cada una siete agujeros | Al comparar, la plantilla con la etiqueta cae encima de la regla entera. Donde coinciden los siete agujeros pasa la luz |
| `control/19` vacía | La ventanita **sin troquelar**: el cartón todavía está en su sitio | Una búsqueda se para en cuanto ve una |
| `control/4` con lápida | La ventanita **tapada con una etiqueta de cartulina** pegada con dos puntos de cola | No deja pasar la luz y tampoco es cartón sin troquelar. Se distinguen de un vistazo: la lápida sobresale y la vacía está enrasada |
| `casillas/16` | Un **cajón** del casillero, con la clave escrita en la tarjeta de dentro | Solo se abre si su ventanita ha dejado pasar la luz. Una falsa alarma es un cajón que se abre, enseña otra clave y se cierra |
| `cubos/3` | Una **argolla** en el canto del casillero, con la dirección del primer nodo en su chapa de papel | Al tocarla se tensa su hilo |
| `nodos/10370` | Una **ficha suelta** con dos mitades: la clave y el ojal del que sale el hilo siguiente | Está donde la dejó el asignador. Dos fichas seguidas de una lista pueden quedar en los dos extremos de la página, y eso es lo que hay que ver |
| `tabla` | El **casillero**, con el número de casillas grabado en la peana y una marca en el lateral a siete octavos de altura | Cuando las claves llegan a la marca, no entra otra |
| `vieja` | El casillero de antes, **detrás y a media luz** | Las tarjetas pasan de uno a otro. Con listas no se mueve ninguna ficha: se desenganchan los hilos y se cuelgan de las argollas nuevas |
| `memoria/linea-10040` | La **placa de silicio** que hay debajo de cada ocho cajones, con su dirección en el canto | El papel está apoyado en ella. Al faltar en la caché se enciende la placa entera, se haya pedido un cajón u ocho |
| `cache` y `cuentas` | La bandeja de silicio y los palotes a lápiz de la mesa del conjunto disperso | Son las mismas piezas. Quien viene de aquella mesa ya sabe leerlas |

Lo único con luz es el dato. La luz que pasa por los agujeros de la regla es el mismo dato que se está comparando.

## Lo que se toca

- **Buscar**: se tira de la tira de una clave. Se corta sola y cada mitad va a lo suyo.
- **Poner**: se deja una tarjeta sobre el casillero. No se puede elegir cajón: resbala hasta el que le toca.
- **Quitar**: se saca la tarjeta. Según cómo borre la tabla, se pega una lápida, se corren las de detrás o se deja el hueco. En `la-lapida`, dejar el hueco es la segunda historia, y se ve cómo la búsqueda siguiente se para antes de llegar.
- **Cambiar la semilla**: es el sello con el que se perfora la huella. Al girarlo se vuelven a perforar todas y cada clave cambia de sitio.
- **Acortar la etiqueta**: la plantilla tiene siete pestañas que se arrancan por abajo. Con dos agujeros, media regla deja pasar la luz.
- En `libre`, cuatro lengüetas en el borde de la hoja, una por tabla. Las mismas claves se guardan de otra manera.

## Cómo sale del papel y en qué orden se descompone

En reposo es un grabado: la regla arriba, el casillero debajo con tres cajones entreabiertos, la tira de la huella a la izquierda y las placas asomando por la peana. Es el fotograma 5 de `dieciseis-de-un-vistazo`: la clave 61 ha dado una falsa alarma en la casilla 4 y está en la 10.

1. **Sube la tira de la huella** y se parte por los puntos. «Unos bits dicen el grupo. Los otros siete viajan aparte, para reconocer la clave sin ir a verla».
2. **La regla se despega** del casillero y se acerca. «Un byte por casilla. Dieciséis caben en un registro, y una instrucción los compara todos».
3. **La plantilla cae sobre la regla** y la luz pasa por donde coincide. «Sin la regla habría que abrir cajones, y los dieciséis pisan tres líneas de caché».
4. **Se abre el cajón**. «La etiqueta solo dice que puede ser ella. La clave lo confirma».
5. **El casillero se levanta de las placas** y se ven las líneas de 64 bytes: la regla entera cabe en una.

Con listas, el segundo paso es otro: se tira de una argolla y salen las fichas de una en una, cada una cuando ha llegado la anterior.

## Cuando no cabe

Con 256 casillas, el casillero se dobla en ocho estantes y solo queda abierto el que se usa. De los demás se ve el canto, con sus ventanitas, porque cuáles están llenas sí importa. Las fichas de las listas se colocan en la página según su dirección, a escala: el montón es una franja de papel milimetrado, y un salto largo es un hilo largo.

## Dos historias

Una encima de otra, con la misma escala y la misma regla de líneas traídas al pie. En `dieciseis-de-un-vistazo` cambia una sola cosa: en la segunda, la plantilla mide una ventanita y se desliza por las dieciséis, y los palotes se llenan mientras la placa de abajo sigue encendida una sola vez. En `robin-hood`, cada tarjeta lleva detrás una **cinta** hasta el cajón que le tocaba. En la primera tabla hay una cinta larguísima y muchas de nada; en la segunda, todas parecidas, y la suma de las dos es la misma.

## Medidas

**1440 px** (columna de 1080):

- Dieciséis casillas por estante, 60 px cada una: 960 px, con 60 px a cada lado para la peana y la marca de siete octavos.
- Ventanita de 52 × 40 px, con sus siete agujeros de 5 px en dos filas (cuatro y tres). El byte, en hexadecimal, a 13 px, debajo.
- Cajón de 56 × 64 px, con la clave a 22 px y el índice de la casilla a 13 px al pie.
- Tira de la huella: 420 × 44 px, con agujeros de 9 px. La plantilla, 960 × 40, justo la regla.
- Placas de 480 × 22 px, dos por estante, con su dirección a 13 px.
- Listas: argollas de 28 px en una columna de 160 px a la izquierda. El montón ocupa 860 × 420 px, en renglones de 1 KiB: 0,84 px por byte, así que una ficha de 32 bytes mide 27 px de ancho y se amplía a 96 al tocarla.
- Hilos de 2 px, y 4 el que se sigue. Los que no son de la operación, a trazo fino.

**320 px** (columna de 288):

- Dieciséis casillas por estante a 18 px, un grupo a lo ancho. La ventanita mide 16 × 28 y no lleva agujeros dibujados: lleva el byte en hexadecimal a 11 px, girado, y la luz la llena entera al coincidir.
- Al tocar la regla se abre una lupa de papel de cinco casillas a 48 px, con los agujeros. Nada se toca fuera de la lupa por debajo de 44 px de alto.
- La tira de la huella va encima, a 288 × 32, partida en dos renglones: sitio y etiqueta.
- El montón se pliega en renglones de 512 bytes y solo se abren los que pisa la lista. Las fichas, a 44 × 44, con la clave a 13 px y la dirección en la nota al tocarlas.
- Las dos historias, una debajo de otra. La bandeja y los palotes, como en la mesa del conjunto disperso.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido, la plantilla aparece ya encima de la regla y el cajón ya abierto. En papel se imprimen los `fotogramas` de cada escena con su narración; la luz es blanco dentro de la ventanita, y las demás van tramadas. Vacía, lápida y ocupada se distinguen por la forma (enrasada, pegada y con agujeros), nunca por el color.

## El montaje

Una función del estado del motor. `casillas/16` es el cajón y `control/16`, su ventanita, y los dos conservan el identificador aunque cambie la clave. Al mudarse, la tarjeta es de su clave, no del cajón: por eso viaja de `vieja/5` a `casillas/21` y el lector la sigue. Las ventanitas, los cajones vacíos y las placas son `copias`. Con 256 casillas hay unos 60 sólidos y las copias.

## Lo que hay que probar primero

1. Que una lápida no se confunda con una casilla vacía a 320 px. Es la idea de dos escenas.
2. Que se entienda que la plantilla compara las dieciséis a la vez, y que la segunda historia no parezca la misma más despacio.
3. Que en `cuando-se-llena` se vea sin leer nada que las tarjetas cambian de sitio y las fichas no.
