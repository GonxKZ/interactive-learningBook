/** La pila de cada hilo y el montón de todos, con la memoria de la tarjeta que se va en cada cosa. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import {
  KIB,
  MEMORIA,
  MIB,
  apartadoPara,
  cuantos,
  marcosQueCaben,
  memoria,
  porQueNoCabe,
} from './medidas.ts';
import { examinar, piezas } from './piezas.ts';

export interface Configuracion {
  readonly que: 'pila' | 'monton';
  /** Los bytes de pila de cada hilo. */
  readonly pila: number;
  /** Los bytes que gasta cada llamada. */
  readonly marco: number;
  readonly niveles: number;
  readonly monton: number;
  /** Los bytes que pide cada hilo. */
  readonly pide: number;
  readonly hilos: number;
  readonly suelta: boolean;
}

export interface Reparto {
  readonly conSitio: number;
  readonly sinNada: number;
}

export interface Estado {
  readonly con: Configuracion;
  readonly apartada: boolean;
  /** Las llamadas que hay ahora unas dentro de otras. */
  readonly dentro: number;
  readonly final: 'fondo' | 'fuera-de-la-pila' | 'no-hay-tarjeta' | null;
  readonly kernels: readonly Reparto[];
  /** Los bytes del montón que nadie ha soltado. */
  readonly ocupado: number;
}

export interface Accion {
  readonly tipo: 'apartar' | 'bajar' | 'lanzar';
}

export type Suceso =
  | { readonly tipo: 'aparta'; readonly pila: number; readonly total: number }
  | { readonly tipo: 'no-hay-tarjeta'; readonly total: number }
  | { readonly tipo: 'baja'; readonly llamadas: number; readonly dentro: number; readonly alFondo: boolean }
  | {
      readonly tipo: 'se-sale';
      readonly llamada: number;
      readonly pila: number;
      readonly marco: number;
    }
  | ({ readonly tipo: 'reparte'; readonly kernel: number; readonly suelta: boolean } & Reparto)
  | { readonly tipo: 'no-toca' };

export const KERNELS = 4;
/** Una recursión larga se baja de unas cuantas llamadas en unas cuantas, para que quepa en la tira. */
const PASOS_HASTA_EL_FONDO = 20;

const porPaso = (niveles: number): number => Math.max(1, Math.ceil(niveles / PASOS_HASTA_EL_FONDO));

const siguiente = ({ con, apartada, final, kernels }: Estado): Accion | null => {
  if (con.que === 'monton') return kernels.length < KERNELS ? { tipo: 'lanzar' } : null;
  if (final !== null) return null;
  return { tipo: apartada ? 'bajar' : 'apartar' };
};

function apartar(estado: Estado): readonly [Estado, Suceso] {
  const { pila } = estado.con;
  const total = apartadoPara(pila);
  return total > MEMORIA
    ? [
        { ...estado, final: 'no-hay-tarjeta' },
        { tipo: 'no-hay-tarjeta', total },
      ]
    : [
        { ...estado, apartada: true },
        { tipo: 'aparta', pila, total },
      ];
}

function bajar(estado: Estado): readonly [Estado, Suceso] {
  const { pila, marco, niveles } = estado.con;
  const caben = marcosQueCaben(pila, marco);
  const dentro = Math.min(niveles, estado.dentro + porPaso(niveles));
  if (dentro > caben)
    return [
      { ...estado, dentro: caben, final: 'fuera-de-la-pila' },
      { tipo: 'se-sale', llamada: caben + 1, pila, marco },
    ];
  const alFondo = dentro === niveles;
  return [
    { ...estado, dentro, final: alFondo ? 'fondo' : null },
    { tipo: 'baja', llamadas: dentro - estado.dentro, dentro, alFondo },
  ];
}

function lanzar(estado: Estado): readonly [Estado, Suceso] {
  const { monton, pide, hilos, suelta } = estado.con;
  const conSitio = Math.min(hilos, Math.floor((monton - estado.ocupado) / pide));
  const reparto = { conSitio, sinNada: hilos - conSitio };
  return [
    {
      ...estado,
      kernels: [...estado.kernels, reparto],
      ocupado: suelta ? estado.ocupado : estado.ocupado + conSitio * pide,
    },
    { tipo: 'reparte', kernel: estado.kernels.length + 1, suelta, ...reparto },
  ];
}

