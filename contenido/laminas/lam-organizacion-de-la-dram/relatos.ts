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
          'Esta es la placa que se pincha en el ordenador. Guarda 2 GiB, un bit en cada una de sus 17 179 869 184 [celdas](celda), y lleva sus ocho [chips](chip) en la misma cara.{rowhammer §2.1 y figura 2, p. 2}',
          'Son ocho porque un chip suelto guarda poco y solo tiene ocho patas de datos, y el procesador quiere 64 bits en cada viaje. Para dárselos trabajan todos a la vez, como si fueran uno, y a ese grupo se le llama [rango](rango).',
        ],
      },
      {
        titulo: 'El chip pequeño del centro',
        parrafos: [
          'Es la [ficha del módulo](spd), donde están escritos su tamaño y sus tiempos. Lo demás que se ve en la placa son cables, que parten de los [contactos](contacto) del borde, por donde entra y sale todo. Los de [datos](canal/datos) van de ocho en ocho a cada chip.',
        ],
      },
      {
        titulo: 'Quién da las órdenes',
        parrafos: [
          'El módulo no hace nada por su cuenta. Las órdenes le llegan del [controlador de memoria](controlador), que está dentro del procesador, y las reciben los ocho chips a la vez.{rowhammer §2.3 y tabla 1, pp. 2-3}',
          'Si lees una variable que no está en ninguna caché, el procesador pide la [línea de caché](linea-de-cache) entera en la que cae, que son 64 bytes, y cada chip pone ocho.{latencia §2.3, p. 4} Con el hueco de la placa vacío, al controlador no le contestaría nadie, y el procesador se quedaría solo con lo que ya tuviera en las cachés.',
        ],
      },
      {
        titulo: 'Cuánto tarda en contestar',
        parrafos: [
          'Depende de lo que hubiera abierto. Si la fila que buscas ya lo estaba, el primer dato [sale en 13,75 ns](caso:leer-de-la-fila-abierta). Con el banco cerrado [tarda 27,5](caso:leer-con-el-banco-cerrado), y si antes hay que cerrar otra fila, [tarda 41,25](caso:conflicto-de-fila).',
          'Además, cada 7,8 µs llega una orden de [refresco](caso:refrescar), y durante 160 ns no contesta a nadie.',
        ],
      },
    ],
  },

  contacto: {
    apartados: [
      {
        parrafos: [
          'En el borde del [módulo](modulo) hay 240 láminas doradas como esta, la mitad en cada cara. Al pincharlo, cada una toca un cable de la placa del ordenador, y así se unen y se separan 240 cables con la mano.',
        ],
      },
      {
        titulo: 'No hay otro camino',
        parrafos: [
          'Sesenta y cuatro son de [datos](canal/datos), y por cada una pasa un bit en cada viaje. Por las demás llegan las [órdenes y las direcciones](canal/ordenes), el reloj y la alimentación.',
        ],
      },
      {
        titulo: 'Si una no tocara',
        parrafos: [
          'Siendo de datos, en cada viaje faltaría siempre el mismo bit. Siendo de órdenes sería peor, porque los ocho chips recibirían mal lo que se les pide, y los ocho a la vez.',
        ],
      },
    ],
  },

  'canal/datos': {
    apartados: [
      {
        parrafos: [
          'Son 64 cables, ocho por [chip](chip), y en cada viaje cada uno lleva un bit. En un módulo DDR3-1600 hay 1600 millones de viajes por segundo.{rowhammer tabla 3, p. 5} Un solo chip con 64 patas de datos también los llenaría, pero saldría caro, y ocho chips de ocho patas hacen lo mismo.',
        ],
      },
      {
        titulo: 'Cómo viaja una línea de caché',
        parrafos: [
          'Una [línea](linea-de-cache) son 64 bytes y por los cables caben 8 a la vez, así que hacen falta ocho viajes,{latencia §2.3, p. 4} que entre todos duran 5 ns. Con la mitad de cables harían falta dieciséis, y el doble de tiempo.',
          'Escribe en memoria las ocho letras de «Estratos» al principio de una línea. Irán juntas en el primer viaje, y cada chip se quedará con una.',
        ],
      },
      {
        titulo: 'Los bancos se turnan',
        parrafos: [
          'Como estos cables son de todos los [bancos](banco),{salp §2, p. 2} uno puede tener su dato listo y quedarse esperando a que otro termine. El máximo son 12,8 GB por segundo, que es lo que dan 1600 millones de viajes de 8 bytes. Para llegar ahí tendrían que ir siempre llenos, y un [cambio de fila](caso:conflicto-de-fila) puede dejar huecos.',
        ],
      },
    ],
  },

  spd: {
    apartados: [
      {
        parrafos: [
          'Cuando se enciende el ordenador, el [controlador](controlador) no sabe qué hay pinchado. El módulo lo lleva escrito aquí, en una memoria permanente de 256 bytes donde están su tamaño y sus tiempos.{salp §5.4, p. 8} La BIOS la lee y le dice al controlador cuánto tiene que esperar después de cada orden.',
        ],
      },
      {
        titulo: 'El chip no avisa cuando acaba',
        parrafos: [
          'Entre abrir una [fila](fila) y poder leerla pasan 13,75 ns en este módulo, y lo único que hace el controlador es contar los ciclos que dice la ficha. Sin ella tendría que adivinar. Si se quedara corto, los [amplificadores](amplificador) aún no habrían decidido, y si esperase demasiado perdería tiempo en cada lectura.',
        ],
      },
    ],
  },

  chip: {
    apartados: [
      {
        parrafos: [
          'En la lámina se ha separado la resina negra para que se vea la pastilla de silicio que hay dentro. Tiene 2 147 483 648 [celdas](celda), una por bit, y ocho [patas de datos](patas-de-datos).',
          'Con pocas patas sale barato, y conviene que lleve muchas celdas porque el silicio se paga por superficie. Uno de 2 Gbit fabricado en 55 nm ocupa 73 mm².{salp §6.1, p. 8}',
        ],
      },
      {
        titulo: 'Lo que hay en el silicio',
        parrafos: [
          'Ocho [bancos](banco) iguales, que trabajan cada uno por su cuenta, y un [contador](contador-de-refresco) que sabe qué fila toca refrescar.',
        ],
      },
      {
        titulo: 'Un número repartido entre los ocho chips',
        parrafos: [
          'Cuando llega una orden, cada chip hace lo mismo que sus siete vecinos, a la vez y en el mismo sitio. Al leer, el primero pone 8 bits en los [cables](canal/datos) del 0 al 7, el segundo en los del 8 al 15, y así hasta el 63. De ahí que un byte quepa entero en un chip, mientras que un número de ocho bytes se reparte entre los ocho.',
          'Si uno faltara, a cada [línea de caché](linea-de-cache) le faltarían 8 de sus 64 bytes, y con siete chips no se podría completar ninguna.{clase diapositivas 113 a 118}',
        ],
      },
    ],
  },

  'patas-de-datos': {
    apartados: [
      {
        parrafos: [
          'Los hilos que ves en arco unen el silicio con estas ocho salidas del [chip](chip). Dentro se sacan 64 bits de una vez, pero por las patas salen en ocho viajes de ocho, mucho más seguidos de lo que la matriz podría darlos.{latencia §2.1 y §2.3, pp. 3-4}',
        ],
      },
      {
        titulo: 'Bits leídos que siguen dentro',
        parrafos: [
          'Los 64 esperan preparados en los [amplificadores de salida](bufer-global), y cada pata va soltando los suyos, uno detrás de otro, en su [cable](canal/datos). Si en ese momento los cables los está usando otro rango, les toca esperar, porque son los mismos para todos.{salp §2, p. 2}',
        ],
      },
    ],
  },

  banco: {
    apartados: [
      {
        parrafos: [
          'Cada chip lleva ocho matrices como esta, de 32 768 filas por 8192 columnas de [celdas](celda).{rowhammer figura 2, p. 2} Cada una trabaja por su cuenta, y [tres bits de la dirección](direccion/banco) dicen a cuál se le pide.',
        ],
      },
      {
        titulo: 'Por qué no basta con una grande',
        parrafos: [
          'Entre abrir una fila y poder abrir otra en el mismo banco pasan 48,75 ns.{rowhammer tabla 3, p. 5} En ese tiempo los otros siete pueden atender otras peticiones, mientras que dos al mismo banco van una detrás de otra. Con un solo banco irían todas así.',
        ],
      },
      {
        titulo: 'Tampoco es de una pieza',
        parrafos: [
          'Son 64 franjas de 512 filas, los [subarrays](subarray), y cada franja son 16 [teselas](tesela). En un borde está el [descodificador](descodificador-de-filas), que elige la fila, y en otro, los [amplificadores de salida](bufer-global).',
        ],
      },
      {
        titulo: 'Cómo te lo puedes encontrar',
        parrafos: [
          'Cerrado, con las líneas de bit a la mitad de la tensión y listo para abrir cualquier fila, o abierto, con una fila en sus amplificadores. Si es la que buscas [ganas tiempo](caso:leer-de-la-fila-abierta), y si es otra [lo pierdes](caso:conflicto-de-fila). Dos no puede tener nunca, porque el [registro](registro-de-fila) del banco solo guarda un número de fila.{salp §2.3, p. 4}',
        ],
      },
    ],
  },

  'descodificador-de-filas': {
    apartados: [
      {
        parrafos: [
          'Tiene que subir la tensión de una sola [línea de palabra](linea-de-palabra) entre 32 768, y solo le llegan 15 cables.{drepper §2.1.3 y figura 2.7, p. 7} Le bastan, porque con quince bits se escriben dos elevado a quince números distintos, que son justo 32 768.',
        ],
      },
      {
        titulo: 'Dónde está la fila 12 345',
        parrafos: [
          'Los seis bits altos eligen uno de los 64 [subarrays](subarray) y los nueve bajos, una de sus 512 filas. Contando desde cero, la 12 345 es la 57 del subarray 24, porque 24 × 512 + 57 = 12 345.',
        ],
      },
      {
        titulo: 'Quién le da el número',
        parrafos: [
          'En una lectura, el [registro de fila](registro-de-fila), que lo sostiene mientras la fila siga abierta. En un [refresco](caso:refrescar), el [contador](contador-de-refresco) del chip.{drepper §2.2.3, p. 10} Cuando no le llega ninguno no sube ninguna línea, y ninguna celda está unida a su amplificador.',
        ],
      },
    ],
  },

  tesela: {
    apartados: [
      {
        parrafos: [
          'Un cuadro de 512 por 512 [celdas](celda). Poniendo dieciséis en fila sale un [subarray](subarray).{salp §2.3 y figura 5, pp. 3-4}',
        ],
      },
      {
        titulo: 'Cables cortos en las dos direcciones',
        parrafos: [
          'Una [línea de bit](linea-de-bit) que cruzase las 32 768 filas sería tan larga que la carga de una celda apenas la movería, así que se corta cada 512. Con la [línea de palabra](linea-de-palabra) pasa algo parecido, y por eso, al entrar en cada tesela, unos transistores refuerzan su señal.{salp §2.3 y figura 5, p. 4}',
        ],
      },
      {
        titulo: 'Lo que hay entre una y otra',
        parrafos: [
          'En dos de sus bordes, los [amplificadores](amplificador), y en los otros dos, los transistores que refuerzan las líneas de palabra. Ocupan silicio y no guardan ningún bit, que es lo que cuesta tener los cables cortos.',
        ],
      },
    ],
  },

  fila: {
    apartados: [
      {
        parrafos: [
          'Las celdas que se abren juntas, 8192 en cada chip y 65 536 entre los ocho.{rowhammer §2.2, p. 2} Como todas cuelgan de la misma [línea de palabra](linea-de-palabra), para leer una hay que vaciar la fila entera.',
        ],
      },
      {
        titulo: 'Se vacían 65 536 bits y se usan 512',
        parrafos: [
          'Al abrirla, todos sus [condensadores](condensador) se descargan a la vez en las líneas de bit, y los [amplificadores](bufer-de-fila) se quedan con lo que había. De ahí se lleva una lectura los 512 que ha pedido.',
          'Después hay que dejarla abierta hasta que se cumplan 35 ns, porque es lo que tardan los condensadores en [volver a estar llenos](caso:leer-con-el-banco-cerrado).',
        ],
      },
      {
        titulo: 'Por qué conviene leer seguido',
        parrafos: [
          'En una fila caben 8 KiB, que son 128 [líneas de caché](linea-de-cache). Si recorres un array en orden, la primera línea paga la apertura y las siguientes pueden [salir de la fila abierta](caso:leer-de-la-fila-abierta), pero si vas saltando de fila en fila dentro del mismo banco, [la pagas cada vez](caso:conflicto-de-fila).',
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
          'La fila abierta tiene 8192 bits, y este circuito deja pasar los 64 que se han pedido.{drepper §2.1.3, p. 7} En la lámina son los cables largos que van desde los subarrays hasta el borde del banco. Si no eligiera habría que sacar la fila entera, que por ocho patas son 1024 viajes en vez de ocho.',
        ],
      },
      {
        titulo: 'Con qué elige',
        parrafos: [
          'De los diez [bits de columna](direccion/columna) usa siete, que distinguen 128 grupos de 64. Los otros tres deciden en qué orden salen.',
        ],
      },
      {
        titulo: 'Por qué la columna llega después que la fila',
        parrafos: [
          'Porque viaja por las mismas patas, en una orden aparte, y así el chip necesita la mitad.{drepper §2.1.3, p. 7} De paso, si la lectura siguiente cae en la misma [fila](fila) basta con mandar otra columna, y [no hay nada que abrir](caso:leer-de-la-fila-abierta).',
        ],
      },
    ],
  },

  'bufer-global': {
    apartados: [
      {
        parrafos: [
          'Es una segunda tanda de amplificadores, mucho más estrecha que la de los subarrays, porque solo le llegan los 64 bits que ha dejado pasar el [selector de columna](descodificador-de-columnas).{salp §2.3 y figura 6, p. 4, con la nota 5}',
        ],
      },
      {
        titulo: 'El relevo a mitad de camino',
        parrafos: [
          'Los [amplificadores](amplificador) de cada subarray son débiles y los cables que cruzan el banco son largos. Si tuvieran que llevar los bits ellos solos, leer una columna tardaría bastante más, así que estos los recogen y los empujan hasta las [patas de datos](patas-de-datos).',
        ],
      },
    ],
  },

  amplificador: {
    apartados: [
      {
        parrafos: [
          'Hay uno por columna, y los que ves encendidos han leído un 1. Cada uno nota si su [línea de bit](linea-de-bit) ha subido o ha bajado un poco respecto a la mitad, y la empuja hasta el final por ese lado.{salp §2.1 y figura 4, p. 3}',
        ],
      },
      {
        titulo: 'De un poco a todo',
        parrafos: [
          'La línea parte de 0,75 V, la mitad justa de los 1,5 de la alimentación, y sube un poco si el [condensador](condensador) estaba lleno o baja un poco si estaba vacío. El amplificador compara con la mitad y empuja. A los 13,75 ns la línea va por 1,35 V o por 0,15 y el dato ya se puede leer, y a los 35 ha llegado a 1,5 o a cero.',
          'Cuánto era aquel poco del principio no lo dice ninguna de las obras que cita este capítulo, y en el dibujo está exagerado.',
        ],
      },
      {
        titulo: 'Por qué leer acaba escribiendo',
        parrafos: [
          'Mientras el amplificador empuja, el condensador sigue unido a la línea, así que si ella sube del todo se llena, y si baja del todo se vacía. La lectura, que lo había borrado, lo deja como estaba.{latencia §2.3, p. 4}',
        ],
      },
      {
        titulo: 'Se equivoca con toda su fuerza',
        parrafos: [
          'Solo distingue más de la mitad y menos de la mitad. Si un condensador lleno ha perdido demasiada carga lo lee como un 0, y como un 0 lo escribe, sin quedarse a medias. Es lo que le pasa a la fila que está [al lado de una martilleada](caso:martillear).',
        ],
      },
      {
        titulo: 'Necesita que alguien prepare la línea',
        parrafos: [
          'Sin él, la diferencia sería demasiado pequeña para leerla y el condensador se quedaría a medias. Pero él tampoco serviría de nada sin la [precarga](precarga), que deja la línea en la mitad antes de empezar.',
        ],
      },
    ],
  },

  'bufer-de-fila': {
    apartados: [
      {
        parrafos: [
          'Al leer una fila se vacía, y si nadie recordara lo que había, la lectura la borraría. Quienes lo recuerdan son los 8192 [amplificadores](amplificador) del subarray, que vistos como una sola cosa son el sitio donde está copiada la [fila](fila) abierta.{rowhammer §2.2, p. 2} Y ya que la tienen, las lecturas siguientes de esa fila salen de aquí.',
        ],
      },
      {
        titulo: 'La misma espera, una, dos o tres veces',
        parrafos: [
          'Con la fila que buscas dentro, el primer dato tarda [13,75 ns](caso:leer-de-la-fila-abierta). Si está vacío son [27,5](caso:leer-con-el-banco-cerrado), porque hay que abrirla, y si tiene otra fila, [41,25](caso:conflicto-de-fila), porque antes hay que cerrar esa. Eso es lo que tarda el chip. Medido desde un programa, un acceso suelto cuesta bastante más.',
        ],
      },
      {
        titulo: 'Dejarla abierta es una apuesta',
        parrafos: [
          'La hace el [controlador](controlador). Puede dejar la fila abierta por si la petición siguiente cae en ella, o cerrarla enseguida para tener el banco listo, y ninguna de las dos cosas gana siempre.{rowhammer §2.3 y tabla 1, pp. 2-3}',
        ],
      },
    ],
  },

  'linea-de-bit': {
    apartados: [
      {
        parrafos: [
          'Las barras de cobre que pasan entre los pilares. Cada una une las 512 celdas de una columna con su [amplificador](amplificador).{salp §2.1 y §2.3, pp. 2-3}',
        ],
      },
      {
        titulo: 'La carga sale y vuelve por el mismo cable',
        parrafos: [
          'En reposo está a 0,75 V. Cuando la [línea de palabra](linea-de-palabra) sube, una de sus 512 celdas queda unida a ella y las dos se reparten la carga, pero la línea es tan larga, comparada con el [condensador](condensador), que apenas se mueve. Luego el amplificador la lleva hasta un extremo, y la carga que había salido vuelve a la celda.',
        ],
      },
      {
        titulo: 'Por qué no es más larga',
        parrafos: [
          'Con más celdas colgando se movería todavía menos, y el amplificador no sabría hacia qué lado. Por eso el banco se corta en [subarrays](subarray) de 512 filas.',
        ],
      },
    ],
  },

  'linea-de-palabra': {
    apartados: [
      {
        parrafos: [
          'Es el cable que recorre la fila y hace que todos sus [transistores](transistor) conduzcan o corten.{salp §2.1 y figura 4, p. 3} En la lámina pasa enterrado, por debajo de los pilares, y si lo ves encendido es que la fila está abierta. Para que llegue con fuerza al otro lado, en cada [tesela](tesela) hay unos transistores que lo refuerzan.{salp §2.3 y figura 5, p. 4}',
        ],
      },
      {
        titulo: 'Sube uno y los demás se quedan a cero',
        parrafos: [
          'Lo sube el [descodificador](descodificador-de-filas) al llegar la orden de abrir, sin mover los otros 32 767 del banco, y la orden de cerrar lo baja. Para abrir pasa de los 1,5 V de la alimentación, porque así el transistor deja pasar la carga entera. Si no subiera, los transistores de la fila no conducirían nunca y sus condensadores quedarían aislados.',
        ],
      },
      {
        titulo: 'Están demasiado juntos',
        parrafos: [
          'Mover la tensión de uno altera al vecino. Una vez no importa, pero [cien mil seguidas](caso:martillear) pueden bastar para que la [fila de al lado](fila-vecina) pierda un bit.{rowhammer §3, p. 3}',
        ],
      },
    ],
  },

  transistor: {
    apartados: [
      {
        parrafos: [
          'Al pie de cada pilar, donde cruza la [línea de palabra](linea-de-palabra), hay un interruptor hecho en el silicio que une el [condensador](condensador) con la [línea de bit](linea-de-bit). No tiene más mando que ese cable. Cuando está alto, conduce y la carga pasa, y cuando está a cero, corta.{rowhammer §2.2, p. 2}',
        ],
      },
      {
        titulo: 'Por qué hay uno en cada celda',
        parrafos: [
          'De cada línea de bit cuelgan 512 celdas y solo una puede hablar a la vez, así que los otros 511 transistores cortan. Si no lo hicieran se juntarían las cargas de las 512, y de esa mezcla no se puede sacar ningún bit.',
        ],
      },
      {
        titulo: 'Ni cortando aísla del todo',
        parrafos: [
          'Por él se va parte de la carga, poco a poco, y por eso hay que [refrescar](caso:refrescar) cada fila antes de 64 ms.{rowhammer §2.2 y §2.4, pp. 2-3}',
        ],
      },
    ],
  },

  condensador: {
    apartados: [
      {
        parrafos: [
          'El bit está aquí, en un depósito de carga. Lo verde es la carga. En esta lámina lleno es un 1 y vacío es un 0, aunque en los chips hay celdas en las que es al revés, porque eso lo decide el fabricante.{rowhammer §6.4, p. 9}',
        ],
      },
      {
        titulo: 'Cuánta carga es',
        parrafos: [
          'Unas decenas de miles de electrones cuando está lleno.{drepper §2.1.2, p. 6} Son tan pocos que no pueden mover nada por sí solos, y hace falta un [amplificador](amplificador) para notarlos.',
        ],
      },
      {
        titulo: 'Cómo se queda sin ella',
        parrafos: [
          'Al [leerlo](caso:leer-con-el-banco-cerrado), porque cuando se abre su fila reparte la carga con la [línea de bit](linea-de-bit) y se queda a medias. Por un momento el dato no está en él, hasta que el amplificador se la devuelve por el mismo cable.',
          'Además, [sin que nadie lo toque](caso:refrescar) la va perdiendo a través del [transistor](transistor), también cuando corta. La especificación de DDR3 garantiza que aguanta 64 ms, y antes de ese plazo hay que rellenarlo.{rowhammer §2.4, p. 3} Si mientras tanto [abren sin parar la fila de al lado](caso:martillear), se vacía más deprisa y puede no llegar al refresco.{rowhammer §6.2, p. 7}',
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
          'Un [transistor](transistor) y un [condensador](condensador), que es lo mínimo con lo que se puede guardar un bit y volver a encontrarlo.{drepper §2.1.2 y figura 2.5, pp. 5-6} En un chip de 2 Gbit de 55 nm le tocan 0,034 µm², un cuadrado de 184 nm de lado, contando su parte de los amplificadores y los descodificadores.{salp §6.1, p. 8}',
        ],
      },
      {
        titulo: 'Cómo se la encuentra',
        parrafos: [
          'Está donde se cruzan una [línea de palabra](linea-de-palabra), que abre su fila, y una [línea de bit](linea-de-bit), que se lleva su carga.',
        ],
      },
    ],
  },

  subarray: {
    seVeEn: 'tesela',
    apartados: [
      {
        parrafos: [
          'Si las líneas de bit cruzasen las 32 768 filas del [banco](banco), la carga de una celda apenas las movería. Se cortan en tramos de 512, y como cada tramo necesita quien lo lea, el banco queda partido en 64 franjas con sus propios [amplificadores](bufer-de-fila). Los seis bits altos de la dirección de fila eligen una.{salp figura 1, p. 2}',
        ],
      },
      {
        titulo: 'Lo que podrían hacer y no hacen',
        parrafos: [
          'Cada uno podría tener su fila abierta. Casi nada se lo impide, salvo que comparten el [registro de fila](registro-de-fila) y los cables de salida, y de ahí partió en 2012 el artículo que propuso aprovecharlos, SALP.{salp §2.3, pp. 3-4}',
        ],
      },
    ],
  },

  rango: {
    seVeEn: 'chip',
    apartados: [
      {
        parrafos: [
          'Los ocho [chips](chip) que obedecen juntos la misma orden y llenan entre todos los 64 [cables de datos](canal/datos).{latencia §2.1, p. 3} Este módulo solo lleva un rango. Cuando hay más de uno comparten los cables, y una señal aparte dice a cuál se le habla.',
        ],
      },
    ],
  },

  'registro-de-fila': {
    seVeEn: 'descodificador-de-filas',
    apartados: [
      {
        parrafos: [
          'El número de la fila que se ha mandado abrir pasa un instante por los [cables](canal/ordenes), y la fila tiene que seguir abierta mucho más tiempo. Si nadie guardara ese número, la fila se cerraría en cuanto llegase la orden siguiente. El registro no está dibujado, pero iría junto al [descodificador](descodificador-de-filas).{salp §2.3 y figura 6, p. 4}',
        ],
      },
      {
        titulo: 'Por qué no puede haber dos filas abiertas',
        parrafos: [
          'Hay un registro por [banco](banco) y guarda un solo número, así que da igual que las dos estén en [subarrays](subarray) distintos. Por eso [cambiar de fila](caso:conflicto-de-fila) obliga a cerrar primero.',
        ],
      },
    ],
  },

  'contador-de-refresco': {
    seVeEn: 'descodificador-de-filas',
    apartados: [
      {
        parrafos: [
          'El [controlador](controlador) solo dice «refresca». Qué fila toca lo sabe el chip, que lleva la cuenta en este contador, sin dibujar en la lámina, y avanza solo.{drepper §2.2.3, p. 10}',
          'Le llega [una orden cada 7,8 µs](caso:refrescar), que son 8192 en 64 ms, y como el rango tiene 262 144 filas, a cada orden le tocan 32 de media, cuatro por banco.',
        ],
      },
    ],
  },

  precarga: {
    seVeEn: 'linea-de-bit',
    apartados: [
      {
        parrafos: [
          'Antes de abrir otra fila, un circuito que aquí no se ha dibujado deja las [líneas de bit](linea-de-bit) a 0,75 V, la mitad de la alimentación.{salp §2.1 y figura 4, p. 3} Hace falta porque un empujón muy pequeño solo se nota partiendo de un punto conocido, justo entre el 0 y el 1. Si no, la línea recordaría la fila anterior y el [amplificador](amplificador) leería cualquier cosa.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Otros 13,75 ns, que se pagan al cerrar una fila y se notan cuando la petición siguiente es de [otra del mismo banco](caso:conflicto-de-fila).',
        ],
      },
    ],
  },

  'fila-vecina': {
    seVeEn: 'linea-de-palabra',
    apartados: [
      {
        parrafos: [
          'Nadie la ha pedido, pero está pegada a la que se abre. Mover la tensión de una [línea de palabra](linea-de-palabra) altera a la de al lado, y sus [condensadores](condensador) pierden carga más deprisa.{rowhammer §3 y §6.3, pp. 3 y 8-9}',
        ],
      },
      {
        titulo: 'Cuántas veces hacen falta',
        parrafos: [
          'En los tres módulos que se estudiaron a fondo, el primer error llegó con 139 000, 155 000 y 284 000 aperturas entre dos refrescos.{rowhammer §6.2, p. 7} De los 129 módulos probados fallaron 110.{rowhammer resumen, p. 1}',
          'Solo cambia una celda que estuviera cargada. [Pasa de 1 a 0](caso:martillear), y el refresco siguiente deja escrito el error.{rowhammer §6.4, p. 9}',
        ],
      },
    ],
  },

  controlador: {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'Al otro lado de los [contactos](contacto), en la otra punta del [canal](canal) y por eso fuera de la lámina, está la parte del procesador que recibe las peticiones de las cachés y las convierte en órdenes para los chips. Tiene que saber qué fila hay abierta en cada [banco](banco), cuánto falta para poder tocarla y cuándo toca refrescar.',
        ],
      },
      {
        titulo: 'Qué sabe decir',
        parrafos: [
          'Abrir una fila (*ACTIVATE*), leer o escribir una columna (*READ*, *WRITE*), cerrar (*PRECHARGE*) y refrescar (*REFRESH*).{rowhammer §2.3 y tabla 1, pp. 2-3} Entre una y otra espera los tiempos que ha leído en la [ficha del módulo](spd).',
        ],
      },
      {
        titulo: 'Si se callara un cuarto de segundo',
        parrafos: [
          'Nadie abriría filas y nadie las [refrescaría](caso:refrescar), y antes de que pasara ese tiempo ya habría algunas con datos perdidos.',
        ],
      },
    ],
  },

  canal: {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'Los cables que unen el [controlador](controlador) con uno o más módulos, tanto los de [datos](canal/datos) como los de [órdenes](canal/ordenes).{salp §2, p. 2} Todo lo que cuelga de un canal los comparte y se turna para usarlos. Dos canales, en cambio, no se estorban.',
        ],
      },
    ],
  },

  'canal/ordenes': {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'Por ellos van las órdenes y, con cada una, el banco, la fila o la columna. Todos los chips del [rango](rango) reciben la misma a la vez.{rowhammer §2.3, p. 2}',
          'La [dirección](direccion) llega partida en dos. Con la orden de abrir vienen el banco y la fila, y después, con la de leer, el banco y la columna.{drepper §2.1.3, p. 7}',
        ],
      },
    ],
  },

  direccion: {
    seVeEn: 'contacto',
    apartados: [
      {
        parrafos: [
          'Es el número del byte que se busca entre los 2 GiB del módulo, y tiene 31 bits. El [controlador](controlador) los reparte en trozos, 15 de [fila](direccion/fila), 3 de [banco](direccion/banco) y 10 de [columna](direccion/columna), y los 3 que sobran dicen qué byte es de los ocho que caben en un viaje.{rowhammer §2.1 y figura 2, p. 2}',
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
          'En el reparto de la lámina son los quince de arriba, y eligen una de las 32 768 filas de un banco. Al recorrer en orden los 8 KiB que caben en una [fila](fila) solo cambian los trece de abajo, que son los de la columna y el byte, así que basta con abrirla una vez. El número se lo queda el [registro de fila](registro-de-fila).',
        ],
      },
    ],
  },

  'direccion/banco': {
    seVeEn: 'banco',
    apartados: [
      {
        parrafos: [
          'Estos tres van justo debajo de los de fila. Cuando se acaba una fila cambian ellos, y lo siguiente está en otro de los ocho [bancos](banco), que ha podido abrir la suya mientras se leía la anterior. Al primero no se vuelve hasta haber leído 64 KiB.',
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
          'Los siete de arriba eligen una de las 128 líneas de caché de la fila abierta. Los tres de abajo no cambian lo que llega, porque la [línea](linea-de-cache) viene entera de todas formas, pero dicen por cuál de los ocho viajes se empieza, y así el controlador puede pedir primero el trozo que el programa está esperando.{drepper §3.5.2, pp. 34-35}',
        ],
      },
    ],
  },

  'linea-de-cache': {
    seVeEn: 'canal/datos',
    apartados: [
      {
        parrafos: [
          'Los 64 bytes que el procesador pide a la memoria cuando no los encuentra en ninguna caché.{latencia §2.3, p. 4} No están juntos en ningún sitio, porque cada uno de los ocho [chips](chip) guarda ocho, uno de cada ocho de la línea.',
          'Se piden tantos a la vez porque abrir una [fila](fila) cuesta mucho y leer de ella cuesta poco, y así ese gasto se reparte entre todos. Los ves llegar, en ocho viajes de 8 bytes, si los sigues [desde el condensador](caso:subir).',
        ],
      },
    ],
  },
};
