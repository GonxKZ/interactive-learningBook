/** Una reserva de chispas en la que las apagadas llevan dentro la lista de las que están libres. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';
import {
  encendidas,
  estaEncendida,
  iniciar,
  laLista,
  lasQueCuentaElJuego,
  reducir,
  siguiente,
} from './simulacion.ts';
import type { Accion, Configuracion, Estado, Orden, Suceso } from './simulacion.ts';

const exigible = ({ comprueba }: Estado): boolean => comprueba;

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-pool-de-particulas',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'en la lista están todas las apagadas, una vez cada una, y ninguna encendida',
      exigible,
      seCumple: (estado) => {
        const apagadas = estado.casillas.flatMap((casilla, cual) => (estaEncendida(casilla) ? [] : [cual]));
        return (
          laLista(estado)
            .toSorted((a, b) => a - b)
            .join() === apagadas.join()
        );
      },
    },
    {
      nombre: 'cada chispa encendida tiene una casilla para ella sola',
      exigible,
      seCumple: (estado) => lasQueCuentaElJuego(estado) === encendidas(estado),
    },
    {
      nombre: 'la primera de la lista es una casilla, o una más que la última si no queda ninguna',
      exigible,
      seCumple: ({ libre, casillas }) => libre <= casillas.length,
    },
  ],
};

const ENCENDER: Orden = { tipo: 'encender' };
const AVANZAR: Orden = { tipo: 'avanzar' };
const apagar = (casilla: number): Orden => ({ tipo: 'apagar', casilla });
const nacen = (cuantas: number): readonly Orden[] => Array.from({ length: cuantas }, () => ENCENDER);
const pasan = (cuantos: number): readonly Orden[] => Array.from({ length: cuantos }, () => AVANZAR);

const NORMAL: Configuracion = { caben: 8, siNoCabe: 'no-nace', comprueba: true, guion: [] };
/** Una explosión con la reserva ya llena. */
const LLENA: Configuracion = { ...NORMAL, guion: [...nacen(3), ...pasan(2)] };

