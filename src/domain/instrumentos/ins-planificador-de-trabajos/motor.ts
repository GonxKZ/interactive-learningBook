/**
 * Un sistema de trabajos. En cada turno, cada hilo hace una cosa, y quien lanza algo tiene que esperarlo.
 *
 * Con fibras, deja la suya en la lista y coge otra. Antes que los trabajos de la cola van las que ya pueden seguir. Si no
 * queda ninguna libre, el programa se rinde, como el `trabajos.hpp` del capítulo.
 *
 * Sin ellas, el hilo se duerme hasta que acaben los suyos, como en el `bloquea.cpp`. Entonces a los trabajos los lanza el
 * programa principal, que no es ninguno de los hilos.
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
  /** Qué deja parado quien espera: solo su fibra, o el hilo entero. */
  readonly para: 'la-fibra' | 'el-hilo';
  /** Cómo se llaman en esta historia. */
  readonly quienes: 'trabajos' | 'personajes';
}

/** El que lanza a todos, uno de los que lanzan y esperan, o un hijo de uno de ellos. */
export type Trabajo =
  | { readonly clase: 'raiz' }
  | { readonly clase: 'padre'; readonly numero: number }
  | { readonly clase: 'hijo'; readonly de: number };

/** Lo que ha hecho un hilo en el último turno. */
export type Hecho =
  'nada' | 'lanza-todo' | 'lanza' | 'hijo' | 'sigue' | 'acaba-todo' | 'sin-fibra' | 'se-duerme' | 'duerme';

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
  /** Los hijos que ya se han hecho, y los que esperaban y han acabado. */
  readonly hechos: number;
  readonly acabados: number;
  /** Las fibras que han llegado a estar ocupadas a la vez o, sin ellas, los hilos dormidos. */
  readonly maximo: number;
  readonly fin: 'acabado' | 'sin-fibras' | 'dormidos' | null;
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
      /** Si es lo único que ha pasado en el turno, y si con ello ya se ha dicho de todos los hilos. */
      readonly solo: boolean;
      readonly losDemas: boolean;
    }
  | {
      readonly tipo: 'sin-fibras';
      readonly hilo: number;
      /** Si era el que lanza a todos. */
      readonly raiz: boolean;
      /** Si otro hilo del mismo turno sí ha encontrado una. */
      readonly otros: boolean;
      readonly configuracion: Configuracion;
    }
  | {
      /** Todos los hilos se han dormido, y lo que falta por hacer está en la cola. */
      readonly tipo: 'dormidos';
      readonly cola: readonly Trabajo[];
      readonly configuracion: Configuracion;
    }
  | { readonly tipo: 'han-acabado'; readonly maximo: number; readonly configuracion: Configuracion }
  | { readonly tipo: 'no-procede' };

/** Sin fibras, cada hilo tiene solo la pila con la que nació. */
export const cuantasFibras = ({ para, hilos, fibras }: Configuracion): number =>
  para === 'el-hilo' ? hilos : fibras;

export const ocupadas = ({ configuracion, libres }: Estado): number =>
  cuantasFibras(configuracion) - libres.length;

const padres = ({ esperan }: Configuracion): readonly Trabajo[] =>
  Array.from({ length: esperan }, (_, cual) => ({ clase: 'padre', numero: cual + 1 }));

