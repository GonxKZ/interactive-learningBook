/**
 * Lo que se lee de cada pieza. Los recuentos de mezclas salen de `ejemplos/transacciones/aislamiento`, el programa del
 * capítulo, que las prueba todas.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  critica: '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation',
  postgres: '16_pap_2012_ports_grittner_serializable_snapshot_isolation_postgresql_vldb',
  arquitectura: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  programas: {
    apartados: [
      {
        parrafos: [
          'En la tira del fondo está lo que hacen Alba y Bruno, de izquierda a derecha según pasa el tiempo, con el renglón claro para ella y el oscuro para él. Cada programa [lee las dos filas](programas/lecturas) de la lista de guardias y, si la otra persona está de guardia, [pone la suya a libre](programas/escrituras).{postgres figura 1, p. 2}',
          'La regla del hospital es que quede siempre alguien, y los dos programas la respetan. [Uno detrás de otro](caso:una-detras-de-otra) nunca falla, porque quien va segundo lee que la otra persona ya libra y se queda.',
        ],
      },
      {
        titulo: 'Lo que se pide al empezar',
        parrafos: [
          'Las cuatro columnas ejecutan el mismo código, con los pasos en el mismo orden, y si acaban de maneras distintas es por el nivel de aislamiento que se le ha pedido a la base de datos. Según cuál sea, quien lee una fila [la cierra un momento](confirmada/cerrojos), [la cierra hasta el final](repetible/cerrojos), [la mira en una foto](instantanea/fotos) o [deja apuntado que la ha leído](serializable/apuntes).',
        ],
      },
      {
        titulo: 'Una cola para toda la base de datos',
        parrafos: [
          'Obligar a cada transacción a esperar a la anterior sería lo más seguro, y con dos médicos no lo notaría nadie. Pero la cola es la misma para todos, y quien solo quiere cambiar el teléfono de un paciente tendría que esperar a que acabase un informe que no tiene nada que ver con él.',
        ],
      },
      {
        titulo: 'Las setenta mezclas',
        parrafos: [
          'Cada programa da cuatro pasos, contando el de confirmar, y para mezclar dos listas de cuatro sin desordenar ninguna basta con elegir cuáles de los ocho turnos son de Alba. Eso se puede hacer de 8·7·6·5 / (4·3·2·1) maneras, que son 70. La tira enseña una, y el programa del capítulo las prueba todas.',
        ],
      },
    ],
  },

  'programas/lecturas': {
    apartados: [
      {
        parrafos: [
          'Cada uno lee dos filas, la suya y la de la otra persona. En esta mezcla las cuatro lecturas van antes que cualquier escritura, así que los dos ven que hay dos personas de guardia, y en ese momento es verdad.',
        ],
      },
      {
        titulo: 'Lo leído se queda viejo',
        parrafos: [
          'El valor pasa a una variable del programa, y allí seguirá poniendo «de guardia» aunque la fila cambie un instante después. Cada columna hace algo distinto con eso. La [lectura repetible](repetible) no deja que la fila cambie, y la [instantánea](instantanea) deja que cambie y no te lo cuenta. La [serializable](serializable) también lo permite, pero se acuerda de que tú habías leído lo de antes.',
        ],
      },
      {
        titulo: 'Un momento antes o un momento después',
        parrafos: [
          'Si Bruno lee la fila de Alba cuando ella todavía no la ha cambiado, ve que hay alguien y se va. Si [ella ha acabado ya](caso:una-detras-de-otra), lee «libre» y el mismo programa se queda.',
        ],
      },
      {
        titulo: 'Avisar de que se va a escribir',
        parrafos: [
          'Quien ya sabe que va a cambiar algo puede decirlo al leer, con `SELECT … FOR UPDATE`, y desde ese momento [las filas quedan reservadas](caso:reservar-las-filas).{postgres §2.2, p. 3} A quien llegue después le toca esperar antes de haber leído, que es cuando todavía sirve de algo.',
        ],
      },
    ],
  },

  'programas/escrituras': {
    apartados: [
      {
        parrafos: [
          'Alba escribe en la fila de Alba y Bruno, en la de Bruno. Nadie pisa lo de nadie, y por eso cuesta tanto ver que algo va mal.',
        ],
      },
      {
        titulo: 'Decidir con una cosa y escribir en otra',
        parrafos: [
          'Alba ha decidido librar porque en la fila de Bruno ponía «de guardia», y su escritura vale mientras eso siga siendo verdad. Cuando le toca escribir ya no vuelve a mirarlo, y Bruno está a punto de cambiarlo.',
          'Es fácil pensar que dos transacciones que escriben en sitios distintos no se estorban. Se estorban si una ha leído lo que la otra cambia, y aquí ocurre en los dos sentidos a la vez.',
        ],
      },
      {
        titulo: 'Las mismas dos escrituras, en cuatro niveles',
        parrafos: [
          'La lectura confirmada [las deja pasar](caso:la-que-suelta), y la repetible [las hace esperar](caso:la-que-espera) hasta que nadie esté leyendo esa fila. Con una instantánea [se guardan aparte y se comparan al final](caso:la-que-no-se-entera), y en serializable se mira [quién había leído la fila](caso:la-que-apunta) que se va a cambiar.',
        ],
      },
    ],
  },

  confirmada: {
    apartados: [
      {
        parrafos: [
          'Es lo que hace PostgreSQL si no le pides otra cosa.{postgres §2, p. 2} Promete que lo que leas lo ha confirmado alguien, o sea, que nunca verás el trabajo a medias de otra transacción.',
        ],
      },
      {
        titulo: 'Con cerrojos o con versiones',
        parrafos: [
          'Con cerrojos, quien cambia una fila la tiene cerrada hasta que acaba, y quien lee pide permiso, lee y [suelta enseguida](confirmada/cerrojos).{critica tabla 2, p. 5} Si alguien la está cambiando toca esperar, pero lo que se encuentra después ya es definitivo.',
          'PostgreSQL llega a lo mismo sin cerrojos para leer, porque guarda varias versiones de cada fila y da la última confirmada.{postgres §2, p. 2}',
        ],
      },
      {
        titulo: 'Nadie dice que la fila siga igual después',
        parrafos: [
          'Los dos médicos leen algo cierto, deciden con ello y [se van los dos](caso:la-que-suelta). Así acaban 36 de las 70 mezclas.',
        ],
      },
      {
        titulo: 'Para qué basta con esto',
        parrafos: [
          'Un listado, o cambiar una fila que no depende de ninguna otra, van bien en este nivel, que hace esperar muy poco. Cuando lo que se escribe depende de otra fila también se puede seguir en él, pero hay que [reservarlas al leer](caso:reservar-las-filas) y acordarse de hacerlo en todos los programas que las toquen.',
        ],
      },
    ],
  },

  'confirmada/cerrojos': {
    apartados: [
      {
        parrafos: [
          'En cada uno de los cuatro cuadrados grises hubo un cerrojo de lectura durante lo que se tarda en leer una fila. Delante están los candados, ya abiertos.',
        ],
      },
      {
        titulo: 'Un renglón en una tabla',
        parrafos: [
          'La base de datos lleva una tabla donde pone qué filas están cogidas, qué transacción tiene cada una y si es para leer o para escribir. El cerrojo de leer lo pueden tener varias a la vez sobre la misma fila. El de escribir es de una sola, y para dárselo hay que esperar a que se vayan todas las demás. Quien no puede cogerlo se queda en una cola que hay en ese mismo renglón.{arquitectura §6.3, pp. 82-83}',
        ],
      },
      {
        titulo: 'Se sueltan demasiado pronto',
        parrafos: [
          'Cuando Alba va a escribir, [los de Bruno ya no están](caso:la-que-suelta), y no queda nada que diga que él ha leído esa fila y está decidiendo con ella.',
        ],
      },
      {
        titulo: 'Con los de escribir sí se puede',
        parrafos: [
          'Esos duran hasta el final también en este nivel. Si el programa los pide ya al leer, [Bruno espera antes de haber leído nada](caso:reservar-las-filas) y cuando le toca ve lo que hay.',
          'Los dos tienen que cogerlos en el mismo orden, porque si Alba empieza por su fila y Bruno por la de él, cada uno se puede quedar con una y esperar la otra para siempre, como en la [columna de al lado](repetible/espera). En el programa del capítulo eso pasa en 40 de las 70 mezclas. Ordenando las filas por su nombre no pasa en ninguna.',
        ],
      },
      {
        titulo: 'Lo que gasta una consulta larga',
        parrafos: [
          'Pedir un cerrojo se lleva cientos de ciclos del procesador{arquitectura §6.3, p. 84}, así que una consulta que recorra un millón de filas y lo pida para cada una gasta en eso cientos de millones.',
        ],
      },
    ],
  },

  'confirmada/final': {
    apartados: [
      {
        parrafos: [
          'Los dos huecos están vacíos. Alba y Bruno han confirmado, los dos programas han comprobado la regla y el hospital se ha quedado sin nadie.',
        ],
      },
      {
        titulo: 'De una en una no puede salir',
        parrafos: [
          'Si [va primero Alba](caso:una-detras-de-otra) queda Bruno, y si va primero Bruno queda Alba. Como ningún orden deja la guardia vacía, el fallo no está en ninguno de los dos programas, que por separado son correctos, y tiene que venir de haberlos mezclado.',
          'Dos transacciones leen lo mismo, cada una escribe una parte distinta y entre las dos rompen una regla que por separado respetan. A eso se le llama sesgo de escritura.{critica §4.2, pp. 9-10}',
        ],
      },
      {
        titulo: 'Ninguna pantalla enseña un error',
        parrafos: [
          'Las dos aplicaciones han recibido su confirmación y en la tabla hay dos filas con valores permitidos, porque la regla que se ha roto solo estaba escrita en los programas. Estos fallos se suelen descubrir mucho después, y cuesta repetirlos porque dependen de quién llegó antes.{postgres §2, p. 2}',
          'En la [tercera columna](instantanea/final) se acaba igual por otro camino.',
        ],
      },
    ],
  },

  repetible: {
    apartados: [
      {
        parrafos: [
          'Los cerrojos de lectura son los mismos, pero aquí [no se sueltan hasta acabar](repetible/cerrojos).{critica tabla 2, p. 5} Mientras una transacción piensa con lo que ha leído nadie se lo puede cambiar, y si vuelve a leer la fila encuentra lo mismo, que es de donde le viene el nombre.',
        ],
      },
      {
        titulo: 'Siempre queda alguien',
        parrafos: [
          'En 36 de las 70 mezclas, justo las que con lectura confirmada dejaban la guardia vacía, [se quedan esperándose uno a otro](caso:la-que-espera) y la base de datos tiene que abortar a uno. En las otras 34, uno escribe antes de que el otro haya leído esa fila, y el segundo ya lee «libre».',
        ],
      },
      {
        titulo: 'Las filas que todavía no existen',
        parrafos: [
          'Se cierra lo que se ha leído, y nada impide que alguien añada una fila nueva entre dos búsquedas iguales. A la que aparece así se la llama fantasma, y para que no aparezca está el nivel siguiente, que cierra también las búsquedas.{critica tabla 2, p. 5}',
        ],
      },
      {
        titulo: 'El mismo nombre para dos cosas',
        parrafos: [
          'En PostgreSQL, `REPEATABLE READ` es aislamiento por instantánea, lo que se ve en la [columna siguiente](instantanea).{postgres §5.1, p. 6} Así que el mismo programa, con las mismas palabras, deja a alguien de guardia en una base de datos y en otra no.',
        ],
      },
      {
        titulo: 'Se paga esperando',
        parrafos: [
          'En una web de subastas de prueba, PostgreSQL atendió 208 peticiones por segundo con cerrojos hasta el final, también en las búsquedas, y 435 con instantáneas.{postgres §8.2, p. 11}',
        ],
      },
    ],
  },

  'repetible/cerrojos': {
    apartados: [
      {
        parrafos: [
          'En cada fila hay dos candados cerrados, el claro de Alba y el oscuro de Bruno. Entre los de lectura no se estorban, porque mirar una fila a la vez no la estropea.',
        ],
      },
      {
        titulo: 'Leer sí, escribir no',
        parrafos: [
          'Alba puede volver a leer su propia fila cuanto quiera. Pero para ponerla a «libre» tendría que ser la única que la tiene cogida, y como está también el candado de Bruno se queda [esperando](repetible/espera).',
        ],
      },
      {
        titulo: 'Se quitan todos a la vez',
        parrafos: [
          'Cada candado sigue puesto hasta que su transacción confirma o se deshace, y entonces se van con él los demás que tuviera.{arquitectura §6.3, p. 82} Si se fueran soltando antes estaríamos otra vez en la [primera columna](confirmada/cerrojos).',
        ],
      },
      {
        titulo: 'Quien solo mira también estorba',
        parrafos: [
          'Bruno abre la lista para ver quién está de guardia, sin intención de cambiar nada, y aun así [Alba tiene que esperarlo](caso:bruno-solo-mira). Si él deja la ventana abierta y se va a comer, las filas siguen cerradas hasta que vuelva.',
        ],
      },
    ],
  },

  'repetible/espera': {
    apartados: [
      {
        parrafos: [
          'Las dos flechas hacen un círculo. Alba espera a que Bruno suelte la fila de ella, y Bruno espera a que Alba suelte la de él. A esto se le llama interbloqueo.',
        ],
      },
      {
        titulo: 'La segunda flecha es la que lo cierra',
        parrafos: [
          '[Primero se para Alba](caso:la-que-espera), al encontrar el candado de Bruno en su fila, y hasta ahí no hay problema, porque Bruno todavía puede acabar y dejarla seguir. Lo que hace él es pedir la suya, donde está el candado de Alba. Desde ese momento ninguno puede soltar nada sin acabar, y ninguno puede acabar.',
        ],
      },
      {
        titulo: 'Un vigilante que sigue las colas',
        parrafos: [
          'Ellos no pueden deshacerlo, porque están parados. Pero la base de datos sabe quién tiene cada cerrojo y quién hace cola por él, y cada cierto tiempo alguien sigue esas colas de unas transacciones a otras y, si acaba volviendo a la primera, aborta a una.{arquitectura §6.3, p. 83} En el programa del capítulo cae Bruno, que es el último de la lista. Otra base de datos podría elegir a Alba.',
          'Sin vigilante se quedarían así hasta que alguien cerrara una de las dos conexiones, y mientras tanto cualquiera que quisiera cambiar esas filas se pondría en la misma cola.',
        ],
      },
      {
        titulo: 'Suena a avería y ha salvado la guardia',
        parrafos: [
          'Si no se hubieran quedado trabados, habrían escrito los dos. En la última columna hay [otro círculo](serializable/flechas) que dice lo mismo que este, y para verlo no hizo falta que esperase nadie.',
        ],
      },
    ],
  },

  'repetible/final': {
    apartados: [
      {
        parrafos: [
          'Queda Bruno. La base de datos ha deshecho su transacción, se han soltado sus candados y Alba ha podido escribir y confirmar.',
        ],
      },
      {
        titulo: 'Como si no hubiera empezado',
        parrafos: [
          'Abortar una transacción es deshacer lo que llevara hecho, y como Bruno no había llegado a escribir no hay nada que devolver a su sitio. A su programa le llega un error, y es el programa quien decide qué hacer.',
        ],
      },
      {
        titulo: 'La segunda vuelta empieza por el principio',
        parrafos: [
          'Lo normal es [volver a intentarlo](caso:bruno-otra-vez). Esta vez sale bien, porque Alba ya ha acabado y Bruno, al leer de nuevo las dos filas, ve que ella libra y no cambia nada.',
          'Lo que no vale es repetir solo la escritura con lo que se leyó la primera vez. Alba ya no tiene ningún candado puesto, así que pasaría, y no quedaría nadie de guardia.',
        ],
      },
      {
        titulo: 'Podía haber caído Alba',
        parrafos: [
          'Entonces quedaría ella. La regla se cumple igual, y ninguna base de datos promete quién de los dos va a librar.',
        ],
      },
    ],
  },

  instantanea: {
    apartados: [
      {
        parrafos: [
          'En esta columna nadie cierra nada para leer. Al empezar, cada transacción se queda con una [foto](instantanea/fotos) de lo que estaba confirmado en ese momento, y todo lo que lee sale de ahí hasta que acaba.{critica §4.2, p. 9}',
        ],
      },
      {
        titulo: 'El informe que suma todas las cuentas',
        parrafos: [
          'Con lectura repetible, un informe así iría cerrando el banco entero según suma, y nadie podría hacer un ingreso hasta que terminase. Con lectura confirmada no pararía a nadie, pero mezclaría unas cuentas de antes de un traspaso con otras de después. Leyendo de una foto no estorba a quien ingresa, y el total es el que hubo en un momento concreto.',
        ],
      },
      {
        titulo: 'Lo escrito espera aparte',
        parrafos: [
          'Si Alba vuelve a leer su fila ve su propio cambio, pero los demás no lo ven hasta que ella confirma, y justo antes de confirmar hay una [comprobación](instantanea/comprobacion).',
        ],
      },
      {
        titulo: 'A los médicos les va peor que antes',
        parrafos: [
          '[Ninguno se entera](caso:la-que-no-se-entera) de lo que hace el otro, y libran los dos en 68 de las 70 mezclas. Con lectura confirmada eran 36. La diferencia son las mezclas en las que uno ya ha empezado y lee la fila del otro cuando este la ha cambiado, porque con lectura confirmada vería «libre» y en la foto sigue poniendo «de guardia».',
        ],
      },
      {
        titulo: 'Durante años pasó por serializable',
        parrafos: [
          'Con una foto no se da ninguna de las tres anomalías que describe la norma, y es una equivocación corriente creer que con eso basta. PostgreSQL llamó `SERIALIZABLE` a este nivel hasta que salió su versión 9.1, y en 2012 Oracle todavía lo hacía.{postgres §2 y §2.1, p. 2}',
        ],
      },
    ],
  },

  'instantanea/fotos': {
    apartados: [
      {
        parrafos: [
          'Las dos cartulinas, la de Alba y la de Bruno, se hicieron casi a la vez y antes de que nadie cambiara nada. Por eso en las dos salen dos personas de guardia.',
        ],
      },
      {
        titulo: 'La foto es un número',
        parrafos: [
          'No hace falta copiar la base de datos. Cada fila guarda los valores que ha tenido, con un número que dice cuándo se confirmó cada uno, y lo único que se queda la transacción es el número por el que se iba cuando empezó. Al leer se busca el valor más nuevo que no lo pase.{critica §4.2, p. 9}',
          'La fila de Alba tiene «de guardia» desde el 0 y «libre» desde el 1. Bruno empezó en el 0, así que lee «de guardia» aunque la cuenta vaya ya por el 5, mientras que quien empiece en el 1 leerá «libre».',
        ],
      },
      {
        titulo: 'Alba se va y en la foto sigue',
        parrafos: [
          'Ella confirma, pero [en la cartulina de Bruno no se mueve nada](caso:la-que-no-se-entera), porque ahí no entra lo que ocurra después. Es justo lo que la hace buena para sacar un informe. Si Bruno [empieza cuando ella ha acabado](caso:una-detras-de-otra), en la suya ya sale solo.',
        ],
      },
      {
        titulo: 'Una transacción abierta toda la tarde',
        parrafos: [
          'Los valores viejos no se pueden tirar mientras quede alguien con una foto en la que salen, así que quien se deja una transacción abierta obliga a guardar todo lo que se haya cambiado desde que empezó.',
        ],
      },
    ],
  },

  'instantanea/comprobacion': {
    apartados: [
      {
        parrafos: [
          'Al confirmar se mira si alguna de las filas que ha escrito esta transacción la ha cambiado otra desde que se hizo la foto, y si la hay, se aborta. Gana la primera que confirma, *first committer wins* en inglés.{critica §4.2, p. 9}',
        ],
      },
      {
        titulo: 'Dos ingresos en la misma cuenta',
        parrafos: [
          'Hay 100 euros y llegan a la vez dos ingresos, de 30 y de 20. Las dos transacciones leen 100 en su foto, una escribe 130 y la otra, 120, y sin comprobación valdría lo que dijera la última y se perdería el otro ingreso. Con ella, la segunda se aborta, vuelve a leer, encuentra 130 y escribe 150.',
        ],
      },
      {
        titulo: 'Con los médicos no salta',
        parrafos: [
          'Una transacción ha cambiado la fila de Alba y la otra, la de Bruno. [No son la misma](caso:la-que-no-se-entera), así que pasan las dos. Lo que tienen en común es lo que han leído, y aquí solo se mira lo escrito.',
        ],
      },
      {
        titulo: 'Una fila puesta para que choquen',
        parrafos: [
          'Se añade una con cuántas personas quedan de guardia, y quien libra tiene que cambiarla también, de modo que [las dos transacciones escriben en el mismo sitio](caso:la-misma-fila). Es uno de los arreglos que se usan cuando ya se sabe cuáles chocan.{postgres §2.2, p. 3}',
          'Con [lectura confirmada](confirmada) esa fila no serviría, porque los dos leerían un dos, los dos escribirían un uno y a nadie le extrañaría.',
        ],
      },
    ],
  },

  'instantanea/final': {
    apartados: [
      {
        parrafos: [
          'Otra vez nadie. Las dos transacciones han confirmado y a ninguna le ha llegado un aviso.',
        ],
      },
      {
        titulo: 'Acaba como la lectura confirmada',
        parrafos: [
          'En la [primera columna](confirmada/final) la base de datos no vigilaba lo leído. Aquí lo ha congelado, y Alba y Bruno han decidido con una imagen que era exacta cuando se hizo sin que [ninguno viera cómo el otro la cambiaba](caso:la-que-no-se-entera).',
        ],
      },
      {
        titulo: 'Volver a mirar antes de escribir',
        parrafos: [
          'Un programa más precavido leería otra vez la fila de la otra persona justo antes de ponerse libre. Con lectura confirmada, algunas noches eso salvaría la guardia, porque si la otra ya ha confirmado se ve el cambio. Con una foto no la salva ninguna, y ya puede mirar diez veces, que le contestarán siempre lo que había al empezar.',
        ],
      },
      {
        titulo: 'Con tres médicos no se nota',
        parrafos: [
          'Pueden librar dos a la vez y sigue quedando uno, así que el programa parece bueno hasta la noche en que solo hay dos. El mismo agujero tiene un banco que te deje una cuenta en negativo mientras la suma de las dos no baje de cero, si sacas de las dos a la vez.{critica §4.2, p. 10}',
        ],
      },
    ],
  },

  serializable: {
    apartados: [
      {
        parrafos: [
          'Esta columna también lee de una foto y tampoco hace esperar. Lo que tiene de más son los [apuntes](serializable/apuntes), que dicen quién ha leído cada fila, y la base de datos los mira cada vez que alguien cambia una.{postgres §3.3, pp. 4-5}',
        ],
      },
      {
        titulo: 'Lo mismo que saldría por turno',
        parrafos: [
          'Promete que el resultado será uno de los que saldrían haciendo las transacciones de una en una, en algún orden, aunque no dice en cuál.{postgres §2, p. 2} Si con lo que llevan hecho ya no existe ningún orden posible, [aborta a una](caso:la-que-apunta). A quien programa le basta entonces con que cada transacción esté bien por separado.',
        ],
      },
      {
        titulo: 'Trece peticiones menos por segundo',
        parrafos: [
          'La misma web de subastas atendió 422, y las instantáneas solas daban 435. Hubo que repetir tres de cada diez mil transacciones.{postgres §8.2, p. 11}',
        ],
      },
      {
        titulo: 'Hay que saber repetir',
        parrafos: [
          'En este nivel cualquier transacción puede volver con un error aunque el programa esté bien, y hay que [lanzarla otra vez entera](caso:bruno-otra-vez). Una aplicación que enseñe ese error en pantalla y se quede tan tranquila no está preparada para usarlo.',
        ],
      },
    ],
  },

  'serializable/apuntes': {
    apartados: [
      {
        parrafos: [
          'El papelito de Bruno está junto a la fila de Alba, y quiere decir que él la ha leído. El de ella está junto a la de él.',
        ],
      },
      {
        titulo: 'Cerrojos que no cierran',
        parrafos: [
          'PostgreSQL los llama cerrojos SIREAD, y quienes los programaron avisan de que el nombre no es muy bueno, porque no paran a nadie.{postgres §3.3, p. 5} Alba puede escribir en su fila con el papelito de Bruno delante, y lo que ocurre entonces es que se traza una [flecha](caso:la-que-apunta).',
        ],
      },
      {
        titulo: 'Duran más que quien los dejó',
        parrafos: [
          'Alba confirma y se marcha, pero alguien que ya había empezado puede cambiar después una fila que ella leyó. Por eso su apunte se guarda hasta que acaben todas las transacciones que coincidieron con la suya.{postgres §3.3, p. 5}',
        ],
      },
      {
        titulo: 'Uno solo para la página entera',
        parrafos: [
          'Un informe que lee un millón de filas dejaría un millón de apuntes, así que PostgreSQL puede cambiar los de muchas filas de una misma página del disco por uno que vale para todas.{postgres §5.2.1, p. 7} Ocupa menos. A cambio parecerá que alguien ha leído una fila que no leyó, solo porque está al lado.',
        ],
      },
    ],
  },

  'serializable/flechas': {
    apartados: [
      {
        parrafos: [
          'Cada flecha dice quién tendría que ir antes. Bruno leyó la fila de Alba cuando todavía ponía «de guardia», así que en cualquier orden de una en una que dé eso él va antes que ella.{postgres §3.1, p. 4}',
        ],
      },
      {
        titulo: 'Él antes que ella y ella antes que él',
        parrafos: [
          'Cuando [escribe Alba](caso:la-que-apunta), la base de datos encuentra el [apunte](serializable/apuntes) de Bruno en esa fila y traza la primera. Luego escribe Bruno en la suya, aparece el de Alba y sale la segunda. No hay ningún orden que cumpla las dos cosas.',
        ],
      },
      {
        titulo: 'Una sola no molesta',
        parrafos: [
          'Si [Bruno solo mira](caso:bruno-solo-mira) no hay más que una flecha, y se cumple poniéndolo a él delante, así que confirman los dos. En lectura repetible, Alba habría tenido que esperar a que él acabase.{postgres §3.3, p. 4}',
        ],
      },
      {
        titulo: 'Con dos flechas seguidas ya se aborta',
        parrafos: [
          'A la base de datos le basta con que a una transacción le llegue una flecha y le salga otra, y no comprueba si entre las dos cierran un círculo.{postgres §3.3, p. 4} Por eso a veces deshace de más. Imagina que Alba mira la fila de Bruno y que, mientras se lo piensa, él cambia el teléfono que hay en la suya y confirma. Después llega Carla, que solo mira la de Alba.',
          'Cuando Alba se ponga libre, a su transacción le llegará una flecha desde la de Carla y le saldrá otra hacia la de Bruno, y con eso se deshace.{postgres §5.4, p. 8} No hacía falta, porque con Carla delante, Alba en medio y Bruno al final cuadra todo.',
        ],
      },
    ],
  },

  'serializable/final': {
    apartados: [
      {
        parrafos: [
          'Bruno, igual que en la [segunda columna](repetible/final). Al escribir ha salido la [segunda flecha](serializable/flechas), y en ese momento su transacción se ha deshecho.',
        ],
      },
      {
        titulo: 'Nadie ha esperado',
        parrafos: [
          'Allí se pararon los dos. Aquí Alba ha escrito y ha confirmado sin enterarse de nada, Bruno tampoco se ha detenido, y lo que se pierde es el trabajo que él llevaba hecho.',
        ],
      },
      {
        titulo: 'Se elige a quien pueda repetir',
        parrafos: [
          'Deshacer a alguien para que vuelva a chocar con la misma transacción en cuanto lo repita sería perder el tiempo. Por eso PostgreSQL espera a que una de las que chocan haya confirmado, y entonces deshace a otra.{postgres §5.4, p. 8} Aquí ha confirmado Alba, así que cuando Bruno [vuelva a empezar](caso:bruno-otra-vez) ella ya estará en su foto, y entre los dos no puede salir ninguna flecha.',
        ],
      },
      {
        titulo: 'Errores que no hacían falta',
        parrafos: [
          'Con tres personas de guardia pueden librar dos y la regla se cumple. Aun así, a una de las dos le llegaría el error, porque la base de datos no sabe que hay una regla ni cuál es. Solo ve que cada una ha leído lo que la otra ha cambiado, y prefiere hacer repetir a quien no hacía falta que dejar pasar una mezcla que no puede explicar.',
        ],
      },
    ],
  },
};
