/**
 * Lo que se lee de cada pieza. Los saldos, los números de los apuntes y lo que queda después de cada corte salen de
 * `ejemplos/registro-y-recuperacion/motor`, el programa del capítulo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  arquitectura: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
  aries: '16_pap_1992_mohan_aries_wal_transaction_recovery',
  notas: '16_gui_2024_cmu_15445_20_database_logging_recovery_notes',
  postgres: 'postgresql-2025-registro-18-1',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  registro: {
    apartados: [
      {
        parrafos: [
          'Es un archivo al que solo se le añade por el final. Cada vez que una transacción cambia algo deja en él un [apunte](registro/apunte), y como se ponen en el orden en que van pasando las cosas, leerlo de izquierda a derecha es ver otra vez todo lo que ha ocurrido. Aquí hay 17, y el último todavía [no ha llegado al disco](registro/pendiente).',
          'El color de cada bloque dice qué página cambia, y es el mismo que llevan las [páginas](memoria/pagina-1). Los amarillos son los de [confirmar](registro/confirma), y los blancos, el [punto de control](registro/punto).',
        ],
      },
      {
        titulo: 'Un traspaso toca dos páginas',
        parrafos: [
          'La transacción 1 pasa 30 euros de Ana a Caro, que no están en la misma. Sin registro habría que llevar las dos al disco antes de contestar, y como serían dos escrituras en dos sitios, un corte entre una y otra haría desaparecer 30 euros.',
          'Con él se escriben tres apuntes, los dos cambios y la confirmación, que son 144 bytes y van todos al final del mismo archivo. Las páginas, que en PostgreSQL ocupan 8192 cada una{postgres «Reliability»}, pueden quedarse en la [memoria](memoria) el tiempo que haga falta.',
        ],
      },
      {
        titulo: 'Crece con cada cambio',
        parrafos: [
          'Mira cómo [se le quita un euro a Ana](caso:un-cambio). En nuestro programa se escribe primero el apunte, porque la página tiene que quedarse con su número.',
          'Con un cambio por segundo, en un mes serían 2 592 000, y a 48 bytes cada uno ocuparían 124 MB. Como no se para nunca, de vez en cuando se hace un [punto de control](registro/punto) y se borra lo que ya no vaya a hacer falta.',
        ],
      },
      {
        titulo: 'Casi nunca lo lee nadie',
        parrafos: [
          'Mientras todo va bien solo se mira si una transacción se arrepiente, y entonces se siguen sus apuntes hacia atrás para devolver lo que cambió. Después de un corte, en cambio, es lo primero que se lee, porque en las páginas del [disco](disco) habrá [cosas de menos](caso:cobrar-de-una-promesa) y [cosas de más](caso:quitar-lo-que-sobra).',
        ],
      },
      {
        titulo: 'Otro registro con el mismo nombre',
        parrafos: [
          'En inglés se llama *log*, igual que las líneas que va dejando un programa para que alguien las lea si falla. De aquellas se puede perder una y no pasa nada. Este lo lee la propia base de datos, y con un apunte de menos se equivocaría en algún saldo.',
        ],
      },
    ],
  },

  'registro/en-el-disco': {
    apartados: [
      {
        parrafos: [
          'Los apuntes del 1 al 16 están sobre la cinta porque ya han llegado al disco, y son los que quedarían si la luz se fuera ahora. El [17](registro/pendiente) sigue en el aire.',
        ],
      },
      {
        titulo: 'Basta con decir «hasta el 16»',
        parrafos: [
          'Se escriben uno detrás de otro, sin saltarse ninguno{arquitectura §6.4, p. 89}, y por eso un solo número dice cuáles están. De las páginas no se puede decir nada parecido, porque [cada una va por su lado](disco).',
          'Si los apuntes pudieran adelantarse, el 16 podría estar en el disco y el 15 no, y al arrancar parecería que la transacción 4 confirmó sin que quedara ni rastro de cuánto dinero había ingresado.',
        ],
      },
      {
        titulo: 'Bajan cuando alguien no puede seguir sin ellos',
        parrafos: [
          'Pasa al [confirmar](registro/confirma), y pasa también cuando va a salir una página [con un número mayor](caso:echar-una-pagina) que el último de la cinta. En los dos casos se escriben todos los que haya pendientes y se espera a que el disco diga que los tiene. Esa espera es lo caro, y se puede [compartir entre varias](caso:confirmar-juntas) transacciones.',
        ],
      },
      {
        titulo: 'Dónde se acaba',
        parrafos: [
          'Al volver de un corte no se sabe cuántos había. Pero cada apunte lleva una suma, que se hace con sus bytes y con la suma del anterior, así que se van leyendo y comprobando, y el registro acaba donde deja de cuadrar. Puede que ahí no haya nada, o que haya uno que [llegó a medias](caso:apunte-a-medias).',
        ],
      },
    ],
  },

  'registro/comienzo': {
    apartados: [
      {
        parrafos: [
          'Al principio del archivo, antes del apunte 1, hay un sitio reservado para un número. Dice en qué apunte empieza el último [punto de control](registro/punto), y aquí es el 5.',
        ],
      },
      {
        titulo: 'Por dónde empezar con la memoria vacía',
        parrafos: [
          'Después de un corte no se sabe cuántos apuntes hay, ni quién estaba trabajando, ni dónde se hizo el último punto. Hace falta algo que esté siempre en el mismo lugar, y el principio de un archivo no se mueve.{aries §5.4, p. 28}',
        ],
      },
      {
        titulo: 'Se cambia al final',
        parrafos: [
          '[Al hacer un punto de control](caso:hacer-el-punto) se espera a que sus cinco apuntes estén en el disco, y solo después se cambia el número, porque al revés un corte entre las dos cosas dejaría aquí escrito el sitio de un punto que no está.',
          'Si [la luz se va antes de cambiarlo](caso:punto-a-medias), sigue valiendo lo que ponía. Se leerán más apuntes de los que hacía falta y las tablas saldrán igual.',
        ],
      },
      {
        titulo: 'Ocho bytes que se escriben encima',
        parrafos: [
          'En el resto del registro no se pisa nunca nada, y aquí sí. No hay peligro de que el número se quede mitad viejo y mitad nuevo, porque un disco escribe siempre sectores enteros, que suelen ser de 512 bytes.{postgres «Reliability»}',
        ],
      },
    ],
  },

  'registro/apunte': {
    apartados: [
      {
        parrafos: [
          'Dice que la transacción 2 ha cambiado el saldo de Caro, que tenía 130 euros y ha pasado a tener 160. Ocupa 48 bytes, como todos.',
        ],
      },
      {
        titulo: 'Qué lleva escrito',
        parrafos: [
          'De qué transacción es, en qué página y en qué hueco está el saldo, el valor viejo y el nuevo. Lleva también el número del apunte anterior de la transacción 2, que es el 11.{aries §4.1, p. 20} El suyo no hace falta escribirlo, porque es el sitio que ocupa en el archivo, y se llama LSN, de *log sequence number*.',
        ],
      },
      {
        titulo: 'Sirve en los dos sentidos',
        parrafos: [
          'De los 130 a los 160 van 30 euros. En una página [a la que le falte](caso:cobrar-de-una-promesa) el cambio se le suman, y para quitarlo se le restan. Saltando del 14 al 11 y del 11 al 2 [se deshace la transacción entera](caso:quitar-lo-que-sobra) sin leer los apuntes de las demás.',
          'Nuestro programa no mira cuánto hay antes de sumar o de restar. Se fía de que el número de la página diga la verdad, y si [el número llega y el saldo no](caso:pagina-a-medias), devuelve dinero que nadie había quitado.',
        ],
      },
      {
        titulo: 'Apuntado y sin confirmar',
        parrafos: [
          'El 14 está a salvo en el disco, y aun así esos 30 euros no valen, porque la transacción 2 no ha llegado a [confirmar](registro/confirma). Al arrancar se rehace de todas formas, y después se deshace.',
          'Parece trabajo perdido, pero el número de una página promete que lleva dentro todo lo suyo hasta ahí, y si se rehiciera el 15 saltándose el 14, la página 1 tendría un 15 que sería mentira. ARIES lo repite todo por orden y al final quita lo que sobre.{aries §3, p. 18}',
        ],
      },
      {
        titulo: 'Deshacer también se apunta',
        parrafos: [
          'Cuando se quitan esos 30 euros se escribe otro, que en la lámina lleva un −14 y que dice además cuál toca después. Así, si [la luz se va otra vez](caso:otro-corte), nadie deshace dos veces lo mismo.{aries §3, p. 19}',
        ],
      },
    ],
  },

  'registro/confirma': {
    apartados: [
      {
        parrafos: [
          'Dice que la transacción 4 ha terminado bien, y nada más. No cambia ningún saldo, y por eso no lleva el color de ninguna página.',
        ],
      },
      {
        titulo: 'La respuesta espera a este apunte',
        parrafos: [
          'A quien ha ingresado 5 euros a Dani se le contesta cuando el 16 está en el disco. Desde entonces el ingreso [no se puede perder](caso:cobrar-de-una-promesa), aunque la página con los 95 euros siga en la memoria.{arquitectura §6.4, p. 89}',
          'La transacción 4 solo ha hecho un cambio, pero si hubiera hecho mil bastaría también con un apunte como este. Si está, valen los mil, y si falta, ninguno.',
        ],
      },
      {
        titulo: 'Un corte justo antes, o justo después',
        parrafos: [
          'Si la luz se va antes de que el 16 llegue al disco, la 4 cuenta como una que se quedó a medias y su ingreso se deshace.',
          'También puede irse cuando el apunte ya ha llegado y la respuesta todavía no ha salido, y entonces el ingreso está hecho y quien lo pidió no lo sabe. Si lo repite sin preguntar, Dani tendrá 5 euros de más. De eso el registro no protege.',
        ],
      },
      {
        titulo: 'Las que caben en un segundo',
        parrafos: [
          'Cada confirmación es una espera al disco. Si dura 5 milisegundos y las transacciones confirman de una en una, en un segundo no caben más de 200, que son 1000 entre 5. Para pasar de ahí, [las que coinciden comparten la misma](caso:confirmar-juntas).{notas §5, p. 5}',
        ],
      },
      {
        titulo: 'En qué se distinguen la 2 y la 4',
        parrafos: [
          'Las dos tienen cambios en el registro. Sin este apunte no habría manera de saber a cuál se le había dicho que sí.',
        ],
      },
    ],
  },

  'registro/punto': {
    apartados: [
      {
        parrafos: [
          'Son cinco apuntes seguidos con una copia de las [dos tablas](memoria/tablas). El 5 dice que empieza y el 9, que ya está entera. En medio, el 6 cuenta que la transacción 2 estaba a medias, y el 7 y el 8, que las páginas 2 y 1 estaban sucias.',
        ],
      },
      {
        titulo: 'Para no leerlo todo',
        parrafos: [
          'Al arrancar hay que saber quién se quedó a medias y qué páginas pueden estar anticuadas. Leyendo desde el apunte 1 se averigua siempre, pero cada día se tardaría más. Con la copia [se empieza en el 5](caso:quitar-lo-que-sobra) y solo hay que corregirla con lo que venga detrás.{arquitectura §6.4, pp. 90-91}',
        ],
      },
      {
        titulo: 'Sin parar a nadie',
        parrafos: [
          'Para [hacerlo](caso:hacer-el-punto) no se espera a que acaben las transacciones ni se lleva ninguna página al disco. Se copian las tablas tal como están mientras los demás siguen trabajando, y a eso se le llama punto de control difuso, *fuzzy checkpoint* en inglés.{aries §5.4, p. 28}',
        ],
      },
      {
        titulo: 'Lo de antes todavía hace falta',
        parrafos: [
          'Es fácil pensar que un punto de control deja en el disco todo lo anterior. Este no escribe ninguna página, y como la 2 estaba sucia desde el apunte 2, para rehacer hay que empezar por el 2 aunque el punto esté en el 5.',
        ],
      },
      {
        titulo: 'Sin el 9 no cuenta',
        parrafos: [
          'Un corte [a mitad de los cinco](caso:punto-a-medias) lo deja inservible, y no pasa nada, porque en el [comienzo del archivo](registro/comienzo) sigue escrito el anterior.',
        ],
      },
    ],
  },

  'registro/pendiente': {
    apartados: [
      {
        parrafos: [
          'La transacción 5 le ha quitado un euro a Ana. El apunte está hecho, pero solo en la memoria, y por eso en la lámina se queda en el aire, encima del sitio que va a ocupar.',
        ],
      },
      {
        titulo: 'Nadie lo necesita todavía',
        parrafos: [
          'La 5 no ha confirmado y la [página 0](memoria/pagina-0) no tiene que salir. Escribirlo ahora costaría una espera, y es mejor que baje con los que vengan detrás.',
        ],
      },
      {
        titulo: 'Qué lo hace bajar',
        parrafos: [
          'Lo más normal es que haya que [echar la página 0](caso:echar-una-pagina), que ya lleva dentro este cambio. También bajaría si [confirmase cualquiera](caso:confirmar-juntas), aunque fuera otra transacción, porque los apuntes no se adelantan unos a otros.',
        ],
      },
      {
        titulo: 'Perderlo no es grave',
        parrafos: [
          'Si la luz se va ahora desaparece, y no hay nada que arreglar, porque el euro solo se había quitado en la memoria. En el disco Ana sigue teniendo 70, como si la 5 no hubiera existido.',
          'Si el corte lo pilla [llegando al disco](caso:apunte-a-medias), su suma no cuadra y pasa lo mismo. El siguiente apunte ocupará su sitio y será otro 17.',
        ],
      },
      {
        titulo: 'La página no puede llegar antes que él',
        parrafos: [
          '[Sácala sin mirar](caso:sin-mirar) y verás que el disco se queda con un euro de menos, sin nada en el registro que lo cuente.',
        ],
      },
    ],
  },

  memoria: {
    apartados: [
      {
        parrafos: [
          'Aquí es donde se trabaja con las páginas. En la lámina caben dos y las demás esperan en el [disco](disco), pero en una base de datos de verdad caben miles o millones. En inglés se llama *buffer pool*.',
        ],
      },
      {
        titulo: 'Un disco no deja cambiar un saldo suelto',
        parrafos: [
          'Hay que leer la página, cambiarla y escribirla entera, y esperar las dos veces. Teniéndola en la memoria se espera una, al traerla, y después se cambia las veces que haga falta y se escribe cuando convenga.',
        ],
      },
      {
        titulo: 'Para que entre una tiene que salir otra',
        parrafos: [
          'Nuestro programa echa a [la que lleva más tiempo sin usarse](caso:sale-sin-esperar). Si nadie la ha cambiado, se pone la nueva encima y ya está, porque en el disco hay otra igual.',
          'Si está sucia, antes hay que escribirla, aunque el cambio sea de alguien que no ha confirmado. A eso se le llama robar la página.{arquitectura §6.4, p. 89} Quien no quiera robar tiene que guardar en la memoria todo lo que cambie una transacción hasta que acabe, y una que toque un millón de filas quizá no quepa.{notas §2, p. 2}',
        ],
      },
      {
        titulo: 'Con un corte se vacía',
        parrafos: [
          'Se van las páginas, las [tablas](memoria/tablas) y los apuntes que no habían bajado, así que lo que quieras salvar tiene que haber llegado antes al [registro del disco](registro/en-el-disco).',
        ],
      },
    ],
  },

  'memoria/pagina-1': {
    apartados: [
      {
        parrafos: [
          'Caro tiene 160 euros y Dani, 95. El bloque de la derecha lleva el número del último apunte que la ha cambiado, el 15, y ese es el LSN de la página.{aries §4.2, p. 20}',
        ],
      },
      {
        titulo: 'Está sucia, y no le pasa nada malo',
        parrafos: [
          'Lleva dos cambios, el del 14 y el del 15, que [su copia del disco](disco/pagina-1) no tiene. En cuanto se escriba volverá a estar limpia.',
        ],
      },
      {
        titulo: 'Dos dueños en la misma hoja',
        parrafos: [
          'Los 30 euros de Caro son de la transacción 2, que sigue a medias, y los 5 de Dani son de la 4, que ya ha confirmado. La hoja se escribe entera o no se escribe. Si sale, llega al disco algo sin confirmar, y si se queda, falta algo que se había prometido.',
          'Por eso el registro tiene que valer para [poner lo que falte](caso:cobrar-de-una-promesa) y para [quitar lo que sobre](caso:quitar-lo-que-sobra). Teniendo las dos cosas, la página puede salir cuando sea.',
        ],
      },
      {
        titulo: 'Un 15 no son quince cambios',
        parrafos: [
          'Quiere decir que lleva dentro todo lo suyo hasta ese apunte, y de los quince primeros solo son suyos el 3, el 10, el 14 y el 15, que tienen su color.',
          'También dice que podría salir ahora mismo, porque el registro del disco llega hasta el 16 y con eso la [comprobación](compuerta) se cumple.',
        ],
      },
    ],
  },

  'memoria/pagina-0': {
    apartados: [
      {
        parrafos: ['Ana tiene 69 euros y Bea, 120. Su LSN es 17, el más alto de la lámina.'],
      },
      {
        titulo: 'Hace un momento estaba limpia',
        parrafos: [
          '[Acababa de subir del disco](caso:sale-sin-esperar), con el LSN 11 y los mismos saldos que [la de abajo](disco/pagina-0), y ha dejado de ser igual [al quitarle un euro a Ana](caso:un-cambio). La de abajo no se ha enterado.',
        ],
      },
      {
        titulo: 'Va por delante del registro',
        parrafos: [
          'En la lámina hay cinco copias de páginas, contando las del disco, y esta es la única con un número mayor que 16. Si hiciera falta su sitio, la [compuerta](compuerta) no la dejaría salir hasta que [bajara el apunte 17](caso:echar-una-pagina).',
        ],
      },
      {
        titulo: 'Un euro que falta para siempre',
        parrafos: [
          '[Sin esa espera](caso:sin-mirar) llegan al disco los 69 euros, y si después se va la luz, el apunte 17 no ha existido nunca para nadie. La recuperación deja bien todo lo demás, y el saldo de Ana se queda como está.',
        ],
      },
    ],
  },

  'memoria/tablas': {
    apartados: [
      {
        parrafos: [
          'Son dos listas que se llevan al día con cada cambio. A la izquierda están las transacciones a medias, con su último apunte, que para la 2 es el 14 y para la 5, el 17. A la derecha están las páginas sucias, con el primer apunte que le falta a su copia del disco.{aries §4.3 y §4.4, p. 21}',
        ],
      },
      {
        titulo: 'Quién entra y quién sale',
        parrafos: [
          '[Un cambio](caso:un-cambio) pone a su transacción en la primera lista, o le pone el número nuevo si ya estaba. A la página la añade a la segunda, y si ya estaba no toca nada, porque lo que interesa saber es desde cuándo está sucia. De la primera se sale al confirmar, y de la segunda, cuando la página se escribe en el disco.',
        ],
      },
      {
        titulo: 'En la página pone 15, y aquí, 14',
        parrafos: [
          'El 15 es el último cambio que la [página 1](memoria/pagina-1) lleva dentro. El 14 es el primero que le falta al disco, y por ahí habría que empezar a rehacer, porque empezando por el 15 se quedaría fuera el de Caro.',
        ],
      },
      {
        titulo: 'Se rehacen después del corte',
        parrafos: [
          'Se coge la copia del [punto de control](registro/punto) y [se corrige](caso:quitar-lo-que-sobra) con los apuntes que vienen detrás. La primera lista dice a quién hay que deshacer, y la segunda, desde dónde rehacer.',
          'En la segunda pueden salir páginas que ya estaban bien. La 2 se escribió después del punto de control, pero como eso no se apunta en ningún sitio, ahí sigue. No importa, porque antes de rehacer se mira su LSN. Lo peligroso sería que faltara alguna.',
        ],
      },
    ],
  },

  compuerta: {
    apartados: [
      {
        parrafos: [
          'Antes de escribir una página en el disco se comparan dos números. Uno es el LSN de la página que quiere salir, y el otro, el último apunte que ha llegado al disco, que es el que dice el letrero.',
        ],
      },
      {
        titulo: 'Un 12 pasa y un 17 espera',
        parrafos: [
          'La página 2 lleva un 12 y el registro ya va por el 16, así que [sale sin esperar](caso:sale-sin-esperar). La 0 lleva un 17, y [antes hay que escribir el registro](caso:echar-una-pagina).',
        ],
      },
      {
        titulo: 'La regla que le da nombre a todo esto',
        parrafos: [
          'Es la primera del registro de escritura anticipada, y sirve para que en el disco no haya nunca un cambio que nadie sepa explicar.{arquitectura §6.4, p. 88} [Sin ella](caso:sin-mirar) se pierde un euro.',
          'El programa del capítulo la quita y corta la luz en todos los pasos de una historia más larga que esta. De los 248 cortes, hay 100 en que los saldos acaban mal.',
        ],
      },
      {
        titulo: 'No pregunta quién ha confirmado',
        parrafos: [
          'Con el 17 ya en el disco, la página 0 sale con el cambio de la 5, que sigue a medias. No hace falta saber más, porque con ese apunte se le puede devolver el euro a Ana.',
        ],
      },
      {
        titulo: 'Quien escribe las páginas no sabe de transacciones',
        parrafos: [
          'Le basta con mirar un número en la página y otro en el registro. Las que salen sin esperar no lo notan.',
        ],
      },
    ],
  },

  disco: {
    apartados: [
      {
        parrafos: [
          'Aquí están las tres páginas de la base de datos, cada una como estaba la última vez que se escribió.',
        ],
      },
      {
        titulo: 'De quién son los 35 euros que faltan',
        parrafos: [
          'La página 1 va por el apunte 10, la 0 por el 11 y la 2 por el 12, así que juntas no son el banco de ningún momento. Por eso los seis saldos suman 35 euros de menos.',
          'Cinco son [los de Dani](disco/pagina-1), que están en el apunte 15. Los otros 30 iban para Caro. La transacción 2 ha sacado [50 de la cuenta de Eva](disco/pagina-2), y de esos aquí solo han llegado [los 20 de Bea](disco/pagina-0). Los de Caro están en el 14.',
        ],
      },
      {
        titulo: 'Se deja así a propósito',
        parrafos: [
          'En el [registro](registro/en-el-disco) está todo lo necesario para arreglarlo. Tenerlas siempre al día costaría escribirlas cada vez que alguien confirma, y esperar a que llegasen todas.',
        ],
      },
      {
        titulo: 'La copia nueva pisa a la vieja',
        parrafos: [
          'Cada página vuelve al sitio del que se leyó, y la de antes desaparece.{aries §1.1, p. 4} Si la luz se va mientras se escribe puede llegar [solo un trozo](caso:pagina-a-medias), y eso el registro que hemos visto no lo arregla. PostgreSQL se protege guardando cada cierto tiempo una copia entera de la página en el registro, antes de cambiarla en el disco.{postgres «Reliability»}',
        ],
      },
    ],
  },

  'disco/pagina-0': {
    apartados: [
      {
        parrafos: ['Ana tiene 70 euros y Bea, 120. Su LSN es 11.'],
      },
      {
        titulo: 'Un dinero sin confirmar',
        parrafos: [
          'Los 20 euros de más de Bea se los dio la transacción 2, que sigue a medias. Han llegado al disco porque hizo falta el sitio de la página y hubo que echarla, y la [compuerta](compuerta) la dejó salir porque el apunte 11 ya estaba abajo.',
        ],
      },
      {
        titulo: 'El 11 dice lo que había antes',
        parrafos: [
          'Bea tenía 100. [Al arrancar](caso:quitar-lo-que-sobra) se trae la página, se le quitan los 20 de más y se apunta con el 18, que es el número con el que volverá al disco.',
        ],
      },
      {
        titulo: 'No valía esperar a que la 2 acabase',
        parrafos: [
          'Podía tardar horas, y si varias transacciones van cambiando filas de la misma página, quizá no llegue nunca un momento en que todo lo que tiene esté confirmado.{aries §2, p. 14}',
        ],
      },
      {
        titulo: 'El peor sitio por el que se puede partir',
        parrafos: [
          'Un corte mientras se escribe puede dejar [el número nuevo con los saldos viejos](caso:pagina-a-medias). El LSN es lo que se mira para saber qué le falta a la página, y en ese caso miente.',
        ],
      },
    ],
  },

  'disco/pagina-1': {
    apartados: [
      {
        parrafos: [
          'Caro tiene 130 euros y Dani, 90. Su LSN es 10, así que le faltan dos apuntes, el 14 y el 15.',
        ],
      },
      {
        titulo: 'Cinco euros prometidos que no están',
        parrafos: [
          'A quien se los ingresó a Dani se le ha dicho que estaba hecho. Es lo normal, porque al [confirmar](registro/confirma) se espera al registro, y la página ya se escribirá.',
          'Si hubiera que escribir las páginas en cada confirmación, esta se habría escrito ya tres veces, con la transacción 1, con la 3 y con la 4. Se ha escrito una.',
        ],
      },
      {
        titulo: 'Le falta lo que pase de 10',
        parrafos: [
          'De los apuntes de esta página, el 3 y el 10 ya están dentro. El 14 y el 15 tienen un número mayor que el suyo, así que [se vuelven a hacer](caso:cobrar-de-una-promesa).{aries §3, p. 18}',
        ],
      },
      {
        titulo: 'Otro corte mientras se rehace',
        parrafos: [
          'Se empieza otra vez desde el principio. Si la página no había llegado a escribirse, sigue diciendo 10 y se le hace lo mismo, y si había llegado, dice 15 y se la deja como está. Sin ese número, los 5 euros se podrían sumar dos veces.',
        ],
      },
    ],
  },

  'disco/pagina-2': {
    apartados: [
      {
        parrafos: [
          'Eva tiene 50 euros y Fran, 110. Su LSN es 12, y como después no hay ningún apunte que la cambie, está al día.',
        ],
      },
      {
        titulo: 'Al día y mal',
        parrafos: [
          'Los 10 euros de más de Fran se los pasó la transacción 3, que confirmó, y los 50 que le faltan a Eva se los quitó la 2, que no ha confirmado. En la misma hoja hay un cambio que se tiene que quedar y otro que hay que quitar.',
          'El LSN dice que a la página no le falta nada, pero de si lo que lleva vale o no vale no dice una palabra. Para eso hay que mirar quién [confirmó](registro/confirma).',
        ],
      },
      {
        titulo: 'Quitar uno sin tocar el otro',
        parrafos: [
          'El apunte 2 dice que el saldo era el de Eva y que tenía 100. Con eso [se le devuelven los 50](caso:quitar-lo-que-sobra), y el de Fran no se toca. Poniendo otra vez la página entera como estaba antes, Fran se quedaría sin sus 10 euros.',
        ],
      },
      {
        titulo: 'La última en arreglarse',
        parrafos: [
          'Lo de la transacción 2 se deshace hacia atrás, y este fue su primer cambio. Si [la luz se va antes de llegar aquí](caso:otro-corte), al volver se sigue por donde se iba.',
        ],
      },
    ],
  },
};
