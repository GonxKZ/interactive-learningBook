/**
 * Lo que se lee de cada pieza. Lo que acepta cada máquina en cada caso es lo que hace el aceptador de
 * `ejemplos/paxos/una-decision` con esa historia.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  sencillo: '16_pap_2001_lamport_paxos_made_simple',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  ana: {
    apartados: [
      {
        parrafos: [
          'Cinco máquinas tienen que elegir un color, el mismo para todas, y Ana propone el rojo. Un color está elegido cuando lo han aceptado tres de las cinco, y a partir de ahí ya no se puede cambiar.',
          'Ana preguntó a [A, B y C](mayoria-de-ana) si podía proponer, las tres le dijeron que sí y ella les mandó el rojo. De momento solo ha llegado a [C](comun). Los otros dos van de camino, y no se sabe cuánto tardarán.',
        ],
      },
      {
        titulo: 'Un número para cada intento',
        parrafos: [
          'El rojo lleva un 1. Con los números se sabe qué propuesta es anterior sin mirar ningún reloj, y para que no haya dos iguales basta con que cada una use los suyos. Ana tiene el 1, el 3 y el 5, y [Bea](bea) el 2, el 4 y el 6.{sencillo §2.5, p. 11}',
        ],
      },
      {
        titulo: 'Qué ha sido de ella',
        parrafos: [
          'De Ana no se ha vuelto a saber. Puede que se haya apagado o que su red vaya lenta, y como desde fuera es lo mismo, nadie la va a esperar. Lo que hizo sigue contando, porque está escrito en C.',
        ],
      },
      {
        titulo: 'Dos que se quitan el turno',
        parrafos: [
          'Si vuelve tendrá que preguntar otra vez, con un número más alto. [Con el 3](caso:quitarse-el-turno) le cierra el paso a Bea, Bea vuelve con el 4 y se lo cierra a ella, y pueden seguir así sin acabar nunca aunque ninguna haga nada mal. Se arregla si cada una espera un rato al azar antes de volver, o si se encarga de proponer una sola.{sencillo §2.4, p. 10}',
        ],
      },
    ],
  },

  'mayoria-de-ana': {
    apartados: [
      {
        parrafos: [
          'A, B y C son las tres que contestaron a Ana, más de la mitad de cinco. Su bandeja asoma por debajo de la de [Bea](mayoria-de-bea), que ha juntado otras tres, y las dos se cruzan en C.',
        ],
      },
      {
        titulo: 'Por qué tres y no dos',
        parrafos: [
          'Si valieran dos votos, bastaría con que cada una fuera por su lado para que salieran dos colores. Al pedir tres, el grupo de Ana y el de [Bea](mayoria-de-bea) no caben separados en cinco máquinas, así que alguna está en los dos, y aquí es [C](comun).',
        ],
      },
      {
        titulo: 'Se pueden apagar dos, las que sean',
        parrafos: [
          'Pidiendo los cinco votos bastaría con que fallara una máquina para no poder decidir nada. [Con tres apagadas](caso:quedan-dos) hay que esperar a que vuelva alguna, y mientras tanto tampoco se elige nada que no toque.',
        ],
      },
      {
        titulo: 'Todavía puede salir por aquí',
        parrafos: [
          'Cuando el rojo llegue a A y a B [lo aceptarán](caso:cerrar-el-paso), porque Bea no les ha preguntado nada, y con el voto de C serán tres. Sale el rojo, que es también lo que propone Bea.',
        ],
      },
    ],
  },

  'mayoria-de-ana/a': {
    apartados: [
      {
        parrafos: [
          'El bloque blanco del fondo es lo que A ha prometido, y pone 1. Delante está el sitio para lo que acepte, en el que de momento pone «nada».',
        ],
      },
      {
        titulo: 'Un muro tan alto como su número',
        parrafos: [
          'Prometer el 1 es decir que no se aceptará nada con un número menor, y en el dibujo un bloque más bajo que el muro no pasa. El rojo de Ana mide lo mismo que este, así que entra cuando llegue.',
        ],
      },
      {
        titulo: 'No le han contado que haya un 2',
        parrafos: [
          'Bea preguntó a otras tres, y A sigue pensando que lo último que hay es el 1. No pasa nada por eso, porque las tres de Bea ya se bastan.',
        ],
      },
      {
        titulo: 'La primera de la reserva',
        parrafos: [
          'A Bea le contesta A [cuando C está apagada](caso:se-apaga-c). Sube el muro al 2, dice que no tiene nada, y el rojo que venía de camino ya no entra.',
        ],
      },
    ],
    seVeEn: 'comun',
  },

  'mayoria-de-ana/b': {
    apartados: [
      {
        parrafos: [
          'Está igual que [A](mayoria-de-ana/a), con un 1 prometido y sin haber aceptado nada. Su rojo también va de camino.',
        ],
      },
      {
        titulo: 'Un voto que llega tarde',
        parrafos: [
          'Mira lo que hace cuando [Bea ya ha elegido el azul con A, D y E](caso:se-apaga-c). Le llega el rojo y lo acepta, porque nadie le ha pedido que no lo haga. Aun así el rojo se queda en dos votos, el suyo y el de C, y las otras tres no le van a dar el tercero porque han prometido el 2.',
        ],
      },
      {
        titulo: 'Mirando solo lo suyo no se sabe',
        parrafos: [
          'Que B tenga un color no quiere decir que sea el elegido. Para saberlo hay que preguntar a varias, hasta encontrar tres que hayan aceptado la misma propuesta, con el mismo número.',
        ],
      },
    ],
  },

  comun: {
    apartados: [
      {
        parrafos: [
          'Es la única que ha hablado con las dos. Le prometió el 1 a Ana, aceptó su rojo, y después le prometió el 2 a Bea. Por eso está en las dos bandejas, con un aro y una bandera.',
        ],
      },
      {
        titulo: 'Tenía que haber una',
        parrafos: [
          'Si el rojo de Ana estuviera elegido lo tendrían tres máquinas, y solo dos podrían no tenerlo. Bea necesita tres respuestas, así que por lo menos una se la da alguien que lo tiene. Por eso se entera siempre, pregunte a las que pregunte.',
        ],
      },
      {
        titulo: 'Sin ella sale el azul',
        parrafos: [
          'Si se apaga antes de contestar, [Bea pregunta también a A](caso:se-apaga-c), y ninguna de las tres que le contestan sabe nada de un rojo. Propone el azul y hace bien, porque el rojo tenía un voto y las tres que han prometido el 2 ya no lo van a aceptar con el 1.',
        ],
      },
      {
        titulo: 'No manda más que las otras',
        parrafos: [
          'Le ha tocado estar en medio porque es a la que han preguntado las dos. Otro día sería B o sería E, y las cinco siguen las mismas reglas.',
        ],
      },
    ],
  },

  'comun/prometido': {
    apartados: [
      {
        parrafos: [
          'Pone un 2, y era un 1 hasta que preguntó Bea. Lo que lleve un número menor que 2 ya no pasa.',
        ],
      },
      {
        titulo: 'Por qué se promete algo del futuro',
        parrafos: [
          'Al preguntar, Bea se entera de lo que hay hasta ahora. D le dice que no tiene nada, y es verdad, pero otro rojo de Ana puede ir todavía de camino hacia D. [Si llegara un momento después](caso:cerrar-el-paso) y D lo aceptara, lo que ha contado ya no valdría, y Bea no lo sabría. Por eso las tres suben el muro al contestar, y lo que han dicho seguirá siendo verdad cuando Bea lo use.{sencillo §2.2, p. 7}',
        ],
      },
      {
        titulo: 'El rojo ya estaba dentro',
        parrafos: [
          'La promesa vale para lo que venga. [Lo que C aceptó con el 1](comun/aceptado) entró antes, y ese voto sigue contando aunque el muro sea ahora más alto.',
        ],
      },
      {
        titulo: 'Solo sube',
        parrafos: [
          'Si llegara un «prepara 1» atrasado, C no contestaría. A quien lo mandó le puede avisar de que ya va por el 2, para que lo deje, pero no es obligatorio.{sencillo §2.2, pp. 8-9} En cambio, si [Ana vuelve con el 3](caso:quitarse-el-turno), el muro sube y es el «acepta» de Bea el que se queda fuera.',
        ],
      },
    ],
    seVeEn: 'mayoria-de-bea/d',
  },

  'comun/aceptado': {
    apartados: [
      {
        parrafos: [
          'C guarda siempre dos cosas juntas, el color que ha aceptado y el número con el que se lo propusieron, y aquí son el rojo y el 1. Cuando alguien le pregunta con un número mayor, lo cuenta en su [respuesta](promesas), y así se entera Bea de algo que hizo Ana.',
        ],
      },
      {
        titulo: 'Para qué quiere Bea el número',
        parrafos: [
          'Le pueden contar [dos colores distintos](caso:dos-colores), y entonces vale el del número más alto.{sencillo §2.2, p. 7} En el caso que puedes ver, Bea ha vuelto con el 4. C le cuenta un rojo con el 1, y D, un azul con el 2 que propuso ella misma la vez anterior.',
          'Para proponer aquel azul había preguntado a A, a D y a E, que no tenían nada y le prometieron no aceptar ya ningún 1. Quedaban B y C, así que el rojo del 1 no pudo reunir tres votos, ni los va a reunir. Del azul del 2 no puede decir lo mismo, y por eso es el que propone.',
        ],
      },
      {
        titulo: 'Un voto encima de otro',
        parrafos: [
          'Cuando C acepta otra cosa [se pone encima](caso:queda-elegido), y es lo que contará a partir de entonces. Lo de debajo ya no hace falta recordarlo. Lo dejamos en el dibujo para que se vea que hubo dos votos.',
        ],
      },
    ],
  },

  'comun/disco': {
    apartados: [
      {
        parrafos: [
          'C escribe en el disco lo que promete y lo que acepta, y no contesta hasta que está escrito.{sencillo §2.5, p. 11} Si se apaga justo después, lo que ha dicho sigue siendo verdad cuando vuelve.',
        ],
      },
      {
        titulo: 'Quítaselo y mira',
        parrafos: [
          'Con el rojo ya elegido, [C se apaga y vuelve sin memoria](caso:c-se-olvida). Le dice a Bea que no tiene nada, D y E dicen lo mismo, que es verdad, y Bea elige el azul. Quedan dos colores elegidos porque una sola ha olvidado lo que había dicho.',
        ],
      },
      {
        titulo: 'Volver es como haber tardado',
        parrafos: [
          'Con el disco, una máquina que [arranca otra vez](caso:quedan-dos) lee lo que tenía apuntado y sigue. Para las demás es como si hubiera tardado mucho en contestar, y con eso ya contaban.',
        ],
      },
      {
        titulo: 'Muchas decisiones con una pregunta',
        parrafos: [
          'Hay que esperar al disco una vez por cada promesa y otra por cada voto. Pero si se van a decidir muchas cosas seguidas se puede preguntar una sola vez para todas, y entonces queda una escritura en cada máquina por decisión.{sencillo §3, p. 13}',
        ],
      },
    ],
  },

  bea: {
    apartados: [
      {
        parrafos: [
          'Bea quiere que salga el azul. No sabe que [Ana](ana) exista ni que haya un rojo en ningún sitio, y [se va a enterar preguntando](caso:enterarse). Lo único que tiene es un número, el 2.',
        ],
      },
      {
        titulo: 'Por qué no lo propone sin más',
        parrafos: [
          'Puede haber ya un color elegido, y ella no lo sabe. [Prueba a saltarte la pregunta](caso:sin-preguntar). Sus tres máquinas aceptan el azul, después el rojo llega a A y a B, y como C ya había dado su voto son otros tres. Quedan dos colores elegidos.',
        ],
      },
      {
        titulo: 'Vale cualquier trío',
        parrafos: [
          'Ha escogido C, D y E, y podrían ser otras. Si una no contesta prueba con la siguiente, pero [mientras tenga menos de tres](caso:quedan-dos) no puede hacer nada más que esperar.',
        ],
      },
      {
        titulo: 'Trabaja para el color de otra',
        parrafos: [
          'Va a proponer el rojo, que no es el que quería. A las cinco máquinas les vale cualquiera con tal de que sea uno solo, y el azul se podrá pedir cuando haya que decidir otra cosa.',
        ],
      },
    ],
  },

  preparar: {
    apartados: [
      {
        parrafos: [
          'Lo primero que manda [Bea](bea) es un «prepara 2». Lleva un número y nada más, y no dice que quiera el azul. Con él pide que no se acepte nada con un número menor que 2, y que le digan qué propuesta tienen aceptada, si es que tienen alguna.{sencillo §2.2, p. 7}',
        ],
      },
      {
        titulo: 'Por qué no dice el color',
        parrafos: [
          'Todavía no sabe cuál va a ser, porque depende de lo que le contesten. Como no lo dice, también se puede preguntar antes de tener nada que proponer, y usar las mismas respuestas para muchas decisiones seguidas.{sencillo §3, p. 13}',
        ],
      },
      {
        titulo: 'Perdido, o repetido',
        parrafos: [
          'Si un «prepara» se pierde, la máquina a la que iba no contesta y Bea prueba con otra. Si llega dos veces, el segundo encuentra el muro ya en el 2 y la máquina no hace nada.',
        ],
      },
      {
        titulo: 'Un viaje que parece de más',
        parrafos: [
          'Antes de poder proponer se gasta una ida y una vuelta. Si no hubiera nadie más proponiendo sobraría, pero Bea no tiene manera de saber si hay alguien más.',
        ],
      },
    ],
    seVeEn: 'comun/prometido',
  },

  promesas: {
    apartados: [
      {
        parrafos: [
          'Han vuelto las tres respuestas. D y E no tienen nada, y C cuenta que tiene el rojo con el 1. Las tres prometen además lo mismo, no aceptar nada con un número menor que 2.',
        ],
      },
      {
        titulo: 'El rojo puede estar elegido',
        parrafos: [
          'Bea no sabe nada de A ni de B, porque no les ha preguntado. [Pon el rojo también en esas dos](caso:ya-estaba-elegido) y mira las tres respuestas, que son las mismas de ahora. Con un solo voto o con tres, ella ve lo mismo, así que propone lo que vale en los dos casos.',
        ],
      },
      {
        titulo: 'Con las tres vacías podría elegir ella',
        parrafos: [
          'Si ninguna tuviera nada, Bea [pondría el azul](caso:nadie-tenia-nada). No habría nada elegido con el 1, porque una de estas tres lo tendría, y tampoco se podría elegir más tarde, porque las tres han prometido el 2 y quedan dos.',
        ],
      },
      {
        titulo: 'Dos respuestas no dicen nada',
        parrafos: [
          'Con dos no basta para proponer. Aunque vinieran vacías, las tres que faltan podrían tener el rojo.',
        ],
      },
    ],
  },

  aceptar: {
    apartados: [
      {
        parrafos: [
          'Con «acepta 2, rojo» Bea ya pide el voto. El número es el suyo y el color es [el que le han contado](promesas). Se lo manda a las tres que le contestaron, aunque valdrían otras tres.{sencillo §2.2, p. 8}',
        ],
      },
      {
        titulo: 'Elegido, y nadie lo sabe',
        parrafos: [
          'Lo aceptan las que no hayan prometido un número mayor que 2.{sencillo §2.2, p. 8} Con el tercer voto [el rojo queda elegido](caso:queda-elegido), pero Bea no se entera hasta que le llegan las contestaciones.',
        ],
      },
      {
        titulo: 'Para qué hace falta otro rojo',
        parrafos: [
          'El de Ana lleva un 1, y con un 1 ya no se entra en D ni en E. Bea lo propone otra vez con un número que sí pasa.',
        ],
      },
      {
        titulo: 'Llegar tarde no estropea nada',
        parrafos: [
          'Entre la promesa y este mensaje puede haber preguntado alguien con un número mayor. Entonces [no entra](caso:quitarse-el-turno), y Bea pierde el tiempo que llevaba y empieza otra vez con otro número.',
        ],
      },
    ],
  },

  'mayoria-de-bea': {
    apartados: [
      {
        parrafos: ['D y E son, con [C](comun), las tres de Bea. Han prometido el 2 y no han aceptado nada.'],
      },
      {
        titulo: 'Lo que le queda a Ana',
        parrafos: [
          'Tres máquinas han prometido el 2, así que con el 1 solo se pueden conseguir los votos de A, de B y el que C dio antes de prometer. [Si el rojo llega a D o a E](caso:cerrar-el-paso) se queda detrás del muro.',
        ],
      },
      {
        titulo: 'Les da igual el rojo que el azul',
        parrafos: [
          'Miran el número, y si es lo bastante alto aceptan lo que traiga. Quien tiene que cuidar de que el color sea el que toca es la que propone.',
        ],
      },
    ],
  },

  'mayoria-de-bea/d': {
    apartados: [
      {
        parrafos: [
          'Prometió el 2 y contestó que no tenía nada. Su muro pasó del 0 al 2 de una vez, porque Ana no le había preguntado.',
        ],
      },
      {
        titulo: 'No sabe que en C hay un rojo',
        parrafos: ['Ha dicho la verdad, y aun así, si Bea se fiara solo de ella propondría el azul.'],
      },
      {
        titulo: 'Aceptar también sube el muro',
        parrafos: [
          'Cuando le llega el «acepta» guarda «2, rojo», y es [el segundo voto](caso:queda-elegido). En nuestro programa el muro sube además hasta el número de lo aceptado. Aquí no se nota, porque D ya había prometido el 2, pero en una máquina a la que nadie hubiera preguntado evita que después entre una propuesta más vieja y se ponga encima.',
        ],
      },
    ],
  },

  'mayoria-de-bea/e': {
    apartados: [
      {
        parrafos: [
          'Está como [D](mayoria-de-bea/d). Cuando acepte será el tercer voto, y con él [el rojo quedará elegido](caso:queda-elegido).',
        ],
      },
      {
        titulo: 'Se apaga, y sigue elegido',
        parrafos: [
          'Aunque se fuera justo después de votar quedarían A, B, C y D, y quien pregunte a tres de esas cuatro hablará por lo menos con C o con D, que tienen el rojo con el 2. Tendrá que proponer rojo, use el número que use.',
        ],
      },
      {
        titulo: 'Apagada desde el principio',
        parrafos: [
          'Bea habría preguntado a A en su lugar. Le habría dicho lo mismo, que no tiene nada, y todo lo demás seguiría igual.',
        ],
      },
    ],
  },
};
