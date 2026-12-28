/**
 * Lo que se lee de cada pieza de la lámina. Las cifras, los tiempos y las citas son los de `lamina.ts`; lo que se
 * calcula con ellos se puede rehacer con lápiz y papel.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  salp: 'kim-mutlu-2012-salp-dram',
  rowhammer: 'kim-mutlu-2014-rowhammer',
  drepper: 'drepper-2007-memory',
  latencia: 'chang-mutlu-2016-dram-latency',
  clase: 'mutlu-eth-2022-lec22-dram',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  modulo: {
    apartados: [
      {
        parrafos: [
          'La placa que se pincha en el ordenador. Esta guarda 2 GiB, un bit en cada una de sus 17 179 869 184 [celdas](celda), y lleva sus ocho [chips](chip) en la misma cara.{rowhammer §2.1 y figura 2, p. 2}',
          'Un chip suelto guarda poco y solo tiene ocho patas de datos. El procesador quiere 64 bits en cada viaje, así que la placa pone ocho chips a trabajar como si fueran uno. A ese grupo se le llama [rango](rango).',
        ],
      },
      {
        titulo: 'Qué hay en la placa',
        parrafos: [
          'Por los [contactos](contacto) del borde entra y sale todo. De ellos parten los [cables de datos](canal/datos), ocho para cada chip. El chip diminuto del centro es la [ficha del módulo](spd), donde están escritos su tamaño y sus tiempos.',
        ],
      },
      {
        titulo: 'Qué la pone en marcha',
        parrafos: [
          'El módulo no hace nada por su cuenta. Espera las órdenes del [controlador de memoria](controlador), que está dentro del procesador, y cada orden llega a los ocho chips a la vez.{rowhammer §2.3 y tabla 1, pp. 2-3}',
          'Si lees una variable que no está en ninguna caché, el procesador pide la [línea de caché](linea-de-cache) entera en la que cae, que son 64 bytes. Cada chip pone ocho.{latencia §2.3, p. 4}',
        ],
      },
      {
        titulo: 'Cuánto tarda en contestar',
        parrafos: [
          'Depende de lo que hubiera abierto. Si la fila que buscas ya lo estaba, el primer dato [sale en 13,75 ns](caso:leer-de-la-fila-abierta). Con el banco cerrado [tarda 27,5](caso:leer-con-el-banco-cerrado). Y si antes hay que cerrar otra fila, [tarda 41,25](caso:conflicto-de-fila).',
          'Cada 7,8 µs llega además una orden de [refresco](caso:refrescar), y durante 160 ns no contesta a nadie.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'El controlador no tendría a quién mandar, y al procesador no le llegaría ningún dato que no estuviera ya en una caché.',
        ],
      },
    ],
  },

  contacto: {
    apartados: [
      {
        parrafos: [
          'Una de las láminas doradas del borde. Hay 240, la mitad en cada cara. Al pinchar el [módulo](modulo), cada una toca un cable de la placa del ordenador. Es la manera de unir y separar 240 cables con la mano.',
        ],
      },
      {
        titulo: 'Qué pasa por ellas',
        parrafos: [
          'Sesenta y cuatro son de [datos](canal/datos), y por cada una pasa un bit en cada viaje. Por las demás llegan las [órdenes y las direcciones](canal/ordenes), el reloj y la alimentación.',
          'Todo lo que entra en el módulo o sale de él pasa por uno de estos contactos. No hay otro camino.',
        ],
      },
      {
        titulo: 'Si una no tocara',
        parrafos: [
          'Si fuera de datos, en cada viaje faltaría siempre el mismo bit. Si fuera de órdenes, los ocho chips recibirían mal lo que se les pide, y los ocho a la vez.',
        ],
      },
    ],
  },

  'canal/datos': {
    apartados: [
      {
        parrafos: [
          'Son 64 cables, ocho por [chip](chip). Cada uno lleva un bit en cada viaje, y en un módulo DDR3-1600 hay 1600 millones de viajes por segundo.{rowhammer tabla 3, p. 5}',
          'Un chip con 64 patas de datos saldría caro. Con ocho chips de ocho patas se llenan los mismos 64 cables.',
        ],
      },
      {
        titulo: 'Cómo viaja una línea de caché',
        parrafos: [
          'Una [línea](linea-de-cache) son 64 bytes y por los cables caben 8 a la vez, así que hacen falta ocho viajes.{latencia §2.3, p. 4} Entre todos duran 5 ns.',
          'Escribe en memoria las ocho letras de «Estratos» al principio de una línea. Viajan juntas, en el primer viaje, y cada chip se lleva una.',
        ],
      },
      {
        titulo: 'Quién espera a quién',
        parrafos: [
          'Todos los [bancos](banco) comparten estos cables y se turnan para usarlos.{salp §2, p. 2} Un banco puede tener su dato listo y quedarse esperando a que otro termine.',
          'Como máximo pasan 12,8 GB por segundo: 1600 millones de viajes de 8 bytes. Para llegar ahí tendrían que ir siempre llenos, y un [cambio de fila](caso:conflicto-de-fila) puede dejar huecos.',
        ],
      },
      {
        titulo: 'Si faltaran',
        parrafos: ['Los datos saldrían de los chips y no llegarían a ninguna parte.'],
      },
    ],
  },

  spd: {
    apartados: [
      {
        parrafos: [
          'Una memoria permanente de 256 bytes. El módulo lleva escritos en ella su tamaño y sus tiempos.{salp §5.4, p. 8}',
          'Al arrancar, el [controlador](controlador) todavía no sabe qué hay pinchado. La BIOS lee esta ficha y le dice cuánto tiene que esperar después de cada orden.',
        ],
      },
      {
        titulo: 'Para qué quiere los tiempos',
        parrafos: [
          'Entre abrir una [fila](fila) y poder leerla pasan 13,75 ns en este módulo. El controlador no pregunta si ya está: cuenta los ciclos que dice la ficha. Si leyera antes, los [amplificadores](amplificador) aún no habrían decidido.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['El controlador no sabría cuánto esperar entre una orden y la siguiente.'],
      },
    ],
  },

  chip: {
    apartados: [
      {
        parrafos: [
          'Una pastilla de silicio con 2 147 483 648 [celdas](celda), una por bit, y ocho [patas de datos](patas-de-datos). En la lámina, la resina negra se ha separado y deja ver el silicio.',
          'Con pocas patas sale barato. Y conviene que lleve muchas celdas, porque el silicio se paga por superficie: un chip de 2 Gbit fabricado en 55 nm ocupa 73 mm².{salp §6.1, p. 8}',
        ],
      },
      {
        titulo: 'Qué hay dentro',
        parrafos: [
          'Ocho [bancos](banco) iguales que trabajan cada uno por su cuenta. Hay también un [contador](contador-de-refresco) que sabe qué fila toca refrescar.',
        ],
      },
      {
        titulo: 'Qué hace al recibir una orden',
        parrafos: [
          'Lo mismo que sus siete vecinos, a la vez y en el mismo sitio. Al leer, cada uno pone 8 bits en los [cables](canal/datos) que le tocan: el primero, del 0 al 7; el segundo, del 8 al 15, y así hasta el 63.',
          'De ahí que un byte quepa entero en un chip, mientras que un número de ocho bytes se reparte entre los ocho.',
        ],
      },
      {
        titulo: 'Si faltara uno',
        parrafos: [
          'A cada [línea de caché](linea-de-cache) le faltarían 8 de sus 64 bytes. Con siete chips no se puede completar ninguna.{clase diapositivas 113 a 118}',
        ],
      },
    ],
  },

  'patas-de-datos': {
    apartados: [
      {
        parrafos: [
          'Las ocho salidas del [chip](chip). Los hilos que ves en arco las unen con el silicio.',
          'Dentro, el chip saca 64 bits de una vez. Por las patas salen en ocho viajes de ocho, mucho más seguidos de lo que la matriz podría darlos.{latencia §2.1 y §2.3, pp. 3-4}',
        ],
      },
      {
        titulo: 'De dónde les llegan los bits',
        parrafos: [
          'De los [amplificadores de salida](bufer-global), que tienen los 64 preparados. Cada pata va soltando los suyos, uno detrás de otro, en su [cable](canal/datos).',
        ],
      },
      {
        titulo: 'Cuándo les toca esperar',
        parrafos: [
          'Cuando otro rango está usando los cables, porque son los mismos para todos.{salp §2, p. 2}',
        ],
      },
      {
        titulo: 'Si faltaran',
        parrafos: ['El bit estaría leído y no podría salir del chip.'],
      },
    ],
  },

  banco: {
    apartados: [
      {
        parrafos: [
          'Una matriz de 32 768 filas por 8192 columnas de [celdas](celda) que trabaja por su cuenta.{rowhammer figura 2, p. 2} Cada chip tiene ocho, y [tres bits de la dirección](direccion/banco) dicen cuál.',
        ],
      },
      {
        titulo: 'Por qué hay ocho',
        parrafos: [
          'Entre abrir una fila y poder abrir otra en el mismo banco pasan 48,75 ns.{rowhammer tabla 3, p. 5} En ese tiempo los otros siete pueden atender otras peticiones. Dos peticiones al mismo banco van una detrás de otra.',
        ],
      },
      {
        titulo: 'De qué está hecho',
        parrafos: [
          'Son 64 franjas de 512 filas, los [subarrays](subarray), y cada franja son 16 [teselas](tesela). En un borde está el [descodificador](descodificador-de-filas), que elige la fila. En otro, los [amplificadores de salida](bufer-global).',
        ],
      },
      {
        titulo: 'Cómo te lo puedes encontrar',
        parrafos: [
          'Cerrado, con las líneas de bit a la mitad de la tensión y listo para abrir cualquier fila. O abierto, con una fila en sus amplificadores. Si es la que buscas, [ganas tiempo](caso:leer-de-la-fila-abierta); si es otra, [lo pierdes](caso:conflicto-de-fila).',
          'Nunca hay dos filas abiertas a la vez, porque el [registro](registro-de-fila) del banco solo guarda un número de fila.{salp §2.3, p. 4}',
        ],
      },
      {
        titulo: 'Si solo hubiera uno',
        parrafos: ['Cada petición esperaría a que acabase la anterior.'],
      },
    ],
  },

  'descodificador-de-filas': {
    apartados: [
      {
        parrafos: [
          'Recibe 15 bits y sube la tensión de una sola [línea de palabra](linea-de-palabra) entre 32 768.{drepper §2.1.3 y figura 2.7, p. 7} Hacen falta 32 768 señales y solo llegan 15 cables. Salen las cuentas: dos elevado a quince son 32 768.',
        ],
      },
      {
        titulo: 'Cómo se reparten los bits',
        parrafos: [
          'Los seis altos eligen uno de los 64 [subarrays](subarray) y los nueve bajos, una de sus 512 filas. Contando desde cero, la fila 12 345 es la 57 del subarray 24, porque 24 × 512 + 57 = 12 345.',
        ],
      },
      {
        titulo: 'Quién le da el número',
        parrafos: [
          'En una lectura, el [registro de fila](registro-de-fila), que lo sostiene mientras la fila siga abierta. En un [refresco](caso:refrescar), el [contador](contador-de-refresco) del chip.{drepper §2.2.3, p. 10}',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['No habría forma de elegir una fila, y ninguna celda llegaría a su amplificador.'],
      },
    ],
  },

  tesela: {
    apartados: [
      {
        parrafos: [
          'Un cuadro de 512 por 512 [celdas](celda). Dieciséis en fila forman un [subarray](subarray).{salp §2.3 y figura 5, pp. 3-4}',
        ],
      },
      {
        titulo: 'Por qué se corta en cuadros',
        parrafos: [
          'Por la longitud de los cables. Una [línea de bit](linea-de-bit) que cruzase las 32 768 filas sería tan larga que la carga de una celda apenas la movería, así que se corta cada 512.',
          'Con la [línea de palabra](linea-de-palabra) pasa algo parecido. Al entrar en cada tesela, unos transistores refuerzan su señal.{salp §2.3 y figura 5, p. 4}',
        ],
      },
      {
        titulo: 'Qué tiene alrededor',
        parrafos: [
          'En dos de sus bordes, los [amplificadores](amplificador). En los otros dos, los transistores que refuerzan las líneas de palabra. Ocupan silicio y no guardan ningún bit: es lo que cuesta tener los cables cortos.',
        ],
      },
    ],
  },

  fila: {
    apartados: [
      {
        parrafos: [
          'Las celdas que se abren juntas: 8192 en cada chip y 65 536 entre los ocho.{rowhammer §2.2, p. 2} Todas cuelgan de la misma [línea de palabra](linea-de-palabra), así que para leer una hay que vaciar la fila entera.',
        ],
      },
      {
        titulo: 'Qué pasa al abrirla',
        parrafos: [
          'Todos sus [condensadores](condensador) se descargan a la vez en las líneas de bit, y los [amplificadores](bufer-de-fila) se quedan con lo que había. De esos 65 536 bits, una lectura se lleva 512.',
          'Después hay que dejarla abierta hasta que se cumplan 35 ns. Es lo que tardan los condensadores en [volver a estar llenos](caso:leer-con-el-banco-cerrado).',
        ],
      },
      {
        titulo: 'Por qué conviene leer seguido',
        parrafos: [
          'En una fila caben 8 KiB, que son 128 [líneas de caché](linea-de-cache). Si recorres un array en orden, la primera línea paga la apertura y las siguientes pueden [salir de la fila abierta](caso:leer-de-la-fila-abierta). Si vas saltando de fila en fila dentro del mismo banco, [la pagas cada vez](caso:conflicto-de-fila).',
        ],
      },
      {
        titulo: 'Qué le hace a la de al lado',
        parrafos: [
          'Nada que se note, si se abre unas cuantas veces. Si se abre cien mil veces en 64 ms, [la vecina puede perder un bit](caso:martillear).{rowhammer §3 y §6.2, pp. 3 y 7}',
        ],
      },
    ],
  },

  'descodificador-de-columnas': {
    apartados: [
      {
        parrafos: [
          'De los 8192 bits de la fila abierta deja pasar los 64 que se han pedido.{drepper §2.1.3, p. 7} En la lámina son los cables largos que van desde los subarrays hasta el borde del banco.',
        ],
      },
      {
        titulo: 'Con qué elige',
        parrafos: [
          'Con siete de los diez [bits de columna](direccion/columna), que distinguen 128 grupos de 64. Los otros tres dicen por cuál de los ocho viajes se empieza.',
        ],
      },
      {
        titulo: 'Por qué la columna llega después que la fila',
        parrafos: [
          'Viaja por las mismas patas, en otra orden. Así el chip necesita la mitad.{drepper §2.1.3, p. 7}',
          'Y si la lectura siguiente cae en la misma [fila](fila), basta con mandar otra columna. [No hay nada que abrir](caso:leer-de-la-fila-abierta).',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['La fila estaría leída y no se podría sacar de ella un trozo.'],
      },
    ],
  },

  'bufer-global': {
    apartados: [
      {
        parrafos: [
          'Una segunda tanda de amplificadores, mucho más estrecha que la de los subarrays. Solo le llegan los 64 bits que ha dejado pasar el [selector de columna](descodificador-de-columnas).{salp §2.3 y figura 6, p. 4, con la nota 5}',
        ],
      },
      {
        titulo: 'Por qué hace falta otra',
        parrafos: [
          'Los [amplificadores](amplificador) de cada subarray son débiles y los cables que cruzan el banco son largos. Estos toman el relevo y empujan los bits hasta las [patas de datos](patas-de-datos).',
        ],
      },
      { titulo: 'Si faltaran', parrafos: ['Leer una columna tardaría bastante más.'] },
    ],
  },

  amplificador: {
    apartados: [
      {
        parrafos: [
          'Un circuito que nota si la [línea de bit](linea-de-bit) ha subido o ha bajado un poco respecto a la mitad, y la empuja hasta el final por ese lado.{salp §2.1 y figura 4, p. 3} Hay uno por columna. Los que ves encendidos han leído un 1.',
        ],
      },
      {
        titulo: 'Cómo decide',
        parrafos: [
          'La línea parte de 0,75 V, la mitad justa de los 1,5 de la alimentación. Si el [condensador](condensador) estaba lleno, sube un poco; si estaba vacío, baja un poco. El amplificador compara con la mitad y empuja.',
          'A los 13,75 ns la línea va por 1,35 V o por 0,15, y el dato ya se puede leer. A los 35 ha llegado a 1,5 o a cero. Cuánto era aquel poco del principio no lo dice ninguna de las obras que cita este capítulo; en el dibujo está exagerado.',
        ],
      },
      {
        titulo: 'Por qué leer acaba escribiendo',
        parrafos: [
          'El condensador sigue unido a la línea mientras el amplificador empuja. Si la línea sube del todo, el condensador se llena, y si baja del todo se vacía. La lectura, que lo había borrado, lo deja como estaba.{latencia §2.3, p. 4}',
        ],
      },
      {
        titulo: 'Cuándo se equivoca',
        parrafos: [
          'Solo distingue más de la mitad y menos de la mitad. Si un condensador lleno ha perdido demasiada carga, lo lee como un 0 y lo escribe como un 0, con toda su fuerza. Le pasa a la fila que está [al lado de una martilleada](caso:martillear).',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'La diferencia sería demasiado pequeña para leerla y el condensador se quedaría a medias. Tampoco serviría de nada sin la [precarga](precarga), que deja la línea en la mitad antes de empezar.',
        ],
      },
    ],
  },

  'bufer-de-fila': {
    apartados: [
      {
        parrafos: [
          'Los 8192 [amplificadores](amplificador) del subarray, vistos como una sola cosa: el sitio donde está copiada la [fila](fila) abierta.{rowhammer §2.2, p. 2}',
          'La fila se ha vaciado al leerla y alguien tiene que recordar lo que había. Ya que lo recuerda, las lecturas siguientes de esa fila salen de aquí.',
        ],
      },
      {
        titulo: 'Tres maneras de encontrarlo',
        parrafos: [
          'Con la fila que buscas: [13,75 ns](caso:leer-de-la-fila-abierta) hasta el primer dato. Vacío: [27,5](caso:leer-con-el-banco-cerrado), porque hay que abrirla. Con otra fila: [41,25](caso:conflicto-de-fila), porque antes hay que cerrar esa.',
          'Son una, dos y tres veces la misma espera, y solo cuentan lo que tarda el chip. Medido desde un programa, un acceso suelto cuesta bastante más.',
        ],
      },
      {
        titulo: 'Quién decide qué fila se queda',
        parrafos: [
          'El [controlador](controlador). Puede dejarla abierta por si la petición siguiente cae en ella, o cerrarla enseguida para tener el banco listo. Ninguna de las dos apuestas gana siempre.{rowhammer §2.3 y tabla 1, pp. 2-3}',
        ],
      },
      { titulo: 'Si faltara', parrafos: ['Leer una fila la borraría.'] },
    ],
  },

  'linea-de-bit': {
    apartados: [
      {
        parrafos: [
          'El cable que une las 512 celdas de una columna con su [amplificador](amplificador).{salp §2.1 y §2.3, pp. 2-3} En la lámina son las barras de cobre que pasan entre los pilares.',
        ],
      },
      {
        titulo: 'Qué le ocurre en una lectura',
        parrafos: [
          'En reposo está a 0,75 V. Cuando la [línea de palabra](linea-de-palabra) sube, una de sus 512 celdas queda unida a ella y las dos se reparten la carga. La línea es tan larga, comparada con el [condensador](condensador), que apenas se mueve.',
          'Luego el amplificador la lleva hasta un extremo. La carga que salió por este cable vuelve a entrar por él.',
        ],
      },
      {
        titulo: 'Por qué no es más larga',
        parrafos: [
          'Con más celdas colgando se movería todavía menos, y el amplificador no sabría hacia qué lado. Por eso el banco se corta en [subarrays](subarray) de 512 filas.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['La carga del condensador no llegaría a ningún sitio.'],
      },
    ],
  },

  'linea-de-palabra': {
    apartados: [
      {
        parrafos: [
          'El cable que recorre la fila y hace que todos sus [transistores](transistor) conduzcan o corten.{salp §2.1 y figura 4, p. 3} En la lámina pasa enterrado, por debajo de los pilares. Encendido, la fila está abierta.',
        ],
      },
      {
        titulo: 'Quién lo sube y quién lo baja',
        parrafos: [
          'Lo sube el [descodificador](descodificador-de-filas) al llegar la orden de abrir. Los otros 32 767 del banco se quedan a cero. La orden de cerrar lo baja.',
          'Para abrir pasa de los 1,5 V de la alimentación. Así el transistor deja pasar la carga entera.',
        ],
      },
      {
        titulo: 'Cómo llega con fuerza al otro lado',
        parrafos: [
          'En cada [tesela](tesela) hay unos transistores que lo refuerzan.{salp §2.3 y figura 5, p. 4}',
        ],
      },
      {
        titulo: 'Qué provoca en el de al lado',
        parrafos: [
          'Están tan juntos que mover la tensión de uno altera al vecino. Una vez no importa. [Cien mil veces seguidas](caso:martillear) pueden bastar para que la [fila de al lado](fila-vecina) pierda un bit.{rowhammer §3, p. 3}',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Los transistores de la fila no conducirían nunca y sus condensadores quedarían aislados.',
        ],
      },
    ],
  },

  transistor: {
    apartados: [
      {
        parrafos: [
          'El interruptor que une el [condensador](condensador) con la [línea de bit](linea-de-bit). Está en el silicio, al pie de cada pilar, donde lo cruza la [línea de palabra](linea-de-palabra).',
        ],
      },
      {
        titulo: 'Cuándo conduce',
        parrafos: [
          'Con la línea de palabra alta, conduce y la carga pasa. Con la línea a cero, corta. Es su único mando.{rowhammer §2.2, p. 2}',
        ],
      },
      {
        titulo: 'Por qué hay uno en cada celda',
        parrafos: [
          'De cada línea de bit cuelgan 512 celdas y solo una puede hablar a la vez. Los otros 511 transistores cortan para que sus condensadores no se mezclen con el que se lee.',
        ],
      },
      {
        titulo: 'Por dónde se escapa el bit',
        parrafos: [
          'Cuando corta, tampoco aísla del todo. Por él se va parte de la carga, y por eso hay que [refrescar](caso:refrescar) cada fila antes de 64 ms.{rowhammer §2.2 y §2.4, pp. 2-3}',
        ],
      },
      { titulo: 'Si faltara', parrafos: ['Las 512 celdas de la columna mezclarían sus cargas.'] },
    ],
  },

  condensador: {
    apartados: [
      {
        parrafos: [
          'Aquí está el bit. Es un depósito de carga: lleno guarda un 1 y vacío guarda un 0. Lo verde es la carga.',
          'En unas celdas es al revés y lleno significa 0. Lo decide el fabricante. En esta lámina, lleno es 1.{rowhammer §6.4, p. 9}',
        ],
      },
      {
        titulo: 'Cuánta carga es',
        parrafos: [
          'Unas decenas de miles de electrones cuando está lleno.{drepper §2.1.2, p. 6} Tan pocos que no pueden mover nada por sí solos: hace falta un [amplificador](amplificador) para notarlos.',
        ],
      },
      {
        titulo: 'Qué le puede pasar',
        parrafos: [
          '[Que lo lean](caso:leer-con-el-banco-cerrado). Al abrirse su fila reparte la carga con la [línea de bit](linea-de-bit) y se queda a medias. Por un momento el dato no está en él. El amplificador se la devuelve por el mismo cable.',
          '[Que nadie lo toque](caso:refrescar). Pierde carga por el [transistor](transistor), aunque esté cortado. La especificación de DDR3 garantiza que aguanta 64 ms, y antes de ese plazo hay que rellenarlo.{rowhammer §2.4, p. 3}',
          '[Que abran sin parar la fila de al lado](caso:martillear). Pierde carga más deprisa y puede no llegar al refresco.{rowhammer §6.2, p. 7}',
        ],
      },
      {
        titulo: 'Por qué se usa algo que se vacía',
        parrafos: [
          'Porque ocupa muy poco. Una celda de SRAM, como las de las cachés, lleva seis transistores y es muchas veces mayor. Con un transistor y un condensador caben 2 GiB en ocho chips.{drepper §2.1.2 y figura 2.5, pp. 5-6}',
        ],
      },
    ],
  },

  celda: {
    seVeEn: 'condensador',
    apartados: [
      {
        parrafos: [
          'Un [transistor](transistor) y un [condensador](condensador). Guarda un bit. Es lo mínimo con lo que se puede guardar uno y volver a encontrarlo.{drepper §2.1.2 y figura 2.5, pp. 5-6}',
          'En un chip de 2 Gbit de 55 nm le tocan 0,034 µm², contando su parte de los amplificadores y los descodificadores. Es un cuadrado de 184 nm de lado.{salp §6.1, p. 8}',
        ],
      },
      {
        titulo: 'Cómo se la encuentra',
        parrafos: [
          'Está donde se cruzan una [línea de palabra](linea-de-palabra) y una [línea de bit](linea-de-bit). La primera abre su fila; la segunda se lleva su carga.',
        ],
      },
    ],
  },

  subarray: {
    seVeEn: 'tesela',
    apartados: [
      {
        parrafos: [
          'Una franja de 512 filas del [banco](banco) con sus propios [amplificadores](bufer-de-fila). Hay 64, y los eligen los seis bits altos de la dirección de fila.{salp figura 1, p. 2}',
          'Si las líneas de bit cruzasen las 32 768 filas, la carga de una celda apenas las movería. Se cortan en tramos de 512, y cada tramo necesita quien lo lea.',
        ],
      },
      {
        titulo: 'Lo que podrían hacer y no hacen',
        parrafos: [
          'Cada uno podría tener su fila abierta. Casi nada se lo impide, salvo que comparten el [registro de fila](registro-de-fila) y los cables de salida. De ahí partió en 2012 el artículo que propuso aprovecharlos, SALP.{salp §2.3, pp. 3-4}',
        ],
      },
    ],
  },

  rango: {
    seVeEn: 'chip',
    apartados: [
      {
        parrafos: [
          'Los ocho [chips](chip) que obedecen juntos la misma orden y llenan entre todos los 64 [cables de datos](canal/datos).{latencia §2.1, p. 3}',
          'Un módulo puede llevar más de uno. Comparten los cables, y una señal aparte dice a cuál se le habla. Este solo lleva uno.',
        ],
      },
    ],
  },

  'registro-de-fila': {
    seVeEn: 'descodificador-de-filas',
    apartados: [
      {
        parrafos: [
          'Guarda el número de la fila que se ha mandado abrir. No está dibujado: iría junto al [descodificador](descodificador-de-filas).{salp §2.3 y figura 6, p. 4}',
          'Hace falta porque el número pasa un instante por los [cables](canal/ordenes) y la fila tiene que seguir abierta mucho más tiempo. Sin él se cerraría en cuanto llegase la orden siguiente.',
        ],
      },
      {
        titulo: 'Lo que impide',
        parrafos: [
          'Hay uno por [banco](banco) y guarda un solo número. Por eso no puede haber dos filas abiertas en el mismo banco, aunque estén en [subarrays](subarray) distintos, y [cambiar de fila](caso:conflicto-de-fila) obliga a cerrar primero.',
        ],
      },
    ],
  },

  'contador-de-refresco': {
    seVeEn: 'descodificador-de-filas',
    apartados: [
      {
        parrafos: [
          'El número de la siguiente fila que toca refrescar. No está dibujado. El [controlador](controlador) solo dice «refresca»; es el chip el que lleva la cuenta y avanza solo.{drepper §2.2.3, p. 10}',
          'Le llega [una orden cada 7,8 µs](caso:refrescar), que son 8192 en 64 ms. Como el rango tiene 262 144 filas, a cada orden le tocan 32 de media, cuatro por banco.',
        ],
      },
    ],
  },

  precarga: {
    seVeEn: 'linea-de-bit',
    apartados: [
      {
        parrafos: [
          'El circuito que deja las [líneas de bit](linea-de-bit) a 0,75 V, la mitad de la alimentación, antes de abrir otra fila.{salp §2.1 y figura 4, p. 3} No está dibujado.',
          'Para notar un empujón muy pequeño hay que partir de un punto conocido, justo entre el 0 y el 1. Si no, la línea recordaría la fila anterior y el [amplificador](amplificador) leería cualquier cosa.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Otros 13,75 ns. Se pagan al cerrar una fila, y se notan cuando la petición siguiente es de [otra fila del mismo banco](caso:conflicto-de-fila).',
        ],
      },
    ],
  },

  'fila-vecina': {
    seVeEn: 'linea-de-palabra',
    apartados: [
      {
        parrafos: [
          'La fila que está pegada a la que se abre. Nadie la ha pedido, pero mover la tensión de una [línea de palabra](linea-de-palabra) altera a la de al lado, y sus [condensadores](condensador) pierden carga más deprisa.{rowhammer §3 y §6.3, pp. 3 y 8-9}',
        ],
      },
      {
        titulo: 'Cuántas veces hacen falta',
        parrafos: [
          'En los tres módulos que se estudiaron a fondo, el primer error llegó con 139 000, 155 000 y 284 000 aperturas entre dos refrescos.{rowhammer §6.2, p. 7} De los 129 módulos probados fallaron 110.{rowhammer resumen, p. 1}',
          'Solo cambia una celda que estuviera cargada: [pasa de 1 a 0](caso:martillear), y el refresco siguiente deja escrito el error.{rowhammer §6.4, p. 9}',
        ],
      },
    ],
  },

  controlador: {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'La parte del procesador que recibe las peticiones de las cachés y las convierte en órdenes para los chips. No sale en la lámina: está al otro lado de los [contactos](contacto), en la otra punta del [canal](canal).',
          'Tiene que saber qué fila hay abierta en cada [banco](banco), cuánto falta para poder tocarla y cuándo toca refrescar.',
        ],
      },
      {
        titulo: 'Qué sabe decir',
        parrafos: [
          'Abrir una fila (*ACTIVATE*), leer o escribir una columna (*READ*, *WRITE*), cerrar (*PRECHARGE*) y refrescar (*REFRESH*).{rowhammer §2.3 y tabla 1, pp. 2-3}',
          'Entre una y otra espera los tiempos que ha leído en la [ficha del módulo](spd).',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Nadie abriría filas y nadie [refrescaría](caso:refrescar). Antes de un cuarto de segundo ya habría filas con datos perdidos.',
        ],
      },
    ],
  },

  canal: {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'Los cables que unen el [controlador](controlador) con uno o más módulos: los de [datos](canal/datos) y los de [órdenes](canal/ordenes).{salp §2, p. 2}',
          'Todo lo que cuelga de un canal comparte sus cables y se turna para usarlos. Dos canales no se estorban.',
        ],
      },
    ],
  },

  'canal/ordenes': {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'Los cables por los que van las órdenes y, con cada una, el banco, la fila o la columna. Todos los chips del [rango](rango) reciben la misma a la vez.{rowhammer §2.3, p. 2}',
          'La [dirección](direccion) llega partida en dos: primero el banco y la fila, con la orden de abrir; después el banco y la columna, con la de leer.{drepper §2.1.3, p. 7}',
        ],
      },
    ],
  },

  direccion: {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'El número del byte que se busca entre los 2 GiB del módulo: 31 bits. El [controlador](controlador) la parte en trozos, 15 de [fila](direccion/fila), 3 de [banco](direccion/banco) y 10 de [columna](direccion/columna). Los 3 que sobran dicen qué byte es de los ocho que caben en un viaje.{rowhammer §2.1 y figura 2, p. 2}',
          'Este reparto es un ejemplo. Cada controlador tiene el suyo.',
        ],
      },
    ],
  },

  'direccion/fila': {
    seVeEn: 'descodificador-de-filas',
    apartados: [
      {
        parrafos: [
          'Quince bits que eligen una de las 32 768 filas de un banco. Viajan primero, con la orden de abrir, y se quedan en el [registro de fila](registro-de-fila).',
        ],
      },
    ],
  },

  'direccion/banco': {
    seVeEn: 'banco',
    apartados: [
      {
        parrafos: [
          'Tres bits que eligen uno de los ocho [bancos](banco). Si cambian de una petición a la siguiente, las dos caen en bancos distintos y se atienden solapadas.',
          'AMD publica qué bits de la dirección usa para esto. Intel no lo hacía en 2014, y los autores de RowHammer averiguaron una parte probando.{rowhammer §4, p. 3, nota 4}',
        ],
      },
    ],
  },

  'direccion/columna': {
    seVeEn: 'descodificador-de-columnas',
    apartados: [
      {
        parrafos: [
          'Diez bits que eligen dentro de la fila abierta. Los siete altos eligen una de sus 128 líneas de caché, y los tres bajos, por cuál de los ocho viajes empezar.',
          'Viajan después que los de fila y por las mismas patas, así que el chip necesita la mitad.{drepper §2.1.3, p. 7}',
        ],
      },
    ],
  },

  'linea-de-cache': {
    seVeEn: 'canal/datos',
    apartados: [
      {
        parrafos: [
          'Los 64 bytes que el procesador pide a la memoria cuando no los encuentra en ninguna caché.{latencia §2.3, p. 4} No están juntos en ningún sitio: cada uno de los ocho [chips](chip) guarda ocho, uno de cada ocho de la línea.',
          'Abrir una [fila](fila) cuesta mucho y leer de ella cuesta poco. Pedir 64 bytes seguidos reparte ese gasto entre todos.',
        ],
      },
      {
        titulo: 'Cómo se forma',
        parrafos: [
          'Puedes seguirla [desde el condensador](caso:subir). En ocho viajes de 8 bytes se completa.',
        ],
      },
    ],
  },
};
