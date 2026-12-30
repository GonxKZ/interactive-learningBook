/**
 * Lo que se lee de cada pieza. Las marcas y las esperas son las que da `confirma`, de
 * `ejemplos/transacciones-distribuidas/relojes`, con un reloj que se equivoca lo que se dice en cada caso.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  spanner: '16_pap_2012_corbett_dean_spanner_google_osdi',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  hora: {
    apartados: [
      {
        parrafos: [
          'La ventana rosa señala la hora que es de verdad, en milisegundos contados desde que se confirma tu ingreso. Tú la estás viendo, pero las dos máquinas no la ven nunca.',
        ],
      },
      {
        titulo: 'Cada reloj se va por su lado',
        parrafos: [
          'Un ordenador lleva dentro un reloj de cuarzo, que adelanta o atrasa un poco. Google cuenta con que se desvíe hasta 200 microsegundos cada segundo{spanner §3, p. 5}, y en medio minuto son 6 ms.',
          'Preguntar la hora por la red ayuda, pero no la deja exacta, porque la respuesta tarda en llegar y, mientras viaja, la hora ya ha cambiado.',
        ],
      },
      {
        titulo: 'Con dos máquinas hace falta',
        parrafos: [
          'Una máquina sola sabe en qué orden ha hecho las cosas, porque las ha hecho ella. Aquí la primera transacción la confirma Madrid y la segunda, Bogotá, y si cada una apunta la hora de su reloj, [la que ha ocurrido después puede quedar delante](caso:sin-esperar).',
          'La hora exacta no se puede tener. Lo que sí se puede saber es [entre qué dos horas está](primera/intervalo), y resulta que con eso basta.',
        ],
      },
    ],
  },

  primera: {
    apartados: [
      {
        parrafos: [
          'Ingresas dinero en tu cuenta, que está en Madrid. Tu hermana vive en Bogotá, tiene allí la suya, y habéis quedado en que no saque nada hasta que la avises. Mientras no se confirma, la transacción se puede echar atrás, y la confirma la máquina de Madrid, en el 0.',
          'El saldo nuevo no borra el viejo. Se guarda al lado, con una hora puesta, que es [su marca](primera/marca).',
        ],
      },
      {
        titulo: 'Lo que tiene que cumplir esa marca',
        parrafos: [
          'Si una transacción ha terminado antes de que empiece otra, su marca tiene que ser menor.{spanner §4.1.2, p. 7} Con estas dos cuesta más que con otras, porque cada una toca una cuenta distinta y la confirma una máquina de otro continente.',
        ],
      },
      {
        titulo: 'Madrid se apaga a mitad',
        parrafos: [
          'La decisión y su marca se escriben también en otras máquinas, que tienen copia de la cuenta. [Cuando Madrid se apaga en el 4](caso:se-apaga-madrid) ya les han llegado, así que una de ellas termina lo que faltaba. Antes tiene que asegurarse de que Madrid ya no manda, y eso puede tardar hasta diez segundos{spanner §4.1.1, p. 6}, de manera que el 5 ha pasado de sobra y no hay que esperar.',
          'Si se hubiera apagado antes de que llegaran, el ingreso no estaría hecho, y nadie había dicho que lo estuviera. En los dos casos quien se queda a medias eres tú, que no sabes en qué ha quedado hasta que vuelves a preguntar.',
        ],
      },
    ],
  },

  'primera/intervalo': {
    apartados: [
      {
        parrafos: [
          'Madrid pregunta la hora y le contestan con dos, la más temprana que puede ser y la más tardía. Son las dos mordazas, en el −3 y en el 5. [La de verdad](hora) está entre las dos, y Madrid no sabe en qué punto.',
        ],
      },
      {
        titulo: 'De dónde salen el −3 y el 5',
        parrafos: [
          'Su reloj marca un 1 y puede equivocarse en 4 ms, hacia un lado o hacia el otro, así que la más temprana es 1 − 4 = −3 y la más tardía, 1 + 4 = 5.',
          'Esos 4 van cambiando. [Recién puesto en hora, el margen es de 1 ms](caso:crece-el-margen), y crece 0,2 cada segundo que pasa, por si el cuarzo se está desviando todo lo que puede. A los quince segundos ha llegado a 4.{spanner §3, pp. 5-6}',
        ],
      },
      {
        titulo: 'Sin red, el margen no para de crecer',
        parrafos: [
          'Cada 30 segundos Madrid pregunta a varias máquinas que llevan un receptor GPS o un reloj atómico, y el margen vuelve a bajar a 1. Si no le contesta ninguna sigue subiendo.{spanner §3, p. 6} Al minuto va por 13 ms, y todo lo que se confirme en Madrid tarda más, aunque las marcas siguen saliendo en orden.',
        ],
      },
      {
        titulo: 'Contestar con dos horas',
        parrafos: [
          'Un reloj corriente da una sola hora, que casi siempre está un poco mal, y quien la recibe no se entera. Con dos, lo que se contesta es verdad, y además se ve cuánto falta por saber.',
        ],
      },
    ],
  },

  'primera/marca': {
    apartados: [
      {
        parrafos: [
          'Es la hora que se guarda con el saldo nuevo. De las dos que le han contestado, Madrid se queda con la más tardía, el 5.',
        ],
      },
      {
        titulo: 'Por qué la más tardía',
        parrafos: [
          'De todas las que caben entre las dos mordazas, es la única de la que se puede asegurar que no ha pasado. Con la del medio, un reloj atrasado pondría una hora ya pasada, y otra transacción que acabara de terminar en otro sitio podría llevar una mayor.',
        ],
      },
      {
        titulo: 'Una hora que está por llegar',
        parrafos: [
          '[Al poner la clavija en el 5](caso:el-orden), la ventana sigue en el 0. El saldo lleva puesta una hora que todavía no es, y si se enseñara ahora alguien lo vería antes de tiempo, que es lo que evita [la espera](primera/espera). Cuanto menor es el margen, [más cerca del 0 cae la marca](caso:crece-el-margen) y menos rato falta.',
        ],
      },
      {
        titulo: 'Dos seguidas en Madrid',
        parrafos: [
          'La misma máquina no repite marca ni la pone hacia atrás. Si al confirmar otra le saliera también un 5, le pondría una mayor.{spanner §4.2.1, p. 8}',
        ],
      },
    ],
  },

  'primera/espera': {
    apartados: [
      {
        parrafos: [
          'Madrid mira el reloj una y otra vez hasta que la hora más temprana pasa del 5. Ahí ya puede asegurar que el 5 ha quedado atrás, también en Bogotá.',
        ],
      },
      {
        titulo: 'Por qué son ocho',
        parrafos: [
          'La hora más temprana empieza en −3 y tiene que llegar al 5. Son 8 ms, lo mismo que hay entre una mordaza y la otra, y dos veces el margen.{spanner §4.2.1, p. 8} Por eso el canal que se va llenando al fondo mide siempre lo que se abren las mordazas, y [se alarga con ellas](caso:crece-el-margen).',
        ],
      },
      {
        titulo: 'Contestar sin esperar',
        parrafos: [
          'Madrid diría «hecho» [en el 0](caso:sin-esperar) y la retirada empezaría en el 1. Si el reloj de Bogotá fuera uno atrasado, contestaría que son entre −4 y 4, y se quedaría con el 4, que es menor que 5. Yendo uno adelantado le saldría un 6, y las dos quedarían bien puestas de casualidad.',
        ],
      },
      {
        titulo: 'No se está avisando a nadie',
        parrafos: [
          'En este rato a Bogotá no le llega nada, y [la llamada](llamada) todavía no se ha hecho. Lo único que hace falta es que pase el tiempo.',
        ],
      },
      {
        titulo: 'Quién nota los ocho milisegundos',
        parrafos: [
          'La espera casi no la nota nadie, porque a la vez se está escribiendo la decisión en las otras copias.{spanner §4.2.1, p. 8} A los autores les salían unos 5 ms de espera y unos 9 de escritura{spanner §5.1, p. 9}, así que cuando se ha terminado de escribir ya no queda nada que esperar.',
          'Se nota cuando la espera es la más larga de las dos. [Con un margen de 5](caso:crece-el-margen) son 10 ms en los que tu cuenta sigue cerrada, y lo que venga detrás a esa misma cuenta tiene que aguardar.',
        ],
      },
    ],
  },

  'primera/respuesta': {
    apartados: [
      {
        parrafos: [
          'La tarjeta estaba boca abajo y ahora pone «hecho». Hasta aquí no había salido ninguna noticia de Madrid, y tampoco se podía ver el saldo nuevo.{spanner §4.1.2, p. 7}',
        ],
      },
      {
        titulo: 'A partir de ahora',
        parrafos: [
          'Lo que haga quien la lea empezará después del 8, y para entonces el 5 ya ha pasado. Da igual en qué máquina lo haga, porque [la marca que le pongan](segunda/marca) será mayor.',
        ],
      },
      {
        titulo: 'Las dos a medias',
        parrafos: [
          'Tu hermana podría no esperar a que la llames y sacar lo suyo [cuando esta tarjeta sigue boca abajo](caso:a-la-vez). Entonces puede quedar delante cualquiera, porque nadie ha visto terminar una antes de empezar la otra. Aquí Bogotá saca un 4, y es un orden tan bueno como el contrario.',
        ],
      },
    ],
  },

  llamada: {
    apartados: [
      {
        parrafos: [
          'Lees «hecho» en la pantalla, coges el teléfono y le dices a tu hermana que ya puede [sacar lo suyo](segunda). [De la primera marca a la segunda](caso:el-orden) no hay nada más que las una.',
        ],
      },
      {
        titulo: 'Un aviso que la base de datos no oye',
        parrafos: [
          'Si Madrid le escribiera a Bogotá, le mandaría su 5 y Bogotá pondría uno mayor, que es como se ordenan las cosas con los relojes de Lamport, donde cada mensaje lleva el número de quien lo manda. Pero el aviso de aquí va por teléfono, y entre las dos máquinas no ha pasado ninguno.',
          'Aun así tienen que acertar. Si ahora se cortara la red entre Madrid y Bogotá, las marcas saldrían igual.',
        ],
      },
      {
        titulo: 'Ocho milisegundos y una llamada de un minuto',
        parrafos: [
          'Con una persona al teléfono nunca se vería el problema, porque para cuando cuelgas ha pasado de sobra lo que se equivocan los relojes. Pero quien llama suele ser otro programa, que lee la respuesta y en menos de un milisegundo ya le está pidiendo la siguiente a otra máquina. En la simulación del capítulo pasa medio, y sin espera la segunda sale delante más de cuatro de cada diez veces.',
        ],
      },
    ],
  },

  segunda: {
    apartados: [
      {
        parrafos: [
          'Tu hermana saca dinero de su cuenta, y se lo confirma una máquina de Bogotá en el 9. Ella sabe que [tu ingreso](primera) está hecho porque se lo has contado. La máquina no sabe ni que existe, porque tu cuenta la lleva otra.',
        ],
      },
      {
        titulo: 'Con las marcas al revés',
        parrafos: [
          'Si la retirada llevara un 4 y el ingreso un 5, [que es lo que sale sin esperar](caso:sin-esperar), quien pidiera las dos cuentas tal como estaban a la hora 4 encontraría la retirada y no el ingreso. Vería un momento que no ha existido, porque ella no sacó nada hasta que tú habías ingresado.',
        ],
      },
      {
        titulo: 'También espera',
        parrafos: [
          'Bogotá hace lo mismo que Madrid. Se queda con su hora más tardía y no contesta hasta que su reloj asegura que ha pasado, que le sale en el 17.',
        ],
      },
    ],
  },

  'segunda/intervalo': {
    apartados: [
      {
        parrafos: [
          'En el 9, el reloj de Bogotá marca un 10, porque va un milisegundo adelantado, [como el de Madrid](primera/intervalo). Con 4 de margen contesta que son entre 6 y 14.',
        ],
      },
      {
        titulo: 'Atrasado también vale',
        parrafos: [
          'Con un milisegundo de menos marcaría un 8, y saldría entre 4 y 12. La hora más tardía nunca es menor que la de verdad, y la de verdad ya va por el 9.',
        ],
      },
      {
        titulo: 'Cuando el margen es mentira',
        parrafos: [
          'Todo se apoya en que ningún reloj se equivoque más de lo que dice. Pon aquí [uno que vaya nueve milisegundos atrasado](caso:reloj-estropeado) y siga diciendo que son cuatro como mucho. En el 9 contesta que entre −4 y 4, así que la hora buena queda fuera y la marca sale mal, aunque Madrid haya esperado.',
          'Contra eso, la máquina a la que se le va el reloj más de la cuenta se quita de en medio{spanner §3, p. 5}, y en las de Google se estropea bastante más a menudo el procesador.{spanner §5.3, p. 10}',
        ],
      },
    ],
  },

  'segunda/marca': {
    apartados: [
      {
        parrafos: [
          'Es la más tardía del intervalo de Bogotá. Ha salido mayor que [el 5 de Madrid](primera/marca) sin que nadie le dijera cuánto era.',
        ],
      },
      {
        titulo: 'La cuenta entera',
        parrafos: [
          '[Madrid contestó en el 8](caso:el-orden), y no lo hizo hasta estar segura de que el 5 había pasado. La retirada empezó después, en el 9, y el 14 no puede ser menor que 9 porque es la hora más tardía que podía ser en ese momento. Puestos en fila, 5 < 8 < 9 ≤ 14.',
          'Con otros números y con otros relojes sale igual, mientras ninguno mienta. Esa fila es la demostración que dan los autores.{spanner §4.1.2, p. 7}',
        ],
      },
      {
        titulo: 'Lo que no se puede leer en ella',
        parrafos: [
          'Que una marca sea menor no quiere decir que aquello terminara antes, porque si [las dos estaban a medias a la vez](caso:a-la-vez) el orden es el que haya salido. Lo que se promete va en el otro sentido. Si una terminó antes de que empezara la otra, su marca es menor.',
        ],
      },
    ],
  },

  lectura: {
    apartados: [
      {
        parrafos: [
          'Alguien quiere las dos cuentas tal como estaban a la hora 10. De cada una se guardan las versiones de antes, y se le da la última que no pase del 10.',
          '[Ve el ingreso y no ve la retirada](caso:leer), porque uno lleva [un 5](primera/marca) y la otra [un 14](segunda/marca). Cuando lo pide ya se han hecho las dos cosas, y eso no cambia nada.',
        ],
      },
      {
        titulo: 'Sin estorbar a nadie',
        parrafos: [
          'Mientras lee no tiene que cerrar las cuentas. Una versión con su hora puesta ya no cambia, así que los demás pueden seguir escribiendo, y puede contestarle cualquier copia que esté al día hasta esa hora.{spanner §4.1, p. 6}',
        ],
      },
      {
        titulo: 'Una hora que todavía no ha llegado',
        parrafos: [
          '[Pide la 10 cuando va por el 4](caso:leer-antes-de-tiempo). La copia podría contestar con lo que tiene, pero si un momento después se confirmara algo con un 6, lo que hubiera dicho dejaría de ser verdad. Espera a saber que no le falta nada de antes del 10, y entonces contesta.{spanner §4.1.3, p. 7}',
        ],
      },
    ],
  },
};