function iniciar(configuracion: Configuracion): Estado {
  const { hilos, para } = configuracion;
  const todas = Array.from({ length: cuantasFibras(configuracion) }, (_, cual) => cual + 1);
  return {
    configuracion,
    hilos: Array.from({ length: hilos }, (_, cual) => ({ fibra: todas[cual] ?? null, hace: 'nada' })),
    cola: para === 'el-hilo' ? padres(configuracion) : [{ clase: 'raiz' }],
    paradas: [],
    libres: todas.slice(hilos),
    hechos: 0,
    acabados: 0,
    maximo: para === 'el-hilo' ? 0 : Math.min(hilos, todas.length),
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
  acabados: number;
  fin: Estado['fin'];
}

const RAIZ = 0;

/** Lanza a los suyos y se queda esperándolos, si hay una fibra para el hilo. */
function lanza(turno: Turno, fibra: number, quien: number, suyos: readonly Trabajo[]): Hilo {
  turno.nuevos.push(...suyos);
  const otra = turno.libres.shift();
  if (otra === undefined) {
    turno.fin = 'sin-fibras';
    return { fibra, hace: 'sin-fibra' };
  }
  const por = quien === RAIZ ? 'lanza-todo' : 'lanza';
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

const susHijos = (de: number, { hijos }: Configuracion): readonly Trabajo[] =>
  Array.from({ length: hijos }, () => ({ clase: 'hijo', de }));

/** Sin fibras: lo que espera un hilo lo espera dormido, y no hace otra cosa hasta que acaben los suyos. */
function haceSinFibras(turno: Turno, fibra: number, configuracion: Configuracion): Hilo {
  const suya = turno.paradas.find((una) => una.fibra === fibra);
  if (suya !== undefined) {
    if (suya.quedan > 0) return { fibra, hace: 'duerme' };
    turno.paradas.splice(turno.paradas.indexOf(suya), 1);
    turno.tocadas.push({ fibra, por: 'sigue' });
    turno.acabados += 1;
    return { fibra, hace: 'sigue' };
  }
  const trabajo = turno.cola.shift();
  if (trabajo?.clase === 'padre') {
    const suyos = susHijos(trabajo.numero, configuracion);
    turno.nuevos.push(...suyos);
    turno.paradas.push({ fibra, quien: trabajo.numero, quedan: suyos.length });
    turno.tocadas.push({ fibra, por: 'se-duerme' });
    return { fibra, hace: 'se-duerme' };
  }
  if (trabajo?.clase !== 'hijo') return { fibra, hace: 'nada' };
  avisa(turno, trabajo.de, 'hijo');
  turno.hechos += 1;
  return { fibra, hace: 'hijo' };
}

function hace(turno: Turno, { fibra }: Hilo, listas: Parada[], configuracion: Configuracion): Hilo {
  if (fibra === null || turno.fin !== null) return { fibra, hace: 'nada' };
  if (configuracion.para === 'el-hilo') return haceSinFibras(turno, fibra, configuracion);
  const lista = listas.shift();
  if (lista !== undefined) {
    // La que tenía queda libre, y sigue con la que esperaba.
    const por = lista.quien === RAIZ ? 'acaba-todo' : 'sigue';
    turno.libres.push(fibra);
    turno.paradas.splice(turno.paradas.indexOf(lista), 1);
    turno.tocadas.push({ fibra, por }, { fibra: lista.fibra, por });
    if (lista.quien === RAIZ) turno.fin = 'acabado';
    else {
      avisa(turno, RAIZ, por);
      turno.acabados += 1;
    }
    return { fibra: lista.fibra, hace: por };
  }
  const trabajo = turno.cola.shift();
  switch (trabajo?.clase) {
    case undefined:
      return { fibra, hace: 'nada' };
    case 'raiz':
      return lanza(turno, fibra, RAIZ, padres(configuracion));
    case 'padre':
      return lanza(turno, fibra, trabajo.numero, susHijos(trabajo.numero, configuracion));
    case 'hijo':
      avisa(turno, trabajo.de, 'hijo');
      turno.hechos += 1;
      return { fibra, hace: 'hijo' };
  }
}

/** En el orden en que se cuentan. */
const ORDEN = ['acaba-todo', 'sigue', 'lanza-todo', 'lanza', 'se-duerme', 'hijo', 'nada', 'duerme'] as const;

/** Lo que solo se cuenta si la historia sigue. */
const DE_FONDO: readonly Hecho[] = ['nada', 'duerme'];

function sucesosDe(estado: Estado, tocadas: Turno['tocadas'], raiz: boolean): readonly Suceso[] {
  const { hilos, configuracion, maximo, cola } = estado;
  const deCada = ORDEN.map((que) => ({
    que,
    quienes: hilos.flatMap((hilo, cual) => (hilo.hace === que ? [cual + 1] : [])),
  })).filter(({ que, quienes }) => quienes.length > 0 && (!DE_FONDO.includes(que) || estado.fin === null));
  const atascado = hilos.findIndex((hilo) => hilo.hace === 'sin-fibra');
  const sinFibras = configuracion.para === 'el-hilo';
  return [
    ...deCada.map(({ que, quienes }, cual): Suceso => ({
      tipo: 'hacen',
      que,
      quienes,
      configuracion,
      tocadas: [...new Set(tocadas.filter(({ por }) => por === que).map(({ fibra }) => fibra))],
      ocupadas: atascado === -1 && !sinFibras ? ocupadas(estado) : null,
      maximo,
      solo: deCada.length === 1,
      losDemas: cual === deCada.length - 1,
    })),
    ...(atascado === -1
      ? []
      : [
          {
            tipo: 'sin-fibras',
            hilo: atascado + 1,
            raiz,
            otros: deCada.some(({ que }) => que === 'lanza'),
            configuracion,
          } as const,
        ]),
    ...(estado.fin === 'dormidos' ? [{ tipo: 'dormidos', cola, configuracion } as const] : []),
    ...(sinFibras && estado.fin === 'acabado'
      ? [{ tipo: 'han-acabado', maximo, configuracion } as const]
      : []),
  ];
}

/** Sin fibras: se acaba cuando han acabado todos, y no se acaba nunca si se duermen todos los hilos. */
function finSinFibras({ paradas, acabados }: Turno, { hilos, esperan }: Configuracion): Estado['fin'] {
  if (acabados === esperan) return 'acabado';
  return paradas.length === hilos && paradas.every(({ quedan }) => quedan > 0) ? 'dormidos' : null;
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
    acabados: estado.acabados,
    fin: null,
  };
  const sinFibras = configuracion.para === 'el-hilo';
  const listas = estado.paradas.filter(({ quedan }) => quedan === 0);
  let maximo = estado.maximo;
  for (const hilo of estado.hilos) {
    turno.hilos.push(hace(turno, hilo, listas, configuracion));
    maximo = Math.max(maximo, sinFibras ? turno.paradas.length : configuracion.fibras - turno.libres.length);
  }
  if (sinFibras) turno.fin = finSinFibras(turno, configuracion);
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
    acabados: turno.acabados,
    maximo,
    fin: turno.fin,
  };
  const raiz = estado.cola[0]?.clase === 'raiz';
  return { estado: nuevo, sucesos: sucesosDe(nuevo, turno.tocadas, raiz) };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'ningún hilo se queda parado porque un trabajo espere',
    seCumple: ({ hilos }) => hilos.every(({ hace: que }) => que !== 'se-duerme' && que !== 'duerme'),
    exigible: ({ configuracion }) => configuracion.para === 'la-fibra',
  },
  {
    nombre: 'ninguna fibra está en dos sitios',
    seCumple: ({ hilos, paradas, libres, configuracion }) => {
      const deHilos = hilos.flatMap(({ fibra }) => (fibra === null ? [] : [fibra]));
      const deLaLista = paradas.map(({ fibra }) => fibra);
      const sinFibras = configuracion.para === 'el-hilo';
      const todas = [
        ...deHilos,
        ...(sinFibras ? deLaLista.filter((una) => !deHilos.includes(una)) : deLaLista),
        ...libres,
      ];
      return todas.length === cuantasFibras(configuracion) && new Set(todas).size === todas.length;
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
