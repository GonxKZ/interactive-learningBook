# Cómo se dibuja «Cien clientes y un solo hilo»

Nada de esto tiene cuerpo, así que todo es de papel. Menos una cosa: el hilo es un hilo de coser, con su aguja. Cuando trabaja está tenso. Cuando duerme se afloja, con la aguja clavada en aquello a lo que espera. La única luz es la del dato: la petición que ha llegado y nadie ha contestado.

La imagen que hay que recordar es la de `el-que-lo-atasca-todo`: la aguja clavada en el cajón del disco y once ventanas encendidas a las que no va nadie.

## Qué hay en la página

Son dos hojas, una encima de otra. La de arriba es el **sistema** y la de abajo, el **programa**. Entre las dos no hay ningún paso hecho. Para cruzar, la aguja tiene que atravesar el papel, y cada vez que lo atraviesa deja un agujero: **una llamada al sistema es un agujero**. Al acabar se cuentan de un vistazo, 28 en una hoja y 8 en la otra, y esa es la respuesta de `avisame-cuando-este`.

- **Cien ventanas** recortadas en la hoja del sistema, diez filas de diez. Cada una es una conexión. Detrás tienen papel vegetal: cuando llega algo se enciende, pero no se puede leer, porque el programa todavía no lo tiene. Una ventana callada es solo su recorte.
- **La petición** es una tira escrita. Mide lo que ocupa: 300 bytes caben en el sobre, y 900 no. La parte que no cabe se queda detrás de la ventana, encendida.
- **El hilo.** Al ir de una ventana a otra deja la costura hecha, así que el orden en que ha atendido a la gente queda cosido en la página.
- **La tira de avisos** (reactor): una cinta que asoma por una ranura del sistema con los números de las ventanas en las que hay algo. La aguja la corta de una vez, con todos los que haya. Por nivel, los números que siguen encendidos se vuelven a imprimir. Por flanco, cada número se imprime una vez y no vuelve.
- **Los sobres** son los búferes del programa. En el reactor sale uno cuando la aguja llega a la ventana. En el proactor hay cien desde el principio, abiertos y pegados por detrás, uno en cada ventana. Al llegar, la tira cae dentro sin que nadie se mueva. Quien levanta la hoja ve de golpe lo que cuesta: cien sobres, y ochenta y ocho seguirán vacíos.
- **Las dos cintas** del proactor pasan de una hoja a otra por la misma ranura, cosidas en redondo: por una bajan los pedidos y por la otra suben los terminados. Mirar la que sube no hace ningún agujero.
- **El cajón del disco**, debajo de todo, con su propio reloj de arena.
- **El grupo de trabajo** son dos carretes con hilo de otro grosor y una pila de encargos entre ellos.

## Las dos costuras del tiempo

Al pie va la línea de tiempo, y también es una costura. Una puntada es un rato de trabajo; el hueco entre dos puntadas, un rato dormido. La escala es la de verdad. En `avisame-cuando-haya`, la tira del servidor de cien hilos tiene cien renglones y doce puntadas: una hoja casi en blanco. Debajo, con la misma escala, la del servidor de un hilo tiene un renglón y cuatro grupos de puntadas.

Cada clase de trabajo tiene su puntada: ponerse en marcha, una puntada hacia atrás; preguntar o recoger, una cruz; leer y contestar, una puntada seguida; calcular, un pespunte denso.

En `el-que-lo-atasca-todo` y `que-lo-haga-otro` hay 5 ms entre dos cosas que duran 2 µs. La tira se pliega en ese tramo, y el pliegue lleva escrito cuánto esconde. Tirando del papel se despliega entero, a su tamaño: doce veces el ancho de la tira.

## Lo que se mueve, y qué significa

| Suceso | Qué se ve |
|---|---|
| Llega una petición | Se enciende la ventana. El papel vegetal se comba un poco |
| Se apunta un aviso | La cinta avanza un número |
| Se despierta el hilo | La aguja se suelta y el hilo se tensa desde el carrete hasta la punta |
| Pregunta | La aguja atraviesa la hoja (un agujero) y corta la cinta |
| Lee | Atraviesa la ventana (otro agujero), y la tira pasa al sobre. La luz baja con ella |
| Contesta | Otro agujero. La luz se apaga y en la ventana queda el sello con lo que ha esperado |
| Deja algo pedido | Se escribe en la cinta que baja. No hay agujero hasta la próxima llamada |
| El sistema hace una lectura pedida | La tira cae sola en su sobre y la cinta que sube avanza un número |
| Se duerme | El hilo se afloja y hace una curva. La aguja queda clavada donde espera |
| Va al disco | La aguja entra en el cajón, el cajón se cierra y el hilo queda pillado, tenso |
| `avisa-una-sola-vez` | La cinta está en blanco, el hilo flojo y cuatro ventanas siguen encendidas. No pasa nada más. La lámina se queda así un momento largo antes de que aparezca el texto |

