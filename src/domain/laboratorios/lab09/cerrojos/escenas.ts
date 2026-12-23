/** Las escenas de la mesa `cerrojos`, de mirar y entrar a los filósofos que se quedan sin comer. */
import type { Escenario, Final } from '../../nucleo/motor.ts';
import {
  banderas,
  comprobar,
  conTurno,
  dekker,
  dosCerrojos,
  esperarAviso,
  filosofos,
  giratorio,
  mcs,
  mutexConFutex,
  panaderia,
  peterson,
} from './algoritmos.ts';
import { buscar, type Tabla } from './busqueda.ts';
import { estaAtascada, iniciarMaquina } from './maquina.ts';
import type { Algoritmo } from './programa.ts';
import { cuantos } from './textos.ts';
import type { Accion, Configuracion, Estado, Memoria, Meta } from './tipos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const jugar = (
  algoritmo: Algoritmo,
  busca: Meta | null = null,
  memoria: Memoria = 'en-orden',
  cuenta = false,
): Configuracion => ({ algoritmo, memoria, busca, cuenta });

/** Una pregunta sobre un algoritmo que no cabe en la búsqueda no tendría respuesta, y «no se puede» sería falso. */
function tablaDe({ algoritmo, memoria }: Estado): Tabla {
  const tabla = buscar(algoritmo, memoria);
  if (tabla === null) throw new Error(`«${algoritmo.nombre}» tiene demasiados estados para preguntar por él`);
  return tabla;
}

/** A cuántos pasos del principio está lo que se busca; `null` si no puede pasar. */
const aCuantosPasos = (estado: Estado, meta: Meta): number | null =>
  tablaDe(estado).faltan(iniciarMaquina(estado.algoritmo), meta);

const estadosDe = (estado: Estado): number => tablaDe(estado).estados;

const seAtasca = ({ estado }: Final<Estado>): boolean => estaAtascada(estado.algoritmo, estado.maquina);

/** 0 si pasa en las dos, 1 si solo en la primera, 2 si solo en la segunda y 3 si en ninguna. */
const enCuales = (primera: boolean, segunda: boolean): number =>
  primera ? (segunda ? 0 : 1) : segunda ? 2 : 3;

/** Si han entrado en el orden de los números que cogieron, que siguen en el `r1` de cada uno. */
const entranPorNumero = ({ estado: { maquina, cuentas } }: Final<Estado>): boolean =>
  cuentas.entradas.every((hilo, orden) => maquina.hilos[hilo - 1]?.registros['r1'] === orden);

const pasos = (cantidad: number | null): string => cuantos(cantidad ?? 0, 'paso', 'pasos');

