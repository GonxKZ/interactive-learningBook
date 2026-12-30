/**
 * Lo que se lee de cada pieza. Lo que queda después de cada corte y de cada negativa es lo que da la saga de
 * `ejemplos/patrones-de-la-nube/viaje`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  sagas: '16_pap_1987_garcia_molina_salem_sagas_sigmod',
  guia: '16_gui_2026_microsoft_cloud_pattern_saga',
  compensar: '16_gui_2026_microsoft_cloud_pattern_compensating_transaction',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  coordinador: {
    apartados: [
      {
        parrafos: [
          'La ficha de cobre es un programa. Tiene la lista de los cinco pasos del viaje de Ana, los pide de uno en uno, y no pide el siguiente hasta que le contestan del anterior.',
        ],
      },
      {
        titulo: 'Tres bases de datos que no se conocen',
        parrafos: [
          'Un viaje toca la de la compañía aérea, la del hotel y la del banco, y ninguna de las tres puede abrir una transacción que incluya a las otras. Cada una ve solo su trozo, así que alguien tiene que saber que ese asiento, esa cama y ese cobro son de lo mismo.',
        ],
      },
      {
        titulo: 'El peor momento para apagarse',
        parrafos: [
          'Imagina que el ordenador se apaga [justo después de cobrar](caso:corte). El viaje se queda donde estaba, y los servicios no saben que hay algo a medias. Al volver a arrancar, el coordinador no se acuerda de nada, así que lee [la libreta](coordinador/registro) y sigue por donde ponga.',
          'Mientras está apagado no avanza ningún viaje, y eso es lo que se paga por que mande uno.{guia «Orchestration»}',
        ],
      },
    ],
  },

  'coordinador/registro': {
    apartados: [
      {
        parrafos: [
          'La libreta dice cuántos pasos se han dado y, en la página de la derecha, hacia dónde se va. La maleta está en el paso al que se ha llegado de verdad, y casi siempre coinciden.',
        ],
      },
      {
        titulo: 'La libreta va un poco por detrás',
        parrafos: [
          'Primero contesta el servicio y después se apunta, y como son dos bases de datos y no se puede escribir en las dos a la vez, siempre hay un momento en el que el paso está dado y aquí no consta. Si [el corte cae ahí](caso:corte), pone 2 con [el dinero](pivote) ya cobrado.',
          'Apuntando antes sería peor, porque un corte en ese momento dejaría escrito que el hotel está reservado, y nadie volvería a pedirlo.',
        ],
      },
      {
        titulo: 'Pedirlo dos veces y pagar una',
        parrafos: [
          'Al volver se pide otra vez el paso que falta. El pedido lleva su nombre, `ana-T3`, y el banco, que guarda los que ya ha hecho, ve que ese está y contesta que sí sin cobrar. [Si no lo mirase](caso:sin-clave), a Ana le quitarían 600 euros por un viaje de 300.',
        ],
      },
      {
        titulo: 'Con un número y un sentido basta',
        parrafos: [
          'Después de un corte se mira cuál fue el último paso que se dio, y si hay que cancelar se va desde ese hacia atrás.{sagas §4, pp. 5-6}',
        ],
      },
    ],
  },

  compensables: {
    apartados: [
      {
        parrafos: [
          'El vuelo y el hotel están en alto, sobre la base verde, y por delante les pasa [un camino de vuelta](compensaciones), porque lo que hacen los dos se puede anular con otra operación.{guia «Key concepts in the Saga pattern»}',
        ],
      },
      {
        titulo: 'Por qué van delante del pago',
        parrafos: [
          'Los dos pueden decir que no, porque los aviones se llenan y los hoteles también. [Si no quedan habitaciones](caso:hotel-lleno) se cancela el vuelo, y a Ana no se le ha cobrado nada. Con el hotel detrás del pago habría que devolverle el dinero.',
        ],
      },
      {
        titulo: 'Los demás ya ven un asiento menos',
        parrafos: [
          'Cada paso confirma en su base de datos y suelta los cerrojos sin esperar a los que vienen detrás, así que la reserva la ve todo el mundo, aunque dentro de un minuto el banco diga que no y se cancele.{sagas §1, p. 2}',
          'Con una sola transacción para todo no pasaría. A cambio, el asiento, la cama y la cuenta de Ana estarían cerrados para los demás hasta que terminara el último paso.',
        ],
      },
    ],
  },

  'compensables/vuelo': {
    apartados: [
      {
        parrafos: [
          'La compañía aérea aparta un asiento, el de cobre, y lo confirma en su base de datos. De diez quedan nueve.',
        ],
      },
      {
        titulo: 'Dos personas no se llevan el mismo',
        parrafos: [
          'Mirar si queda alguno y quitarlo van en la misma transacción, que es de las corrientes, porque todo está en una sola base de datos.',
        ],
      },
      {
        titulo: 'Ya no se puede abortar',
        parrafos: [
          'La transacción de la compañía ha terminado, y para ella ese asiento ya no está libre. Si dentro de un rato [el banco rechaza la tarjeta](caso:no-paga), no hay nada a medias que tirar, y lo que queda es pedirle [otra operación](compensaciones) que lo ponga de nuevo a la venta.',
        ],
      },
    ],
  },

  'compensables/hotel': {
    apartados: [
      {
        parrafos: [
          'Aquí se aparta una cama, en la base de datos del hotel, y no se pide hasta que [el vuelo](compensables/vuelo) está confirmado.',
        ],
      },
      {
        titulo: 'Un hotel lleno no hay que cancelarlo',
        parrafos: [
          '[Dice que no](caso:hotel-lleno) sin haber cambiado nada. En la libreta sigue poniendo que va un paso, y desde ese se vuelve.',
        ],
      },
      {
        titulo: 'Se puede buscar otro',
        parrafos: [
          'Que un paso falle no obliga a cancelar el viaje. A casi todo el mundo le parece mejor otro hotel que quedarse sin avión, y se le puede preguntar a Ana.{compensar «Solution»} El coordinador de aquí no pregunta, y vuelve atrás a la primera negativa.',
        ],
      },
      {
        titulo: 'Los dos a la vez',
        parrafos: [
          'El vuelo y el hotel no se necesitan el uno al otro, así que se podrían pedir juntos y Ana esperaría menos. Pero en [la libreta](coordinador/registro) ya no bastaría un número, porque un 1 no diría cuál de los dos ha salido.',
        ],
      },
    ],
  },

  compensaciones: {
    apartados: [
      {
        parrafos: [
          'El camino de vuelta tiene una parada delante de cada paso que se puede deshacer. En C2 se cancela el hotel y en C1, el vuelo.',
        ],
      },
      {
        titulo: 'En qué se diferencia de abortar',
        parrafos: [
          'Abortar es dejar los valores que había antes. Cancelar la reserva es sumar un asiento a los que haya ahora, que pueden ser menos, porque otros habrán reservado entre medias.{sagas §1, p. 2} En la base de datos de la compañía quedan las dos cosas, la reserva y su cancelación.',
        ],
      },
      {
        titulo: 'Se empieza por la última',
        parrafos: [
          'Cuando [no se puede pagar](caso:no-paga) se cancela primero el hotel y luego el vuelo.{sagas §1, p. 2} En este viaje daría igual, pero hay otros en que conviene empezar por lo más delicado.{compensar «Problems and considerations»}',
        ],
      },
      {
        titulo: 'Tampoco salen siempre',
        parrafos: [
          'Una compensación es otro mensaje a otra máquina, y [el hotel puede no contestar](caso:no-se-puede-cancelar). Se repite, con su clave para que no sume dos veces, y mientras no salga, la cama sigue apartada para alguien que no va a dormir en ella. Si no sale nunca, hace falta [una persona](persona).',
        ],
      },
    ],
  },

  pivote: {
    apartados: [
      {
        parrafos: [
          'El banco contesta en la pantalla. Si pone «sí», aparecen los 300 euros y la maleta baja el escalón, y desde ahí no se vuelve.',
        ],
      },
      {
        titulo: 'El último sitio donde un «no» sale barato',
        parrafos: [
          'Con [la tarjeta rechazada](caso:no-paga) no se ha cobrado nada, y lo que ya estaba hecho tiene [su camino de vuelta](compensaciones).',
        ],
      },
      {
        titulo: 'Por qué está en medio',
        parrafos: [
          'Si el pago fuera el primero, cada hotel lleno sería una devolución, y si fuera el último, Ana tendría un billete antes de haber pagado. Delante va lo que puede decir que no y se puede anular, y detrás, lo que acaba saliendo si se insiste.',
        ],
      },
      {
        titulo: 'Un cobro también se podría devolver',
        parrafos: [
          'El sitio del que no se vuelve lo elige quien diseña la saga, y puede ser el último paso que todavía se podría anular.{guia «Key concepts in the Saga pattern»} Aquí se ha puesto en el pago porque devolver el dinero es otra operación con sus propios plazos, y con todo ya apartado sale mejor terminar el viaje.',
        ],
      },
    ],
  },

  reintentables: {
    apartados: [
      {
        parrafos: [
          'El billete y el correo están abajo, después del escalón, y delante no tienen camino. Encima de cada uno hay un hilo que sale y vuelve al mismo sitio, porque si fallan se repiten.',
        ],
      },
      {
        titulo: 'Solo pueden fallar de una manera',
        parrafos: [
          'Que digan que no ya no puede ser, porque el asiento está apartado y el viaje cobrado. Lo que puede ocurrir es que no contesten, y si [el servicio está caído](caso:no-contesta) se insiste hasta que vuelva.',
        ],
      },
      {
        titulo: 'Insistir sin hacerlo dos veces',
        parrafos: [
          'Cuando no llega la respuesta no se sabe si [el billete](reintentables/billete) se ha emitido o si se ha perdido el pedido por el camino. Por eso se pide otra vez con la misma clave, y si ya estaba hecho contestan con el que hay. Un paso que no aguante que lo repitan no puede ir aquí.{guia «Key concepts in the Saga pattern»}',
        ],
      },
    ],
  },

  'reintentables/billete': {
    apartados: [
      {
        parrafos: [
          'La reserva pasa a ser un billete con el nombre de Ana. El asiento es el mismo que se apartó en [el primer paso](compensables/vuelo).',
        ],
      },
      {
        titulo: 'Pagado y sin billete',
        parrafos: [
          'Es [el momento más incómodo del viaje](caso:no-contesta), porque hacia atrás no se puede ir y hacia delante depende de otra máquina. Se repite cada vez más espaciado, para no echarle encima más trabajo a un servicio que quizá está caído por tener demasiado.',
          'A Ana conviene decirle lo que hay, que está pagado y que el billete llegará.',
        ],
      },
      {
        titulo: 'Fallar una vez es lo normal',
        parrafos: [
          'Pasa hasta en [el viaje que sale bien](caso:sale). A la primera no contesta, a la segunda sí, y no se entera nadie.',
        ],
      },
    ],
  },

  'reintentables/correo': {
    apartados: [
      {
        parrafos: [
          'Es lo último que se hace, con el número del [billete](reintentables/billete) dentro. Va al final porque de todo el viaje es lo único que no se puede cancelar.',
        ],
      },
      {
        titulo: 'Mandarlo antes del pago',
        parrafos: [
          'A Ana [le llegaría que su viaje está hecho](caso:correo-antes) sin que el banco hubiera contestado. Si luego dice que no, se cancelan el hotel y el vuelo, pero el correo sigue en el buzón. Se puede mandar otro que lo explique{sagas §9, p. 9}, y nada más.',
        ],
      },
      {
        titulo: 'Le pueden llegar dos iguales',
        parrafos: [
          'La clave protege lo que se guarda en una base de datos, y un correo sale de ella. Si el servicio se apaga después de mandarlo y antes de apuntarlo, al volver lo manda otra vez. No hay manera de evitarlo del todo, y se prefiere eso a que no le llegue ninguno.',
        ],
      },
    ],
  },

  persona: {
    apartados: [
      {
        parrafos: [
          'Es alguien del equipo, que recibe un aviso cuando algo no sale ni repitiéndolo. Está al pie del camino de vuelta y va adonde esté el atasco.',
        ],
      },
      {
        titulo: 'Cuando insistir ya no sirve',
        parrafos: [
          'La llaman si [el servicio de billetes no vuelve](caso:no-contesta) después de muchos intentos, y también si [no hay forma de cancelar el hotel](caso:no-se-puede-cancelar). En el segundo caso no hay otra salida, porque detrás de una compensación no hay otra compensación.',
        ],
      },
      {
        titulo: 'Lo que tiene que decir el aviso',
        parrafos: [
          'Qué viaje es, en qué paso está y qué ha fallado.{compensar «Solution» y «Example»} Las dos primeras cosas están en [la libreta](coordinador/registro), y cuando lo arregla, la saga sigue sola desde ahí.',
        ],
      },
      {
        titulo: 'No corre tanta prisa como parece',
        parrafos: [
          'Una transacción parada tendría cogidos los cerrojos, y todo lo que tocara esos datos estaría esperando. Una saga parada no tiene ninguno, y los demás viajes siguen mientras alguien mira qué pasa con este.{sagas §6, p. 7}',
        ],
      },
    ],
  },
};
