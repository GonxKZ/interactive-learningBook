/**
 * Un sistema de trabajos con fibras. En cada turno, cada hilo hace una cosa: si alguna fibra de las que esperan ya puede
 * seguir, sigue con ella, y si no, coge el primer trabajo de la cola. Quien tiene que esperar deja su fibra en la lista y
 * coge otra. Si no queda ninguna, se para todo, como en el `trabajos.hpp` del capítulo.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export interface Configuracion {
  readonly hilos: number;
  readonly fibras: number;
  /** Cuántos trabajos lanzan otros y los esperan, sin contar al que los lanza a ellos. */
  readonly esperan: number;
  /** Los que lanza cada uno. No esperan a nadie. */
  readonly hijos: number;
  /** Cómo se llaman en esta historia. */
  readonly quienes: 'trabajos' | 'personajes';
}

/** El que lanza a todos, uno de los que lanzan y esperan, o un hijo de uno de ellos. */
export type Trabajo =
  | { readonly clase: 'raiz' }
  | { readonly clase: 'padre'; readonly numero: number }
  | { readonly clase: 'hijo'; readonly de: number };

/** Lo que ha hecho un hilo en el último turno. */
export type Hecho = 'nada' | 'lanza-todo' | 'lanza' | 'hijo' | 'sigue' | 'acaba-todo' | 'sin-fibra';

export interface Hilo {
  /** `null` si hay menos fibras que hilos y a este no le ha tocado ninguna. */
  readonly fibra: number | null;
  readonly hace: Hecho;
}

/** Una fibra parada, con lo que falta para que siga. */
export interface Parada {
  readonly fibra: number;
  /** 0 es el que lanza a todos. */
  readonly quien: number;
  readonly quedan: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly hilos: readonly Hilo[];
  readonly cola: readonly Trabajo[];
  readonly paradas: readonly Parada[];
  readonly libres: readonly number[];
  /** Los hijos que ya se han hecho. */
  readonly hechos: number;
  /** Las fibras que han llegado a estar ocupadas a la vez. */
  readonly maximo: number;
  readonly fin: 'acabado' | 'sin-fibras' | null;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'hacen';
      readonly que: Exclude<Hecho, 'sin-fibra'>;
      /** Los hilos que han hecho lo mismo. */
      readonly quienes: readonly number[];
      readonly configuracion: Configuracion;
      /** Las fibras a las que les ha pasado algo por esto. */
      readonly tocadas: readonly number[];
      /** Cuántas quedan ocupadas, si el turno ha acabado bien. */
      readonly ocupadas: number | null;
      readonly maximo: number;
      /** Si es lo único que ha pasado en el turno. */
      readonly solo: boolean;
    }
  | {
      readonly tipo: 'sin-fibras';
      readonly hilo: number;
      /** Si otro hilo del mismo turno sí ha encontrado una. */
      readonly otros: boolean;
      readonly configuracion: Configuracion;
    }
  | { readonly tipo: 'no-procede' };

export const ocupadas = ({ configuracion, libres }: Estado): number => configuracion.fibras - libres.length;

function iniciar(configuracion: Configuracion): Estado {
  const { hilos, fibras } = configuracion;
  const todas = Array.from({ length: fibras }, (_, cual) => cual + 1);
  return {
    configuracion,
    hilos: Array.from({ length: hilos }, (_, cual) => ({ fibra: todas[cual] ?? null, hace: 'nada' })),
    cola: [{ clase: 'raiz' }],
    paradas: [],
    libres: todas.slice(hilos),
    hechos: 0,
    maximo: Math.min(hilos, fibras),
    fin: null,
  };
}

/** Un turno a medio hacer. Lo que se lanza o se acaba en él no lo ve nadie hasta el siguiente. */
interface Turno {
  readonly hilos: Hilo[];
  readonly cola: Trabajo[];
  readonly paradas: Parada[];
  readonly nuevos: Trabajo[];
  /** A quién hay que restarle uno. */
  readonly avisos: number[];
  readonly libres: number[];
  /** A qué fibras les ha pasado algo, y por qué. */
  readonly tocadas: { readonly fibra: number; readonly por: Hecho }[];
  hechos: number;
  fin: Estado['fin'];
}

const RAIZ = 0;

/** Lanza a los suyos y se queda esperándolos, si hay una fibra para el hilo. */
function lanza(turno: Turno, fibra: number, quien: number, suyos: readonly Trabajo[]): Hilo {
  const otra = turno.libres.shift();
  if (otra === undefined) {
    turno.fin = 'sin-fibras';
    return { fibra, hace: 'sin-fibra' };
  }
  const por = quien === RAIZ ? 'lanza-todo' : 'lanza';
  turno.nuevos.push(...suyos);
  turno.paradas.push({ fibra, quien, quedan: suyos.length });
  turno.tocadas.push({ fibra, por }, { fibra: otra, por });
  return { fibra: otra, hace: por };
}

/** Le resta uno a quien esperaba. */
function avisa(turno: Turno, quien: number, por: Hecho): void {
  turno.avisos.push(quien);
  const suya = turno.paradas.find((una) => una.quien === quien);
  if (suya !== undefined) turno.tocadas.push({ fibra: suya.fibra, por });
}