export const escenas: readonly [Escena, ...Escena[]] = [
  {
    id: 'comprobar-y-entrar',
    titulo: 'Mirar y luego cerrar',
    invitacion:
      'Cada hilo mira si está libre, cierra y entra. Elige quién da cada paso e intenta que haya dos dentro.',
    configuracion: jugar(comprobar, 'dos-dentro'),
    comparar: {
      rotulos: ['Mirar y después cerrar', 'Todo a la vez, con `exchange`'],
      configuracion: jugar(giratorio(2), 'dos-dentro'),
    },
    horizonte: 8,
    fotogramas: [0, 2, 4],
    prediccion: {
      pregunta: '¿En cuántos pasos se puede conseguir que haya dos dentro, si cada uno mira antes de cerrar?',
      opciones: [
        'No se puede: quien lo encuentra cerrado espera',
        'En cuatro',
        'En ocho, los de los dos hilos',
      ],
      segun: 'todas-las-historias',
      correcta: ([{ estado }]) => {
        const faltan = aCuantosPasos(estado, 'dos-dentro');
        if (faltan === null) return 0;
        return faltan === 4 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `El camino más corto tiene ${pasos(aCuantosPasos(estado, 'dos-dentro'))}: miran los dos, los dos lo ven libre y los dos cierran. Comprobar no sirve de nada si entre la mirada y el cierre cabe otro. \`exchange\` deja el 1 y dice qué había en una sola operación, y entonces solo uno puede encontrar el 0.`,
    },
  },
  {
    id: 'despues-de-ti',
    titulo: 'Después de ti',
    invitacion:
      'Ahora cada uno levanta la mano antes de mirar si la tiene levantada el otro. Mira qué pasa si los dos la levantan a la vez.',
    configuracion: jugar(banderas, 'atasco'),
    horizonte: 8,
    fotogramas: [0, 1, 2],
    prediccion: {
      pregunta: '¿Qué puede salir mal si primero se levanta la mano y después se mira?',
      opciones: ['Que entren los dos', 'Que no entre ninguno', 'Nada'],
      segun: 'todas-las-historias',
      correcta: ([{ estado }]) => {
        if (aCuantosPasos(estado, 'dos-dentro') !== null) return 0;
        return aCuantosPasos(estado, 'atasco') === null ? 2 : 1;
      },
      explicacion: ([{ estado }]) =>
        `Entrar los dos ya no puede ser: quien mira segundo ve la mano del primero. Pero bastan ${pasos(aCuantosPasos(estado, 'atasco'))} para que no entre nadie. Con las dos manos levantadas, cada uno espera a que el otro la baje, y ninguno la va a bajar.`,
    },
  },
  {
    id: 'dekker',
    titulo: 'Un turno para los choques',
    invitacion:
      'Dekker añadió un turno que solo se mira cuando hay choque. Haz que choquen y sigue al que tiene que ceder.',
    configuracion: jugar(dekker()),
    horizonte: 26,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Queda algún orden en el que entren dos, o en el que no entre nadie?',
      opciones: ['Sí, que entren dos', 'Sí, que no entre nadie', 'No, ninguna de las dos cosas'],
      segun: 'todas-las-historias',
      correcta: ([{ estado }]) => {
        if (aCuantosPasos(estado, 'dos-dentro') !== null) return 0;
        return aCuantosPasos(estado, 'atasco') === null ? 2 : 1;
      },
      explicacion: ([{ estado }]) =>
        `La mesa ha mirado los ${estadosDe(estado)} estados a los que se puede llegar y no pasa en ninguno. Si las dos manos están levantadas, el turno dice quién la baja y espera. El otro insiste, entra, y al salir pasa el turno.`,
    },
  },
  {
    id: 'peterson',
    titulo: 'Tres líneas de Peterson',
    invitacion:
      'Levantar la mano, ceder el turno y esperar. Intenta que entren los dos: cada vez que cambies un paso verás a cuántos estás.',
    configuracion: jugar(peterson()),
    horizonte: 10,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Pueden entrar los dos a la vez, si cada escritura la ven todos en el acto?',
      opciones: ['Sí, si los dos ceden el turno a la vez', 'No, en ningún orden'],
      segun: 'todas-las-historias',
      correcta: ([{ estado }]) => (aCuantosPasos(estado, 'dos-dentro') === null ? 1 : 0),
      explicacion: ([{ estado }]) =>
        `Hay ${estadosDe(estado)} estados, y en ninguno están los dos dentro. Pueden ceder a la vez, sí, pero \`turno\` solo guarda un número. La última escritura gana, y quien la hizo es el que espera.`,
    },
  },
  {
    id: 'peterson-sin-orden',
    titulo: 'El mismo Peterson, en un x86',
    invitacion:
      'Las mismas líneas con `release` y `acquire`, en un x86-64. Cada escritura pasa antes por el búfer de su núcleo. Fíjate en qué lee cada hilo.',
    configuracion: jugar(peterson('acq_rel'), 'dos-dentro', 'x86'),
    comparar: {
      rotulos: ['Con `release` y `acquire`', 'Con `seq_cst`'],
      configuracion: jugar(peterson(), 'dos-dentro', 'x86'),
    },
    horizonte: 16,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Entran los dos a la vez?',
      opciones: [
        'No, es el algoritmo de Peterson',
        'Con `release` y `acquire` puede pasar, y con `seq_cst` no',
        'Puede pasar en los dos',
      ],
      segun: 'las-dos-historias',
      correcta: ([suelto, fuerte]) =>
        [2, 1, 0, 0][
          enCuales(
            aCuantosPasos(suelto.estado, 'dos-dentro') !== null,
            aCuantosPasos(fuerte.estado, 'dos-dentro') !== null,
          )
        ] ?? 0,
      explicacion: ([suelto]) =>
        `Con \`release\` bastan ${pasos(aCuantosPasos(suelto.estado, 'dos-dentro'))}. Los dos levantan la mano, pero cada mano está todavía en el búfer de su núcleo, y el otro lee un 0. Un \`store\` con \`seq_cst\` se compila con \`xchg\`, que no sigue hasta que el búfer está vacío.`,
    },
  },
  {
    id: 'panaderia',
    titulo: 'Coger número en la panadería',
    invitacion:
      'Cada hilo mira los números que hay y coge uno mayor. No hace falta ninguna operación especial. Prueba a que los dos lo cojan a la vez.',
    configuracion: jugar(panaderia(2)),
    horizonte: 20,
    fotogramas: [0, 2, 6, 10],
    prediccion: {
      pregunta: '¿Qué pasa si los dos cogen el mismo número?',
      opciones: ['Entran los dos', 'No entra ninguno', 'Entra el hilo de número menor y el otro espera'],
      segun: 'todas-las-historias',
      correcta: ([{ estado }]) => {
        if (aCuantosPasos(estado, 'dos-dentro') !== null) return 0;
        return aCuantosPasos(estado, 'atasco') === null ? 2 : 1;
      },
      explicacion: ([{ estado }]) =>
        `Puede pasar, porque mirar los números y coger el suyo no son un solo paso. Entonces desempata el número del hilo. En los ${estadosDe(estado)} estados nunca hay dos dentro. \`eligiendo\` evita el otro peligro: que alguien pase por delante de un hilo que ha mirado los números y todavía no ha escrito el suyo.`,
    },
  },
  {
    id: 'cola-con-turno',
    titulo: 'Coger número y esperar',
    invitacion:
      'Tres hilos cogen número con `fetch_add` y esperan a que los llamen. Al lado, el cerrojo de `exchange`, en el que entra quien llega en buen momento.',
    configuracion: jugar(conTurno(3), null, 'en-orden', true),
    comparar: {
      rotulos: ['Con turno', 'Con `exchange`'],
      configuracion: jugar(giratorio(3), null, 'en-orden', true),
    },
    horizonte: 12,
    fotogramas: [0, 3, 5, 8],
    prediccion: {
      pregunta: '¿Puede entrar un hilo antes que otro que había cogido número antes que él?',
      opciones: ['Sí, si es más rápido', 'No: entran por el orden de los números'],
      segun: 'todas-las-historias',
      correcta: (finales) => (finales.every(entranPorNumero) ? 1 : 0),
      explicacion: ([{ estado }]) =>
        `Cada uno espera justo a su número, y los números se dan por orden de llegada. Por mucho que corra uno, \`atendiendo\` llega a su número cuando han salido los de antes. Con \`exchange\` no hay cola: un hilo con mala suerte puede quedarse fuera mientras otros entran una y otra vez. La mesa ha mirado ${estadosDe(estado)} estados.`,
    },
  },
  {
    id: 'cada-uno-en-su-sitio',
    titulo: 'Cada uno espera en su sitio',
    invitacion:
      'Los cuatro hilos hacen cola. En una historia miran todos el mismo número; en la otra, cada uno mira su propia variable. Cuenta a cuántos molesta cada salida.',
    configuracion: jugar(mcs(4), null, 'en-orden', true),
    comparar: {
      rotulos: ['MCS', 'Con turno'],
      configuracion: jugar(conTurno(4), null, 'en-orden', true),
    },
    horizonte: 40,
    fotogramas: [0, 8, 14, 20],
    prediccion: {
      pregunta: '¿En cuál tienen que releer menos veces los hilos que esperan?',
      opciones: ['En MCS', 'En el cerrojo con turno', 'En los dos igual'],
      segun: 'las-dos-historias',
      correcta: ([cola, turno]) => {
        const diferencia = cola.estado.cuentas.relecturas - turno.estado.cuentas.relecturas;
        return diferencia === 0 ? 2 : diferencia < 0 ? 0 : 1;
      },
      explicacion: ([cola, turno]) =>
        `En MCS hay ${cola.estado.cuentas.relecturas} relecturas y con turno, ${turno.estado.cuentas.relecturas}. Con turno todos leen \`atendiendo\`, y cada salida hace que la traigan otra vez todos los que esperan, aunque solo entre uno. En MCS cada hilo mira \`espera\` en su propia casilla, y quien sale escribe solo en la del siguiente.`,
    },
  },
  {
    id: 'dormir-en-vez-de-girar',
    titulo: 'Dormir en vez de dar vueltas',
    invitacion:
      'El `mutex` de verdad: si está ocupado, el núcleo duerme al hilo. Mira cuándo hay que llamar al núcleo y cuándo no.',
    configuracion: jugar(mutexConFutex(1), null, 'en-orden', true),
    comparar: {
      rotulos: ['Un hilo solo', 'Dos a la vez'],
      configuracion: jugar(mutexConFutex(2), null, 'en-orden', true),
    },
    horizonte: 20,
    fotogramas: [0, 2, 3],
    prediccion: {
      pregunta: '¿Cuántas veces entra en el núcleo un hilo que coge un `mutex` libre y lo suelta?',
      opciones: ['Ninguna', 'Una, al soltarlo', 'Dos, al cogerlo y al soltarlo'],
      segun: 'las-dos-historias',
      correcta: ([solo]) => Math.min(solo.estado.cuentas.llamadas, 2),
      explicacion: ([solo, dos]) =>
        `Solo, ${solo.estado.cuentas.llamadas === 0 ? 'ninguna' : solo.estado.cuentas.llamadas}: cambia \`val\` de 0 a 1 y luego de 1 a 0, sin salir del programa. Cuando coinciden dos hacen falta ${dos.estado.cuentas.llamadas}. El que espera deja un 2 en \`val\`, y ese 2 le dice a quien sale que puede haber alguien dormido y tiene que avisar.`,
    },
  },
  {
    id: 'despertar-perdido',
    titulo: 'El aviso que no oyó nadie',
    invitacion:
      'El hilo 1 mira `listo` y se duerme si es 0. El 2 lo pone a 1 y avisa. Busca el momento en el que el aviso no sirve de nada.',
    configuracion: jugar(esperarAviso(false), 'atasco'),
    comparar: {
      rotulos: ['Sin coger el `mutex`', 'Con el `mutex` cogido'],
      configuracion: jugar(esperarAviso(true), 'atasco'),
    },
    horizonte: 12,
    fotogramas: [0, 2, 4, 5],
    prediccion: {
      pregunta: '¿Puede quedarse el hilo 1 dormido para siempre?',
      opciones: [
        'No, el hilo 2 siempre avisa después de cambiar `listo`',
        'Sí, si el que avisa no coge el `mutex`',
        'Sí, en las dos historias',
      ],
      segun: 'las-dos-historias',
      correcta: ([suelto, cogido]) => [2, 1, 0, 0][enCuales(seAtasca(suelto), seAtasca(cogido))] ?? 0,
      explicacion: ([suelto]) =>
        `Bastan ${pasos(aCuantosPasos(suelto.estado, 'atasco'))}. El hilo 1 lee 0, y antes de que se duerma el 2 cambia \`listo\` y avisa. No hay nadie dormido, el aviso se pierde y después el 1 se duerme. Con el \`mutex\` cogido no cabe nada entre la mirada y el sueño, porque dormirse y soltarlo son un solo paso.`,
    },
  },
  {
    id: 'uno-espera-al-otro',
    titulo: 'Uno espera al otro',
    invitacion:
      'Los dos hilos necesitan `a` y `b`. Uno coge primero `a` y el otro, `b`. Mira cuándo deja de haber salida.',
    configuracion: jugar(dosCerrojos(false), 'atasco'),
    comparar: {
      rotulos: ['Cada uno en su orden', 'Los dos en el mismo orden'],
      configuracion: jugar(dosCerrojos(true), 'atasco'),
    },
    horizonte: 10,
    fotogramas: [0, 1, 2],
    prediccion: {
      pregunta: '¿Se quedan esperando para siempre?',
      opciones: [
        'No, alguno acaba soltando el suyo',
        'Pueden, si cada uno los coge en un orden',
        'Pueden, en las dos historias',
      ],
      segun: 'las-dos-historias',
      correcta: ([cruzado, igual]) => [2, 1, 0, 0][enCuales(seAtasca(cruzado), seAtasca(igual))] ?? 0,
      explicacion: ([cruzado]) =>
        `Bastan ${pasos(aCuantosPasos(cruzado.estado, 'atasco'))}: cada uno coge el primero. Desde ahí nadie suelta nada hasta tener los dos, y el que le falta lo tiene el otro. Si todos cogen primero \`a\`, quien no la consigue todavía no tiene nada que el otro necesite.`,
    },
  },
  {
    id: 'filosofos',
    titulo: 'Cinco filósofos y cinco tenedores',
    invitacion:
      'Cada uno necesita los dos tenedores que tiene a los lados, y coge antes el de su izquierda. En la otra mesa, el último empieza por el de la derecha.',
    configuracion: jugar(filosofos(5, false), 'atasco'),
    comparar: {
      rotulos: ['Todos por la izquierda', 'El último por la derecha'],
      configuracion: jugar(filosofos(5, true), 'atasco'),
    },
    horizonte: 25,
    fotogramas: [0, 3, 5],
    prediccion: {
      pregunta: '¿Basta con que uno solo coja los tenedores al revés para que siempre coma alguien?',
      opciones: ['Sí', 'No, tendrían que hacerlo la mitad', 'No hace falta: siempre come alguien'],
      segun: 'las-dos-historias',
      correcta: ([iguales, uno]) =>
        aCuantosPasos(iguales.estado, 'atasco') === null
          ? 2
          : aCuantosPasos(uno.estado, 'atasco') === null
            ? 0
            : 1,
      explicacion: ([iguales, uno]) =>
        `Si todos empiezan por la izquierda, en ${pasos(aCuantosPasos(iguales.estado, 'atasco'))} cada uno tiene un tenedor y espera el del vecino, que forma parte de la misma rueda. Con uno al revés la rueda no se cierra: el último y el primero quieren antes el mismo tenedor, y uno de los dos se queda sin coger ninguno. En los ${estadosDe(uno.estado)} estados siempre puede seguir alguien.`,
    },
  },
  {
    id: 'libre',
    titulo: 'A tu manera',
    invitacion:
      'Elige el algoritmo y la memoria, y decide qué buscas: que entren dos o que no entre nadie. La mesa te dice si se puede.',
    configuracion: jugar(mutexConFutex(3)),
    horizonte: 60,
    fotogramas: [0, 3],
  },
];