const HACER = { apartar, bajar, lanzar };

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'aparta':
      return {
        texto: `Antes de empezar se aparta una pila de ${memoria(suceso.pila)} para cada hilo que pueda estar en marcha. Son ${memoria(suceso.total)}.`,
      };
    case 'no-hay-tarjeta':
      return {
        texto: `Harían falta ${memoria(suceso.total)}, y la tarjeta tiene ${memoria(MEMORIA)}. El kernel no llega a lanzarse.`,
      };
    case 'baja':
      return {
        texto: suceso.alFondo
          ? `Ya está en el fondo del árbol, con ${cuantos(suceso.dentro, 'marco', 'marcos')} en la pila, y ahora puede volver.`
          : `${suceso.llamadas === 1 ? 'Una llamada más' : `${cuantos(suceso.llamadas, 'llamada', 'llamadas')} más`}, y en la pila hay ${cuantos(suceso.dentro, 'marco', 'marcos')}.`,
      };
    case 'se-sale':
      return {
        texto: `La llamada ${numeroEscrito(suceso.llamada)} no cabe en una pila de ${memoria(suceso.pila)}. ${porQueNoCabe(suceso)} El kernel se para, y el error habla de un acceso a la memoria que no se podía hacer.`,
      };
    case 'reparte': {
      const { kernel, conSitio, sinNada, suelta } = suceso;
      const reciben =
        sinNada === 0
          ? 'encuentran sitio todos sus hilos'
          : conSitio === 0
            ? 'no queda sitio para ninguno, y a todos les llega un puntero nulo'
            : `encuentran sitio ${cuantos(conSitio, 'hilo', 'hilos')} y a ${cuantos(sinNada, 'le llega', 'les llega')} un puntero nulo`;
      return {
        texto: `En el kernel ${kernel} ${reciben}.${suelta && conSitio > 0 ? ' Al acabar lo han soltado.' : ''}`,
      };
    }
    case 'no-toca':
      return { texto: 'Eso no se puede hacer ahora.' };
  }
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-pila-y-monton-del-dispositivo',
  iniciar: (con) => ({ con, apartada: false, dentro: 0, final: null, kernels: [], ocupado: 0 }),
  reducir: (estado, accion) => {
    if (siguiente(estado)?.tipo !== accion.tipo) return { estado, sucesos: [{ tipo: 'no-toca' }] };
    const [nuevo, suceso] = HACER[accion.tipo](estado);
    return { estado: nuevo, sucesos: [suceso] };
  },
  siguiente,
  describir: ({ tipo }, { con, dentro, kernels }) => {
    if (tipo === 'apartar') return 'Apartar la pila de todos los hilos';
    if (tipo === 'lanzar') return `Lanzar el kernel ${Math.min(KERNELS, kernels.length + 1)}`;
    const llamadas = Math.max(1, Math.min(porPaso(con.niveles), con.niveles - dentro));
    return `Bajar ${cuantos(llamadas, 'nivel', 'niveles')} más`;
  },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'los marcos de un hilo no llenan su pila',
      seCumple: ({ con, dentro }) => dentro === 0 || dentro * con.marco < con.pila,
    },
    {
      nombre: 'las pilas de todos los hilos caben en la tarjeta',
      seCumple: ({ con, apartada }) => !apartada || apartadoPara(con.pila) <= MEMORIA,
    },
    {
      nombre: 'el montón no da más de lo que tiene',
      seCumple: ({ con, ocupado }) => ocupado <= con.monton,
    },
  ],
};

const DEL_CAPITULO: Configuracion = {
  que: 'pila',
  pila: KIB,
  marco: 32,
  niveles: 32,
  monton: 8 * MIB,
  pide: 256,
  hilos: 16_384,
  suelta: false,
};

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });

export const mesaDeLaPilaYElMonton: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-pila-y-monton-del-dispositivo',
    titulo: 'La pila de cada hilo y el montón de todos',
    resumen:
      'Una función que se llama a sí misma y unos hilos que piden memoria, con lo que se va de la tarjeta en cada caso.',
    representa: [
      'La pila se aparta entera antes de lanzar el kernel, para todos los hilos que caben a la vez en la tarjeta.',
      'El montón es uno para todos los hilos, tiene un tamaño fijo y no se vacía al acabar un kernel.',
    ],
    omite: [
      'Lo que el montón no aprovecha. Con trozos de 256 bytes, en la tarjeta del capítulo solo se han podido repartir unos 5,5 de los 8 MiB, y aquí se reparten enteros.',
      'El kernel también gasta algo de pila. Aquí solo se tiene en cuenta que los marcos no la pueden llenar.',
      'Lo que ya ocupan el sistema y los datos del programa, que deja menos sitio en la tarjeta.',
    ],
    fuentes: [guia('§5.3.7.4, págs. 551 y 552'), guia('§5.7.4.2.1, pág. 734')],
  },
  motor,
  escenarios: [
    {
      id: 'treinta-y-dos-marcos',
      titulo: 'Una pila de 1 KiB',
      invitacion:
        'Cada llamada gasta un marco. Cambia la pila, el marco o la profundidad y mira cuánta memoria se va de la tarjeta.',
      configuracion: DEL_CAPITULO,
      horizonte: PASOS_HASTA_EL_FONDO + 1,
      fotogramas: [0, 1, 9, 17],
    },
    {
      id: 'un-kernel-tras-otro',
      titulo: 'Cuatro kernels que piden memoria',
      invitacion:
        'Los hilos llaman a `malloc` y no sueltan nada. Aquí el montón se reparte entero, y en la tarjeta se aprovecha menos. Cámbialo, o cambia lo que pide cada hilo.',
      configuracion: { ...DEL_CAPITULO, que: 'monton' },
      horizonte: KERNELS,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'soltar-o-no',
      titulo: 'Soltar la memoria o dejarla',
      invitacion: 'Los mismos cuatro kernels. En una historia, cada hilo llama a `free` antes de acabar.',
      configuracion: { ...DEL_CAPITULO, que: 'monton', monton: 64 * MIB, pide: 2048 },
      comparar: {
        rotulos: ['Sin `free`', 'Con `free`'],
        configuracion: { ...DEL_CAPITULO, que: 'monton', monton: 64 * MIB, pide: 2048, suelta: true },
      },
      horizonte: KERNELS,
      fotogramas: [0, 2, 3],
    },
  ],
};

export default registrar(mesaDeLaPilaYElMonton);
