/**
 * Lo que se lee de cada caja. Los pasos salen de `sin-cerrojos/garantias`, las veces que hubo que repetir, de `pila`, y las
 * dos colas, de `competir`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  h91: 'herlihy-1991-wait-free',
  h03: 'herlihy-2003-obstruction-free',
  ms: 'michael-scott-1996-queues',
  mit: 'mit-6172-2018-lec17',
  perf: 'mckenney-2026-perfbook',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  cualquiera: {
    apartados: [
      {
        parrafos: [
          'La caja de fuera. Caben en ella todas las maneras de compartir algo entre hilos, y de las que solo están aquí no se puede asegurar que acabe nadie si uno se para.',
          'El ejemplo que lleva dentro es el más corriente. Tres hilos suman uno a la misma cuenta y, para no pisarse, hay [un cerrojo](caso:con-cerrojo). Quien lo coge suma y lo suelta, y mientras tanto los demás solo pueden mirar si ya está libre.',
        ],
      },
      {
        titulo: 'Un hilo parado detiene a los otros dos',
        parrafos: [
          'El cordel que va de A al cerrojo dice quién lo ha cogido. [Con A parado](caso:uno-se-para) nadie más lo puede soltar, y B y C se quedan dando vueltas con la cuenta en 5.',
          'Para que A se pare no hace falta nada raro. El sistema le quita el núcleo para dárselo a otro, o toca una página que hay que traer del disco.{ms p. 1} [Cuando vuelve](caso:vuelve-el-parado) todo sigue como si nada, pero no se sabe cuándo volverá, y si lo han matado, no vuelve.',
        ],
      },
      {
        titulo: 'Quitando el cerrojo no se sale de aquí',
        parrafos: [
          '[B y C esperan un aviso](caso:esperar-sin-cerrojo) que tiene que dar A, y mientras no llega dan vueltas. En ese programa no hay ningún cerrojo, y aun así, si A se para antes de avisar, los otros dos se quedan igual que antes. Lo que deja a un programa en esta caja es que alguien tenga que esperar a que otro haga algo.',
        ],
      },
      {
        titulo: 'Lo que un cerrojo sí puede prometer',
        parrafos: [
          '[Si no se para nadie](caso:nadie-se-para), siempre entra alguno, y con un cerrojo que atienda por orden de llegada acaban entrando todos.{perf §14.2, p. 322 del PDF} [Las otras tres cajas](cualquiera/sin-obstruccion) añaden lo que pasa cuando alguien se para.',
        ],
      },
      {
        titulo: 'Estar aquí no es ir más lento',
        parrafos: [
          'Con ocho hilos metiendo y sacando de una cola sin descanso, la que lleva un cerrojo cuesta 717 sumas por cada pareja de operaciones, y la de Michael y Scott, que está [dos cajas más adentro](cualquiera/sin-obstruccion/sin-cerrojos), 1410. Estas promesas hablan de quién acaba. Lo que se tarda hay que medirlo.',
        ],
      },
    ],
  },

  'cualquiera/sin-obstruccion': {
    apartados: [
      {
        parrafos: [
          'Un hilo acaba si durante un rato no se mueve ningún otro, estén donde estén.{h03 p. 1} En [la caja de fuera](cualquiera) C se quedaba esperando a que A volviera. Aquí [se han parado A y B](caso:se-paran-dos), cada uno a la mitad de lo suyo, y C acaba.',
        ],
      },
      {
        titulo: 'Un turno que se puede tapar',
        parrafos: [
          'Al lado de la cuenta hay un turno, que es un nombre escrito. Cada hilo pone el suyo, lee la cuenta, y solo suma si el nombre no ha cambiado. Mirar el nombre y sumar van en una sola instrucción, porque si fueran dos se podría colar otro entre ellas.',
          'El cerrojo había que encontrarlo libre, mientras que el turno se escribe encima de lo que haya, sin pedir permiso. Por eso un hilo parado no le cierra el paso a nadie, aunque cuando vuelva tendrá que empezar otra vez.',
        ],
      },
      {
        titulo: 'Dos que se estorban sin parar',
        parrafos: [
          'Cuando no se para nadie puede no acabar ninguno. [A pone su nombre, B lo tapa](caso:se-quitan-el-turno), A lo vuelve a poner, y aunque los dos están trabajando la cuenta sigue en 5. Es un bloqueo vivo, y esta promesa no lo evita.',
          'Se arregla esperando. Quien se ha visto estorbado se queda quieto un rato, elegido al azar y más largo cada vez que le pasa, y es fácil que el otro acabe en ese tiempo.{h03 p. 2} Si la espera está mal elegida el programa irá más lento, pero la cuenta seguirá saliendo bien.',
        ],
      },
      {
        titulo: 'Por qué pedir tan poco',
        parrafos: [
          'Una estructura que promete menos es más fácil de escribir. Quienes propusieron esta en 2003 tenían hecho así un árbol rojinegro, y decían no conocer nada tan complicado que cumpliera lo de [la caja siguiente](cualquiera/sin-obstruccion/sin-cerrojos).{h03 p. 2}',
        ],
      },
    ],
  },

  'cualquiera/sin-obstruccion/sin-cerrojos': {
    apartados: [
      {
        parrafos: [
          'Mientras haya hilos dando pasos, alguno acaba.{h03 p. 1} Es lo que faltaba en [la caja anterior](cualquiera/sin-obstruccion), donde podían estar todos trabajando sin que acabara ninguno.',
        ],
      },
      {
        titulo: 'Cada fallo es el acierto de otro',
        parrafos: [
          'Cada hilo lee la cuenta, calcula la siguiente y la pone con una instrucción que compara antes de cambiar. Si el número ya no es el que leyó, no toca nada y le dice que ha fallado.',
          '[Los tres han leído 5](caso:los-tres-leen-lo-mismo). El primero en llegar pone un 6 y acaba, y a los otros dos les falla porque la cuenta ha cambiado. Como solo la cambia quien acaba de sumar, mientras alguno falle hay otro que avanza.',
        ],
      },
      {
        titulo: 'Para los demás, el que se para no existe',
        parrafos: [
          '[A se ha parado](caso:se-para-con-un-5) después de leer. El 5 lo tiene en un registro suyo, así que nadie nota que haya pasado por allí. Cuando vuelva le fallará, leerá el 7 que se encuentre y pondrá un 8.',
        ],
      },
      {
        titulo: 'Nadie promete que vayas a ser tú',
        parrafos: [
          '[A lee 5 y le ponen un 6](caso:uno-pierde-siempre), lee 6 y le ponen un 7, y nada impide que siga así, aunque en la práctica pasa poco.{mit diap. 49} Con ocho hilos metiendo y sacando medio millón de nodos cada uno en una pila, se repite de media una vez de cada doce, y la operación a la que peor le fue tuvo que repetir 49 veces.',
        ],
      },
      {
        titulo: 'El nombre engaña',
        parrafos: [
          '*Lock-free* suena a que basta con no usar cerrojos, pero el programa [del aviso](caso:esperar-sin-cerrojo) no tiene ninguno y se queda en [la caja de fuera](cualquiera). En 1996 el nombre todavía se usaba así. Michael y Scott hablan de colas que son *lock-free* y en las que uno lento puede parar a los demás,{ms p. 1} y a lo de esta caja lo llamaban *non-blocking*.',
        ],
      },
    ],
  },

  'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas': {
    apartados: [
      {
        parrafos: [
          'Acaban todos, y cada uno en un número finito de pasos suyos, vayan a la velocidad que vayan los demás.{h91 p. 1} Está dentro de las otras porque también cumple lo que prometen ellas. Si acaban todos, acaba alguno, y acaba quien se queda solo.',
        ],
      },
      {
        titulo: 'Todo en una instrucción',
        parrafos: [
          'Sumar uno a una cuenta lo hace el procesador de una vez. [Llegan los tres juntos](caso:de-una-vez) y cada uno lee, suma y guarda sin un momento a medias en el que se pueda colar otro, así que no hay nada que repetir. Un hilo que [se pare](caso:se-para-y-no-estorba) habrá sumado del todo o no habrá empezado.',
        ],
      },
      {
        titulo: 'Hacer también lo del que se ha parado',
        parrafos: [
          'Si lo que hay que hacer no cabe en una instrucción, unos hilos hacen lo de otros. [A apunta lo que quiere](caso:se-ayudan) donde lo vean todos y se para. B viene a lo suyo, ve el apunte y hace antes lo de A. En [la caja anterior](cualquiera/sin-obstruccion/sin-cerrojos) había uno al que siempre se le adelantaban, y aquí los que se le adelantan le van haciendo lo suyo.',
          'Herlihy demostró que así se puede hacer cualquier estructura, y que con n hilos nadie da más de n + 1 vueltas. Si al mismo método se le quita la ayuda, se queda en la caja anterior.{h91 pp. 21 a 23}',
        ],
      },
      {
        titulo: 'Se paga aunque nadie lo necesite',
        parrafos: [
          'Hay que mirar los apuntes de los demás en cada operación, también cuando no hay nadie esperando.{h03 p. 2} Con [la caja anterior](cualquiera/sin-obstruccion/sin-cerrojos) suele ser suficiente, siempre que quedarse sin acabar sea allí algo que podría pasar y que en la práctica no pasa.{h03 p. 1} Esta se deja para cuando hay un plazo que cumplir, como en un programa que toca música.',
        ],
      },
      {
        titulo: 'La promesa se cuenta en pasos',
        parrafos: [
          'Mientras un hilo está parado no da ninguno. Puede que otro le haya hecho [lo que dejó apuntado](caso:se-ayudan), pero no se entera hasta que lo ponen otra vez en marcha, y por eso para cumplir un plazo en segundos hace falta también que el sistema le dé un núcleo a tiempo.',
        ],
      },
    ],
  },
};