export const mesaDeLaReserva: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-pool-de-particulas',
    titulo: '¿Dónde nace la próxima chispa?',
    resumen:
      'Una reserva con sitio para unas pocas chispas. Las apagadas se señalan unas a otras, y así se encuentra sitio sin buscar.',
    representa: [
      'Los mismos bytes son la posición de una chispa encendida o el número de la siguiente apagada, y solo la vida dice cuál de las dos cosas hay.',
      'La última que se apaga es la primera que se vuelve a usar.',
      'Si `apaga` no comprueba nada, apagar dos veces la misma rompe la lista, y se nota más tarde.',
      'En cada fotograma se recorre la reserva entera, también las casillas apagadas.',
    ],
    omite: [
      'Las chispas de verdad son miles, y duran alrededor de un segundo. Aquí duran entre 3 y 9 fotogramas.',
      'Al nacer hay que escribir todos los campos. El que se olvide sigue como lo dejó la chispa anterior.',
      'La posición que se lee como un número es siempre un 1,0, igual que en el programa del capítulo.',
    ],
    fuentes: [
      { recurso: '15_lib_2014_nystrom_gpp_object_pool', lugar: '«A free list»' },
      {
        recurso: '15_lib_2014_nystrom_gpp_object_pool',
        lugar: '«Only a fixed number of objects can be active at any one time»',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-ultima-que-se-apago',
      titulo: 'Tres se apagan y otras tres nacen',
      invitacion:
        'Hay cinco encendidas. Se apagan la 0, la 1 y la 3, en ese orden, y cada una guarda el número de la que era la primera.',
      configuracion: { ...NORMAL, guion: [apagar(0), apagar(1), apagar(3), ...nacen(3)] },
      preparacion: [...nacen(5), AVANZAR],

      horizonte: 6,
      fotogramas: [0, 3, 4, 6],
      prediccion: {
        pregunta: '¿En qué casillas nacen las tres, por orden?',
        opciones: ['0, 1 y 3', '3, 1 y 0', '5, 6 y 7'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const orden = estado.casillas
            .flatMap(({ chispa }, cual) => (chispa > 5 ? [{ chispa, cual }] : []))
            .toSorted((a, b) => a.chispa - b.chispa)
            .map(({ cual }) => cual)
            .join();
          return Math.max(0, ['0,1,3', '3,1,0', '5,6,7'].indexOf(orden));
        },
        explicacion: ([{ estado }]) =>
          `Cada una que se apaga se pone la primera, así que se reutilizan al revés de como se apagaron. Se ha mirado una casilla por chispa, ${estado.miradas.conLista} en total. Buscando desde el principio habrían sido ${estado.miradas.buscando}.`,
      },
    },
    {
      id: 'apagada-dos-veces',
      titulo: 'Dos sistemas apagan la misma chispa',
      invitacion:
        'La chispa toca el agua en el mismo fotograma en que se le acaba la vida, y la apagan dos veces. `apaga` no comprueba nada. Después nacen tres.',
      configuracion: {
        ...NORMAL,
        caben: 5,
        comprueba: false,
        guion: [apagar(0), apagar(0), ...nacen(3)],
      },
      // A la primera chispa, que dura siete, le queda un fotograma.
      preparacion: [ENCENDER, ...pasan(6)],

      horizonte: 5,
      fotogramas: [0, 2, 4, 5],
      prediccion: {
        pregunta: '¿Cuántas de las tres se ven al final?',
        opciones: ['Las tres', 'Dos', 'Una'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => 3 - Math.min(3, Math.max(1, encendidas(estado))),
        explicacion: ([{ estado }]) =>
          `Queda ${encendidas(estado) === 1 ? 'una' : encendidas(estado)}. La casilla 0 se señalaba a sí misma, así que las dos primeras han nacido en ella, una encima de otra. La tercera ha leído una posición como si fuera un número de casilla.`,
      },
    },
    {
      id: 'no-caben',
      titulo: 'Una explosión con la reserva llena',
      invitacion:
        'Las ocho casillas están ocupadas y piden tres más. En una de las historias no nacen. En la otra se cortan las que estaban a punto de apagarse.',
      configuracion: LLENA,
      preparacion: [...nacen(8), ...pasan(2)],
      horizonte: 5,
      fotogramas: [0, 3, 5],
      comparar: {
        rotulos: ['No nacen', 'Se cortan las viejas'],
        configuracion: { ...LLENA, siNoCabe: 'corta' },
        preparacion: [...nacen(8), ...pasan(2)],
      },
      prediccion: {
        pregunta: '¿Dónde hay más chispas encendidas dos fotogramas después?',
        opciones: ['Donde no han nacido', 'Donde se cortan las viejas', 'Hay las mismas'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: sinNacer }, { estado: cortando }]) => {
          const diferencia = encendidas(cortando) - encendidas(sinNacer);
          if (diferencia === 0) return 2;
          return diferencia > 0 ? 1 : 0;
        },
        explicacion: ([{ estado: sinNacer }, { estado: cortando }]) =>
          `Hay ${encendidas(cortando)} donde se cortan y ${encendidas(sinNacer)} donde no nacen. A las ${cortando.cortadas} cortadas les quedaba muy poco, y en su sitio hay chispas nuevas. A cambio se han mirado las ocho casillas cada vez, para saber cuál cortar.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tu reserva',
      invitacion:
        'Enciende, apaga la que toques y deja pasar fotogramas. Si quitas la comprobación, prueba a apagar dos veces la misma.',
      configuracion: {
        ...NORMAL,
        guion: [...nacen(3), AVANZAR, ...nacen(2), ...pasan(2), ...nacen(2), AVANZAR, ...nacen(2), AVANZAR],
      },
      horizonte: 60,
      fotogramas: [0, 3, 14],
    },
  ],
};

export default registrar(mesaDeLaReserva);
