/**
 * Lo que se lee de cada pieza. Los voltios salen de repartir la carga del vaso con un cable en el que cabe diez veces más,
 * y los tiempos son los de DDR3-1600 de once ciclos.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  salp: 'kim-mutlu-2012-salp-dram',
  rowhammer: 'kim-mutlu-2014-rowhammer',
  latencia: 'chang-mutlu-2016-dram-latency',
  clase: 'mutlu-eth-2022-lec22-dram',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  vaso: {
    apartados: [
      {
        parrafos: [
          'Lo hemos dejado mal. Estaba a 1,5 voltios, se ha juntado con su [cable](linea-de-bit) y se ha quedado a 0,818, así que si se cerrara ahora la fila guardaría algo que no es ni un 1 ni un 0.',
        ],
      },
      {
        titulo: 'Se repone sin hacer nada',
        parrafos: [
          'El [paso](interruptor) sigue abierto, y el vaso va donde vaya el cable. Cuando el [amplificador](amplificador) lo sube a 1,5, [el vaso se llena](caso:era-un-uno), y cuando lo baja a 0, [se vacía](caso:era-un-cero).',
        ],
      },
      {
        titulo: 'Tarda más que leerlo',
        parrafos: [
          'A los 13,75 nanosegundos ya se sabe lo que era, y hasta los 35 no está lleno del todo. En ese tramo el que se retrasa es él. El cable ya está casi arriba, y cuanto más se parecen los dos, con menos fuerza pasa la carga de uno a otro.{salp §2.1 y tabla 1, p. 3}',
        ],
      },
      {
        titulo: 'Un vaso flojo acaba vacío',
        parrafos: [
          'Por debajo de 0,75 voltios ya no se puede salvar. [Se queda en 0](caso:perdio-demasiado), más vacío de lo que estaba, y lo que era un vaso a medias se convierte en un bit equivocado.',
        ],
      },
    ],
  },

  interruptor: {
    apartados: [
      {
        parrafos: [
          'Es el transistor de la lámina anterior. Mientras la línea de la fila esté arriba, el [vaso](vaso) y el [cable](linea-de-bit) son una sola cosa.',
        ],
      },
      {
        titulo: 'Por qué no se cierra en cuanto se lee',
        parrafos: [
          'A los 13,75 nanosegundos ya se puede leer, y dan ganas de cerrar para ir a otra fila. Pero el vaso va por 1,35 voltios como mucho, y [si se cerrara ahí](caso:cerrar-pronto) empezaría a perder desde más abajo y podría no llegar al refresco siguiente. La norma obliga a esperar hasta los 35.{salp §2.1 y tabla 1, p. 3}',
          'Es una espera con margen. En 2016 se probó a ir recortándola hasta los 22,5, aguardando después 64 milésimas de segundo antes de volver a leer, y no falló ni un vaso.{latencia §6.2, p. 11}',
        ],
      },
      {
        titulo: 'Lo que tenga al cerrarse',
        parrafos: [
          'Con eso [se queda](caso:preparar-la-siguiente). Hasta la próxima vez que se abra su fila, nadie le va a poner ni a quitar nada, y solo irá perdiendo.',
        ],
      },
    ],
  },

  'linea-de-bit': {
    apartados: [
      {
        parrafos: [
          'Ha traído la noticia: [siete centésimas de voltio hacia arriba](caso:era-un-uno) si el vaso estaba lleno, o siete hacia abajo si estaba vacío. En su extremo está el [amplificador](amplificador), que la compara con el [otro cable](linea-de-referencia).',
        ],
      },
      {
        titulo: 'Por el mismo cable vuelve la respuesta',
        parrafos: [
          'En cuanto se decide, sube hasta 1,5 voltios o baja hasta 0, y arrastra al vaso. La espera de los primeros 13,75 nanosegundos es sobre todo suya, porque en él cabe diez veces más que en el [vaso](vaso) y el amplificador tiene que moverlo casi entero.{salp §2.3, p. 3}',
        ],
      },
      {
        titulo: 'También sirve para escribir',
        parrafos: [
          'Para guardar otra cosa se abre la fila, se espera a que el amplificador decida y [se tira del cable hacia el lado contrario](caso:escribir). El vaso no distingue entre quien repone lo que había y quien pone algo nuevo.',
        ],
      },
      {
        titulo: 'No puede quedarse donde acaba',
        parrafos: [
          'A 1,5 o a 0 no vale para leer la siguiente fila, y hay que [devolverlo a la mitad](caso:preparar-la-siguiente).',
        ],
      },
    ],
  },

  'linea-de-referencia': {
    apartados: [
      {
        parrafos: [
          'Un cable igual que el [otro](linea-de-bit), pero de otro trozo del banco, uno en el que no se ha abierto ninguna fila. Está a 0,75 voltios porque es donde lo dejó la [precarga](precarga), y ahí sigue.{clase diapositivas 157 y 159}',
        ],
      },
      {
        titulo: 'Comparar es más fácil que medir',
        parrafos: [
          'Si alguien te da una maleta y te pregunta si pesa más de veinte kilos, dudas. Si te da dos y te pregunta cuál pesa más, aciertas casi siempre, y el [amplificador](amplificador) hace lo segundo.',
          'Además, lo que estorba les estorba a los dos. Cuando el chip se calienta o baja un poco la tensión, los dos cables cambian a la vez y la diferencia entre ellos se queda igual.',
        ],
      },
      {
        titulo: 'Siempre acaba al contrario',
        parrafos: [
          'Si el cable del vaso [sube](caso:era-un-uno), este baja a 0, y si aquel [baja](caso:era-un-cero), este sube a 1,5. No escribe nada en ningún sitio, porque de él no cuelga ningún vaso abierto.',
        ],
      },
    ],
  },

  amplificador: {
    apartados: [
      {
        parrafos: [
          'Las dos tarjetas son los dos inversores, cada uno conectado a un cable por la entrada y al otro por la salida.{clase diapositivas 152 y 153} Mientras se abre la fila está apagado, y se enciende cuando el vaso ya ha dejado su rastro en el cable. Encendido antes caería hacia cualquier lado, como un lápiz que se suelta de punta.',
        ],
      },
      {
        titulo: 'Cuanto más torcido empieza, antes cae',
        parrafos: [
          'Al [encenderlo](caso:era-un-uno), un cable está siete centésimas de voltio por encima del otro, y cada inversor va agrandando lo que le da el contrario. Pongamos que la diferencia se dobla cada poco: 0,068, 0,136, 0,272, 0,544, 1,088. Con cuatro dobles y un poco más ya es de 1,2 voltios y se puede leer. Si el vaso hubiera dejado la mitad de rastro, haría falta uno más.',
          'Los 13,75 nanosegundos están puestos para los que más tardan. En treinta módulos con los que se probó a esperar solo 10 no apareció ningún error, y con 7,5, sí.{latencia §4.3, p. 6}',
        ],
      },
      {
        titulo: 'No sabe decir «no estoy seguro»',
        parrafos: [
          'Si el vaso se hubiera quedado en 0,75 justos, los dos cables estarían iguales y decidiría cualquier ruido. Pero decidiría, y con la misma firmeza de siempre. Todo lo que le llega [sale convertido en un 1 o en un 0](caso:perdio-demasiado), también lo que está mal.',
        ],
      },
      {
        titulo: 'Se queda sujetándolo',
        parrafos: [
          'Mientras la fila siga abierta el dato está en él, y se puede leer sin volver a tocar el [vaso](vaso). Los 8192 amplificadores juntos son la copia de la fila que se guarda hasta que alguien pide otra.{salp §2.1, p. 3}',
        ],
      },
    ],
  },

  precarga: {
    apartados: [
      {
        parrafos: [
          'Un puente que une los dos cables cuando la fila ya se ha cerrado. En la lámina [aparece solo entonces](caso:preparar-la-siguiente), porque mientras se lee tiene que estar quitado.',
        ],
      },
      {
        titulo: 'La mitad sale sola',
        parrafos: [
          'El amplificador ha dejado un cable a 1,5 voltios y el otro a 0, y como son del mismo tamaño, al juntarlos se quedan a (1,5 + 0) / 2 = 0,75. El chip los conecta además a una tensión de ese mismo valor, para que no se muevan de ahí por mucho que tarde en abrirse otra fila.{salp §5.3, p. 7}',
        ],
      },
      {
        titulo: 'Otros 13,75 nanosegundos',
        parrafos: [
          'Con ellos se llega a los 48,75, que es lo menos que puede pasar entre dos filas del mismo banco.{salp §2.1 y tabla 1, p. 3} Si se abriera antes, los cables no estarían iguales del todo y el [amplificador](amplificador) saldría ya inclinado hacia lo que hubiera en la fila anterior.{latencia §5.1, p. 9}',
        ],
      },
      {
        titulo: 'Desde la mitad se notan los dos',
        parrafos: [
          'Un vaso lleno sube el cable lo mismo que uno vacío lo baja. Partiendo de 0, el vacío no lo movería, y no se sabría si es un 0 o si no se ha abierto nada.',
        ],
      },
    ],
  },

  'los-ocho': {
    apartados: [
      {
        parrafos: [
          'Los ocho vasos de la letra, cada uno con su cable y su amplificador. En la lámina se ve uno en grande y aquí los demás, que van a la vez.',
        ],
      },
      {
        titulo: 'El momento en que no hay letra',
        parrafos: [
          '[Nada más abrir](caso:era-un-uno), los dos llenos están a 0,818 y los seis vacíos, a 0,682. A simple vista son todos iguales. La H es esa diferencia, y durante unos nanosegundos no está en ningún otro sitio de la memoria, así que si se fuera la luz justo entonces, esta fila se perdería la primera.',
        ],
      },
      {
        titulo: 'Las otras 8184 también',
        parrafos: [
          'Lo mismo ocurre en toda la fila. Las demás columnas de este chip se han quedado a medias, y sus amplificadores las están rellenando aunque nadie vaya a leerlas.{rowhammer §2.2, p. 2}',
        ],
      },
      {
        titulo: 'Basta con que falle uno',
        parrafos: [
          'Siete amplificadores aciertan y [el del 8 no](caso:perdio-demasiado), y con eso la H sale convertida en una arroba.',
        ],
      },
    ],
  },

  cronometro: {
    apartados: [
      {
        parrafos: [
          'Empieza a contar cuando sube la línea de la fila, y cada una de sus cuatro marcas dice a quién le toca.{salp tabla 1, p. 3}',
        ],
      },
      {
        titulo: 'Qué se puede hacer en cada marca',
        parrafos: [
          'En el 0 [se abre](caso:era-un-uno). A los 13,75 se puede leer lo que hay en el [amplificador](amplificador), y a los 35 el [vaso](vaso) está repuesto y se puede cerrar. A los 48,75 los cables vuelven a estar a la mitad y [se puede abrir otra](caso:preparar-la-siguiente).',
        ],
      },
      {
        titulo: 'La espera la paga el siguiente',
        parrafos: [
          'Quien pidió la H se marcha a los 32,5, con su línea completa, y no se entera de lo demás. Si detrás viene alguien que quiere otra fila de este banco, le toca aguardar a los 48,75.',
        ],
      },
      {
        titulo: 'Repasar una fila es esto mismo',
        parrafos: [
          'Abrir, esperar a que se reponga y cerrar, y la única diferencia es que nadie lee nada. Una orden de refresco hace esto con cuatro filas de cada banco, y aunque el chip lleva varias a la vez tarda 160 nanosegundos, más del triple de lo que marca esta regla. Mientras tanto no se puede usar ningún banco.{rowhammer §2.4 y nota 13, pp. 3 y 7}',
        ],
      },
    ],
  },
};
