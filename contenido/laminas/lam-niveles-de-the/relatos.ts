/**
 * Lo que se lee de cada pieza. Casi todo sale del artículo de 1968, que tiene diez páginas y está numerado como
 * EWD196-0 a EWD196-9. Las cuentas de tiempo se hacen con los números de la máquina que da en EWD196-1.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  the: '16_pap_1968_dijkstra_the_multiprogramming_system_ewd196',
  parnas: '16_pap_1979_parnas_designing_software_extension_contraction',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  maquina: {
    apartados: [
      {
        parrafos: [
          'El Electrologica X8, un ordenador holandés. Es lo único que compraron hecho. Los cuatro primeros pisos de la escalera los escribieron seis personas que podían dedicarle la mitad de su tiempo.{the EWD196-0 y EWD196-1}',
          'Tenía 32K palabras de memoria, de 27 bits cada una, que en los bytes de ahora serían unos 110 000. Le colgaban [un tambor](maquina/tambor) de 512K palabras y diez aparatos más. Eran tres lectoras y tres perforadoras de cinta, dos teletipos, un trazador y una impresora.{the EWD196-1}',
        ],
      },
      {
        titulo: 'Cada cosa va a su paso',
        parrafos: [
          'La memoria contestaba en 2,5 millonésimas de segundo. Una lectora de cinta daba mil letras por segundo, así que entre una letra y la siguiente cabían 400 lecturas de la memoria. Con un solo programa dentro, [el procesador](maquina/procesador) se habría pasado casi todo el rato esperando.',
        ],
      },
      {
        titulo: 'Lo que habría que saber para usarla sola',
        parrafos: [
          'En qué momento llega cada letra, en qué parte del tambor está cada dato, si la impresora la tiene otro. Un programa que se ocupara de todo eso sería casi todo eso, y habría que escribirlo otra vez en el programa siguiente.',
          'Por eso cada piso se queda con una de esas cosas y [los de encima dejan de verla](caso:lo-que-desaparece). Subir la escalera es ir olvidando la máquina. Dijkstra lo tenía entre sus principios. Se escoge una buena y, a partir de ahí, se aguanta todo lo posible sin pensar en cómo es.{the EWD196-0}',
        ],
      },
    ],
  },

  'maquina/procesador': {
    apartados: [
      {
        parrafos: [
          'El que hace las cuentas. Ejecuta un programa a la vez, y en la máquina hay bastantes más a medias.',
          'A un programa a medias se le llama proceso. Se tiene apuntado por qué instrucción va y qué números lleva, y con eso se le puede parar y seguir más tarde donde estaba. Aquí hay un proceso por cada programa de un usuario, uno por cada aparato de entrada o de salida, otro para [el tambor](maquina/tambor) y otro para [la consola](maquina/consola).{the EWD196-4}',
        ],
      },
      {
        titulo: 'Cómo se entera de que algo ha acabado',
        parrafos: [
          'Por una interrupción. El aparato manda una señal. El procesador acaba la instrucción que tenía entre manos, apunta por dónde iba y se va a atenderla. Si no existieran tendría que ir preguntando a los aparatos uno por uno. Dijkstra aconseja buscar una máquina con unas interrupciones de las que uno se pueda enamorar.{the EWD196-0}',
        ],
      },
      {
        titulo: 'Qué hace mientras alguien espera',
        parrafos: [
          'Traer algo del tambor cuesta unos 20 ms. En ese rato [trabaja para otro](caso:falta-un-segmento), y por eso merece la pena tener varios programas dentro de una máquina que solo puede con uno.',
        ],
      },
      {
        titulo: 'Si fueran de uno en uno',
        parrafos: [
          'Un trabajo de un minuto que llegara detrás de uno de tres horas saldría a las tres horas y un minuto. Lo primero que querían era que los cortos salieran pronto.{the EWD196-1} Para eso hay que ir pasándoselo de unos a otros, y es lo que hace [el nivel 0](nivel-0).',
        ],
      },
    ],
  },

  'maquina/tambor': {
    apartados: [
      {
        parrafos: [
          'Un cilindro magnético que no para de girar. Da una vuelta cada 40 ms y guarda 512K palabras, en pistas de 1024.{the EWD196-1}',
          'Es dieciséis veces mayor que la memoria, y en ella no cabe todo a la vez. Lo de los programas parados y lo que falta por imprimir se deja aquí y se trae cuando toca.',
        ],
      },
      {
        titulo: 'Cuánto se espera',
        parrafos: [
          'Un dato solo se lee cuando pasa por debajo de la cabeza. Puede faltarle un poco o acabar de pasar, y [de media se espera media vuelta](caso:falta-un-segmento), 20 ms. La memoria habría contestado 8000 veces. Cuando por fin llega, lo demás de la pista viene seguido, con 39 millonésimas de segundo entre una palabra y la siguiente.',
        ],
      },
      {
        titulo: 'Al guardar se espera menos',
        parrafos: [
          'El tambor se reparte en trozos iguales, las páginas. Lo que sale de la memoria puede ir a cualquiera que esté libre, y se escoge la que antes va a llegar a la cabeza.{the EWD196-4} Con 40 páginas libres repartidas por la vuelta, la primera llega antes de 1 ms.',
          'Así que casi nada vuelve a la página de la que salió, y alguien tiene que apuntar dónde queda. Lo hace [el nivel 1](nivel-1).',
        ],
      },
      {
        titulo: 'El día que se averió',
        parrafos: [
          'Estaban probando los niveles 2 y 3, y [siguieron probándolos sin él](caso:se-estropea-el-tambor).{the EWD196-9} Por encima del 1 nadie sabía que hubiera un tambor.',
        ],
      },
    ],
  },

  'maquina/consola': {
    apartados: [
      {
        parrafos: [
          'Un teletipo, con un teclado y un rollo de papel en el que escribe la máquina. Es por donde se entienden [el operador](nivel-5) y los procesos.',
        ],
      },
      {
        titulo: 'Son dos aparatos en uno',
        parrafos: [
          'Al pulsar una tecla llegan a la máquina una letra y una interrupción, y en el papel no sale nada. Para que se vea, un programa tiene que [mandar que se imprima](caso:el-operador-teclea).{the EWD196-6} Si ese programa se ha quedado parado, se teclea y el papel sigue en blanco.',
        ],
      },
      {
        titulo: 'Un papel para todos',
        parrafos: [
          'Hay muchos procesos con cosas que decir. Si uno escribiera «cinta» y otro «papel» a la vez, letra a letra, en el rollo pondría «cpianpteal». [El nivel 2](nivel-2) hace que [hablen por turno](caso:dos-conversaciones).',
        ],
      },
      {
        titulo: 'De qué se habla',
        parrafos: [
          'De lo que la máquina no puede hacer sola. Tiene un procesador y un tambor, y no tiene manos. Cuando [a una perforadora se le acaba la cinta](caso:se-acaba-la-cinta), el aviso sale por aquí.',
        ],
      },
    ],
  },

  'maquina/perifericos': {
    apartados: [
      {
        parrafos: [
          'Tres lectoras de cinta de papel, tres perforadoras, la impresora y el trazador. Por aquí entran los programas y salen los resultados. En la cinta cada letra es una fila de agujeros. Una lectora lee mil por segundo y una perforadora hace 150.{the EWD196-1}',
        ],
      },
      {
        titulo: 'Lo despacio que van',
        parrafos: [
          'Perforar una página de 2000 letras son 13 segundos, y en ese rato la memoria podría haber contestado más de cinco millones de veces. Un programa que esperase cada letra no haría otra cosa, y nadie más podría usar esa perforadora hasta que él acabara.',
        ],
      },
      {
        titulo: 'Son menos que quienes los quieren',
        parrafos: [
          'Todos los programas imprimen y hay una impresora. [El nivel 3](nivel-3) guarda lo que va sacando cada uno y lo manda cuando toca.',
        ],
      },
      {
        titulo: 'Se estropean',
        parrafos: [
          '[Se acaba la cinta](caso:se-acaba-la-cinta) o se atasca el papel. Dijkstra reconoce dos errores grandes, y el primero es haber pensado demasiado tiempo en una instalación en la que nada fallaba. Decidir qué hacer cuando fallaba un aparato les costó más de lo que esperaban.{the EWD196-2}',
        ],
      },
    ],
  },

  'nivel-0': {
    apartados: [
      {
        parrafos: [
          'El primer piso, el que hace que haya procesos. Reparte [el procesador](maquina/procesador) entre los que pueden seguir. En el dibujo hay seis, y [el que lo tiene sube un poco](caso:salta-el-reloj).',
        ],
      },
      {
        titulo: 'Quién puede seguir y quién no',
        parrafos: [
          'El que espera algo del tambor no puede, y el que espera a que otro deje la consola, tampoco. A esos se los salta hasta que les llegue lo suyo. Si de los seis hay tres esperando, se reparte entre los otros tres. Escoge este nivel, con una regla para que lo que corre prisa pase delante.{the EWD196-5}',
        ],
      },
      {
        titulo: 'Cuándo se cambia',
        parrafos: [
          'Cuando el que está se queda esperando algo y cuando [salta el reloj](nivel-0/reloj). El que se va no pierde nada, porque queda apuntado por dónde iba.',
        ],
      },
      {
        titulo: 'Lo que deja de verse',
        parrafos: [
          'El procesador. Desde el piso siguiente cada proceso parece tener el suyo, y da lo mismo que en la máquina haya uno o cuatro.{the EWD196-5}',
          'Con él desaparece el tiempo. Un proceso no sabe cuánto va a tardar ni si otro va por delante, y no puede contar con que el otro ya habrá acabado. Cuando le hace falta, lo espera con una orden que está escrita en el programa.{the EWD196-4 y EWD196-5}',
        ],
      },
      {
        titulo: 'Por qué va el primero',
        parrafos: [
          'Lo que hay encima son procesos, y sin este piso no habría ninguno. También [se probó el primero](caso:probar-de-abajo-arriba), con unos procesos de prueba que miraban si el procesador se repartía como decían las reglas.{the EWD196-8}',
        ],
      },
    ],
  },

  'nivel-0/reloj': {
    apartados: [
      {
        parrafos: [
          'Un reloj que manda una interrupción cada cierto tiempo, esté quien esté en marcha.',
          'Hace falta para que nadie se quede con la máquina.{the EWD196-5} Un programa que hace cuentas y no espera a ningún aparato no soltaría [el procesador](maquina/procesador) hasta acabar. Y si se ha metido en un bucle sin fin, nunca.',
        ],
      },
      {
        titulo: 'Qué pasa cuando salta',
        parrafos: [
          '[El nivel 0](nivel-0) recupera el procesador, [aparta al que lo tenía y escoge a otro](caso:salta-el-reloj). El apartado sigue más tarde por la instrucción siguiente.',
          'Pon que saltara cada décima de segundo y que los seis procesos quisieran trabajar. Cada uno avanzaría una décima y esperaría cinco. Un trabajo de un minuto acabaría a los seis minutos, aunque los otros cinco fueran de tres horas.',
        ],
      },
      {
        titulo: 'Quien se olvidó de él',
        parrafos: [
          'Como solo se atiende aquí, los de arriba no cuentan con él. [Al probar el nivel 1](caso:probar-de-abajo-arriba) interrumpía todo el rato, y uno de los que hacían las pruebas se olvidó de que existía.{the EWD196-8}',
        ],
      },
      {
        titulo: 'Si lo atendiera también el nivel 1',
        parrafos: [
          'El tambor también interrumpe, y cuando le parece. Con una sola pieza para los dos habría que probar cada situación del reloj con cada una del tambor. Si cada uno tiene diez, son 100 pruebas. Por separado son 20.',
        ],
      },
    ],
  },

  'nivel-1': {
    apartados: [
      {
        parrafos: [
          'El *segment controller*, un proceso que sabe dónde está cada trozo de información, si en la memoria o en [el tambor](maquina/tambor). Los cuatro que se ven en el escalón están en la memoria.',
        ],
      },
      {
        titulo: 'Una página y un segmento',
        parrafos: [
          'La página es el sitio y el segmento es lo que se guarda en ella. Miden lo mismo. El segmento tiene un nombre que no dice dónde está, y hay muchos más nombres que páginas.{the EWD196-4}',
        ],
      },
      {
        titulo: 'Cómo se llega a uno',
        parrafos: [
          'Con el nombre se va a una casilla que está siempre en la memoria. Dice si el segmento está vacío y, si no, en qué página o en qué páginas se encuentra.{the EWD196-4} [Cuando solo está en el tambor](caso:falta-un-segmento) hay que traerlo, y quien lo ha pedido espera.',
          'Si la memoria está llena, antes de traer uno hay que llevarse otro. Por eso no conviene tener demasiados programas a la vez. Se echa el de uno para traer el de otro, el primero lo vuelve a pedir y la máquina se pasa el rato llevando y trayendo.',
        ],
      },
      {
        titulo: 'Un problema que desaparece',
        parrafos: [
          'Un programa no necesita páginas seguidas en el tambor.{the EWD196-4} Si ocupa diez, valen diez sueltas en cualquier parte, y no hay que apartar a otros para hacerle un hueco de su tamaño.',
        ],
      },
      {
        titulo: 'Por qué encima del 0',
        parrafos: [
          'Es un proceso. Mientras el tambor da la vuelta, alguien tiene que darle el procesador a otro, y eso lo hace [el nivel 0](nivel-0). Con la palabra que Parnas propuso once años después, lo usa. Si el de abajo no funciona, este tampoco.{parnas p. 268}',
        ],
      },
    ],
  },

  'nivel-2': {
    apartados: [
      {
        parrafos: [
          'El *message interpreter*, el proceso que atiende [la consola](maquina/consola). Lee lo que teclea el operador, averigua para quién es y se lo da.',
        ],
      },
      {
        titulo: 'Por qué hace falta alguien en medio',
        parrafos: [
          'Si la conversación la empieza un proceso, en la primera frase dice quién es. Si la empieza el operador, en la primera frase tiene que decir a quién le habla. Hasta que [no se lee y se entiende](caso:el-operador-teclea), esa frase no es para nadie, y alguien tiene que leerla.{the EWD196-6}',
          'Sin él, cada proceso tendría que mirar todo lo que se teclea por si es suyo. Con dos que creyeran que sí, contestarían los dos.',
        ],
      },
      {
        titulo: 'Lo que deja de verse',
        parrafos: [
          'Que hay un solo teletipo. Desde arriba parece que cada proceso tiene [el suyo](nivel-2/consolas).',
        ],
      },
      {
        titulo: 'Por qué encima del 1',
        parrafos: [
          'Los dos son procesos que atienden a un aparato, y parece que podrían ir en el mismo piso. Pero este necesita [las frases](nivel-2/vocabulario), y las frases están en segmentos.',
        ],
      },
    ],
  },

  'nivel-2/consolas': {
    apartados: [
      {
        parrafos: [
          'Tres consolas pequeñas, una por proceso, y ninguna existe. Abajo hay [un teletipo](maquina/consola) y lo usan todos. Pero cada programa se escribe como si tuviera uno para él.',
        ],
      },
      {
        titulo: 'Lo que se ahorra quien escribe el programa',
        parrafos: [
          'Pedir el teletipo, esperar a que quede libre, decir quién es y devolverlo al acabar. Aquí se hace una vez, en [el intérprete](nivel-2), y sirve para todos. Si lo hiciera cada programa bastaría con que a uno se le olvidara devolverlo, y ya no hablaría nadie más.',
        ],
      },
      {
        titulo: 'Lo que no se puede tapar',
        parrafos: [
          'El papel es uno. [Si dos quieren hablar a la vez](caso:dos-conversaciones), el segundo espera a que acabe el primero. Dijkstra lo pone por escrito como una limitación de su sistema, y se arregla con las mismas órdenes de esperar que usan los procesos para lo demás.{the EWD196-6}',
        ],
      },
      {
        titulo: 'Del otro lado',
        parrafos: [
          'Para [el operador](nivel-5) es al revés. Tiene un solo teletipo y muchos que le hablan por él. Sabe con quién está porque cada conversación empieza por un nombre.',
        ],
      },
    ],
  },

  'nivel-2/vocabulario': {
    apartados: [
      {
        parrafos: [
          'Las palabras y las frases con las que se entienden el operador y los procesos. [El intérprete](nivel-2) las consulta para saber qué le están diciendo.',
        ],
      },
      {
        titulo: 'Por qué en segmentos',
        parrafos: [
          'Pueden llegar a ser muchas. Dijkstra dice que en cuanto a los operadores les apetezca que la máquina les hable con más adorno.{the EWD196-6} En segmentos pasan casi todo el tiempo en [el tambor](maquina/tambor), y [se traen cuando alguien va a hablar](caso:el-operador-teclea).',
        ],
      },
      {
        titulo: 'Y si el intérprete bajara un piso',
        parrafos: [
          'Estaría al lado del [nivel 1](nivel-1), que es quien da los segmentos, y no podría usarlos. Habría que dejarle un trozo de memoria para siempre. Con 2K palabras de frases, una de cada dieciséis de la memoria estaría guardando frases, se hablara o no.',
          'Tampoco se puede arreglar dejando que cada uno use al otro. El 1 no funcionaría sin el 2 ni el 2 sin el 1, y no habría manera de probar ninguno primero.',
        ],
      },
      {
        titulo: 'Qué enseña',
        parrafos: [
          'Que el piso no lo decide a qué se parece una pieza. Lo decide qué necesita para funcionar.',
        ],
      },
    ],
  },

  'nivel-3': {
    apartados: [
      {
        parrafos: [
          'Un proceso por cada uno de [los aparatos](maquina/perifericos). Los de entrada [leen por adelantado](nivel-3/entrada) y guardan lo leído. Los de salida [van sacando](nivel-3/salida) lo que otros han dejado escrito.',
        ],
      },
      {
        titulo: 'Lo que deja de verse',
        parrafos: [
          'Cuál es el aparato. Más arriba se habla de una entrada y de una salida, y aquí se decide a qué lectora y a qué perforadora le toca cada una.{the EWD196-6} Si una perforadora está rota, se da otra, y no hay que cambiar ningún programa.',
        ],
      },
      {
        titulo: 'Por qué encima del 2',
        parrafos: [
          'Los aparatos fallan y [hay que decírselo al operador](caso:se-acaba-la-cinta). Para eso tiene que existir ya la manera de [hablar con él](nivel-2).{the EWD196-6}',
        ],
      },
      {
        titulo: 'Si cada programa llevara los suyos',
        parrafos: [
          'El primero que pidiera la impresora se la quedaría hasta acabar, aunque entre un renglón y otro pasara diez minutos calculando. Los demás esperarían a una impresora parada. Con un proceso que solo imprime, está ocupada mientras imprime y nada más.',
        ],
      },
    ],
  },

  'nivel-3/entrada': {
    apartados: [
      {
        parrafos: [
          'Las letras que [la lectora](maquina/perifericos) ya ha leído y que no ha pedido nadie todavía. Son los dados de papel, y en el dibujo caben cuatro. El artículo no dice cuántas se guardaban.',
        ],
      },
      {
        titulo: 'Para qué se adelanta',
        parrafos: [
          'Una lectora da una letra cada milésima de segundo. Si hubiera que esperar a la cinta cada vez que el programa pide una, cien letras costarían una décima. Leídas de antemano, las cien se recogen en cien lecturas de la memoria, que son 250 millonésimas.',
        ],
      },
      {
        titulo: 'Cuándo se llena y cuándo se vacía',
        parrafos: [
          '[Mientras el programa calcula](caso:la-lectora-se-adelanta), la bandeja se va llenando. Cuando no cabe otra letra, la lectora para. Si es el programa quien va más deprisa, la vacía, y entonces espera él.',
          'Los dos se avisan. Quien recoge una letra despierta a la lectora, que estaba esperando sitio. Y quien la deja despierta al programa.',
        ],
      },
      {
        titulo: 'Una bandeja mayor no lee más rápido',
        parrafos: [
          'Una cinta de 60 000 letras tarda un minuto en pasar por la lectora, quepan en la bandeja cuatro letras o cuatro mil. Con más sitio, un programa que trabaja a ratos se para menos veces. Uno que pide siempre más deprisa de lo que se lee se para igual.',
        ],
      },
    ],
  },

  'nivel-3/salida': {
    apartados: [
      {
        parrafos: [
          'Lo que los programas han mandado imprimir o perforar y que sigue esperando. Dejarlo aquí cuesta lo que tarda la memoria, y el programa se va a otra cosa mientras el aparato trabaja a su paso.',
        ],
      },
      {
        titulo: 'Por qué no va directo',
        parrafos: [
          'Porque hay varios programas y una impresora. Si cada uno le mandara sus renglones según los tiene, saldrían mezclados en el mismo papel. Así, a cada aparato le habla un solo proceso, y es él quien decide qué va detrás de qué.',
        ],
      },
      {
        titulo: 'Si el aparato se para',
        parrafos: [
          '[Sin cinta en la perforadora](caso:se-acaba-la-cinta), la bandeja se llena y quien quiere dejar algo más tiene que esperar. Los que no usan esa perforadora ni se enteran.',
        ],
      },
      {
        titulo: 'Está en segmentos',
        parrafos: [
          'Lo que espera aquí va en [segmentos](nivel-1). Parece lo mismo que decir que va al tambor, y el día de [la avería](caso:se-estropea-el-tambor) fue la diferencia entre seguir y parar. Usando menos segmentos cabían todos en la memoria. Si la impresora hubiera estado escrita como «guárdalo en el tambor», no habrían podido continuar.{the EWD196-9}',
        ],
      },
    ],
  },

  'nivel-4': {
    apartados: [
      {
        parrafos: [
          'Los programas de los usuarios, un proceso cada uno. Comparten la máquina y una biblioteca de procedimientos, con un traductor de ALGOL 60. De los demás programas no saben nada, porque el sistema no tiene datos comunes por los que se puedan hablar.{the EWD196-2}',
        ],
      },
      {
        titulo: 'Con qué trabajan',
        parrafos: [
          'En la hoja pone «lee, calcula, escribe», y no dice de dónde ni en qué. Lo que leen viene del [nivel 3](nivel-3) y lo que guardan va a [segmentos](nivel-1). [En ninguno aparecen](caso:lo-que-desaparece) el tambor ni las lectoras.',
        ],
      },
      {
        titulo: 'Qué les pasa sin que lo noten',
        parrafos: [
          'Que [les quitan el procesador](caso:salta-el-reloj), que [lo que piden está en el tambor](caso:falta-un-segmento) o que la perforadora se ha parado. Siguen por donde iban, más tarde. Retrasar a un proceso no le estropea nunca la cuenta, y en eso se apoya todo el sistema.{the EWD196-5}',
          'Lo único que podrían notar es la hora. El mismo programa con los mismos datos da hoy el resultado en dos minutos y mañana en cinco.',
        ],
      },
      {
        titulo: 'Si se escribieran sin lo de debajo',
        parrafos: [
          'Cada uno llevaría dentro su trozo de sistema para el tambor, la consola y la impresora. Y harían falta reglas para que dos programas escritos por personas distintas no los usaran a la vez.',
        ],
      },
    ],
  },

  'nivel-5': {
    apartados: [
      {
        parrafos: [
          'La persona que pone las cintas, quita el papel y contesta en [la consola](maquina/consola). Dijkstra la apunta en el último nivel y añade entre paréntesis «not implemented by us», que esa no la hicieron ellos.{the EWD196-7}',
        ],
      },
      {
        titulo: 'Por qué arriba',
        parrafos: [
          'Porque usa todo lo demás. [Para decirle algo a un proceso](caso:el-operador-teclea) hacen falta las conversaciones, los segmentos y el reparto del procesador, y ella no ve ninguna de las tres cosas. Teclea y le contestan.',
        ],
      },
      {
        titulo: 'También la necesitan a ella',
        parrafos: [
          '[La perforadora sin cinta](caso:se-acaba-la-cinta) no sigue hasta que llega alguien con otra. ¿Está entonces [el nivel 3](nivel-3) usando a uno de más arriba? En el sentido de Parnas, no. Lo que ese nivel promete es avisar, y con avisar ya ha cumplido.{parnas p. 268}',
        ],
      },
      {
        titulo: 'Si se equivoca',
        parrafos: [
          'Pone en la lectora la cinta de otro trabajo, por ejemplo. Los pisos de abajo hacen bien lo suyo, el programa lee lo que le dan y el resultado no sirve. Ningún nivel puede saberlo, porque para todos es una cinta que se ha leído bien.',
        ],
      },
    ],
  },
};
