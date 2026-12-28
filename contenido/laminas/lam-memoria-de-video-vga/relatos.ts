/**
 * Lo que se lee de cada pieza. Los tiempos y los registros son los que da Abrash. Las cuentas que salen de ellos se
 * pueden rehacer con lápiz, y lo que ocurre en cada caso lo calcula la tarjeta de `casos.ts`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS: Readonly<Record<string, string>> = {
  abrash: '15_lib_1997_abrash_graphics_programming_black_book_complete',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  procesador: {
    apartados: [
      {
        parrafos: [
          'Es el 386 a 20 MHz de las cometas, y en todo el dibujo no hay nadie más que cambie la imagen. La tarjeta guarda los píxeles y los enseña, pero no dibuja ninguno por su cuenta.',
          'Un píxel es un byte con un número del 0 al 255, y para pintarlo el programa lo guarda en una dirección, con la misma instrucción con la que guardaría una variable. Lo que cambia es adónde lleva esa dirección, que es [la ventana](ventana) y, detrás de ella, la memoria de la tarjeta.',
        ],
      },
      {
        titulo: 'La cuenta que hace antes de escribir',
        parrafos: [
          'Cada dirección de la tarjeta guarda cuatro píxeles seguidos, así que en la 0 están las columnas de la 0 a la 3, y en la 1, de la 4 a la 7. Supón que toca pintar la columna 6 de la primera línea. Al dividir 6 entre 4 sale 1 y sobran 2. El 1 es la [dirección](direccion), y el 2 dice cuál de sus cuatro píxeles es, contando desde el 0, que es lo mismo que decir en qué [plano](plano) está guardado. [Píntalo](caso:un-pixel) y busca el número que cambia.',
          'Por cada línea que tenga encima se suman 80 direcciones, porque en 320 columnas caben 80 grupos de cuatro. La columna 6 de la línea 10 está en la 801, que es 80 por 10 más 1, y también en el plano 2.{abrash cap. 47, listado 47.3}',
        ],
      },
      {
        titulo: 'Lo que tarda un viaje a la tarjeta',
        parrafos: [
          'Un ciclo de este procesador dura 50 ns. Escribir un byte en la mejor tarjeta de entonces le cuesta 300, y leerlo, alrededor de 1000,{abrash cap. 45, «VGA Access Times»} así que en lo que espera un solo píxel habría podido hacer cuentas durante veinte ciclos.',
          'Por eso no da tiempo a pintar la pantalla de uno en uno. Son 76 800 píxeles, que a 300 ns tardan 23 ms, y el monitor pide una imagen cada 16,7. [De cuatro en cuatro](caso:cuatro-de-golpe) bastan 19 200 escrituras, que se hacen en 5,8 ms, y sobran casi 11 para todo lo demás. Casi todo lo que hay en esta tarjeta está para eso, para que un viaje del procesador valga por varios.',
        ],
      },
      {
        titulo: 'Cuando la tarjeta está ocupada',
        parrafos: [
          'La memoria de vídeo atiende a uno cada vez, y [la lectura de la imagen](lector) pasa siempre delante. Si el byte llega mientras ella está leyendo, [el procesador espera](caso:esperar-turno) con la escritura a medias.{abrash cap. 4, «The Display Adapter Cycle-Eater»} El programa no nota nada, solo tarda más, y por eso el mismo código va a distinta velocidad en dos ordenadores que llevan el mismo procesador y otra tarjeta.',
        ],
      },
      {
        titulo: 'Por qué un programa colgado no deja la pantalla en negro',
        parrafos: [
          'La tarjeta vuelve a leer la imagen sesenta veces por segundo sin ayuda de nadie. Aunque el procesador se parara, seguirías viendo lo último que pintó, con la cometa quieta en el aire.',
        ],
      },
    ],
  },

  ventana: {
    apartados: [
      {
        parrafos: [
          'Las direcciones del PC que van de la A0000 a la AFFFF, en hexadecimal, no llevan a su memoria corriente. Llevan a la tarjeta, y escribir en la A0001 es escribir en su dirección 1, la que está marcada con un 1 en el dibujo.{abrash cap. 23, «Linear Planes and True VGA Modes»}',
          'Con ese desvío el programa puede dibujar sin ninguna orden especial. Le bastan las instrucciones de guardar y leer bytes que usa para todo lo demás, y el [procesador](procesador) ni siquiera sabe que esas direcciones son distintas.',
        ],
      },
      {
        titulo: 'Un hueco más pequeño que la tarjeta',
        parrafos: [
          'De los 256 KiB que tiene la tarjeta, por aquí se ven 64. Con 65 536 direcciones no hay manera de señalar uno a uno los 262 144 bytes, y si aun así se llega a todos es porque la memoria está partida en [cuatro planos](planos) que contestan a las mismas direcciones.',
          'A cambio, en la dirección 1 hay cuatro bytes, y con decir 1 no basta. Cuál de los cuatro es lo dice, al escribir, el [Map Mask](map-mask) y, al leer, el [Read Map](read-map).',
        ],
      },
      {
        titulo: 'Qué le pasa a un byte al entrar',
        parrafos: [
          'Llega con su dirección, [cae en la casilla de ese número](caso:un-pixel) y lo guardan los planos que tengan la barrera bajada. Puede ser uno, [pueden ser los cuatro](caso:cuatro-de-golpe) o puede no ser ninguno, y entonces [el byte se pierde](caso:nadie-lo-guarda) sin que nadie avise.',
        ],
      },
      {
        titulo: 'Tres pantallas, y se ve una',
        parrafos: [
          'La última dirección es la ffff, la 65 535. Como una pantalla de 320 por 240 ocupa 19 200, caben tres enteras y sobran 7936 direcciones, que son 31 744 píxeles de sitio para guardar dibujos que no se ven. De ahí se [copian a la pantalla](caso:copiar-cuatro) cuando hacen falta.{abrash cap. 48, «Allocating Memory in Mode X»}',
          'Es fácil creer que todo lo que entra por la ventana sale en el monitor, y solo sale si la dirección está en la parte que se está enseñando. Esa parte la elige la [dirección de inicio](inicio). [Dibuja en la otra](caso:cambiar-de-pagina) y verás que el monitor se queda como estaba.',
        ],
      },
      {
        titulo: 'Pintar sin ventana, a base de `OUT`',
        parrafos: [
          'A un [registro](registros) también se le manda un byte, con otra instrucción, `OUT`. Si no hubiera ventana habría que usarla para todo, una vez para la dirección y otra para el color, y como un `OUT` tarda más que una escritura normal, cada píxel saldría por dos o tres viajes de los caros.',
        ],
      },
    ],
  },

  planos: {
    apartados: [
      {
        parrafos: [
          'La memoria de la tarjeta, 256 KiB partidos en cuatro trozos de 64 que en el dibujo suben en escalera. Lo raro es que los cuatro tienen las mismas direcciones, de la 0 a la ffff, y cuando se pide una contestan todos.{abrash cap. 23, «Linear Planes and True VGA Modes»}',
        ],
      },
      {
        titulo: 'De cuatro en cuatro',
        parrafos: [
          'El monitor quiere los píxeles seguidos y muy deprisa. Como [cada lectura](lector) trae uno de cada plano, la imagen entera sale con la cuarta parte de los viajes que harían falta si vinieran de uno en uno.',
          'El programa puede aprovechar lo mismo. Con las cuatro barreras bajadas, [un byte pinta cuatro píxeles](caso:cuatro-de-golpe), y con una lectura y una escritura [se copian otros cuatro](caso:copiar-cuatro) de un sitio a otro.',
        ],
      },
      {
        titulo: 'El modo que los esconde',
        parrafos: [
          'IBM documentó un solo modo de 256 colores, el 13h, en el que cada píxel parece tener su propia dirección porque la tarjeta elige el plano sin decirlo. Es muy cómodo y sale caro. Solo se llega a 64 KiB de los 256,{abrash cap. 31, «Display Memory Organization in 320x400 Mode»} así que no cabe una segunda imagen, y tampoco se puede pintar de cuatro en cuatro.{abrash cap. 47, «What Makes Mode X Special?»}',
          'Cambiando unos pocos registros la tarjeta deja de elegir y los planos quedan a la vista, que es como están en esta lámina. Abrash lo contó en una revista en 1991 y lo llamó modo X.{abrash cap. 47, «Introducing the VGA’s Undocumented “Animation-Optimal” Mode»} En él, dice, se dibuja hasta cuatro veces más deprisa que en el 13h.{abrash cap. 47, «What Makes Mode X Special?»}',
        ],
      },
      {
        titulo: 'Media cometa vieja y media nueva',
        parrafos: [
          'El programa escribe en los planos cuando quiere y la lectura no para nunca, así que a veces se cruzan. [Mueve la cometa mientras se está pintando](caso:dibujar-donde-se-ve) y saldrá partida, aunque en la memoria no haya nada roto. Lo que ha pasado es que la lectura ha llegado a mitad del cambio.',
        ],
      },
      {
        titulo: 'Por qué la imagen no se guarda en el PC',
        parrafos: [
          'La tarjeta tendría que ir a buscarla sesenta veces por segundo. Son 76 800 bytes en cada imagen, 4,6 MB por segundo, y por el bus que la une al procesador, byte a byte y a 300 ns cada uno, pasan 3,3. No llegaría, y eso sin dejarle ni un hueco al programa.',
        ],
      },
    ],
  },

  plano: {
    apartados: [
      {
        parrafos: [
          'Una de las cuatro memorias, con 65 536 bytes. Lo que guarda no es un trozo seguido de la pantalla, porque le toca una columna de cada cuatro. El plano 0 tiene la 0, la 4, la 8 y siguientes, y el plano 1, la 1, la 5 y la 9.{abrash cap. 31, «Display Memory Organization in 320x400 Mode»}',
          'Para saber en cuál cae una columna se divide entre 4 y se mira lo que sobra. De la 6 sobran 2, y está en el plano 2. De la 13 sobra 1.',
        ],
      },
      {
        titulo: 'Los que salen juntos van juntos',
        parrafos: [
          'Si el plano 0 guardara las 80 primeras columnas, el 1 las 80 siguientes y así, al pedir una dirección llegarían cuatro píxeles separados 80 columnas entre sí, y el monitor los quiere seguidos. Repartidos de uno en uno, los cuatro que salen a la vez de la memoria son vecinos en la pantalla.',
        ],
      },
      {
        titulo: 'Al escribir puede negarse, al leer no',
        parrafos: [
          'Cuando llega un byte mira su bit en el [Map Mask](map-mask). Con un 1 lo guarda, y con un 0 [se queda como estaba](caso:un-pixel) aunque la dirección sea la suya. A una lectura, en cambio, contesta siempre. Cada plano deja su byte en su latch, aunque al procesador [le llegue solo uno](caso:leer-un-pixel) de los cuatro.',
          'Lo que guarda puede venir del procesador o de [ese latch](latches), que es la casilla de su misma fila, y quien decide de cuál de los dos es el [Bit Mask](bit-mask). De los latches de los otros planos no le llega nunca nada, y por eso [no todas las copias salen bien](caso:restos-distintos).',
        ],
      },
      {
        titulo: 'Los planos de los que hablan otros textos',
        parrafos: [
          'En los modos de 16 colores el reparto es otro, porque cada plano guarda un bit de cada píxel y en un byte van ocho píxeles.{abrash cap. 23, «Linear Planes and True VGA Modes»} El libro de Abrash les dedica ocho capítulos seguidos, del 23 al 30,{abrash cap. 47, «What Makes Mode X Special?»} y leídos pensando en el modo X no cuadra ninguna cuenta.',
        ],
      },
      {
        titulo: 'Con un plano estropeado, la pantalla sale a rayas',
        parrafos: [
          'Son 80 de las 320 columnas, una de cada cuatro, y las 80 van de arriba abajo de la imagen.',
        ],
      },
    ],
  },

  direccion: {
    apartados: [
      {
        parrafos: [
          'Un número al que contestan cuatro bytes, uno en cada [plano](plano), que en la pantalla son cuatro píxeles seguidos. En la 1, la que está rodeada, viven las columnas 4, 5, 6 y 7.',
          'Como una línea de 320 ocupa 80 direcciones, la siguiente empieza en la 80. La cuenta sirve para cualquier píxel: 80 por la línea, más la columna entre 4.{abrash cap. 47, listado 47.3}',
        ],
      },
      {
        titulo: 'Sumar 1 son cuatro columnas',
        parrafos: [
          'Quien viene de una memoria corriente espera encontrar en la dirección siguiente el píxel de al lado, y aquí encuentra el de cuatro columnas más allá. El de al lado suele tener la misma dirección y estar en el plano siguiente, y solo cambia de dirección al pasar de la columna 7 a la 8, o de la 11 a la 12.',
        ],
      },
      {
        titulo: 'Los bordes van a medias',
        parrafos: [
          '[Rellena de la columna 3 a la 13](caso:un-tramo) y mira las cuatro direcciones del dibujo. De la 0 solo entra la columna 3, la 1 y la 2 entran enteras, y de la 3 entran la 12 y la 13. En los bordes hay que cambiar de máscara, mientras que lo de en medio va de cuatro en cuatro, así que cuanto más ancho es lo que se pinta, menos pesan. Una línea entera de 320 son 80 escrituras con la misma máscara.',
        ],
      },
      {
        titulo: 'De los cuatro, al procesador le llega uno',
        parrafos: [
          'Una lectura abre los cuatro bytes, y los [latches](latches) se quedan con todos. El que sigue hasta el procesador es el que diga el [Read Map](read-map).',
        ],
      },
      {
        titulo: 'Por qué no hay una para cada byte',
        parrafos: [
          'Harían falta 262 144, y por [la ventana](ventana) caben 65 536. Y aunque cupieran, con un número para cada byte no habría manera de pintar cuatro píxeles de una vez.',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'Bytes que no guardan píxeles. Son las órdenes que la tarjeta lleva puestas: en qué planos se guarda lo que escribes, desde dónde se lee la imagen, de qué color es cada número. No están en [la ventana](ventana). Se llega a ellos con otra instrucción, `OUT`, que manda un byte a un puerto, y los puertos tienen sus propios números, también en hexadecimal.',
          'Como hay muchos registros y pocos puertos, los puertos van por parejas. Por el primero se dice qué registro se quiere y por el segundo, qué se le pone. Para que el [Map Mask](map-mask) valga 0100 son un 2 al puerto 3C4 y un 4 al 3C5.{abrash cap. 23, «At the Core»}',
        ],
      },
      {
        titulo: 'Los cuatro del dibujo',
        parrafos: [
          'El [Map Mask](map-mask) y el [Read Map](read-map) eligen plano, uno para escribir y otro para leer. El [Bit Mask](bit-mask) decide si se guarda lo que manda el procesador, y la [dirección de inicio](inicio) dice por dónde empieza la imagen. El [DAC](dac), que es otro chip, tiene los suyos.',
        ],
      },
      {
        titulo: 'De aquí salen los errores más raros',
        parrafos: [
          'Un registro guarda su valor hasta que se le pone otro. Eso ahorra trabajo, porque para pintar mil píxeles del plano 2 basta con elegirlo una vez, pero también hace que el resultado de una escritura dependa de lo que otra parte del programa dejó puesto un rato antes, y al leer el código no se ve. [Pinta después de una copia](caso:olvidar-el-bit-mask) y mira qué color sale.',
        ],
      },
      {
        titulo: 'Lo que cuesta un `OUT`',
        parrafos: [
          'Abrash lo midió en dos ordenadores con un 486 a 33 MHz y le salió entre 0,78 y 2,5 µs, cuando el manual decía 0,3.{abrash cap. 45, tabla 45.1} Es más de lo que tarda un byte en la ventana, y por eso el trabajo se ordena para usarlo poco. Quien pinta un rectángulo píxel a píxel cambia de plano en cada uno. Si pinta primero todas las columnas del plano 0, después las del 1 y así, le bastan cuatro cambios para el rectángulo entero.',
        ],
      },
      {
        titulo: 'Una tarjeta sin nada que ajustar',
        parrafos: [
          'Cada escritura haría siempre lo mismo, en los cuatro planos o en uno fijo, y la pantalla enseñaría siempre las mismas direcciones con los mismos colores.',
        ],
      },
    ],
  },

  'map-mask': {
    apartados: [
      {
        parrafos: [
          'Cuatro bits, uno por plano, que en el dibujo son cuatro barreras. La que tiene un 1 está bajada y su [plano](plano) guarda lo que llegue. La que tiene un 0 está levantada, y el suyo [no se entera](caso:un-pixel).{abrash cap. 47, «Hardware Assist from an Unexpected Quarter»}',
          'Hacen falta porque los cuatro planos contestan a la misma [dirección](direccion), y cuando el procesador dice «guarda un 4 en la 1», alguien tiene que decidir en cuál de los cuatro bytes.',
        ],
      },
      {
        titulo: 'De ninguno a los cuatro',
        parrafos: [
          'Cuatro bits dan dieciséis combinaciones, y sirven todas. Con 0100 se escribe en el plano 2, y con 1111 [un byte pinta cuatro píxeles](caso:cuatro-de-golpe). Con 0000 [no lo guarda nadie](caso:nadie-lo-guarda), y es un fallo difícil de encontrar porque la tarjeta no protesta.',
          'Las demás se usan sobre todo en los bordes. Como un rectángulo casi nunca empieza en una columna que se divida justo entre 4, la primera dirección y la última [se escriben a medias](caso:un-tramo).',
        ],
      },
      {
        titulo: 'Lo que se gana con un 1111',
        parrafos: [
          'Abrash escribió tres programas para rellenar la pantalla. El primero elige plano en cada píxel, el segundo la recorre cuatro veces, una por plano, y el tercero baja las cuatro barreras a la vez y le basta con una pasada. Este último tarda cuatro veces menos que el segundo y casi diez menos que el primero.{abrash cap. 47, «Hardware Assist from an Unexpected Quarter»}',
        ],
      },
      {
        titulo: 'Un 4 para el plano 2',
        parrafos: [
          'El plano 0 es el bit de la derecha, el 1 es el siguiente y el 2 es el tercero, así que se pide con 0100, que es un 4. En el [Read Map](read-map), que es para leer, el mismo plano se pide con un 2. Es fácil confundirlos, y la tarjeta da por buenos los dos valores.',
        ],
      },
      {
        titulo: 'Sin él, lo más fino son cuatro columnas',
        parrafos: ['Cada escritura iría a los cuatro planos, y los cuatro guardarían el mismo color.'],
      },
    ],
  },

  latches: {
    apartados: [
      {
        parrafos: [
          'Cuatro casillas de un byte, una por plano, que se llenan [cada vez que el procesador lee](caso:leer-un-pixel) de la tarjeta. Entran los cuatro bytes de esa dirección, aunque a él solo le llegue uno.{abrash cap. 24, «VGA Programming: ALUs and Latches»} En inglés *latch* es un pestillo, y lo que entra se queda ahí hasta la lectura siguiente.',
        ],
      },
      {
        titulo: 'Copiar sin que nada pase por el procesador',
        parrafos: [
          'Los cuatro bytes ya se han leído, y tirarlos sería tirar cuatro píxeles. Con el [Bit Mask](bit-mask) a 0, la escritura siguiente guarda en otra dirección lo que hay aquí, y así [pasan los cuatro](caso:copiar-cuatro) con una lectura y una escritura. De uno en uno serían cuatro lecturas y cuatro escrituras, que con los tiempos de la mejor tarjeta son 5,2 µs contra 1,3.',
        ],
      },
      {
        titulo: 'De la columna 4 a la 12 sí, de la 4 a la 9 no',
        parrafos: [
          'El latch 0 solo puede guardar en el plano 0, y cada uno de los otros, en el suyo. Por eso la copia sale bien cuando la columna de origen y la de destino dejan el mismo resto entre 4. El 4 y el 12 dan 0 los dos. Al 9 le sobra 1, y [cae todo una columna antes](caso:restos-distintos).{abrash cap. 48, «Copying Pixel Blocks within Display Memory»}',
          'Los programas se adelantan a eso. En la parte de la memoria que no se ve guardan el mismo dibujo cuatro veces, cada una corrida un píxel, y copian la que cuadre con el sitio al que va. Las cometas de Abrash lo hacen así.{abrash cap. 49, «Mode X Animation in Action»}',
        ],
      },
      {
        titulo: 'Una lectura y muchas escrituras',
        parrafos: [
          'Guardar no los vacía, así que se pueden llenar una vez con cuatro píxeles de una trama y repetirla por toda una zona, a cuatro píxeles por escritura.{abrash cap. 24, «VGA Programming: ALUs and Latches»}',
          'Lo que no se puede es llenarlos desde el PC. Como solo se cargan leyendo de la tarjeta, un dibujo que viene del disco tiene que entrar antes byte a byte.{abrash cap. 48, «Allocating Memory in Mode X»}',
        ],
      },
      {
        titulo: 'Lo que costaría borrar una cometa',
        parrafos: [
          'Para borrarla se copia encima el cielo que tapaba. Sin los latches, ese cielo tendría que salir de la tarjeta al procesador y volver, píxel a píxel, y se tardaría cuatro veces más.',
        ],
      },
    ],
  },

  'read-map': {
    apartados: [
      {
        parrafos: [
          'Un número del 0 al 3. Cuando el procesador lee una dirección hay en ella cuatro bytes y él ha pedido uno, y este número dice de qué plano es el que le llega.{abrash cap. 28, «Read Mode 0»}',
          'En el dibujo es el brazo que toca uno de los [latches](latches). [Lee la columna 6](caso:leer-un-pixel), que está en el plano 2, y verás cómo sube hasta el tercero.',
        ],
      },
      {
        titulo: 'Por qué aquí es un número y en el otro, una máscara',
        parrafos: [
          'Un byte que se escribe puede ir a varios planos a la vez, y por eso el [Map Mask](map-mask) tiene un bit para cada uno. El que se lee solo puede venir de un plano, y para decir cuál basta con contar hasta 3.',
          'De ahí sale una confusión que conviene ver con números. Un 2 en el Read Map es el plano 2, y el mismo 2 en el Map Mask es 0010, el plano 1. Un programa que ponga el mismo valor en los dos lee de un plano y escribe en otro.',
        ],
      },
      {
        titulo: 'Cuándo da igual lo que valga',
        parrafos: [
          'Los cuatro latches se llenan siempre. Por eso, cuando la lectura es para [copiar cuatro píxeles](caso:copiar-cuatro), el byte que llega al procesador se tira y este registro puede tener cualquier cosa.',
          'Vuelve a importar si la copia [no cuadra](caso:restos-distintos), porque entonces hay que ir plano a plano: se lee del 0 y se escribe en el 1, se lee del 1 y se escribe en el 2.{abrash cap. 48, «Copying Pixel Blocks within Display Memory»}',
        ],
      },
      {
        titulo: 'Sin él se sabría el color de uno de cada cuatro',
        parrafos: [
          'El procesador recibiría siempre el byte del mismo plano, y a los otros tres no habría cómo preguntarles.',
        ],
      },
    ],
  },

  'bit-mask': {
    apartados: [
      {
        parrafos: [
          'Ocho bits, uno por cada bit del byte que se va a guardar. Los que están a 1 dejan pasar lo que manda el [procesador](procesador). En los que están a 0 se guarda lo que hay en el [latch](latches) de ese plano.{abrash cap. 25, «The Bit Mask»}',
        ],
      },
      {
        titulo: 'Para qué lo hicieron',
        parrafos: [
          'Es de los modos de 16 colores, donde en un byte van ocho píxeles y a veces solo se quiere cambiar uno. Se lee la dirección, que llena los latches, se deja a 1 solo el bit de ese píxel y se escribe, y los otros siete vuelven a su sitio desde el latch.',
          'En el modo X un byte es un píxel entero y no hay vecinos que proteger, así que lo que se aprovecha es el extremo. Con los ocho a 0, [todo sale de los latches](caso:copiar-cuatro), y el byte que manda el procesador puede ser cualquiera, porque solo sirve para decir la dirección.',
        ],
      },
      {
        titulo: 'El fallo de después de copiar',
        parrafos: [
          'Terminas la copia y quieres un punto rojo. Pones el Map Mask, escribes un 4 y [aparece un trozo de nube](caso:olvidar-el-bit-mask), porque este registro seguía a 0 y se ha guardado lo que quedaba en el latch.',
          'El error se ve al pintar y está en la copia, que puede ser de otra parte del programa. Por eso las rutinas que lo ponen a 0 lo devuelven a ff antes de salir.',
        ],
      },
      {
        titulo: 'Hay otra puerta para copiar',
        parrafos: [
          'Es un modo de escritura en el que los latches se guardan sin mirar el byte que llega.{abrash cap. 23, «Color Plane Manipulation»} Para lo que no hay otra puerta es para tocar un solo píxel en 16 colores. Sin el Bit Mask, cada escritura cambiaría ocho de golpe, y el programa tendría que leer los cuatro planos uno a uno, cambiar un bit en cada byte y volver a guardarlos.',
        ],
      },
    ],
  },

  lector: {
    apartados: [
      {
        parrafos: [
          'El marco dorado es la parte de la tarjeta que saca la imagen de los [planos](planos) y la manda al monitor. Empieza por la primera línea, baja hasta la última y vuelve a empezar, 60 veces por segundo en el modo X y 70 en los de 400 líneas.{abrash cap. 32, «480 Scan Lines per Screen: A Little Slower, But No Big Deal»}',
          'En cada parada pide una dirección, y por la derecha [salen cuatro números](caso:hasta-el-color), uno por plano. Una línea de 320 son 80 paradas.',
        ],
      },
      {
        titulo: 'Por qué no descansa si nada cambia',
        parrafos: [
          'El [monitor](monitor) no se acuerda de nada. Enciende cada punto un instante, cuando el haz pasa por él, y en la vuelta siguiente hay que darle otra vez la imagen entera, aunque sea la misma.',
        ],
      },
      {
        titulo: 'Pasa delante del procesador',
        parrafos: [
          'Los dos quieren la misma memoria, y no cuesta lo mismo hacer esperar a uno que al otro. Si la lectura llega tarde, en la pantalla falta un punto, mientras que si [el procesador espera](caso:esperar-turno), el programa va un poco más lento y nadie lo nota. Así que ella tiene reservados los turnos que necesita, y él se queda con los que sobran.{abrash cap. 4, «The Display Adapter Cycle-Eater»}',
        ],
      },
      {
        titulo: 'Se lleva lo que encuentre',
        parrafos: [
          'No tiene cómo saber si el programa ha terminado de dibujar. Si la cometa [cambia de sitio con la imagen a medias](caso:dibujar-donde-se-ve), arriba ya ha mandado la vieja y más abajo encuentra la nueva. A ese corte se le llama desgarro.',
          'Se evita [dibujando en la parte de la memoria que ella no está leyendo](caso:cambiar-de-pagina) y diciéndole, cuando el dibujo está listo, que lea de allí. Para eso está la [dirección de inicio](inicio), que ella copia una sola vez, al empezar cada imagen. El número pequeño que tiene al lado es esa copia.',
        ],
      },
      {
        titulo: 'La imagen hecha y la pantalla vacía',
        parrafos: [
          'Es lo que habría sin esta parte de la tarjeta. Los píxeles estarían todos en su sitio y al monitor no le llegaría ninguno.',
        ],
      },
    ],
  },

  inicio: {
    apartados: [
      {
        parrafos: [
          'La dirección en la que está el primer píxel de la pantalla, de donde parte [la lectura](lector) en cada imagen. Como hacen falta 16 bits y los registros son de 8, hay dos, uno con el byte de arriba y otro con el de abajo.{abrash cap. 23, «Smooth Panning»}',
        ],
      },
      {
        titulo: 'Mover la imagen con un número',
        parrafos: [
          '[Cambia el 0000 por un 0001](caso:cambiar-el-inicio) y la pantalla entera se corre cuatro columnas. Para conseguir lo mismo copiando harían falta 19 200 lecturas y otras tantas escrituras, que con la mejor tarjeta son 25 ms, y así son dos `OUT`.',
          'Para bajar una línea se suman 80. Los pasos de un píxel no llegan a una dirección, y para ellos hay otro registro, el *Pel Panning*.{abrash cap. 23, «Smooth Panning»}',
        ],
      },
      {
        titulo: 'Cambiar una imagen por otra',
        parrafos: [
          'De las tres pantallas que caben en la memoria, la primera empieza en la 0000 y la segunda en la 4b00, que es el 19 200 escrito en hexadecimal. Mientras se enseña una, el programa dibuja en la otra. Cuando acaba [cambia este número](caso:cambiar-de-pagina), el monitor pasa de una a otra de golpe y nadie llega a ver [el dibujo a medias](caso:dibujar-donde-se-ve).{abrash cap. 23, «Page Flipping»}',
        ],
      },
      {
        titulo: 'Cuándo le hacen caso',
        parrafos: [
          'La lectura copia este número una vez por imagen, casi siempre en el momento en que termina una y va a empezar la otra, así que si lo cambias a la mitad [la imagen acaba como empezó](caso:cambiar-el-inicio).',
          'Y son dos bytes que se escriben de uno en uno. Si la copia cae justo entre los dos `OUT`, la lectura se lleva [medio número nuevo y medio viejo](caso:medio-inicio), y la pantalla da un tirón.{abrash cap. 23, «Page Flipping»} Para que no pase, el programa puede esperar a que el haz esté pintando, lejos del final, y escribir entonces los dos seguidos. También puede elegir páginas con el mismo byte de abajo, como la 0000 y la 4b00, y cambiar solo el de arriba.',
        ],
      },
      {
        titulo: 'Con el principio clavado en la dirección 0',
        parrafos: [
          'Para enseñar otra imagen habría que copiarla entera encima de la que se está viendo, y la lectura la pillaría a medias.',
        ],
      },
    ],
  },

  dac: {
    apartados: [
      {
        parrafos: [
          'Un chip aparte con una tabla de 256 colores, que es la paleta. Le llega un número, busca la [casilla](casilla) que lo lleva y convierte lo que hay en ella en tres voltajes, uno para el rojo, otro para el verde y otro para el azul.{abrash cap. 33, «The DAC»}',
          'Hasta aquí todo eran números, y de aquí sale ya una señal que entiende el [monitor](monitor). De ese cambio vienen sus siglas, *digital-to-analog converter*.',
        ],
      },
      {
        titulo: 'Por qué no se guarda el color en cada píxel',
        parrafos: [
          'Un color ocupa 18 bits, y guardarlo entero en cada píxel sería más del doble de memoria y más del doble de viajes por el bus. Con la tabla, un byte elige entre 256 colores, y cada uno de esos 256 se puede escoger entre 262 144.',
          'A cambio, en una imagen no hay más de 256 distintos, y un juego con bosques, cuevas y explosiones tiene que repartírselos.',
        ],
      },
      {
        titulo: 'El camino de un 4',
        parrafos: [
          '[Síguelo](caso:hasta-el-color) desde el plano 2. En la memoria es un 4, al salir por la derecha sigue siendo un 4, y lo rojo no aparece hasta que este chip mira la tabla.',
        ],
      },
      {
        titulo: 'Un solo cambio en miles de píxeles',
        parrafos: [
          '[Pon otro color en la casilla 4](caso:cambiar-la-casilla) y cambian a la vez todos los que llevan un 4, sin tocar los planos. Así se hace que un río parezca correr o que una puesta de sol se vaya apagando.{abrash cap. 34, «Color Cycling»}',
        ],
      },
      {
        titulo: 'Cuándo se puede escribir en él',
        parrafos: [
          'Mientras el haz pinta, el DAC busca un color por cada punto, y si el programa escribe en la tabla en ese momento [salen puntos sueltos](caso:nieve). Hay que esperar al rato en que no se manda nada, entre una imagen y la siguiente.',
          'Ese rato es corto. Cambiar las 256 casillas son 768 `OUT`, unos 2 ms en un AT a 8 MHz, y como en muchos ordenadores no caben, se animan unas pocas casillas y las demás se dejan quietas.{abrash cap. 34, «The Heart of the Problem»}',
        ],
      },
      {
        titulo: 'Sin él, un 4 no quiere decir nada',
        parrafos: ['El monitor necesita tres voltajes y los planos solo tienen números.'],
      },
    ],
  },

  casilla: {
    apartados: [
      {
        parrafos: [
          'Un color escrito con tres números, cuánto rojo, cuánto verde y cuánto azul. En la 4 hay 63, 0 y 0: todo el rojo que se puede y nada de lo demás.',
          'Cada uno tiene seis bits y va del 0 al 63, así que las combinaciones son 64 por 64 por 64, que da 262 144.{abrash cap. 33, «The DAC»}',
        ],
      },
      {
        titulo: 'Cómo se cambia',
        parrafos: [
          'Primero se dice cuál, con un `OUT` al puerto 3C8, y después van tres al 3C9, con el rojo, el verde y el azul, en ese orden. [Hazlo con la 4](caso:cambiar-la-casilla).',
          'Al llegar el tercero, [el DAC](dac) pasa solo a la casilla siguiente, de modo que para cambiar la 4 y la 5 no hace falta volver a decir cuál y basta con seguir mandando.{abrash cap. 34, «Loading the DAC Directly»} Tiene su peligro. Si otra parte del programa se cuela en medio y dice otro número, lo que falta va a parar a otra casilla.',
        ],
      },
      {
        titulo: 'Un color arriba y otro abajo',
        parrafos: [
          'El color nuevo sale en los puntos que [el haz](monitor) pinte a partir de ese momento. Los de encima ya estaban, y se quedan con el de antes hasta la vuelta siguiente. Con cuidado se puede aprovechar, porque así el mismo número vale para dos colores en la misma pantalla.',
        ],
      },
      {
        titulo: 'Las mismas formas con otros colores',
        parrafos: [
          'En los [planos](planos) hay un 4, y ese 4 es rojo solo mientras en la casilla 4 haya rojo. Un dibujo que se guarda en disco sin su paleta, y luego se enseña con la de otro, sale con la forma bien y los colores cambiados.',
        ],
      },
      {
        titulo: 'Tres ceros también son un color',
        parrafos: [
          'Una casilla no puede estar vacía. Siempre hay algo en ella, y si son tres ceros, lo que hay es el negro.',
        ],
      },
    ],
  },

  monitor: {
    apartados: [
      {
        parrafos: [
          'Un tubo con un haz que recorre la pantalla línea a línea, de izquierda a derecha y de arriba abajo, y enciende cada punto con la fuerza que le digan los tres voltajes del [DAC](dac). La raya blanca es la fila por la que va.',
          'El dibujo enseña una esquina de 16 por 10 puntos. La pantalla de verdad tiene 320 por 240, y el tubo pinta dos veces cada una de esas líneas, así que da 480 pasadas.{abrash cap. 47, «Selecting 320x240 256-Color Mode»}',
        ],
      },
      {
        titulo: 'Lo que tarda una vuelta',
        parrafos: [
          'A 60 por segundo, 16,7 ms. Al llegar abajo, el haz tiene que volver arriba, y como mientras vuelve no se pinta nada, es el mejor momento para [cambiar los colores](caso:nieve). Es también cuando [la lectura](lector) copia la dirección de inicio.',
        ],
      },
      {
        titulo: 'Lo que ves ya ha pasado',
        parrafos: [
          'Un píxel [escrito en la memoria](caso:un-pixel) no aparece hasta que el haz vuelve a pasar por él, y con mala suerte eso es casi una vuelta después.',
          'Por la misma razón, lo que hay en la pantalla en un momento dado no es una sola imagen. Lo de encima del haz es de esta vuelta y lo de debajo, de la anterior, y si entre una y otra ha cambiado algo [se ve el corte](caso:dibujar-donde-se-ve).',
        ],
      },
      {
        titulo: 'Desenchúfalo y la tarjeta no se entera',
        parrafos: [
          'Seguiría leyendo la imagen y mandando la señal sesenta veces por segundo, por un cable que ya no llega a ninguna parte.',
        ],
      },
    ],
  },
};
