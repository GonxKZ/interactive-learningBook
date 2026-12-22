import type { Escenario } from '../../laboratorios/nucleo/motor.ts';
import { DDR3 } from './motor.ts';
import { comoSeLee, miles } from './textos.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const EN_CALMA: Configuracion = {
  tiempos: DDR3,
  cola: [],
  bufer: 'uno-por-banco',
  refresco: null,
  golpeo: null,
};

/** Los 8192 repasos parciales de una DDR3, seguidos: 160 ns cada uno. */
const REPASO_ENTERO = 8192 * 160;

/** Dos filas del mismo banco, lejos una de otra para que no compartan vecina. */
const GOLPEO: Configuracion = {
  ...EN_CALMA,
  golpeo: { filas: [100, 300], tanda: 10_000, repasos: 2 },
  refresco: { cada: 64_000_000, dura: REPASO_ENTERO },
};

const alternadas = (una: number, otra: number): readonly number[] => [
  una,
  otra,
  una,
  otra,
  una,
  otra,
  una,
  otra,
];

export const escenas: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'acertar-o-chocar',
    titulo: 'Ocho lecturas, dos filas',
    invitacion:
      'Las dos colas piden lo mismo, cuatro líneas de la fila 7 y cuatro de la 12. Solo cambia el orden. Mira cuánto tarda cada petición.',
    configuracion: { ...EN_CALMA, cola: [7, 7, 7, 7, 12, 12, 12, 12] },
    comparar: {
      rotulos: ['Primero una fila y luego la otra', 'Alternadas'],
      configuracion: { ...EN_CALMA, cola: alternadas(7, 12) },
    },
    horizonte: 24,
    fotogramas: [0, 2, 5, 11],
    prediccion: {
      pregunta: '¿Cuánto más tarda el banco si las mismas ocho peticiones llegan alternadas?',
      opciones: ['Lo mismo, porque lee las mismas ocho líneas', 'Algo más del doble', 'Ocho veces más'],
      segun: 'las-dos-historias',
      correcta: ([seguidas, salteadas]) => {
        const veces = salteadas.estado.momento / seguidas.estado.momento;
        if (veces < 1.1) return 0;
        return veces < 4 ? 1 : 2;
      },
      explicacion: ([seguidas, salteadas]) =>
        `Seguidas acaban en ${comoSeLee(seguidas.estado.momento)} con ${seguidas.estado.aperturas} aperturas. Alternadas acaban en ${comoSeLee(salteadas.estado.momento)} con ${salteadas.estado.aperturas}. Leer cuesta igual en los dos casos, y lo que sobra es abrir y cerrar. Aquí cada lectura espera a la anterior. Un banco de verdad pide las columnas de una misma fila cada 5 ns, y con eso las seguidas acabarían en unos 98 ns. Las alternadas no ganan nada, y la diferencia pasaría de algo más del doble a casi cuatro veces.`,
    },
  },
  {
    id: 'un-bufer-por-subarray',
    titulo: 'El mismo banco, con un búfer en cada subarray',
    invitacion:
      'La fila 100 y la 700 están en subarrays distintos. Mira qué filas quedan abiertas en cada historia. Después pide la 200, que comparte subarray con la 100.',
    configuracion: { ...EN_CALMA, cola: alternadas(100, 700) },
    comparar: {
      rotulos: ['Un búfer para todo el banco', 'Un búfer por subarray'],
      configuracion: { ...EN_CALMA, cola: alternadas(100, 700), bufer: 'uno-por-subarray' },
    },
    horizonte: 24,
    fotogramas: [0, 4, 8, 23],
    prediccion: {
      pregunta: '¿Cuántas aperturas hacen falta para las ocho peticiones si cada subarray conserva su fila?',
      opciones: ['8, una por petición', '4, la mitad', '2, una por fila'],
      segun: 'las-dos-historias',
      correcta: ([, conSubarrays]) => ['8', '4', '2'].indexOf(String(conSubarrays.estado.aperturas)),
      explicacion: ([unBufer, conSubarrays]) =>
        `Con un solo búfer, las dos filas se echan la una a la otra y hacen falta ${unBufer.estado.aperturas} aperturas. Con un búfer por subarray bastan ${conSubarrays.estado.aperturas}, y se acaba en ${comoSeLee(conSubarrays.estado.momento)} en lugar de ${comoSeLee(unBufer.estado.momento)}.`,
    },
  },
  {
    id: 'golpear-una-fila',
    titulo: 'Un programa golpea dos filas',
    invitacion:
      'Un programa abre por turnos las filas 100 y 300. No las escribe, y las de al lado no las pide nadie. Vigila las filas 99, 101, 299 y 301.',
    configuracion: GOLPEO,
    comparar: {
      rotulos: ['Un repaso cada 64 ms', 'Un repaso cada 8,2 ms'],
      configuracion: { ...GOLPEO, refresco: { cada: 8_200_000, dura: REPASO_ENTERO } },
    },
    horizonte: 40,
    fotogramas: [0, 7, 14],
    prediccion: {
      pregunta: '¿En qué historia cambia algún bit de las filas de al lado?',
      opciones: [
        'En ninguna',
        'Solo con un repaso cada 64 ms',
        'Solo con un repaso cada 8,2 ms',
        'En las dos',
      ],
      segun: 'las-dos-historias',
      correcta: ([lento, rapido]) =>
        (lento.estado.estropeadas.length > 0 ? 1 : 0) + (rapido.estado.estropeadas.length > 0 ? 2 : 0),
      explicacion: ([lento, rapido]) => {
        const golpes = Math.max(0, ...lento.estado.golpes.map(({ cuantos }) => cuantos));
        const { repasos } = lento.estado;
        const mientras = repasos === 0 ? 'no ha habido ningún repaso' : `ha habido ${repasos}`;
        return `Con un repaso cada 64 ms, al cabo de ${comoSeLee(lento.estado.momento)} las filas de al lado llevan ${miles(golpes)} golpes y han perdido bits. En ese tiempo ${mientras}. En la otra historia ha habido ${rapido.estado.repasos}, y ninguna fila ha llegado a recibir tantos golpes.`;
      },
    },
  },
  {
    id: 'ordena-la-cola',
    titulo: 'Dieciséis peticiones desordenadas',
    invitacion:
      'Hay cuatro filas mezcladas. Antes de darle al banco, toca una petición para ponerla la primera. Intenta que acabe lo antes posible.',
    configuracion: {
      ...EN_CALMA,
      cola: [40, 9, 40, 23, 9, 57, 23, 40, 57, 9, 23, 57, 40, 23, 57, 9],
    },
    horizonte: 60,
    fotogramas: [0, 5, 20, 47],
    prediccion: {
      pregunta: '¿Cuántas veces tiene que abrir una fila el banco si las atiende por orden de llegada?',
      opciones: ['4, una por fila', '8, la mitad', '16, una por petición'],
      segun: 'esta-historia',
      correcta: ([final]) => ['4', '8', '16'].indexOf(String(final.estado.aperturas)),
      explicacion: ([final]) =>
        `Son ${final.estado.aperturas} aperturas y ${comoSeLee(final.estado.momento)}. Nunca llegan dos peticiones seguidas de la misma fila, así que cada una se encuentra abierta la de otra.`,
    },
  },
];