function hace(turno: Turno, { fibra }: Hilo, listas: Parada[], { esperan, hijos }: Configuracion): Hilo {
  if (fibra === null || turno.fin !== null) return { fibra, hace: 'nada' };
  const lista = listas.shift();
  if (lista !== undefined) {
    // La que tenía queda libre, y sigue con la que esperaba.
    const por = lista.quien === RAIZ ? 'acaba-todo' : 'sigue';
    turno.libres.push(fibra);
    turno.paradas.splice(turno.paradas.indexOf(lista), 1);
    turno.tocadas.push({ fibra, por }, { fibra: lista.fibra, por });
    if (lista.quien === RAIZ) turno.fin = 'acabado';
    else avisa(turno, RAIZ, por);
    return { fibra: lista.fibra, hace: por };
  }
  const trabajo = turno.cola.shift();
  switch (trabajo?.clase) {
    case undefined:
      return { fibra, hace: 'nada' };
    case 'raiz':
      return lanza(
        turno,
        fibra,
        RAIZ,
        Array.from({ length: esperan }, (_, cual) => ({ clase: 'padre', numero: cual + 1 })),
      );
    case 'padre': {
      const { numero } = trabajo;
      return lanza(
        turno,
        fibra,
        numero,
        Array.from({ length: hijos }, () => ({ clase: 'hijo', de: numero })),
      );
    }
    case 'hijo':
      avisa(turno, trabajo.de, 'hijo');
      turno.hechos += 1;
      return { fibra, hace: 'hijo' };
  }
}

/** En el orden en que se cuentan. */
const ORDEN = ['acaba-todo', 'sigue', 'lanza-todo', 'lanza', 'hijo', 'nada'] as const;

function sucesosDe(estado: Estado, tocadas: Turno['tocadas']): readonly Suceso[] {
  const { hilos, configuracion, maximo } = estado;
  const deCada = ORDEN.map((que) => ({
    que,
    quienes: hilos.flatMap((hilo, cual) => (hilo.hace === que ? [cual + 1] : [])),
  })).filter(({ que, quienes }) => quienes.length > 0 && (que !== 'nada' || estado.fin === null));
  const atascado = hilos.findIndex((hilo) => hilo.hace === 'sin-fibra');
  return [
    ...deCada.map(({ que, quienes }): Suceso => ({
      tipo: 'hacen',
      que,
      quienes,
      configuracion,
      tocadas: [...new Set(tocadas.filter(({ por }) => por === que).map(({ fibra }) => fibra))],
      ocupadas: atascado === -1 ? ocupadas(estado) : null,
      maximo,
      solo: deCada.length === 1,
    })),
    ...(atascado === -1
      ? []
      : [
          {
            tipo: 'sin-fibras',
            hilo: atascado + 1,

            otros: deCada.some(({ que }) => que === 'lanza'),
            configuracion,
          } as const,
        ]),
  ];
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  if (estado.fin !== null) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const { configuracion } = estado;
  const turno: Turno = {
    hilos: [],
    cola: [...estado.cola],
    paradas: [...estado.paradas],
    nuevos: [],
    avisos: [],
    libres: [...estado.libres],
    tocadas: [],
    hechos: estado.hechos,
    fin: null,
  };
  const listas = estado.paradas.filter(({ quedan }) => quedan === 0);
  let maximo = estado.maximo;
  for (const hilo of estado.hilos) {
    turno.hilos.push(hace(turno, hilo, listas, configuracion));
    maximo = Math.max(maximo, configuracion.fibras - turno.libres.length);
  }
  const nuevo: Estado = {
    configuracion,
    hilos: turno.hilos,
    cola: [...turno.cola, ...turno.nuevos],
    paradas: turno.paradas.map((una) => ({
      ...una,
      quedan: una.quedan - turno.avisos.filter((quien) => quien === una.quien).length,
    })),
    libres: turno.libres,
    hechos: turno.hechos,
    maximo,
    fin: turno.fin,
  };
  return { estado: nuevo, sucesos: sucesosDe(nuevo, turno.tocadas) };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'hay ocupada una fibra por hilo, y otra por cada trabajo que espera',
    seCumple: (estado) =>
      ocupadas(estado) === estado.hilos.filter(({ fibra }) => fibra !== null).length + estado.paradas.length,
  },
  {
    nombre: 'ninguna fibra está en dos sitios',
    seCumple: ({ hilos, paradas, libres, configuracion }) => {
      const todas = [
        ...hilos.flatMap(({ fibra }) => (fibra === null ? [] : [fibra])),
        ...paradas.map(({ fibra }) => fibra),
        ...libres,
      ];
      return todas.length === configuracion.fibras && new Set(todas).size === todas.length;
    },
  },
  {
    nombre: 'a nadie le queda esperando menos que nada',
    seCumple: ({ paradas }) => paradas.every(({ quedan }) => quedan >= 0),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-planificador-de-trabajos',
  iniciar,
  reducir: seguir,
  siguiente: ({ fin }) => (fin === null ? { tipo: 'seguir' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
