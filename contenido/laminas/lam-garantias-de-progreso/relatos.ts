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
          'La caja de fuera. Caben en ella todas las maneras de compartir algo entre hilos. De las que solo están aquí no se puede asegurar que acabe nadie si uno se para.',
          'El ejemplo que lleva dentro es el más corriente. Tres hilos suman uno a la misma cuenta y, para no pisarse, hay [un cerrojo](caso:con-cerrojo). Quien lo coge suma y lo suelta. Mientras tanto los demás solo pueden mirar si ya está libre.',
        ],
      },
      {
        titulo: 'Si se para quien lo tiene',
        parrafos: [
          'El cordel que va de A al cerrojo dice quién lo ha cogido. [Con A parado](caso:uno-se-para) nadie más lo puede soltar, y B y C se quedan dando vueltas con la cuenta en 5.',
          'Para que A se pare no hace falta nada raro. El sistema le quita el núcleo para dárselo a otro, o toca una página que hay que traer del disco.{ms p. 1} [Cuando vuelve](caso:vuelve-el-parado) todo sigue como si nada, pero no se sabe cuándo volverá. Y si lo han matado, no vuelve.',
        ],
      },
      {
        titulo: 'Quitando el cerrojo no se sale de aquí',
        parrafos: [
          '[B y C esperan un aviso](caso:esperar-sin-cerrojo) que tiene que dar A, y mientras no llega dan vueltas. En ese programa no hay ningún cerrojo. Si A se para antes de avisar, los otros dos se quedan igual que antes. Lo que deja a un programa en esta caja es que alguien tenga que esperar a que otro haga algo.',
        ],
      },
      {
        titulo: 'Lo que un cerrojo sí puede prometer',
        parrafos: [
          'Que si no se para nadie, siempre entra alguno. Y los que atienden por orden de llegada, que entran todos.{perf §14.2, p. 322 del PDF} [Las otras tres cajas](cualquiera/sin-obstruccion) añaden lo que pasa cuando alguien se para.',
        ],
      },
      {
        titulo: 'Estar aquí no es ir más lento',
        parrafos: [
          'Con ocho hilos metiendo y sacando de una cola sin descanso, la que lleva un cerrojo cuesta 717 sumas por cada pareja de operaciones. La de Michael y Scott, que está [dos cajas más adentro](cualquiera/sin-obstruccion/sin-cerrojos), 1410. Estas promesas hablan de quién acaba. Lo que se tarda hay que medirlo.',
        ],
      },
    ],
  },

  'cualquiera/sin-obstruccion': {
    apartados: [
      {
        parrafos: [
          'Un hilo acaba si durante un rato no se mueve ningún otro, estén donde estén.{h03 p. 1} En [la caja de fuera](cualquiera) C se quedaba esperando a que A volviera. Aquí [se han parado A y B](caso:uno-se-para), cada uno a la mitad de lo suyo, y C acaba.',
        ],
      },
      {
        titulo: 'Un turno que se puede tapar',
        parrafos: [
          'Al lado de la cuenta hay un turno, que es un nombre escrito. Cada hilo pone el suyo, lee la cuenta, y solo suma si el nombre no ha cambiado. Mirar el nombre y sumar van en una sola instrucción, porque si fueran dos se podría colar otro entre ellas.',
          'El cerrojo había que encontrarlo libre. El turno se escribe encima de lo que haya, sin pedir permiso. Por eso un hilo parado no le cierra el paso a nadie, y cuando vuelva tendrá que empezar otra vez.',
        ],
      },
      {
        titulo: 'Si no se para nadie',
        parrafos: [
          'Entonces puede no acabar ninguno. [A pone su nombre, B lo tapa](caso:se-quitan-el-turno), A lo vuelve a poner. Los dos están trabajando y la cuenta sigue en 5. Es un bloqueo vivo, y esta promesa no lo evita.',
          'Se arregla esperando. Quien se ha visto estorbado se queda quieto un rato, elegido al azar y más largo cada vez que le pasa, y es fácil que el otro acabe en ese tiempo.{h03 p. 2} Si la espera está mal elegida el programa irá más lento, y la cuenta seguirá saliendo bien.',
        ],
      },
      {
        titulo: 'Por qué pedir tan poco',
        parrafos: [
          'Porque es más fácil de escribir. Quienes lo propusieron en 2003 tenían hecho así un árbol rojinegro, y decían no conocer nada tan complicado que cumpliera lo de [la caja siguiente](cualquiera/sin-obstruccion/sin-cerrojos).{h03 p. 2}',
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
        titulo: 'Si a uno le falla, es que otro ha acertado',
        parrafos: [
          'Cada hilo lee la cuenta, calcula la siguiente y la pone con una instrucción que compara antes de cambiar. Si el número ya no es el que leyó, no toca nada y le dice que ha fallado.',
          '[Los tres han leído 5](caso:nadie-se-para). El primero en llegar pone un 6 y acaba. A los otros dos les falla porque la cuenta ha cambiado, y solo la cambia quien acaba de sumar. Mientras alguno falle, hay otro que avanza.',
        ],
      },
      {
        titulo: 'Cuando se para uno',
        parrafos: [
          '[A se ha parado](caso:uno-se-para) después de leer. El 5 lo tiene en un registro suyo, y para los demás es como si no hubiera pasado por allí. [Cuando vuelva](caso:vuelve-el-parado) le fallará, leerá el 7 que se encuentre y pondrá un 8.',
        ],
      },
      {
        titulo: 'Lo que no promete',
        parrafos: [
          'Que vayas a ser tú. [A lee 5 y le ponen un 6](caso:uno-pierde-siempre), lee 6 y le ponen un 7. Nada impide que siga así. En la práctica pasa poco.{mit diap. 49} Con ocho hilos metiendo y sacando medio millón de nodos cada uno en una pila, se repite de media una vez de cada doce, y la operación a la que peor le fue tuvo que repetir 49 veces.',
        ],
      },
      {
        titulo: 'El nombre engaña',
        parrafos: [
          '*Lock-free* suena a que basta con no usar cerrojos. El programa [del aviso](caso:esperar-sin-cerrojo) no tiene ninguno y se queda en [la caja de fuera](cualquiera). En 1996 el nombre todavía se usaba así. Michael y Scott hablan de colas que son *lock-free* y en las que uno lento puede parar a los demás.{ms p. 1} A lo de esta caja lo llamaban *non-blocking*.',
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
        titulo: 'Si cabe en una instrucción',
        parrafos: [
          'Ya está hecho. [Llegan los tres a la vez](caso:de-una-vez) y cada uno lee, suma y guarda de un golpe. No hay un momento a medias en el que se pueda colar otro, y tampoco nada que repetir. Un hilo que [se pare](caso:uno-se-para) habrá sumado del todo o no habrá empezado.',
        ],
      },
      {
        titulo: 'Si no cabe',
        parrafos: [
          'Se ayudan. [A apunta lo que quiere](caso:se-ayudan) donde lo vean todos y se para. B viene a lo suyo, ve el apunte y hace antes lo de A. Al que siempre le ganaban en [la caja anterior](cualquiera/sin-obstruccion/sin-cerrojos) lo acaban ahora los que le ganan.',
          'Herlihy demostró que así se puede hacer cualquier estructura, y que con n hilos nadie da más de n + 1 vueltas. Si al mismo método se le quita la ayuda, se queda en la caja anterior.{h91 pp. 21 a 23}',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Hay que mirar los apuntes de los demás en cada operación, también cuando no hay nadie esperando.{h03 p. 2} Por eso casi siempre basta con la caja anterior, y esta se deja para quien tiene un plazo, como un programa que toca música.',
        ],
      },
      {
        titulo: 'Son pasos, no segundos',
        parrafos: [
          'Un hilo que está parado no da pasos, así que tampoco acaba. Nadie lo estorba, pero alguien tiene que ponerlo en marcha. Para cumplir un plazo hace falta también que el sistema le dé un núcleo a tiempo.',
        ],
      },
    ],
  },
};