## Qué se toca

- Una **ventana callada**. Se coge una de las cuatro tiras del margen y se mete en ella: algo corto, algo del disco, algo que hay que calcular o media petición. Es la acción `habla`. Si ya tenía media, meter la otra la completa.
- Tirar de una ventana hacia fuera la arranca: el cliente cuelga (`cuelga`).
- **La cinta de avisos** tiene una pestaña con dos posiciones: se repite o no se repite.
- **Los carretes**: cada uno que se pone en el eje es un hilo más. En el servidor sin avisos, los que se pongan son los clientes a los que se puede atender a la vez.
- **La costura del pie**: tirar de ella lleva a ese momento (`irA`).
- Cada ventana, tira, sobre, cinta, hilo y agujero se examina. Un agujero dice qué llamada lo hizo y qué trajo.

La pestaña y los carretes son ajustes: vuelven al paso 0 con las mismas llegadas.

## El despiece

Al levantarla se separan cuatro planos: los clientes, con sus tiras a medio escribir; la hoja del sistema, con lo que ha llegado y las cintas; la hoja del programa, con los sobres y el hilo; y el cajón del disco. El hilo queda tendido entre los planos y se ve por dónde ha pasado. Las respuestas a «quién espera», «quién copia» y «quién para a quién» son tres sitios de ese despiece: dónde está clavada la aguja, quién ha movido la tira hasta el sobre y qué ventanas están encendidas mientras el hilo está pillado.

## Medidas

| | 1440 px (doble página, lámina de 1200 × 620) | 320 px (una página, lámina de 288 × 520) |
|---|---|---|
| Ventanas | 10 × 10 de 42, separadas 8: 492 × 492, en la página izquierda | 10 × 10 de 26, separadas 3: 287 × 287. Se tocan por filas: la fila se abre en abanico a 44 px por ventana |
| Hoja del programa | 492 × 492 en la página derecha, a la misma altura. Las ventanas y los sobres se corresponden uno a uno | Debajo de la del sistema: asoma 40 px por abajo, y se tira de ella para verla entera |
| Tira de avisos o cintas | 40 de alto por el pliegue del libro, en vertical; hasta 12 números a la vista | 288 × 36 en horizontal; hasta 8 números, y al final «y 4 más» |
| Aguja e hilo | Aguja de 34, hilo de 2 | Aguja de 24, hilo de 1,5 |
| Agujeros | 4 de diámetro, en una fila por tanda | 3 de diámetro |
| Cajón del disco | 220 × 60, abajo a la derecha | 120 × 40 |
| Costura del pie | 1120 × 84; con cien hilos, renglones de 0,8 y puntadas de 3 | 288 × 72; con cien hilos, renglones de 0,7 y puntadas de 2 |

El alto no cambia de un paso a otro. Como mucho hay 401 piezas que se pueden señalar: cien conexiones con sus dos búferes, cien hilos y las cuentas. Las ventanas son una sola figura repetida, con su estado en una textura de 10 × 10.

## Con dos historias a la vez

A 1440 px, una en cada página: ventanas de 34 separadas 6 (394 × 394), con la hoja del programa asomando por debajo, y las dos costuras al pie, una encima de otra y con el mismo cero. A 320 px, una detrás de otra, y las costuras siempre juntas: son las que comparan.

## Sin color, sin movimiento, en papel

- La luz va siempre con otra marca. Una ventana encendida tiene la trama del papel vegetal y el número de bytes; una contestada, su sello. El hilo dormido hace una curva y el despierto es una recta.
- Con movimiento reducido, cada paso cambia sin trayecto. La costura aparece ya dada.
- En papel y sin JavaScript salen los fotogramas de la escena. En `el-que-lo-atasca-todo` (0, 6, 15 y 41) bastan para contarla: nadie habla, la aguja entra en el disco, once ventanas encendidas a las que no va nadie, todas contestadas.

## Lo que falta por decidir con otros equipos

- El hilo es la única cosa de la mesa que no es papel. La dirección visual reserva los cuerpos para lo que los tiene. Aquí el hilo se justifica porque es la palabra misma, y porque la mesa trata de por dónde pasa. Si no convence, sirve una tira estrecha de papel con la punta doblada, y lo demás no cambia.
- La costura plegada que se estira a doce veces su ancho necesita salir de la lámina, como el acordeón de la mesa `fallos`.
