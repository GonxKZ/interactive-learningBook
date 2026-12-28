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
          'El de las cometas, un 386 a 20 MHz. Ejecuta el programa y es el único que cambia la imagen. La tarjeta guarda los píxeles y los enseña, pero no dibuja ninguno por su cuenta.',
          'Un píxel es un byte, con un número del 0 al 255. Para pintarlo, el programa escribe ese byte en una dirección, igual que guardaría una variable. Lo distinto es adónde lleva la dirección. Va a [la ventana](ventana), y de ahí a la memoria de la tarjeta.',
        ],
      },
      {
        titulo: 'La cuenta que hace antes de escribir',
        parrafos: [
          'Cada dirección de la tarjeta guarda cuatro píxeles seguidos. En la 0 están las columnas de la 0 a la 3, y en la 1, de la 4 a la 7. Supón que toca pintar la columna 6 de la primera línea. Se divide entre cuatro, que son 1 y sobran 2. El 1 es la [dirección](direccion). El 2 dice cuál de los cuatro es, contando desde el 0, y también en qué [plano](plano) está guardado. [Píntalo](caso:un-pixel) y busca el número que cambia.',
          'Para otra línea se suman 80 direcciones por cada una que tenga encima, porque en 320 columnas caben 80 grupos de cuatro. La columna 6 de la línea 10 está en la dirección 801, que es 80 por 10 más 1, y también en el plano 2.{abrash cap. 47, listado 47.3}',
        ],
      },
      {
        titulo: 'Lo que tarda',
        parrafos: [
          'Un ciclo de este procesador dura 50 ns. Escribir un byte en la mejor tarjeta de entonces son 300, y leerlo, alrededor de 1000.{abrash cap. 45, «VGA Access Times»} Mientras lee un píxel podría haber hecho cuentas durante veinte ciclos.',
          'En la pantalla hay 76 800. De uno en uno, a 300 ns, son 23 ms, y el monitor pide una imagen cada 16,7. [De cuatro en cuatro](caso:cuatro-de-golpe) son 19 200 escrituras y 5,8 ms, y sobran casi 11 para todo lo demás. Casi todo lo que hay en esta tarjeta está para que un viaje del procesador valga por varios.',
        ],
      },
      {
        titulo: 'Cuando la tarjeta está ocupada',
        parrafos: [
          'La memoria atiende a uno cada vez, y [la lectura de la imagen](lector) pasa siempre delante. Si el byte llega mientras ella está leyendo, [el procesador espera](caso:esperar-turno).{abrash cap. 4, «The Display Adapter Cycle-Eater»} El programa no se entera. Solo tarda más, y por eso el mismo código va a distinta velocidad en dos ordenadores con el mismo procesador y otra tarjeta.',
        ],
      },
      {
        titulo: 'Si se parara',
        parrafos: [
          'La imagen seguiría en la pantalla. La tarjeta la vuelve a leer sesenta veces por segundo sin ayuda de nadie, y lo que se quedaría quieto es la cometa.',
        ],
      },
    ],
  },

  ventana: {
    apartados: [
      {
        parrafos: [
          'Un trozo de las direcciones del PC, de la A0000 a la AFFFF en hexadecimal, que no llevan a su memoria corriente. Llevan a la tarjeta. Escribir en la A0001 es escribir en la dirección 1 de la tarjeta, que es la que está marcada con un 1 en el dibujo.{abrash cap. 23, «Linear Planes and True VGA Modes»}',
          'Así el programa no necesita ninguna orden para dibujar. Le bastan las instrucciones de guardar y leer bytes, y el [procesador](procesador) no sabe que esas direcciones son distintas.',
        ],
      },
      {
        titulo: 'Un hueco más pequeño que la tarjeta',
        parrafos: [
          'La tarjeta tiene 256 KiB y por la ventana se ven 64. Con 65 536 direcciones no se puede señalar cada uno de los 262 144 bytes.',
          'Caben porque la memoria está partida en [cuatro planos](planos) que contestan a las mismas direcciones. En la 1 hay cuatro bytes, y con decir 1 no basta. Para escribir, el que falta lo dice el [Map Mask](map-mask). Para leer, el [Read Map](read-map).',
        ],
      },
      {
        titulo: 'Qué le pasa a un byte al entrar',
        parrafos: [
          'Llega con su dirección y [cae en la casilla de ese número](caso:un-pixel). Lo guardan los planos que tengan la barrera bajada. Puede ser uno, [pueden ser los cuatro](caso:cuatro-de-golpe) o puede no ser ninguno, y entonces [el byte se pierde](caso:nadie-lo-guarda) sin que nadie avise.',
        ],
      },
      {
        titulo: 'Hasta dónde llega',
        parrafos: [
          'La última dirección es la ffff, la 65 535. Una pantalla de 320 por 240 ocupa 19 200, así que caben tres enteras y sobran 7936 direcciones. Son 31 744 píxeles de sitio para guardar dibujos que no se ven, y de ahí se [copian a la pantalla](caso:copiar-cuatro) cuando hacen falta.{abrash cap. 48, «Allocating Memory in Mode X»}',
          'Es fácil creer que lo que se escribe en la ventana sale en el monitor. Sale si la dirección está en la parte que se está enseñando, y esa parte la elige la [dirección de inicio](inicio). [Dibuja en la otra](caso:cambiar-de-pagina) y el monitor se queda como estaba.',
        ],
      },
      {
        titulo: 'Si no estuviera',
        parrafos: [
          'Habría que mandar cada píxel por un [registro](registros): un `OUT` con la dirección, otro con el color. Un `OUT` tarda más que una escritura en la ventana, y serían dos o tres por píxel.',
        ],
      },
    ],
  },

  planos: {
    apartados: [
      {
        parrafos: [
          'La memoria de la tarjeta. Son 256 KiB, partidos en cuatro trozos de 64 que en el dibujo suben en escalera. Los cuatro tienen las mismas direcciones, de la 0 a la ffff, y cuando se pide una contestan todos.{abrash cap. 23, «Linear Planes and True VGA Modes»}',
        ],
      },
      {
        titulo: 'Para qué sirve que contesten todos',
        parrafos: [
          'El monitor quiere los píxeles seguidos y muy deprisa. Con los cuatro planos a la vez, [cada lectura](lector) trae cuatro, y hacen falta cuatro veces menos.',
          'El programa puede aprovechar lo mismo. Con las cuatro barreras bajadas, [un byte pinta cuatro píxeles](caso:cuatro-de-golpe). Y con una lectura y una escritura [se copian otros cuatro](caso:copiar-cuatro) de un sitio a otro. Abrash habla de hasta cuatro veces más deprisa que en el modo 13h.{abrash cap. 47, «What Makes Mode X Special?»}',
        ],
      },
      {
        titulo: 'El modo que los esconde',
        parrafos: [
          'IBM documentó un solo modo de 256 colores, el 13h. En él cada píxel parece tener su propia dirección, y la tarjeta elige el plano sin decirlo. Es muy cómodo y sale caro. Solo se llega a 64 KiB de los 256,{abrash cap. 31, «Display Memory Organization in 320x400 Mode»} así que no cabe una segunda imagen, y tampoco se puede pintar de cuatro en cuatro.{abrash cap. 47, «What Makes Mode X Special?»}',
          'Cambiando unos pocos registros la tarjeta deja de elegir, y los planos quedan a la vista. Es lo que hay en esta lámina. Abrash lo contó en una revista en 1991 y lo llamó modo X.{abrash cap. 47, «Introducing the VGA’s Undocumented “Animation-Optimal” Mode»}',
        ],
      },
      {
        titulo: 'Un programa que escribe donde otro lee',
        parrafos: [
          'Aquí entran dos a la vez: el programa, cuando quiere, y la lectura, que no para. Si [mueves la cometa mientras se está pintando](caso:dibujar-donde-se-ve), la pantalla sale con media cometa vieja y media nueva. En la memoria no hay nada roto. Se ha leído a mitad del cambio.',
        ],
      },
      {
        titulo: 'Si no estuvieran',
        parrafos: [
          'La tarjeta tendría que sacar la imagen de la memoria del PC. Sesenta veces por segundo, 76 800 bytes son 4,6 MB cada segundo. Escribiendo byte a byte cada 300 ns, por ese bus pasan 3,3.',
        ],
      },
    ],
  },

  plano: {
    apartados: [
      {
        parrafos: [
          'Una de las cuatro memorias, con 65 536 bytes. No guarda un trozo seguido de la pantalla. Guarda una columna de cada cuatro: el plano 0, la 0, la 4, la 8 y siguientes; el plano 1, la 1, la 5 y la 9.{abrash cap. 31, «Display Memory Organization in 320x400 Mode»}',
          'Para saber en cuál cae una columna se divide entre 4 y se mira lo que sobra. La 6 deja 2, y está en el plano 2. La 13 deja 1.',
        ],
      },
      {
        titulo: 'Por qué una de cada cuatro',
        parrafos: [
          'Imagina que el plano 0 guardara las 80 primeras columnas, el 1 las 80 siguientes y así. Al pedir una dirección llegarían cuatro píxeles separados 80 columnas entre sí, y el monitor los quiere seguidos. Repartidos como están, los que salen juntos van juntos en la pantalla.',
        ],
      },
      {
        titulo: 'Qué hace cuando se escribe',
        parrafos: [
          'Mira su bit en el [Map Mask](map-mask). Con un 1 guarda el byte. Con un 0 [se queda como estaba](caso:un-pixel), aunque la dirección sea la suya.',
          'Lo que guarda puede venir del procesador o de [su latch](latches), que es la casilla de su misma fila. Eso lo decide el [Bit Mask](bit-mask). De los latches de los otros planos no le llega nunca nada, y por eso [no todas las copias salen bien](caso:restos-distintos).',
        ],
      },
      {
        titulo: 'Qué hace cuando se lee',
        parrafos: [
          'Contesta siempre. Los cuatro dejan su byte en su latch y al procesador [le llega solo uno](caso:leer-un-pixel).',
        ],
      },
      {
        titulo: 'Los planos de los que hablan otros libros',
        parrafos: [
          'En los modos de 16 colores el reparto es otro. Allí cada plano guarda un bit de cada píxel, y en un byte van ocho píxeles.{abrash cap. 23, «Linear Planes and True VGA Modes»} Casi todo lo que se ha escrito sobre los planos del VGA es de esos modos, y si lo lees pensando en este no cuadra ninguna cuenta.',
        ],
      },
      {
        titulo: 'Si faltara uno',
        parrafos: ['Se verían rayas de arriba abajo. De las 320 columnas, 80 se quedarían sin pintar.'],
      },
    ],
  },

  direccion: {
    apartados: [
      {
        parrafos: [
          'Un número al que contestan cuatro bytes, uno en cada [plano](plano). Son cuatro píxeles seguidos. En la 1, que es la que está rodeada, viven las columnas 4, 5, 6 y 7.',
          'Una línea de 320 ocupa 80, y la siguiente empieza en la 80. La cuenta sirve para cualquier píxel: 80 por la línea, más la columna entre 4.{abrash cap. 47, listado 47.3}',
        ],
      },
      {
        titulo: 'Sumar 1 son cuatro columnas',
        parrafos: [
          'Quien viene de una memoria corriente espera que en la dirección siguiente esté el píxel de al lado. Aquí está el de cuatro columnas más allá. El de al lado suele tener la misma dirección y estar en el plano siguiente, y solo cambia de dirección al pasar de la columna 7 a la 8, o de la 11 a la 12.',
        ],
      },
      {
        titulo: 'Escribir en unas cuantas seguidas',
        parrafos: [
          '[Rellena de la columna 3 a la 13](caso:un-tramo) y mira las cuatro direcciones del dibujo. En la 0 solo entra la columna 3. En la 1 y en la 2 entran enteras. En la 3 entran la 12 y la 13. Los bordes obligan a cambiar de máscara, y lo de en medio va de cuatro en cuatro.',
          'Cuanto más ancho es lo que se pinta, menos pesan los bordes. Una línea entera de 320 son 80 escrituras con la misma máscara.',
        ],
      },
      {
        titulo: 'Leer de una',
        parrafos: [
          'Se abren los cuatro bytes, y los [latches](latches) se quedan con ellos. Al procesador le llega el que diga el [Read Map](read-map).',
        ],
      },
      {
        titulo: 'Si cada byte tuviera la suya',
        parrafos: [
          'Harían falta 262 144 direcciones, y por [la ventana](ventana) caben 65 536. Tampoco habría manera de pintar cuatro píxeles diciendo un solo número.',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'Bytes con los que se dan órdenes a la tarjeta: en qué planos se guarda lo que escribes, desde dónde se lee la imagen, de qué color es cada número. No están en [la ventana](ventana). Se llega a ellos con otra instrucción, `OUT`, que manda un byte a un puerto, y los puertos tienen sus propios números, también en hexadecimal.',
          'Hay muchos registros y pocos puertos, así que van por parejas. En el primero se dice qué registro se quiere y en el segundo, qué se le pone. Para que el [Map Mask](map-mask) valga 0100 son un 2 al puerto 3C4 y un 4 al 3C5.{abrash cap. 23, «At the Core»}',
        ],
      },
      {
        titulo: 'Los cuatro del dibujo',
        parrafos: [
          'El [Map Mask](map-mask) y el [Read Map](read-map) eligen plano, uno para escribir y otro para leer. El [Bit Mask](bit-mask) decide si se guarda lo que manda el procesador. Y la [dirección de inicio](inicio) dice por dónde empieza la imagen. El [DAC](dac), que es otro chip, tiene los suyos.',
        ],
      },
      {
        titulo: 'Se quedan como los dejas',
        parrafos: [
          'Un registro guarda su valor hasta que se le pone otro. Eso ahorra trabajo, porque para pintar mil píxeles del plano 2 basta con elegirlo una vez.',
          'También es de donde salen los errores más raros. Lo que hace una escritura depende de lo que otra parte del programa dejó puesto un rato antes, y al leer el código no se ve. [Pinta después de una copia](caso:olvidar-el-bit-mask) y mira qué color sale.',
        ],
      },
      {
        titulo: 'Lo que cuesta un `OUT`',
        parrafos: [
          'Más que un byte en la ventana. En dos ordenadores con un 486 a 33 MHz, Abrash midió entre 0,78 y 2,5 µs, y el manual decía 0,3.{abrash cap. 45, tabla 45.1}',
          'Por eso se ordena el trabajo. Si pintas un rectángulo píxel a píxel, cambias de plano en cada uno. Si pintas primero todas las columnas del plano 0, después las del 1 y así, bastan cuatro cambios para el rectángulo entero.',
        ],
      },
      {
        titulo: 'Si no hubiera',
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
          'Cuatro bits, uno por plano. En el dibujo son cuatro barreras. Con un 1 está bajada y el [plano](plano) guarda lo que llegue. Con un 0 está levantada y [no se entera](caso:un-pixel).{abrash cap. 47, «Hardware Assist from an Unexpected Quarter»}',
          'Hace falta porque los cuatro planos contestan a la misma [dirección](direccion). Cuando el procesador dice «guarda un 4 en la 1», alguien tiene que decidir en cuál de los cuatro bytes.',
        ],
      },
      {
        titulo: 'De ninguno a los cuatro',
        parrafos: [
          'Con cuatro bits salen dieciséis combinaciones, y sirven todas. Con 0100 se escribe en el plano 2. Con 1111, [un byte pinta cuatro píxeles](caso:cuatro-de-golpe). Con 0000 [no lo guarda nadie](caso:nadie-lo-guarda), y es un fallo difícil de encontrar, porque la tarjeta no protesta.',
          'Las demás son para los bordes. Un rectángulo casi nunca empieza en una columna que se divida justo entre 4, así que la primera dirección y la última [se escriben a medias](caso:un-tramo).',
        ],
      },
      {
        titulo: 'Lo que se gana',
        parrafos: [
          'Abrash escribió tres programas para rellenar la pantalla. El primero elige plano en cada píxel. El segundo recorre la pantalla cuatro veces, una por plano. El tercero baja las cuatro barreras y pone 1111. Tarda cuatro veces menos que el segundo y casi diez menos que el primero.{abrash cap. 47, «Hardware Assist from an Unexpected Quarter»}',
        ],
      },
      {
        titulo: 'El orden de los bits',
        parrafos: [
          'El plano 0 es el bit de la derecha. Para el plano 2 se escribe 0100, que es un 4. En el [Read Map](read-map), que es para leer, el mismo plano se pide con un 2. Es fácil confundirlos, y ninguno de los dos valores está prohibido.',
        ],
      },
      {
        titulo: 'Si no estuviera',
        parrafos: [
          'Cada escritura iría a los cuatro planos. Lo más fino que se podría pintar serían cuatro columnas del mismo color.',
        ],
      },
    ],
  },

  latches: {
    apartados: [
      {
        parrafos: [
          'Cuatro casillas de un byte, una por plano. Se llenan [cada vez que el procesador lee](caso:leer-un-pixel) de la tarjeta, con los cuatro bytes de esa dirección, aunque a él solo le llegue uno.{abrash cap. 24, «VGA Programming: ALUs and Latches»}',
          'En inglés *latch* es un pestillo. Lo que entra se queda ahí hasta la lectura siguiente.',
        ],
      },
      {
        titulo: 'Guardar lo que nadie ha pedido',
        parrafos: [
          'Los cuatro bytes ya se han leído. Tirarlos sería tirar cuatro píxeles, y con ellos se puede hacer algo muy útil. Con el [Bit Mask](bit-mask) a 0, la escritura siguiente guarda en otra dirección lo que hay aquí. [Mira cómo pasan los cuatro](caso:copiar-cuatro) con una lectura y una escritura.',
          'De uno en uno serían cuatro lecturas y cuatro escrituras. Con los tiempos de la mejor tarjeta, 5,2 µs contra 1,3.',
        ],
      },
      {
        titulo: 'Cada uno escribe en su plano',
        parrafos: [
          'El latch 0 solo puede guardar en el plano 0. La copia sale bien si la columna de origen y la de destino dejan el mismo resto entre 4. De la 4 a la 12 vale, porque las dos dan 0. De la 4 a la 9 [cae todo una columna antes](caso:restos-distintos).{abrash cap. 48, «Copying Pixel Blocks within Display Memory»}',
          'Los programas lo preparan de antemano. En la parte de la memoria que no se ve guardan el mismo dibujo cuatro veces, cada una corrida un píxel, y copian la que cuadre con el sitio al que va. Las cometas de Abrash lo hacen así.{abrash cap. 49, «Mode X Animation in Action»}',
        ],
      },
      {
        titulo: 'Una lectura y muchas escrituras',
        parrafos: [
          'Guardar no los vacía. Se pueden llenar una vez con cuatro píxeles de una trama y repetirla por toda una zona, a cuatro píxeles por escritura.{abrash cap. 24, «VGA Programming: ALUs and Latches»}',
          'Lo que no se puede es llenarlos desde el PC. Solo se cargan leyendo de la tarjeta, así que un dibujo que viene del disco tiene que entrar antes byte a byte.{abrash cap. 48, «Allocating Memory in Mode X»}',
        ],
      },
      {
        titulo: 'Si no estuvieran',
        parrafos: [
          'Todo lo que se moviera dentro de la tarjeta tendría que salir al procesador y volver. Borrar una cometa copiando encima el cielo costaría cuatro veces más.',
        ],
      },
    ],
  },

  'read-map': {
    apartados: [
      {
        parrafos: [
          'Un número del 0 al 3. Dice de qué plano es el byte que le llega al procesador cuando lee. En la dirección hay cuatro, y él ha pedido uno.{abrash cap. 28, «Read Mode 0»}',
          'En el dibujo es el brazo que toca uno de los [latches](latches). [Lee la columna 6](caso:leer-un-pixel), que está en el plano 2, y verás cómo sube hasta el tercero.',
        ],
      },
      {
        titulo: 'Por qué aquí es un número y en el otro, una máscara',
        parrafos: [
          'Un byte que se escribe puede ir a varios planos a la vez, y por eso el [Map Mask](map-mask) tiene un bit para cada uno. Un byte que se lee solo puede venir de uno, y para decir cuál basta con contar hasta 3.',
          'De ahí sale una confusión que conviene ver con números. Un 2 en el Read Map es el plano 2. El mismo 2 en el Map Mask es 0010, el plano 1. Un programa que usa el mismo valor para los dos lee de un plano y escribe en otro.',
        ],
      },
      {
        titulo: 'Cuándo da igual lo que valga',
        parrafos: [
          'Los cuatro latches se llenan siempre. Si la lectura es para [copiar cuatro píxeles](caso:copiar-cuatro), el byte que llega al procesador se tira, y este registro puede tener cualquier cosa.',
          'Cuando la copia [no cuadra](caso:restos-distintos) vuelve a importar. Hay que ir plano a plano: se lee del 0 y se escribe en el 1, se lee del 1 y se escribe en el 2.{abrash cap. 48, «Copying Pixel Blocks within Display Memory»}',
        ],
      },
      {
        titulo: 'Si no estuviera',
        parrafos: [
          'El procesador recibiría siempre el byte del mismo plano. De cada cuatro píxeles de la pantalla podría saber el color de uno.',
        ],
      },
    ],
  },

  'bit-mask': {
    apartados: [
      {
        parrafos: [
          'Ocho bits, uno por cada bit del byte que se guarda. Si está a 1, ese bit sale de lo que manda el [procesador](procesador). Si está a 0, sale del [latch](latches) de ese plano.{abrash cap. 25, «The Bit Mask»}',
        ],
      },
      {
        titulo: 'Para qué lo hicieron',
        parrafos: [
          'Es de los modos de 16 colores, donde en un byte hay ocho píxeles. Para pintar uno sin estropear los otros siete se lee la dirección, que llena los latches, se deja a 1 solo el bit de ese píxel y se escribe. Los otros siete vuelven a su sitio desde el latch.',
          'En el modo X un byte es un píxel entero, y no hay vecinos que proteger. Lo que se aprovecha es el extremo. Con los ocho a 0, [todo sale de los latches](caso:copiar-cuatro), y el byte del procesador solo sirve para decir la dirección. Puede ser cualquiera.',
        ],
      },
      {
        titulo: 'El fallo de después de copiar',
        parrafos: [
          'Terminas la copia y quieres un punto rojo. Pones el Map Mask, escribes un 4, y [aparece un trozo de nube](caso:olvidar-el-bit-mask). Este registro seguía a 0, y se ha guardado lo que quedaba en el latch.',
          'El error se ve al pintar y está en la copia, que puede ser de otra parte del programa. Por eso las rutinas que lo ponen a 0 lo devuelven a ff antes de salir.',
        ],
      },
      {
        titulo: 'Si no estuviera',
        parrafos: [
          'Para copiar queda otra puerta, un modo de escritura en el que los latches se guardan sin mirar el byte que llega.{abrash cap. 23, «Color Plane Manipulation»} Donde no habría arreglo es en 16 colores: cada escritura cambiaría ocho píxeles de golpe.',
        ],
      },
    ],
  },

  lector: {
    apartados: [
      {
        parrafos: [
          'La parte de la tarjeta que saca la imagen de los [planos](planos) y la manda al monitor. Empieza por la primera línea, baja hasta la última y vuelve a empezar. En el modo X lo hace 60 veces por segundo, y en los de 400 líneas, 70.{abrash cap. 32, «480 Scan Lines per Screen: A Little Slower, But No Big Deal»}',
          'Es el marco dorado. En cada parada pide una dirección, y a la derecha [salen cuatro números](caso:hasta-el-color), uno por plano. En una línea de 320 son 80 paradas.',
        ],
      },
      {
        titulo: 'Por qué no descansa si nada cambia',
        parrafos: [
          'El [monitor](monitor) no se acuerda de nada. Enciende cada punto un instante, cuando el haz pasa por él, y hay que volver a darle la imagen entera en la vuelta siguiente, sea la misma o no.',
        ],
      },
      {
        titulo: 'Pasa delante del procesador',
        parrafos: [
          'Los dos quieren la misma memoria. Si la lectura llega tarde, en la pantalla falta un punto. Si [el procesador espera](caso:esperar-turno), el programa va un poco más lento y nadie lo nota. Así que ella tiene reservados los turnos que necesita, y él se queda con los que sobran.{abrash cap. 4, «The Display Adapter Cycle-Eater»}',
        ],
      },
      {
        titulo: 'Se lleva lo que encuentre',
        parrafos: [
          'No sabe si el programa ha terminado de dibujar. Si la cometa [cambia de sitio con la imagen a medias](caso:dibujar-donde-se-ve), arriba ya ha mandado la vieja y abajo encuentra la nueva. A ese corte se le llama desgarro.',
          'Se evita [dibujando en la parte de la memoria que ella no está leyendo](caso:cambiar-de-pagina). Cuando el dibujo está listo se le dice que lea de allí, y para eso está la [dirección de inicio](inicio). Ella la copia una sola vez, al empezar cada imagen. El número pequeño que tiene al lado es esa copia.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['Los píxeles estarían todos en su sitio y al monitor no le llegaría ninguno.'],
      },
    ],
  },

  inicio: {
    apartados: [
      {
        parrafos: [
          'La dirección en la que está el primer píxel de la pantalla. De ella parte [la lectura](lector) en cada imagen. Hacen falta 16 bits y los registros son de 8, así que hay dos, uno con el byte de arriba y otro con el de abajo.{abrash cap. 23, «Smooth Panning»}',
        ],
      },
      {
        titulo: 'Mover la imagen con un número',
        parrafos: [
          '[Cambia el 0000 por un 0001](caso:cambiar-el-inicio) y la pantalla entera se corre cuatro columnas. Para conseguir lo mismo copiando harían falta 19 200 lecturas y otras tantas escrituras, que con la mejor tarjeta son 25 ms. Así son dos `OUT`.',
          'Para bajar una línea se suman 80. Para los pasos de un píxel, que no llegan a una dirección, hay otro registro, el *Pel Panning*.{abrash cap. 23, «Smooth Panning»}',
        ],
      },
      {
        titulo: 'Cambiar una imagen por otra',
        parrafos: [
          'Es para lo que más se usa. En la memoria caben tres pantallas. La primera empieza en la 0000, y la segunda en la 4b00, que es el 19 200 escrito en hexadecimal. Mientras se enseña una, el programa dibuja en la otra. Cuando acaba, [cambia este número](caso:cambiar-de-pagina) y el monitor pasa de una a otra de golpe. Nadie ve [el dibujo a medias](caso:dibujar-donde-se-ve).{abrash cap. 23, «Page Flipping»}',
        ],
      },
      {
        titulo: 'Cuándo le hacen caso',
        parrafos: [
          'La lectura copia este número una vez por imagen, casi siempre en el momento en que termina una y va a empezar la otra. Si lo cambias a la mitad, [la imagen acaba como empezó](caso:cambiar-el-inicio).',
          'Y son dos bytes que se escriben de uno en uno. Si la copia cae justo entre los dos `OUT`, la lectura se lleva [medio número nuevo y medio viejo](caso:medio-inicio), y la pantalla da un tirón.{abrash cap. 23, «Page Flipping»}',
          'Se arregla de dos maneras. El programa puede esperar a que el haz esté pintando, lejos del final, y escribir entonces los dos seguidos. O puede elegir páginas con el mismo byte de abajo, como la 0000 y la 4b00, y cambiar solo el de arriba.',
        ],
      },
      {
        titulo: 'Si no estuviera',
        parrafos: [
          'La imagen empezaría siempre en la dirección 0. Para enseñar otra habría que copiarla entera encima de la que se está viendo.',
        ],
      },
    ],
  },

  dac: {
    apartados: [
      {
        parrafos: [
          'Un chip aparte con una tabla de 256 colores, que es la paleta. Le llega un número, busca la [casilla](casilla) que lleva ese número y convierte lo que hay en ella en tres voltajes, uno para el rojo, otro para el verde y otro para el azul.{abrash cap. 33, «The DAC»}',
          'Las siglas son de *digital-to-analog converter*. Hasta aquí todo eran números, y a partir de aquí es una señal que entiende el [monitor](monitor).',
        ],
      },
      {
        titulo: 'Por qué no se guarda el color en cada píxel',
        parrafos: [
          'Un color ocupa 18 bits. Guardarlo entero en cada píxel sería más del doble de memoria y más del doble de viajes por el bus. Con la tabla, un byte elige entre 256, y cada uno de esos 256 se puede escoger entre 262 144.',
          'A cambio, en una imagen no hay más de 256 colores distintos. Un juego con bosques, cuevas y explosiones tiene que repartírselos.',
        ],
      },
      {
        titulo: 'El camino de un 4',
        parrafos: [
          '[Síguelo](caso:hasta-el-color) desde el plano 2. En la memoria es un 4, al salir por la derecha sigue siendo un 4, y lo rojo no aparece hasta que se mira la tabla. Un píxel no tiene color hasta que lo dice este chip.',
        ],
      },
      {
        titulo: 'Un solo cambio en miles de píxeles',
        parrafos: [
          '[Pon otro color en la casilla 4](caso:cambiar-la-casilla) y cambian a la vez todos los píxeles que llevan un 4, sin tocar los planos. Así se hace que un río parezca correr o que una puesta de sol se vaya apagando.{abrash cap. 34, «Color Cycling»}',
        ],
      },
      {
        titulo: 'Cuándo se puede escribir en él',
        parrafos: [
          'Mientras el haz pinta, el DAC busca un color por cada punto. Si el programa escribe en la tabla en ese momento, [salen puntos sueltos](caso:nieve). Hay que esperar al rato en que no se manda nada, entre una imagen y la siguiente.',
          'Ese rato es corto. Cambiar las 256 casillas son 768 `OUT`, unos 2 ms en un AT a 8 MHz, y en muchos ordenadores no caben. Por eso se animan unas pocas casillas y las demás se dejan quietas.{abrash cap. 34, «The Heart of the Problem»}',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'El monitor necesita tres voltajes y los planos solo tienen números. Un 4 no querría decir nada.',
        ],
      },
    ],
  },

  casilla: {
    apartados: [
      {
        parrafos: [
          'Un color escrito con tres números, cuánto rojo, cuánto verde y cuánto azul. En la 4 hay 63, 0 y 0: todo el rojo que se puede y nada de lo demás.',
          'Cada uno va del 0 al 63 porque tiene seis bits. Las combinaciones son 64 por 64 por 64, que da 262 144.{abrash cap. 33, «The DAC»}',
        ],
      },
      {
        titulo: 'Cómo se cambia',
        parrafos: [
          'Primero se dice cuál, con un `OUT` al puerto 3C8. Después van tres al 3C9, con el rojo, el verde y el azul, en ese orden. [Hazlo con la 4](caso:cambiar-la-casilla).',
          'Al llegar el tercero, [el DAC](dac) pasa solo a la casilla siguiente. Para cambiar la 4 y la 5 no hace falta volver a decir cuál: basta con seguir mandando.{abrash cap. 34, «Loading the DAC Directly»} Si otra parte del programa se cuela en medio y dice otro número, lo que falta va a parar a otra casilla.',
        ],
      },
      {
        titulo: 'Qué se ve al cambiarla',
        parrafos: [
          'El color nuevo sale en los puntos que [el haz](monitor) pinte a partir de ese momento. Los de encima ya estaban, y se quedan con el de antes hasta la vuelta siguiente. Con cuidado se puede aprovechar, porque así el mismo número es un color arriba y otro abajo.',
        ],
      },
      {
        titulo: 'El número no es el color',
        parrafos: [
          'En los [planos](planos) hay un 4, y el 4 es rojo solo mientras en la casilla 4 haya rojo. Si guardas un dibujo en disco sin su paleta y lo enseñas con la de otro, salen las mismas formas con los colores cambiados.',
        ],
      },
      {
        titulo: 'Si estuviera vacía',
        parrafos: [
          'No puede estarlo. Siempre hay algo en ella, aunque sean tres ceros, y tres ceros son el negro.',
        ],
      },
    ],
  },

  monitor: {
    apartados: [
      {
        parrafos: [
          'Un tubo con un haz que recorre la pantalla línea a línea, de izquierda a derecha y de arriba abajo. La raya blanca es la fila por la que va. Cada punto se enciende con la fuerza que le digan los tres voltajes del [DAC](dac).',
          'El dibujo enseña una esquina de 16 por 10 puntos. La pantalla de verdad tiene 320 por 240, y el tubo pinta dos veces cada una de esas líneas, así que da 480 pasadas.{abrash cap. 47, «Selecting 320x240 256-Color Mode»}',
        ],
      },
      {
        titulo: 'Lo que tarda una vuelta',
        parrafos: [
          'A 60 por segundo, 16,7 ms. Al llegar abajo, el haz tiene que volver arriba, y mientras vuelve no se pinta nada. Es el mejor momento para [cambiar los colores](caso:nieve), y es también cuando [la lectura](lector) copia la dirección de inicio.',
        ],
      },
      {
        titulo: 'Lo que ves ya ha pasado',
        parrafos: [
          'Un píxel [escrito en la memoria](caso:un-pixel) no aparece hasta que el haz vuelve a pasar por él. Con mala suerte, casi una vuelta después.',
          'Y lo que hay en la pantalla en un momento dado no es una sola imagen. Lo de encima del haz es de esta vuelta y lo de debajo, de la anterior. Si entre una y otra ha cambiado algo, [se ve el corte](caso:dibujar-donde-se-ve).',
        ],
      },
      {
        titulo: 'Si lo desenchufas',
        parrafos: [
          'La tarjeta no se entera. Seguiría leyendo la imagen y mandando la señal sesenta veces por segundo, a un cable sin nadie al otro lado.',
        ],
      },
    ],
  },
};
