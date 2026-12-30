/**
 * Lo que se lee de cada pieza. Las marcas y los vectores, también los de las historias que cambian, salen de
 * `ejemplos/relojes-logicos/sucesos`, el programa del capítulo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  lamport: 'lamport-1978-time-clocks',
  mattern: '16_pap_1989_mattern_virtual_time_global_states_vector_clocks',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  escalera: {
    apartados: [
      {
        parrafos: [
          'En el foro han pasado nueve cosas, y cada una está en un peldaño. Los hilos van de cada cosa a la siguiente de su máquina, y de cada envío a su llegada, y si los sigues siempre subes.',
          'Cada cosa está en el peldaño más bajo que puede, uno por encima de la última que tuvo que pasar antes. El número del peldaño es su marca de Lamport, por Leslie Lamport, que en 1978 explicó cómo ponerla sin mirar ningún reloj.{lamport p. 3}',
        ],
      },
      {
        titulo: 'Ordenar por la hora sale mal',
        parrafos: [
          'Cada máquina tiene su reloj, y los tres no están de acuerdo. El del [norte](norte) va 45 milésimas adelantado y el del [sur](sur), 20 atrasado, así que quien se fíe de lo que ponen verá la respuesta antes que la pregunta.',
          'Al peldaño no le afecta. Con los tres relojes parados saldría el mismo dibujo.',
        ],
      },
      {
        titulo: 'Cómo se sube',
        parrafos: [
          'Mira [la llegada al sur](sur/llegada). Está en el 3 porque el mensaje salió del peldaño 2, aunque en el sur no hubiera pasado nada todavía. Si hubiera algo anterior en la propia máquina se miraría cuál de los dos está más alto, y uno más.',
          'Los peldaños son siete porque el camino más largo, el que va [de la pregunta a las gracias](caso:de-la-pregunta-a-las-gracias), pasa por siete cosas.',
        ],
      },
      {
        titulo: 'Dos en el mismo peldaño',
        parrafos: [
          'La [pregunta](norte/pregunta) y la [foto](este/foto) están en el 1. Entre dos que comparten peldaño no hay camino, así que ninguna ha podido influir en la otra, y de dos cosas así se dice que son concurrentes.',
          'Estar en peldaños distintos no asegura lo contrario. Con nueve cosas se pueden hacer 36 parejas y en once no hay camino, pero solo dos de esas once comparten peldaño.',
        ],
      },
      {
        titulo: 'Cuando hace falta una sola fila',
        parrafos: [
          'A veces hay que decidir un orden aunque no lo haya, por ejemplo para saber a quién se atiende primero. Entonces [se ponen en fila por el número](caso:ponerlos-en-fila), y los empates se rompen con una regla cualquiera, con tal de que todos usen la misma.{lamport pp. 3-4}',
        ],
      },
      {
        titulo: 'Un corte entre dos peldaños',
        parrafos: [
          '[Traza una raya](caso:cortar-el-dibujo) por detrás de un peldaño y tendrás a un lado lo que ya ha pasado y al otro lo que no. Por ahí se puede cortar siempre, porque ningún hilo baja. Con una raya torcida, en cambio, puede quedar un mensaje que ha llegado y que no ha salido.',
        ],
      },
      {
        titulo: 'La altura no mide el tiempo',
        parrafos: [
          'Entre un peldaño y el siguiente puede haber una milésima o un mes, y entre dos cosas del mismo peldaño, también.',
        ],
      },
    ],
  },

  norte: {
    apartados: [
      {
        parrafos: [
          'El foro está repartido en tres máquinas, y en esta escribe Ana. Por su alfombra suben las tres cosas que han pasado aquí, [la pregunta](norte/pregunta), [el envío de una copia](norte/envio) y [una corrección](norte/errata).',
          'Dentro de una máquina no hay dudas sobre qué fue antes, porque hace una cosa detrás de otra. Lamport parte de ahí. A cada cosa que pasa la llama suceso, y una máquina es para él una lista de sucesos en orden.{lamport p. 2}',
        ],
      },
      {
        titulo: 'Un contador y tres columnas',
        parrafos: [
          'El contador empieza en cero y suma uno en cada suceso, y ese es el número del peldaño. Para la marca basta con eso, que son ocho bytes.',
          'Al lado de cada letrero hay otra cuenta, esta de tres columnas, que dicen cuántos sucesos se conocen del norte, del sur y del este, por ese orden. Las tres juntas son un reloj vectorial, y con tres máquinas ocupan 24 bytes.',
        ],
      },
      {
        titulo: 'Nadie le cuenta nada',
        parrafos: [
          'En sus tres letreros, las columnas del sur y del este están a cero. Al norte no le ha llegado ningún mensaje, así que no sabe si Bea ha contestado. En un foro de verdad le mandarían una copia de la respuesta, pero aquí la hemos dejado fuera para que se vea cómo queda una máquina que solo manda.',
        ],
      },
      {
        titulo: 'Varios hilos de ejecución',
        parrafos: [
          'Un ordenador que hace varias cosas a la vez ya no tiene una sola lista. Se dibujaría una alfombra para cada hilo de ejecución, y lo que uno le deja a otro sería un mensaje más. El artículo lo menciona y no se mete en ello.{lamport p. 2}',
        ],
      },
    ],
  },

  'norte/pregunta': {
    apartados: [
      {
        parrafos: [
          'Ana escribe su pregunta, y es lo primero que pasa en el [norte](norte). El contador estaba en cero y queda en 1. En las columnas pone 1, 0, 0, porque se conoce una cosa del norte, que es esta, y nada de las otras dos.',
        ],
      },
      {
        titulo: 'Hasta dónde se llega desde aquí',
        parrafos: [
          '[Sube por los hilos](caso:de-la-pregunta-a-las-gracias) y pasarás por casi todo. De los otros ocho sucesos se puede llegar a siete, y el que falta es [la foto](este/foto), que está en el otro lado de la escalera.',
          'Al este se llega aunque no haya ningún mensaje del norte al este, porque se pasa por el sur. Si una cosa ocurre antes que otra, y esa antes que una tercera, la primera ocurre antes que la tercera.{lamport p. 2}',
        ],
      },
      {
        titulo: 'Haber podido influir',
        parrafos: [
          'El camino dice que la pregunta pudo tener algo que ver con [las gracias](este/gracias), pero a lo mejor Caro las dio sin leerla. Las máquinas no pueden saberlo, y cuentan con que sí.',
        ],
      },
      {
        titulo: '¿La ha leído Bea?',
        parrafos: [
          '[Compara este letrero con el de la respuesta](caso:la-ha-leido). Ninguna columna de aquí es mayor que la suya de allí, así que todo lo que se sabía al preguntar se sabía también al contestar.',
        ],
      },
    ],
    seVeEn: 'sur/respuesta',
  },

  'norte/envio': {
    apartados: [
      {
        parrafos: [
          'La pregunta ya está guardada en el norte, y ahora sale una copia hacia el [sur](sur). Mandar algo es otro suceso, así que el contador pasa a 2, que es el número de la ficha que va por el hilo.',
        ],
      },
      {
        titulo: 'Lo que viaja con el texto',
        parrafos: [
          'En el mensaje van la marca y las tres columnas, que aquí son 2, 0, 0. Por la marca, [quien lo recibe](sur/llegada) sabe a qué peldaño tiene que subir, y por las columnas, qué había pasado en el norte cuando salió.',
          'Sin ningún número, la llegada llevaría un 1, porque en el sur no había pasado nada. El hilo iría del 2 al 1, y ya no se podría decir que lo de antes está siempre más abajo.',
        ],
      },
      {
        titulo: 'Un segundo o una semana en camino',
        parrafos: [
          'Mientras en el sur no pase otra cosa, la llegada será el 3, tarde lo que tarde. Los números salen de qué mensajes ha habido, y no de lo que han tardado.',
        ],
      },
      {
        titulo: 'Nadie avisa de que se ha perdido',
        parrafos: [
          '[Corta la red](caso:se-corta-la-red) entre el norte y el sur. El norte sigue con su 2 y no se entera de nada, mientras que lo del sur y lo del este baja tres peldaños y deja de haber camino de la pregunta a las gracias.',
          'Para saber si un mensaje ha llegado hay que esperar a que el otro conteste, y volver a mandarlo si no lo hace.',
        ],
      },
    ],
  },

  'norte/errata': {
    apartados: [
      {
        parrafos: [
          'Ana ve que ha escrito mal una palabra y la corrige. Es el tercer suceso del norte, pero la copia que va hacia el sur [ya había salido](norte/envio) y después no se manda nada más, así que de aquí no sale ningún hilo.',
        ],
      },
      {
        titulo: 'Fuera del norte no se entera nadie',
        parrafos: [
          '[Intenta ir de aquí a la respuesta](caso:la-errata-se-queda-sola) y no podrás, porque para coger el mensaje hay que bajar. En la otra dirección tampoco hay camino, porque del sur al norte no ha ido nada.',
          'De los otros ocho sucesos es concurrente con seis, los tres del sur y los tres del este. Solo tiene camino con los dos suyos.',
        ],
      },
      {
        titulo: 'Fue antes, y a Bea no le sirvió',
        parrafos: [
          'Con un reloj perfecto se vería que Ana corrigió diez milésimas antes de que Bea contestara. Aun así, Bea contestó leyendo la palabra equivocada.',
          'Quien mire solo las marcas verá un 3 aquí y un 4 en [la respuesta](sur/respuesta), y puede creer que Bea leyó la pregunta corregida. En las columnas se ve que no.',
        ],
      },
      {
        titulo: 'Corregir antes de mandar',
        parrafos: [
          'Para que Bea la viera tendría que ir dentro de algún mensaje. [Cambia el orden](caso:corregir-antes-de-mandar) y la errata pasa al 2 y el envío al 3, con la corrección dentro. Todo lo que viene detrás sube un peldaño, y las gracias serían el 8, que en esta escalera no cabe.',
        ],
      },
      {
        titulo: 'Un cambio que se puede perder',
        parrafos: [
          'Imagina que Bea también corrige esa palabra en la copia del sur, y que luego las dos copias se juntan. Un programa que se quede con la del número mayor tirará la otra sin avisar. Si compara las columnas verá que ninguna de las dos había visto a la otra, y podrá guardar las dos y preguntar.',
        ],
      },
    ],
    seVeEn: 'sur/respuesta',
  },

  sur: {
    apartados: [
      {
        parrafos: [
          'En esta máquina escribe Bea. Aquí [llega la pregunta](sur/llegada), Bea [contesta](sur/respuesta) y su respuesta [sale hacia el este](sur/envio).',
          'El sur lleva encendido tanto tiempo como las otras, pero los dos primeros peldaños de su alfombra están vacíos, porque lo primero que le pasa es recibir algo del norte y allí ya iban por el 2.',
        ],
      },
      {
        titulo: 'Contesta antes de que le pregunten',
        parrafos: [
          'Eso dirían los relojes. El suyo va 20 milésimas por detrás de la hora buena y el del norte, 45 por delante, y con 65 de diferencia el norte apunta la pregunta a las 0,545 y el sur, la respuesta a las 0,530.',
          'En la escalera no puede ocurrir, porque a la respuesta se llega subiendo desde la pregunta.',
        ],
      },
      {
        titulo: 'Dos marcas no se restan',
        parrafos: [
          'Desde que llega la pregunta, que es el 3, hasta que sale la respuesta, que es el 5, pasan treinta milésimas. Si Bea se hubiera ido a cenar antes de contestar, seguirían siendo el 3 y el 5, porque el contador solo se mueve cuando ocurre algo.',
        ],
      },
      {
        titulo: 'Averiada o sin nada que hacer',
        parrafos: [
          '[Apaga la máquina](caso:se-para-el-sur) cuando Bea ya ha contestado. El contador se queda en el 4, igual que en una máquina encendida en la que no pasa nada, y sin un reloj de verdad no hay manera de distinguir una que ha fallado de una que está descansando.{lamport p. 5}',
          'En el tercer paso el sur sigue en marcha, y lo que se pierde es su mensaje. Los números del este son los mismos en los dos casos.',
        ],
      },
    ],
  },

  'sur/llegada': {
    apartados: [
      {
        parrafos: [
          'Llega la copia de la pregunta. El contador del [sur](sur) está en 0 y el mensaje trae un 2. Se coge el mayor de los dos y se le suma uno, y por eso está en el 3.{lamport p. 3}',
        ],
      },
      {
        titulo: 'Lo mismo, columna a columna',
        parrafos: [
          'El sur tenía 0, 0, 0 y el mensaje trae 2, 0, 0, así que el mayor de cada columna da 2, 0, 0. Como esto ha pasado en el sur, se suma uno en la segunda, y queda 2, 1, 0.{mattern §7, p. 7} Quiere decir que ahora en el sur se conocen dos cosas del norte y una de aquí.',
        ],
      },
      {
        titulo: 'El contador nunca baja',
        parrafos: [
          'Con el del sur en 9, el 2 del mensaje no cambiaría nada y la llegada sería el 10. Si se pusiera al 3, lo que pasara después en el sur tendría un número menor que lo de antes.',
        ],
      },
      {
        titulo: 'Cuándo ha llegado un mensaje',
        parrafos: [
          'Se puede contar desde que la tarjeta de red avisa, o desde que el programa lo lee. Entre una cosa y otra puede haber un rato, y si hay varios esperando no tienen por qué leerse en el orden en que llegaron, así que hay que escoger una de las dos y contar siempre igual.{lamport p. 2, nota 1}',
        ],
      },
      {
        titulo: 'Una llegada sin su envío',
        parrafos: [
          '[Corta el dibujo](caso:cortar-el-dibujo) de manera que esta llegada quede entre lo que ya ha pasado y su envío no. Se nota que está mal cortado porque aquí pone que se conocen dos cosas del norte, y con ese corte en el norte solo ha pasado una.{mattern §8, p. 8}',
        ],
      },
    ],
  },

  'sur/respuesta': {
    apartados: [
      {
        parrafos: [
          'Bea lee la pregunta y contesta. El sur iba por el 3, así que la respuesta es el 4, y en las columnas pone 2, 2, 0.',
        ],
      },
      {
        titulo: 'Qué había leído Bea',
        parrafos: [
          'Lo dice el 2 de la primera columna. Los dos primeros sucesos del norte son la pregunta y su envío, y el tercero, [la errata](norte/errata), aquí no ha llegado.',
          'Con la marca no se habría sabido, porque el 4 es mayor que el 1 de la pregunta y también que el 3 de la errata, y solo desde la pregunta hay camino.',
        ],
      },
      {
        titulo: 'Cuál va antes',
        parrafos: [
          'El que no tenga ninguna columna mayor y tenga alguna menor.{mattern §8, p. 8} [La pregunta](caso:la-ha-leido) lleva 1, 0, 0, que no gana a 2, 2, 0 en ninguna, así que va antes.',
          '[La errata](caso:la-errata-se-queda-sola) lleva 3, 0, 0, que gana en la primera y pierde en la segunda. En cada sitio se sabe algo que en el otro no, y ninguna de las dos va antes.',
        ],
      },
      {
        titulo: 'Con una columna basta',
        parrafos: [
          'Si se sabe en qué máquina pasó el primero, solo hay que mirar la de esa máquina.{mattern §8, p. 9} Aquí se conocen dos cosas del norte, y la pregunta, que fue la primera que pasó allí, tiene que ser una de ellas. La errata es la tercera, y no lo es.',
        ],
      },
      {
        titulo: 'Bea habla sola',
        parrafos: [
          '[Con la red cortada](caso:se-corta-la-red) no le llega la pregunta y no tiene a qué contestar. Lo que escriba llevará un 1 y las columnas 0, 1, 0, como si fuera la primera en hablar. Desde el sur no se nota que falte nada.',
        ],
      },
    ],
    seVeEn: 'sur/envio',
  },

  'sur/envio': {
    apartados: [
      {
        parrafos: [
          'La respuesta sale hacia el [este](este), donde la leerá Caro. Es el tercer suceso del sur, lleva el 5, y en las columnas va 2, 3, 0.',
        ],
      },
      {
        titulo: 'Lleva también lo que le contaron',
        parrafos: [
          'El 3 es de lo que ha pasado en el sur. El 2 es del norte, y el sur lo sabe porque le llegó con la pregunta. Ahora se lo pasa al este, que con el norte no ha hablado nunca, y así una noticia llega a todos sin que cada máquina tenga que hablar con todas.',
        ],
      },
      {
        titulo: 'Cada máquina nueva añade una columna',
        parrafos: [
          'La marca ocupa lo mismo con tres máquinas que con mil. Las columnas son una por máquina, así que si mañana el foro se reparte entre cuatro hará falta otra en cada mensaje. En los que ya iban de camino no estará, y quien los reciba puede leer ahí un cero, porque cuando salieron no se sabía nada de la cuarta.',
        ],
      },
      {
        titulo: 'El este tampoco nota que falte',
        parrafos: [
          'Si este mensaje se pierde, el sur sigue contando y no se entera. El este se queda como estaba, [igual que si el sur se hubiera parado](caso:se-para-el-sur).',
        ],
      },
    ],
  },

  este: {
    apartados: [
      {
        parrafos: [
          'Es la máquina de Caro. Primero [sube una foto](este/foto), después le [llega la respuesta](este/llegada) de Bea y al final [da las gracias](este/gracias).',
          'Pasa del peldaño 1 al 6 de una vez, y aquí no ha ocurrido nada entre medias. El salto lo trae el mensaje, que salió del 5.',
        ],
      },
      {
        titulo: 'Sabe del norte sin hablar con él',
        parrafos: [
          'Solo le llega un hilo, y viene del [sur](sur), pero en su última cuenta hay un 2 en la columna del norte. [Corta la red entre el norte y el sur](caso:se-corta-la-red) y ese 2 pasa a ser un cero, aunque el cable del este esté entero.',
        ],
      },
      {
        titulo: 'Lo que el foro no ve',
        parrafos: [
          'Caro puede [llamar a Bea por teléfono](caso:una-llamada-de-telefono). Bea cierra la pregunta por lo que le ha contado Caro, y aun así cerrar lleva un 6, menos que el 7 de [las gracias](este/gracias). El hilo del teléfono baja, y es el único que lo hace.',
          'Ningún programa que mire solo los mensajes del foro puede arreglarlo. Haría falta que Caro le dijera a Bea su número, para que ella pidiera uno mayor, o que las máquinas tuvieran relojes de verdad que se equivocaran muy poco.{lamport pp. 5-6}',
        ],
      },
    ],
  },

  'este/foto': {
    apartados: [
      {
        parrafos: [
          'Caro sube una foto. Es lo primero que pasa en el [este](este), donde el contador estaba en cero, así que lleva un 1, y en las columnas pone 0, 0, 1.',
        ],
      },
      {
        titulo: 'Cuánto se podría mover la foto sin que se note',
        parrafos: [
          'Caro sube la foto diez milésimas después de [la pregunta](norte/pregunta). Podría haberla subido una hora antes, o casi sesenta milésimas más tarde, y en los nueve letreros pondría lo mismo.',
          'El tope por arriba es [la respuesta de Bea](este/llegada). Si la foto esperase a que llegara, sería el 7 y en las columnas pondría 2, 3, 2, así que ya habría camino desde la pregunta, y las gracias pasarían a ser el 8.',
        ],
      },
      {
        titulo: 'Casi todo le queda sin camino',
        parrafos: [
          'Los seis letreros del norte y del sur tienen un cero en la columna del este, y este tiene ceros en las suyas. Con [la errata](norte/errata), por ejemplo, pone 0, 0, 1 en un lado y 3, 0, 0 en el otro.',
          'Los otros dos del este van después, porque están en su misma alfombra.',
        ],
      },
      {
        titulo: 'Por qué sale la primera de la fila',
        parrafos: [
          'Al [ponerlos todos en fila](caso:ponerlos-en-fila) empata con la pregunta. En los empates va delante la máquina que esté antes en el diccionario, donde «este» va antes que «norte». Con otra regla la foto sería la segunda, y tampoco habría ningún error.',
        ],
      },
    ],
  },

  'este/llegada': {
    apartados: [
      {
        parrafos: [
          'Llega la respuesta de Bea. El este iba por el 1 y el mensaje trae un 5, así que la llegada es el 6. En las columnas había 0, 0, 1 y llegan 2, 3, 0. El mayor de cada una da 2, 3, 1, y con uno más en la del este queda 2, 3, 2.',
        ],
      },
      {
        titulo: 'Cinco noticias de golpe',
        parrafos: [
          'Las tres columnas suman 7, que son los sucesos que se encuentran bajando por los hilos, contando este. De cinco de ellos, dos del norte y tres del sur, aquí no se sabía nada un momento antes.',
          'No hace falta que venga una lista con cuáles son. Si se conoce el segundo suceso de una máquina se conoce también el primero, así que basta con la cuenta.',
        ],
      },
      {
        titulo: 'Lo que falta y no se nota',
        parrafos: [
          'En el norte han pasado tres cosas y aquí pone 2. Caro no ve [la errata](norte/errata), y el programa tampoco puede avisar de que falte algo, porque nadie le ha dicho que haya una tercera.',
        ],
      },
      {
        titulo: 'El mismo mensaje, con un cero',
        parrafos: [
          'Si se corta la red [entre el norte y el sur](caso:se-corta-la-red), esta llegada baja del 6 al 3. La respuesta viene del mismo sitio, pero el sur no ha sabido nada del norte y no tiene nada que contar de él.',
        ],
      },
    ],
  },

  'este/gracias': {
    apartados: [
      {
        parrafos: [
          'Caro lee la respuesta y da las gracias. Con el 7, es la marca más alta. En las columnas pone 2, 3, 3, que suman 8, y como en total han pasado nueve cosas, hay una de la que aquí no se sabe nada. Es [la errata](norte/errata).',
        ],
      },
      {
        titulo: 'Qué se puede sacar de un 7',
        parrafos: [
          'Dice que hay un camino con seis sucesos antes de este. Cuáles son, y cuántos más hay fuera de ese camino, no se puede saber con un solo número, y con las columnas sí. Si Ana pregunta mañana si Caro vio la corrección, se mira la primera. Pone 2, y la corrección es la tercera.',
        ],
      },
      {
        titulo: 'Cerrada antes de las gracias',
        parrafos: [
          'Caro [llama a Bea](caso:una-llamada-de-telefono) para decirle que está resuelto, y Bea cierra la pregunta. Quien lea el foro por el orden de las marcas verá una pregunta cerrada en la que después alguien da las gracias.',
        ],
      },
      {
        titulo: 'Cuándo se puede dar la lista por completa',
        parrafos: [
          'Todavía puede llegar algo con un número menor que 7, porque el norte se quedó en el 3 y no ha vuelto a mandar nada. Para estar seguro hay que haber recibido de cada máquina algo con un número mayor. En un sistema que tenga que atenderlo todo en el orden de la fila, una máquina callada deja esperando a las demás.{lamport p. 5}',
        ],
      },
    ],
  },
};
