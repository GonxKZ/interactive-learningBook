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
          'Un ordenador holandés, el Electrologica X8, y lo único de toda la escalera que compraron hecho. Los cuatro pisos que tiene justo encima los escribieron entre seis personas, que podían dedicarle la mitad de su tiempo.{the EWD196-0 y EWD196-1}',
          'Tenía 32K palabras de memoria, de 27 bits cada una, que en bytes de ahora serían unos 110 000. Le colgaban [un tambor](maquina/tambor) de 512K palabras y diez aparatos más, que eran tres lectoras y tres perforadoras de cinta, dos teletipos, un trazador y una impresora.{the EWD196-1}',
        ],
      },
      {
        titulo: 'Entre una letra y la siguiente caben 400 lecturas de la memoria',
        parrafos: [
          'La memoria contestaba en 2,5 millonésimas de segundo, y una lectora de cinta daba mil letras por segundo. Con un solo programa dentro, que leyera una letra y se quedara esperando la siguiente, [el procesador](maquina/procesador) se habría pasado casi todo el rato parado.',
          'Para aprovecharlo hay que tener varios programas a medias, y ahí empiezan las complicaciones, porque todos quieren los mismos aparatos.',
        ],
      },
      {
        titulo: 'Sin nada encima, cada programa tendría que ocuparse de todo',
        parrafos: [
          'Tendría que saber en qué momento llega cada letra y en qué parte del tambor ha dejado sus datos, y no podría imprimir sin preguntar antes si la impresora la tiene otro. En un programa así no quedaría sitio para mucho más, y al escribir el siguiente habría que hacerlo otra vez.',
          'Por eso cada piso se queda con uno de esos aparatos, y [los de encima dejan de verlo](caso:lo-que-desaparece). Dijkstra lo tenía entre sus principios. Se escoge una máquina buena y, a partir de ahí, se aguanta todo lo posible sin pensar en cómo es.{the EWD196-0}',
        ],
      },
    ],
  },

  'maquina/procesador': {
    apartados: [
      {
        parrafos: [
          'Es uno y hace las cuentas de todos. En la máquina puede haber muchos programas a medias, pero en cada momento solo avanza el que lo tiene, y quién lo tiene lo decide [el nivel 0](nivel-0).',
        ],
      },
      {
        titulo: 'Se entera sin preguntar de que algo ha acabado',
        parrafos: [
          'El aparato que termina le manda una señal, la interrupción. El procesador acaba la instrucción que tenía entre manos, apunta por dónde iba y se va a atenderla. Sin interrupciones tendría que ir preguntando a los aparatos uno por uno, y mientras pregunta no calcula. Dijkstra aconseja buscar una máquina con unas de las que uno se pueda enamorar.{the EWD196-0}',
        ],
      },
      {
        titulo: 'Mientras uno espera, trabaja para otro',
        parrafos: [
          'Traer algo del tambor cuesta unos 20 ms, y en ese rato la memoria contestaría 8000 veces. Si el programa que lo ha pedido se quedara con el procesador se perderían todas, así que [se le da a otro que pueda seguir](caso:falta-un-segmento). Por eso merece la pena tener varios programas dentro de una máquina que solo puede con uno.',
        ],
      },
      {
        titulo: 'Los trabajos cortos no hacen cola detrás de los largos',
        parrafos: [
          'De uno en uno, un trabajo de un minuto que llegara después de uno de tres horas saldría a las tres horas y un minuto. Lo primero que se pedía a este sistema era que los cortos salieran pronto.{the EWD196-1} Para eso hay que ir pasando el procesador de unos a otros, y es lo que ocurre [cada vez que salta el reloj](caso:salta-el-reloj).',
        ],
      },
    ],
  },

  'maquina/tambor': {
    apartados: [
      {
        parrafos: [
          'Gira sin parar, una vuelta cada 40 ms, y lleva alrededor 512K palabras grabadas en pistas de 1024.{the EWD196-1} Es dieciséis veces mayor que la memoria, así que en él se deja lo que en ella no cabe, que es lo de los programas parados y lo que falta por imprimir.',
        ],
      },
      {
        titulo: 'Hay que esperar a que pase lo que se busca',
        parrafos: [
          'La cabeza, que es la barra de delante, no se mueve y solo lee lo que pasa junto a ella. Un dato puede estar a punto de llegar o acabar de pasar, así que [de media se espera media vuelta](caso:falta-un-segmento), 20 ms. Cuando por fin llega, lo demás de la pista viene seguido, con 39 millonésimas de segundo entre una palabra y la siguiente.',
          'En el dibujo hay doce páginas alrededor, y pasa una cada 3,3 ms. La que está a dos de la cabeza llega en 6,7, y la que acaba de pasar, en 36,7.',
        ],
      },
      {
        titulo: 'Al guardar se espera mucho menos',
        parrafos: [
          'Lo que sale de la memoria puede ir a cualquier página libre, y se escoge [la que antes va a llegar a la cabeza](caso:no-queda-sitio).{the EWD196-4} Con 40 libres repartidas por la vuelta, la primera llega antes de 1 ms, y si cada cosa tuviera que volver a la suya habría que esperar otros 20 de media.',
          'A cambio, casi nada acaba donde estaba, y alguien tiene que [apuntar dónde queda](nivel-1/apuntes).',
        ],
      },
      {
        titulo: 'Dejó de funcionar y las pruebas siguieron',
        parrafos: [
          'El tambor solo lo usa [el nivel 1](nivel-1), y los de más arriba no saben que existe. Cuando estaban probando el nivel 2 o el 3 [se averió el canal](caso:se-estropea-el-tambor) que lo une a la máquina, tardaron bastante en arreglarlo, y mientras tanto pudieron seguir sin él.{the EWD196-9}',
        ],
      },
    ],
  },

  'maquina/consola': {
    apartados: [
      {
        parrafos: [
          'Un teletipo, con un teclado y un rollo de papel en el que escribe la máquina. Por él se entienden [el operador](nivel-5) y los procesos, y hablan de lo que la máquina no puede hacer sola. Tiene un procesador y un tambor, pero no tiene manos, y cuando [a una perforadora se le acaba la cinta](caso:se-acaba-la-cinta) alguien tiene que ir a cambiarla.',
        ],
      },
      {
        titulo: 'Teclear no escribe en el papel',
        parrafos: [
          'Parece una máquina de escribir, y por dentro son dos aparatos distintos. Al pulsar una tecla llegan a la máquina una letra y una interrupción, y en el papel no sale nada hasta que un programa [manda que se imprima](caso:el-operador-teclea).{the EWD196-6} Con ese programa parado se podría seguir tecleando, y el papel seguiría en blanco.',
        ],
      },
      {
        titulo: 'Si escriben dos a la vez, las letras se mezclan',
        parrafos: [
          'Si un proceso escribiera «cinta» y otro «fallo» al mismo tiempo, las letras irían saliendo según llegaran, y en el rollo pondría [«cfianltlao»](caso:sin-turno-para-hablar). Para que no ocurra, [el nivel 2](nivel-2) los hace [hablar por turno](caso:dos-conversaciones).',
        ],
      },
    ],
  },

  'maquina/perifericos': {
    apartados: [
      {
        parrafos: [
          'Por aquí entran los programas y salen los resultados, casi siempre en cinta de papel, donde cada letra es una fila de agujeros. Las tres lectoras leen mil letras por segundo cada una, y las tres perforadoras hacen 150. Detrás están la impresora y el trazador, que dibuja con una pluma.{the EWD196-1}',
        ],
      },
      {
        titulo: 'Perforar una página son trece segundos',
        parrafos: [
          'Una página tiene unas 2000 letras, y en lo que tardan en salir, la memoria podría haber contestado más de cinco millones de veces. Un programa que esperase a cada una no haría otra cosa, y nadie más podría usar esa perforadora hasta que él acabara.',
        ],
      },
      {
        titulo: 'Hay una impresora y todos imprimen',
        parrafos: [
          'Si se la quedara el primero que llega, los demás tendrían que esperar a que acabara su trabajo entero. En lugar de eso, [el nivel 3](nivel-3) va guardando lo que saca cada uno y se lo manda a la impresora cuando toca.',
        ],
      },
      {
        titulo: 'Se diseñó como si nunca fallaran',
        parrafos: [
          'La cinta [se acaba](caso:se-acaba-la-cinta) y el papel se atasca. Dijkstra reconoce dos errores grandes, y el primero es haber pensado durante demasiado tiempo en una instalación perfecta. Cuando se pusieron a decidir qué hacer si fallaba un aparato les costó más de lo que esperaban, en parte por lo refinadas que habían hecho las reglas.{the EWD196-2}',
        ],
      },
    ],
  },

  'nivel-0': {
    apartados: [
      {
        parrafos: [
          'Por encima de este piso no hay procesador. Hay [procesos](nivel-0/procesos), y cada uno va como si tuviera uno para él solo, aunque abajo haya [uno para todos](maquina/procesador). Aquí se decide a quién le toca.',
        ],
      },
      {
        titulo: 'Escoge entre los que pueden seguir',
        parrafos: [
          'El que espera algo del tambor no puede, y el que espera a que otro deje la consola, tampoco, así que a esos se los salta hasta que les llegue lo suyo. Si de los seis hay cuatro esperando, reparte entre dos. Una regla pone delante lo que corre prisa.{the EWD196-5}',
        ],
      },
      {
        titulo: 'Se cambia de proceso por dos motivos',
        parrafos: [
          'Uno es que el que está corriendo [pida algo que no tiene](caso:falta-un-segmento) y no pueda seguir. El otro, que [salte el reloj](caso:salta-el-reloj) y haya que quitarle el procesador aunque le quede trabajo. En los dos casos se apunta por dónde iba, y por eso no pierde nada.',
        ],
      },
      {
        titulo: 'Con el procesador desaparece el tiempo',
        parrafos: [
          'Lo que tarda un proceso depende de cuántas veces le haya tocado, y él no lo sabe. Tampoco puede contar con que otro ya habrá acabado. Si le hace falta que acabe, lo espera, y esa espera está escrita en el programa.{the EWD196-4 y EWD196-5}',
          'Así ninguno depende de lo deprisa que vayan los demás, y el sistema funciona igual en una máquina con un procesador que en una con cuatro.{the EWD196-5}',
        ],
      },
      {
        titulo: 'Va el primero porque los demás son procesos',
        parrafos: [
          'Los segmentos, la consola y los aparatos los llevan procesos, y sin este piso no habría ninguno. También [se probó el primero](caso:probar-de-abajo-arriba), con unos procesos de prueba que comprobaban entre ellos si el procesador se repartía como decían las reglas.{the EWD196-8}',
        ],
      },
    ],
  },

  'nivel-0/procesos': {
    apartados: [
      {
        parrafos: [
          'Cada ficha es un programa a medias. Se tiene guardado por qué instrucción va y con qué números, y con eso se le puede parar en cualquier punto y seguir más tarde.',
          'Las dos primeras, `pr1` y `pr2`, son los programas de dos usuarios. `seg` lleva [los segmentos](nivel-1), `tec` atiende [el teclado de la consola](nivel-2), y `lec` y `per` llevan un aparato cada uno, una lectora y una perforadora.{the EWD196-4}',
        ],
      },
      {
        titulo: 'Casi todos están esperando',
        parrafos: [
          '`seg` no tiene nada que hacer hasta que alguien pide un segmento que está en el tambor, y `per`, hasta que la perforadora termina con la letra anterior. En la bandeja de delante está el que tiene el procesador, y en la de en medio, los que podrían tenerlo.',
          '[Cuando salta el reloj](caso:salta-el-reloj), el que corría pasa a la de en medio. [Cuando pide algo y no está](caso:falta-un-segmento) se va a la del fondo, y de ahí no sale hasta que se lo traen.',
        ],
      },
      {
        titulo: 'Parar a uno no le estropea la cuenta',
        parrafos: [
          'El resultado de un programa sale de sus datos y del orden de sus instrucciones, y ninguna de las dos cosas cambia por tenerlo un rato parado. En eso se apoya todo el sistema, porque quiere decir que siempre se puede hacer que uno espere a otro.{the EWD196-5}',
          'Lo que no se puede escribir es un programa que necesite ir más deprisa que otro, porque aquí nadie sabe a qué velocidad va nadie.{the EWD196-4}',
        ],
      },
      {
        titulo: 'El mismo programa puede ser dos procesos',
        parrafos: [
          'Si dos usuarios traen copias de la misma cinta, lo escrito es igual y en la máquina hay dos fichas, cada una por su línea y con sus datos. El programa es el texto, y el proceso, una de las veces que se ejecuta.',
        ],
      },
    ],
  },

  'nivel-0/reloj': {
    apartados: [
      {
        parrafos: [
          'Interrumpe cada cierto tiempo, esté corriendo quien esté, y se puso para que nadie se quede con la máquina.{the EWD196-5} Un programa que hace cuentas y no pide nada a ningún aparato no soltaría [el procesador](maquina/procesador) hasta acabar. Y [uno que se ha metido en un bucle sin fin](caso:un-bucle-sin-fin), nunca.',
        ],
      },
      {
        titulo: 'Un minuto de trabajo sale a los seis minutos',
        parrafos: [
          'Al saltar, [el nivel 0](nivel-0) recupera el procesador, [deja al que lo tenía con los que pueden seguir y escoge a otro](caso:salta-el-reloj). Pon que saltara cada décima de segundo y que los seis procesos tuvieran trabajo. Cada uno avanzaría una décima y esperaría cinco, así que uno de un minuto acabaría a los seis, aunque los otros cinco fueran de tres horas.',
          'De uno en uno, y si hubiera llegado el último, habría tenido que esperar quince horas.',
        ],
      },
      {
        titulo: 'Hay quien se olvidó de que existía',
        parrafos: [
          'Solo se atiende en este piso, y los de arriba no cuentan con él. [Al probar el nivel 1](caso:probar-de-abajo-arriba) interrumpía todo el rato, y a uno de los que hacían las pruebas se le olvidó que estaba ahí.{the EWD196-8}',
        ],
      },
      {
        titulo: 'Son 20 pruebas en vez de 100',
        parrafos: [
          'El tambor también interrumpe cuando le parece. Si una misma pieza atendiera a los dos, habría que probar cada situación del reloj con cada una del tambor, y con diez de cada uno salen 100. Con el reloj encerrado aquí se prueban primero las suyas, y las del tambor después. Dijkstra dice que de la otra manera, probarlas todas habría sido una ilusión.{the EWD196-8}',
        ],
      },
    ],
  },

  'nivel-1': {
    apartados: [
      {
        parrafos: [
          'De aquí para arriba, lo que está guardado se pide por su nombre, y no se sabe si se encuentra en la memoria o en [el tambor](maquina/tambor). Quien lo sabe es `seg`, un proceso que lo trae y lo lleva cuando hace falta. Dijkstra lo llama *segment controller*.{the EWD196-5}',
        ],
      },
      {
        titulo: 'La página es el sitio, y el segmento, lo que hay en él',
        parrafos: [
          'Miden lo mismo, y por eso cualquier segmento cabe en cualquier página. Páginas hay las que hay, cuatro en la memoria del dibujo y doce en el tambor. Nombres puede haber muchos más, porque uno no ocupa sitio hasta que se guarda algo con él.{the EWD196-4}',
        ],
      },
      {
        titulo: 'Con la memoria llena, cada segmento cuesta dos viajes',
        parrafos: [
          'Si queda una página libre, [traer un segmento](caso:falta-un-segmento) es esperar a que pase por la cabeza del tambor. [Si no queda ninguna](caso:no-queda-sitio) hay que echar antes a otro, y guardarlo cuesta otra espera.',
          'Por eso no conviene tener demasiados programas a la vez. Se echa el segmento de uno para traer el de otro, el primero lo vuelve a pedir, y la máquina se pasa el rato llevando y trayendo.',
        ],
      },
      {
        titulo: 'Un programa puede estar repartido por todo el tambor',
        parrafos: [
          'Como a cada segmento se llega por [lo que hay apuntado de él](nivel-1/apuntes), un programa que ocupa diez páginas puede tenerlas sueltas. No hay que buscarle diez seguidas ni apartar a nadie para hacerle ese hueco.{the EWD196-4}',
        ],
      },
      {
        titulo: 'Va encima del 0 porque es un proceso',
        parrafos: [
          'Mientras el tambor da la vuelta, alguien tiene que darle el procesador a otro, y eso lo hace [el nivel 0](nivel-0). Con la palabra que Parnas propuso unos diez años después, este nivel lo usa, porque solo hace bien su trabajo si el de abajo está y funciona.{parnas p. 268} El 0, en cambio, no necesita a este para nada, y por eso se pudo probar antes.',
        ],
      },
    ],
  },

  'nivel-1/apuntes': {
    apartados: [
      {
        parrafos: [
          'Hay una casilla por segmento, y en ella pone dónde está. `m3` es la página 3 de la memoria y `t7`, la 7 del [tambor](maquina/tambor). Si todavía no se ha guardado nada con ese nombre, lo que dice es que está vacío.{the EWD196-4}',
        ],
      },
      {
        titulo: 'Antes, el nombre de una cosa era su sitio',
        parrafos: [
          'En el sistema que ellos conocían, GIER ALGOL, todo se llamaba por su dirección del tambor, y la memoria solo servía para tenerlo a mano.{the EWD196-3} Una página que se hubiera cambiado tenía que volver a su sitio exacto, porque era donde la iban a buscar.',
          'Con un nombre que no dice dónde está, [se deja en la primera página libre que pase](caso:no-queda-sitio). Los programas solo conocen el nombre, así que al mover un segmento se cambia su casilla y nada más.',
        ],
      },
      {
        titulo: 'Las casillas no pueden irse al tambor',
        parrafos: [
          'Si la de `c` estuviera allí, para saber dónde está `c` habría que traer antes su casilla, y para eso saber dónde está ella. Por eso se quedan todas en la memoria aunque sus segmentos no estén, y mirar una cuesta 2,5 millonésimas de segundo.',
        ],
      },
      {
        titulo: 'Una sin corregir lleva a la página de otro',
        parrafos: [
          'Cuando `b` sale de la memoria hay que cambiar su casilla, porque la página en la que estaba va a ser de otro. Si a `seg` [se le olvida](caso:una-casilla-sin-corregir), en ella sigue poniendo `m2`, y el siguiente que pida `b` recibe lo que haya ahora en la 2. No salta ningún error, porque esa página existe y se lee como cualquier otra.',
          'Tampoco vale cambiarla antes de tiempo. Quien la mirara mientras el tambor gira iría a una página en la que todavía no está lo que busca.',
        ],
      },
      {
        titulo: 'A veces hay dos respuestas buenas',
        parrafos: [
          'El artículo dice que en la casilla pone en qué página está el segmento, «or pages», o en cuáles. No explica cuándo son varias. Lo más natural es que ocurra al traerlo, cuando ya está en la memoria y sigue estando en el tambor.{the EWD196-4}',
        ],
      },
    ],
  },

  'nivel-2': {
    apartados: [
      {
        parrafos: [
          'Cuando el operador empieza a escribir, nadie sabe todavía a qué proceso le habla. Lo dice en la primera frase, así que [alguien tiene que leerla y entenderla](caso:el-operador-teclea) antes de que la conversación sea de nadie. Lo hace `tec`, un proceso que Dijkstra llama *message interpreter*.{the EWD196-6}',
        ],
      },
      {
        titulo: 'Si empieza un proceso, basta con que se presente',
        parrafos: [
          'En la primera frase [dice quién es](caso:se-acaba-la-cinta), y el operador ya sabe con quién trata.{the EWD196-6} Es en la otra dirección donde hace falta el intérprete. Sin él, cada proceso tendría que leer todo lo que se teclea por si es suyo, y si dos creyeran que sí, contestarían los dos.',
        ],
      },
      {
        titulo: 'Desde arriba hay tantas consolas como procesos',
        parrafos: [
          'Cada uno tiene [la suya](nivel-2/consolas), y que abajo haya un solo teletipo se nota en que a veces toca [esperar turno para hablar](caso:dos-conversaciones).',
        ],
      },
      {
        titulo: 'No va en el piso de los segmentos porque los usa',
        parrafos: [
          'A primera vista podría ir ahí, porque los dos son procesos que llevan un aparato. Pero este necesita [las frases](nivel-2/vocabulario) con las que se entiende con el operador, y las tiene en segmentos. [Un piso más abajo](caso:el-interprete-baja) no podría, y se quedaría con un trozo de la memoria para siempre.{the EWD196-6}',
        ],
      },
    ],
  },

  'nivel-2/consolas': {
    apartados: [
      {
        parrafos: [
          'Ninguna de las tres existe. Abajo hay [un teletipo](maquina/consola) y lo usan todos, pero quien escribe un programa lo hace como si tuviera uno para él.{the EWD196-6}',
        ],
      },
      {
        titulo: 'Se pide y se devuelve en un solo sitio',
        parrafos: [
          'Antes de hablar hay que esperar a que el teletipo quede libre y decir quién eres, y al acabar hay que soltarlo. Todo eso está escrito una vez, en [el intérprete](nivel-2), y vale para cualquiera. Si lo hiciera cada programa por su cuenta, bastaría con que a uno se le olvidara soltarlo para que no volviera a hablar nadie.',
        ],
      },
      {
        titulo: 'Que el papel es uno no se puede tapar',
        parrafos: [
          '[Si dos quieren hablar a la vez](caso:dos-conversaciones), el segundo espera a que acabe el primero. Dijkstra lo escribe como una limitación de su sistema, «only one conversation a time», y se cumple con las mismas esperas que usan los procesos para todo lo demás.{the EWD196-6} [Sin turnos](caso:sin-turno-para-hablar), las letras de uno saldrían entre las del otro.',
        ],
      },
      {
        titulo: 'El operador lo ve al revés',
        parrafos: [
          'Tiene un solo teletipo y muchos que le hablan por él. Sabe con quién está porque cada conversación empieza por un nombre.',
        ],
      },
    ],
  },

  'nivel-2/vocabulario': {
    apartados: [
      {
        parrafos: [
          'Por estas frases va la consola en el nivel 2 y no en el 1. Son las que saben decir los procesos y las que se le entienden al operador, y [el intérprete](nivel-2) las consulta [cada vez que alguien escribe](caso:el-operador-teclea).',
        ],
      },
      {
        titulo: 'Están en segmentos porque pueden llegar a ser muchas',
        parrafos: [
          'Dijkstra dice que en cuanto a los operadores les apeteciera que la máquina les hablara con más adorno habría que añadir frases, y tenerlas siempre en la memoria acabaría siendo demasiado pedir.{the EWD196-6} En un segmento pasan casi todo el tiempo en [el tambor](maquina/tambor), y se traen cuando alguien va a hablar.',
        ],
      },
      {
        titulo: 'Un piso más abajo no se podrían ir',
        parrafos: [
          'El nivel 1 es donde se hacen los segmentos, y lo que está en él no puede usarlos. A las frases habría que [reservarles un trozo de la memoria](caso:el-interprete-baja), hablara alguien o no, y con 2K palabras se quedarían con una de cada dieciséis.',
        ],
      },
      {
        titulo: 'Dos que se necesitan no se pueden probar por separado',
        parrafos: [
          'También se podrían dejar los dos en el mismo piso, con el intérprete pidiendo segmentos y `seg` avisando al operador cuando falla el tambor. Entonces ninguno funcionaría sin el otro, y no habría manera de probar uno antes de tener los dos.',
        ],
      },
    ],
  },

  'nivel-3': {
    apartados: [
      {
        parrafos: [
          'Cada [aparato](maquina/perifericos) tiene un proceso que se dedica solo a él. El de una lectora [lee por adelantado](nivel-3/entrada) y guarda lo leído, y el de una perforadora [va sacando](nivel-3/salida) lo que otros han dejado escrito.{the EWD196-6}',
        ],
      },
      {
        titulo: 'Un programa no sabe en qué lectora está su cinta',
        parrafos: [
          'Lee de una entrada y escribe en una salida, y es aquí donde se decide a qué aparato le toca cada una.{the EWD196-6} Si se rompe una perforadora se da otra, y no hay que cambiar ningún programa. Lo que sí se nota es que hay pocas, porque cuando están todas ocupadas toca esperar.{the EWD196-7}',
        ],
      },
      {
        titulo: 'La impresora no se queda parada en manos de nadie',
        parrafos: [
          'Si cada programa la pidiera para él, la tendría hasta acabar aunque entre un renglón y otro pasara diez minutos calculando, y los demás estarían esperando a una impresora que no imprime. Con un proceso que solo la atiende a ella, está ocupada lo que tarda en imprimir.',
        ],
      },
      {
        titulo: 'Va encima del 2 para poder avisar',
        parrafos: [
          'Los aparatos fallan y [hay que decírselo al operador](caso:se-acaba-la-cinta), y para eso tiene que existir ya la manera de [hablar con él](nivel-2).{the EWD196-6 y EWD196-7} Un piso más abajo, una perforadora sin cinta se quedaría parada sin que nadie supiera por qué.',
        ],
      },
    ],
  },

  'nivel-3/entrada': {
    apartados: [
      {
        parrafos: [
          'Letras que nadie ha pedido todavía. [La lectora](maquina/perifericos) las ha ido leyendo mientras el programa hacía otra cosa, y se quedan aquí hasta que las pida. En el dibujo caben cuatro, y el artículo no dice cuántas se guardaban.',
        ],
      },
      {
        titulo: 'Cien letras en 250 millonésimas de segundo',
        parrafos: [
          'Una lectora da una letra cada milésima, así que un programa que fuera leyendo cien directamente de la cinta esperaría una décima de segundo. Si ya están aquí, las recoge en lo que tardan cien lecturas de la memoria, que es 400 veces menos.',
        ],
      },
      {
        titulo: 'Unas veces espera la lectora, y otras, el programa',
        parrafos: [
          '[Mientras el programa calcula](caso:la-lectora-se-adelanta) la bandeja se va llenando, y cuando no cabe otra letra la lectora se para. Si es el programa quien va más deprisa, la vacía, y entonces espera él.',
          'Los dos se avisan. Quien recoge una letra despierta a la lectora, que estaba esperando sitio, y ella, al dejar otra, despierta al programa.',
        ],
      },
      {
        titulo: 'Con una bandeja mayor no se lee más deprisa',
        parrafos: [
          'Una cinta de 60 000 letras tarda un minuto en pasar por la lectora, quepan en la bandeja cuatro o cuatro mil. Con más sitio, un programa que trabaja a ratos se para menos veces, pero uno que pide siempre más deprisa de lo que se lee se para igual.',
        ],
      },
      {
        titulo: 'Se cuida de que lleguen todas, digan lo que digan',
        parrafos: [
          'Si el operador [coloca la cinta de otro trabajo](caso:la-cinta-de-otro), sus letras entran enteras y en orden, que es lo que promete este nivel. Que sean las que hacían falta lo tendría que mirar el programa que las pide.',
        ],
      },
    ],
  },

  'nivel-3/salida': {
    apartados: [
      {
        parrafos: [
          'Lo que los programas han mandado perforar o imprimir y está esperando a su aparato. Dejarlo aquí cuesta lo que tarda la memoria, y el programa puede irse a otra cosa mientras la perforadora trabaja a su paso, 150 letras por segundo.',
        ],
      },
      {
        titulo: 'A cada aparato le habla uno solo',
        parrafos: [
          'Si dos programas mandaran sus renglones a la impresora según los van teniendo, saldrían mezclados en el mismo papel. Por eso el único que le manda algo es su proceso, que saca lo de uno entero y después lo del otro.',
        ],
      },
      {
        titulo: 'Si el aparato se para, la bandeja se llena',
        parrafos: [
          '[Sin cinta en la perforadora](caso:se-acaba-la-cinta) no sale nada, y quien quiere dejar otra letra tiene que esperar a que haya sitio. Los que no usan esa perforadora siguen como si nada.',
        ],
      },
      {
        titulo: 'Guardarlo «en segmentos» los salvó de parar',
        parrafos: [
          'Lo que espera aquí va en [segmentos](nivel-1), y con el tambor en marcha da lo mismo que decir que va al tambor. [El día que se averió](caso:se-estropea-el-tambor) no dio lo mismo. Usando menos segmentos cabían todos en la memoria y las pruebas siguieron, pero si la impresora se hubiera escrito como «guárdalo en el tambor» e «imprime desde el tambor», no habrían podido.{the EWD196-9}',
        ],
      },
    ],
  },

  'nivel-4': {
    apartados: [
      {
        parrafos: [
          'En la hoja pone «lee, calcula, escribe», y no dice de dónde ni en qué. Es el programa de un usuario, y en él no aparecen el tambor ni las lectoras, porque [cada piso ha ido tapando un aparato](caso:lo-que-desaparece).',
        ],
      },
      {
        titulo: 'No saben nada unos de otros',
        parrafos: [
          'Comparten la máquina y una biblioteca de procedimientos, en la que hay un traductor de ALGOL 60. Datos comunes por los que se pudieran hablar no tienen.{the EWD196-2} Cada uno está escrito como si fuera el único.',
        ],
      },
      {
        titulo: 'Lo que les pasa solo se nota en la hora',
        parrafos: [
          '[Les quitan el procesador](caso:salta-el-reloj) o [lo que piden está en el tambor](caso:falta-un-segmento), y después siguen por donde iban. La cuenta sale igual, porque [parar a un proceso](nivel-0/procesos) no cambia lo que hace, pero el mismo programa con los mismos datos puede dar hoy el resultado en dos minutos y mañana en cinco.',
        ],
      },
      {
        titulo: 'Sin los pisos de abajo, cada uno llevaría dentro su trozo de sistema',
        parrafos: [
          'Tendría su parte para el tambor, otra para la consola y otra para la impresora. Además, dos programas escritos por personas que no se conocen tendrían que ponerse de acuerdo para no usarlos a la vez.',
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
        titulo: 'Está arriba porque usa todo lo demás',
        parrafos: [
          'Para [decirle algo a un proceso](caso:el-operador-teclea) hacen falta las conversaciones, los segmentos y el reparto del procesador. Ella no ve ninguna de las tres cosas, solo teclea y le contestan.',
        ],
      },
      {
        titulo: 'También la necesitan a ella',
        parrafos: [
          '[Una perforadora sin cinta](caso:se-acaba-la-cinta) no sigue hasta que llega alguien con otra, y parece que [el nivel 3](nivel-3) esté usando a uno de más arriba. En el sentido de Parnas no lo usa, porque lo que ese nivel promete es avisar, y con avisar ya ha cumplido.{parnas p. 268}',
        ],
      },
      {
        titulo: 'Si se equivoca, no hay nivel que lo note',
        parrafos: [
          'Puede [poner en la lectora la cinta de otro trabajo](caso:la-cinta-de-otro). Los pisos de abajo hacen bien lo suyo, el programa calcula con lo que le dan y el resultado no sirve. Para todos ellos es una cinta que se ha leído sin problemas.',
        ],
      },
    ],
  },
};
