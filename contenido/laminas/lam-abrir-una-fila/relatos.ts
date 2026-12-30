/**
 * Lo que se lee de cada pieza. Los tiempos son los de DDR3-1600 de once ciclos; lo demás se rehace con los números que se
 * ven: quince cables, 32 768 filas, 8192 columnas.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  drepper: 'drepper-2007-memory',
  salp: 'kim-mutlu-2012-salp-dram',
  rowhammer: 'kim-mutlu-2014-rowhammer',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  bancos: {
    apartados: [
      {
        parrafos: [
          'Los ocho rectángulos del fondo son el chip entero, y la cuadrícula grande de delante es uno de ellos, el 3, abierto para verlo por dentro. Los otros siete son iguales.',
        ],
      },
      {
        titulo: 'Con ocho bancos no hay que esperar a uno',
        parrafos: [
          'Un banco solo puede tener una fila abierta, y mientras la abre no sirve para otra cosa. Teniendo ocho, [cuando uno está abriendo, otro ya puede empezar con la suya](caso:otro-banco). Solo hay que dejar pasar cinco golpes de reloj, 6,25 nanosegundos, un plazo que pone la norma para que el chip no abra demasiadas filas seguidas.{salp §5.3, p. 7} En el mismo banco serían 48,75, porque habría que dejar que la fila abierta acabara de reponerse, que son 35, y luego cerrarla, 13,75.',
        ],
      },
      {
        titulo: 'Para salir hay que ponerse en fila',
        parrafos: [
          'Los cables de fuera son los mismos para los ocho. Por los de órdenes pasa una cada vez, y por los de datos, la línea de un solo banco. Lo de trabajar todos a la vez lo hacen por dentro.{rowhammer §2.2, p. 2}',
        ],
      },
    ],
  },

  banco: {
    apartados: [
      {
        parrafos: [
          'Una cuadrícula de 32\u202f768 filas por 8192 columnas, con una celda en cada cruce y un bit en cada celda. Multiplicando salen 268\u202f435\u202f456, y son solo los de un banco de un chip.{rowhammer §2.1 y §2.2, p. 2}',
        ],
      },
      {
        titulo: 'Por qué no es cuadrada',
        parrafos: [
          'Con un cable por fila y otro por columna hacen falta 32\u202f768 + 8192, que son 40\u202f960. Una cuadrícula de 16\u202f384 por 16\u202f384 guardaría lo mismo con 32\u202f768, pero al abrir una [fila](fila) se moverían el doble de bits para llevarse los mismos 64. Mover de más no hay quien lo evite, porque el cable de una fila es el de todas sus celdas, y aquí se ha preferido que sean 8192.',
        ],
      },
      {
        titulo: 'Dos filas abiertas se mezclarían',
        parrafos: [
          'Un banco está cerrado, con todas las líneas abajo, o tiene una fila abierta y ninguna más. Con dos se juntaría en el mismo [cable](lineas-de-bit) lo de una y lo de otra, y no habría quien las separase.',
          'Lo que tarda en contestar depende de cómo lo encuentres: [cerrado](caso:abrir), [con tu fila ya abierta](caso:ya-abierta) o [con la de otro](caso:otra-abierta).',
        ],
      },
      {
        titulo: 'En un chip de verdad va en trozos',
        parrafos: [
          'Un cable que cruzara 32\u202f768 filas sería demasiado largo, así que el banco se parte en trozos de unas 512, cada uno con sus propios amplificadores. Desde fuera se maneja como si fuera uno solo.{salp §2.3, p. 3}',
        ],
      },
    ],
  },

  'numero-de-fila': {
    apartados: [
      {
        parrafos: [
          'Son las quince primeras cifras de la dirección de la H, `001111011111111`, que en decimal es 7935. Llegan por las patas de órdenes y el chip las apunta en cuanto las recibe, porque las va a necesitar un buen rato y esas patas las ocupará la orden siguiente.{drepper §2.1.3, p. 7}',
        ],
      },
      {
        titulo: 'Quince cifras, ni una más',
        parrafos: [
          'Con una se distinguen dos filas y con dos, cuatro. Cada cifra que se añade dobla las que se pueden nombrar, y a la decimoquinta se llega a 32\u202f768, que son las que hay. A un banco con el doble de filas le bastaría con un cable más.',
        ],
      },
      {
        titulo: 'Cada cifra descarta la mitad',
        parrafos: [
          'La primera es un 0, y con eso ya no puede ser ninguna de las que van de la 16\u202f384 en adelante. [Con siete](caso:abrir) quedan las que van de la 7680 a la 7935, que son 256.',
        ],
      },
      {
        titulo: 'Un número equivocado también abre una fila',
        parrafos: [
          'Con la última cifra cambiada sería la 7934. Se abriría sin que aquí lo notara nadie, y lo que se leyera no tendría nada que ver con la frase.',
        ],
      },
    ],
  },

  descodificador: {
    apartados: [
      {
        parrafos: ['Le entran quince cables y le salen 32\u202f768, y de todos los que salen sube uno.'],
      },
      {
        titulo: 'Cada salida pide su combinación',
        parrafos: [
          'La de la fila 7935 quiere un 0 en los dos primeros cables, un 1 en los cuatro siguientes, otro 0, y ocho unos. Ninguna otra salida pide lo mismo, y por eso esa combinación la sube solo a ella. En la lámina se miran [primero siete cables y luego los otros ocho](caso:abrir) para poder seguirlo, pero dentro del chip las 32\u202f768 comprueban lo suyo en el mismo instante.',
        ],
      },
      {
        titulo: 'Sin él haría falta una pata por fila',
        parrafos: [
          'Serían 32\u202f768 para cada [banco](banco). Con el descodificador bastan quince, y además las mismas sirven luego para decir la [columna](columna).{drepper §2.1.3, p. 7}',
        ],
      },
      {
        titulo: 'Dos líneas arriba, o ninguna',
        parrafos: [
          'Es lo que puede pasar si se estropea. Con dos, cada [cable](lineas-de-bit) recibiría lo de dos celdas a la vez. Con ninguna, los amplificadores se encontrarían los cables a la mitad y darían lo que cayera.',
        ],
      },
    ],
  },

  fila: {
    apartados: [
      {
        parrafos: [
          'Son 8192 celdas colgadas del mismo cable, la *línea de palabra*. Las altas tienen carga y son unos, y las bajas no la tienen y son ceros. Los ocho primeros son la H, `0100 1000`, y los ocho siguientes, la «n» de «mundo», `0110 1110`. Entre esas dos letras hay siete bytes en la memoria, y aquí van seguidas porque el quinto chip guarda uno de cada ocho.',
        ],
      },
      {
        titulo: 'Durante unos nanosegundos no guarda nada',
        parrafos: [
          'Al subir la línea se abren las 8192 a la vez y cada una se junta con el [cable de su columna](lineas-de-bit). Lo que tenían se reparte, [todas se quedan a media altura](caso:abrir), y lo que guardaba la fila pasa a estar en los cables.',
          'Vuelve porque los [amplificadores](amplificadores) la escriben otra vez entera. Hasta los 35 nanosegundos no han acabado, y antes no se puede cerrar.{salp §2.1 y tabla 1, p. 3}',
        ],
      },
      {
        titulo: 'Con filas de 64 bits harían falta cuatro millones',
        parrafos: [
          'De los 8192 se leen 64, y dan ganas de hacer las filas de ese tamaño para no mover los demás. Pero entonces serían 268\u202f435\u202f456 / 64 = 4\u202f194\u202f304 en cada banco, y cada una necesita su cable y su salida en el [descodificador](descodificador). Se ha preferido mover de más y contar con que [el siguiente lo aproveche](caso:ya-abierta).',
        ],
      },
      {
        titulo: 'Cuándo se cierra',
        parrafos: [
          'Cuando hace falta [otra fila](caso:otra-abierta) del mismo banco, cuando toca refrescar o cuando el controlador calcula que ya nadie va a volver. En lo último se puede equivocar, y si alguien vuelve le toca abrirla de nuevo.',
        ],
      },
    ],
  },

  vecinas: {
    apartados: [
      {
        parrafos: [
          'La 7934 y la 7936. Nadie las ha pedido y su línea no se mueve, pero están tan cerca de la [7935](fila) que cada vez que ella sube y baja sus celdas pierden un poco de carga.{rowhammer §3, p. 3}',
        ],
      },
      {
        titulo: 'Cuánto es un poco',
        parrafos: [
          'Lo que pierde una celda cada vez es tan poco que durante años no importó, porque se rellena antes de 64 milésimas de segundo y en ese tiempo una fila normal se abre unas cuantas veces. A un programa que solo se dedique a eso le da tiempo a [más de un millón](caso:martillear), una cada 50 nanosegundos.',
          'En 2014 se probaron 129 módulos y en 110 aparecieron errores. En el más delicado bastaron 139\u202f000.{rowhammer resumen y §6.2, pp. 1 y 7}',
        ],
      },
      {
        titulo: 'Un 1 que pasa a 0 y se queda',
        parrafos: [
          'Cambian los que tenían carga, porque los vacíos no tienen nada que perder.{rowhammer §6.4, p. 9} Y el refresco no lo arregla: lee lo que hay, que ya es un 0, y lo vuelve a escribir.',
        ],
      },
      {
        titulo: 'El remedio se echa a suertes',
        parrafos: [
          'Refrescarlo todo más a menudo funciona, pero le quita tiempo a quien quiere leer. En el mismo artículo proponen que una de cada mil veces que cierre una fila, escogida al azar, el controlador [rellene también una de las de al lado](caso:con-remedio).{rowhammer §8.2, p. 11} Así no hay que llevar la cuenta de nada. Con una fila que se abre diez veces casi nunca se rellena a las de al lado, y con una que se abre cien mil les toca unas cien veces entre las dos.',
        ],
      },
      {
        titulo: 'La fila de al lado puede ser de otro',
        parrafos: [
          'De otro programa, o del sistema operativo. Las tablas y los permisos impiden escribir en la memoria ajena, y esto le cambia un bit sin haber escrito en ella, solo leyendo la propia.',
        ],
      },
    ],
  },

  'lineas-de-bit': {
    apartados: [
      {
        parrafos: [
          'Los cables que van de arriba abajo, uno por columna. Cada uno pasa por todas las filas y acaba en un [amplificador](amplificadores), y como es el mismo para la 7933 que para la 7937, solo puede llevar lo de una.',
        ],
      },
      {
        titulo: 'Tienen que empezar a la mitad',
        parrafos: [
          'Antes de abrir, el chip los deja todos a 0,75 voltios, la mitad de los 1,5 de una celda llena.{salp §2.1, p. 3} Si la celda tiene carga el cable sube un poco, y si no la tiene, baja. Con el cable en 0 no habría diferencia entre una celda vacía y una fila que no se ha abierto.',
          'También por eso lleva su tiempo [cerrar una fila](caso:otra-abierta), que además de bajar la línea obliga a devolver 8192 cables a la mitad.',
        ],
      },
      {
        titulo: 'Son largos, y se nota',
        parrafos: [
          'En un cable cabe mucha más carga que en una celda, y lo que suelta la celda apenas lo mueve.{salp §2.3, p. 3} Cuantas más filas cruce, menos lo moverá, y de ahí que los bancos se partan en trozos.',
        ],
      },
    ],
  },

  amplificadores: {
    apartados: [
      {
        parrafos: [
          'Uno al final de cada [cable](lineas-de-bit). Mira si se ha movido hacia arriba o hacia abajo, decide si era un 1 o un 0 y lo sostiene, de manera que entre los 8192 hay una copia de la fila entera.{salp §2.1, p. 3}',
        ],
      },
      {
        titulo: 'Al decidir, reponen',
        parrafos: [
          'Empujan el cable hasta arriba del todo o hasta abajo, y como la celda sigue abierta, [queda escrita otra vez](caso:abrir). Para reponer la fila no hay ninguna orden aparte.',
        ],
      },
      {
        titulo: 'Una copia que aprovecha el siguiente',
        parrafos: [
          'Mientras nadie cierre, lo que se pida de esa fila [se lee de aquí](caso:ya-abierta) sin tocar las celdas. En la 7935 hay 128 líneas de 64 bytes. La primera sale a los 27,5 nanosegundos, y las demás pueden ir saliendo una cada 5, que es lo que tarda cada una en pasar por los cables.',
          'Quien recorre un array en orden lee así casi todo el rato, y quien salta de un sitio a otro [se encuentra siempre la fila de otro](caso:otra-abierta).',
        ],
      },
      {
        titulo: 'No saben si es verdad',
        parrafos: [
          'Deciden con lo que les llega. Si una celda ha perdido más de la mitad de su carga, leen un 0 y [lo escriben](caso:martillear) sin dudar.',
        ],
      },
    ],
  },

  columna: {
    apartados: [
      {
        parrafos: [
          'La fila entera está ya en los [amplificadores](amplificadores), y ahora hay que elegir. Con la segunda orden llega el número de columna, el 0, y con él salen 64 bits de los 8192. Los ocho primeros son la H.',
        ],
      },
      {
        titulo: 'Diez cifras para elegir',
        parrafos: [
          'El número de columna tiene diez y cuenta grupos de 8 bits por chip, así que hay 1024 grupos, que son los 8192 de la fila. Como una línea se lleva ocho seguidos, la siguiente empieza en [la columna 8](caso:ya-abierta), y en la fila caben 128.',
        ],
      },
      {
        titulo: 'Y lo que no se lee',
        parrafos: [
          'Se queda donde está. Son 8128 bits por chip que se han movido, amplificado y vuelto a escribir para nada, a no ser que alguien pida otra línea de esta fila antes de que se cierre.',
        ],
      },
    ],
  },

  regla: {
    apartados: [
      {
        parrafos: [
          'Los nanosegundos que pasan desde que sale la primera orden. Cada bloque es una espera, y las tres miden lo mismo: 13,75 abrir, 13,75 leer y 13,75 cerrar.{salp §2.1 y tabla 1, p. 3}',
        ],
      },
      {
        titulo: 'El mismo byte puede tardar el triple',
        parrafos: [
          'Con [la fila ya abierta](caso:ya-abierta) basta con leer, 13,75. Con [el banco cerrado](caso:abrir) hay que abrir y leer, 27,5, y con [la fila de otro](caso:otra-abierta), cerrar, abrir y leer, 41,25. Quien escribe el programa no ve cuál de las tres le ha tocado.',
        ],
      },
      {
        titulo: 'Dejarla abierta es una apuesta',
        parrafos: [
          'Se apuesta a que el siguiente pedirá la misma fila. Si se acierta se ahorra la mitad, y si se falla se paga la mitad de más. Hay controladores que la dejan abierta y otros que la cierran en cuanto pueden, y cuál gana depende de lo que hagan los programas.{salp §9.3, p. 11}',
        ],
      },
      {
        titulo: 'Tampoco se cierra cuando se quiere',
        parrafos: [
          'Hasta los 35 nanosegundos el chip no deja [cerrar](fila), porque las celdas aún se están rellenando. En [un banco que cambia de fila sin parar](caso:otro-banco), entre apertura y apertura pasan 35 + 13,75 = 48,75.{salp §2.2, p. 3}',
        ],
      },
    ],
  },
};
