/** El estado de la mesa del fotograma: el grafo que se declara, lo que sale al compilarlo y la tarjeta. */
import { compilar } from './compilar.ts';
import type { Barrera, Descarte, Plan, Reparto } from './compilar.ts';
import { EFECTOS, pasesCon } from './grafo.ts';
import type { Efecto, IdPase, IdRecurso } from './grafo.ts';

export interface Configuracion {
  readonly efectos: readonly Efecto[];
  readonly reparto: Reparto;
  /** Pases que se declaran en otro sitio: cada uno, justo antes del segundo. */
  readonly antesDe: readonly (readonly [IdPase, IdPase])[];
  /** Barreras que faltan, por su identificador. */
  readonly sinBarreras: readonly string[];
  /** Si nadie ha dicho que la historia tiene que durar hasta el fotograma siguiente. */
  readonly historiaOlvidada: boolean;
  /** Por dónde se empieza: con el grafo en blanco o ya compilado. */
  readonly desde: 'declarar' | 'ejecutar';
  readonly fotogramas: number;
}

export type Fase =
  /** Los pases dicen qué leen y qué escriben. No se ejecuta nada. */
  | 'declarar'
  /** Se quitan los que nadie mira, de uno en uno. */
  | 'descartar'
  /** Se reparte la memoria y se ponen las barreras. */
  | 'repartir'
  | 'ejecutar'
  | 'acabado';

/** Un pase que ha pasado por la tarjeta. */
export interface Ejecucion {
  readonly pase: IdPase;
  readonly inicio: number;
  readonly fin: number;
}

/** Un trozo de la memoria compartida y lo último que se escribió en él. */
export interface Trozo {
  readonly desde: number;
  readonly hasta: number;
  readonly recurso: IdRecurso;
  readonly pase: IdPase;
}

/** Algo que se ha dibujado mal. */
export type Averia =
  /** Ha leído algo que otro pase no había acabado de escribir. */
  | {
      readonly tipo: 'a-medias';
      readonly pase: IdPase;
      readonly recurso: IdRecurso;
      readonly de: IdPase;
      readonly escrito: number;
    }
  /** Ha leído un sitio en el que ya habían escrito otros. */
  | {
      readonly tipo: 'pisado';
      readonly pase: IdPase;
      readonly recurso: IdRecurso;
      /** Lo que hay ahora en su sitio, por orden de dirección. */
      readonly encima: readonly IdRecurso[];
      readonly paginas: number;
    }
  /** Ha escrito encima de lo que otro estaba leyendo. */
  | {
      readonly tipo: 'pisa';
      readonly pase: IdPase;
      readonly recurso: IdRecurso;
      readonly lector: IdPase;
      readonly lee: IdRecurso;
    };

export interface Estado {
  readonly configuracion: Configuracion;
  readonly efectos: readonly Efecto[];
  readonly orden: readonly IdPase[];
  readonly reparto: Reparto;
  readonly sinBarreras: readonly string[];
  readonly fase: Fase;
  /** Lo que lleva hecho de la fase: pases declarados, descartados o ejecutados. */
  readonly hechos: number;
  /** El fotograma que se está dibujando, desde cero, y cuándo empezó. */
  readonly fotograma: number;
  readonly empezo: number;
  readonly ejecutados: readonly Ejecucion[];
  readonly memoria: readonly Trozo[];
  readonly averias: readonly Averia[];
}

export type Accion =
  | { readonly tipo: 'seguir' }
  /** Pone o quita una parte del fotograma, y hay que volver a compilar. */
  | { readonly tipo: 'efecto'; readonly efecto: Efecto }
  | { readonly tipo: 'adelantar' | 'retrasar'; readonly pase: IdPase }
  | { readonly tipo: 'repartir'; readonly reparto: Reparto }
  | { readonly tipo: 'barrera'; readonly barrera: string };

export type Suceso =
  | {
      readonly tipo: 'declarado';
      readonly pase: IdPase;
      readonly lee: readonly IdRecurso[];
      readonly escribe: readonly IdRecurso[];
    }
  | { readonly tipo: 'descartado'; readonly descarte: Descarte }
  | { readonly tipo: 'nada-que-quitar' }
  | {
      readonly tipo: 'repartida';
      readonly pico: number;
      readonly minimo: number;
      readonly sueltas: number;
      readonly aparte: number;
      readonly barreras: number;
    }
  | {
      readonly tipo: 'ejecutado';
      readonly pase: IdPase;
      readonly inicio: number;
      readonly fin: number;
      /** A quién ha esperado hasta el último momento, si ha esperado. */
      readonly espera: Barrera | null;
    }
  | { readonly tipo: 'averia'; readonly averia: Averia }
  | { readonly tipo: 'fotograma'; readonly numero: number; readonly dura: number; readonly averias: number }
  | { readonly tipo: 'recompilar'; readonly porque: Accion['tipo']; readonly que: string }
  /** Todos los pases de todos los fotogramas ya se han mandado. */
  | { readonly tipo: 'acabado' }
  | { readonly tipo: 'no-hay-barrera' }
  | { readonly tipo: 'no-se-puede'; readonly pase: IdPase; readonly motivo: 'extremo' | 'dependencia' };

export const LIMITES = { fotogramas: { minimo: 1, maximo: 3 } } as const;

/** Lleva cada pase justo antes del que se pide, si están los dos. */
function recolocar(orden: readonly IdPase[], cambios: Configuracion['antesDe']): readonly IdPase[] {
  return cambios.reduce((actual, [cual, delante]) => {
    if (!actual.includes(cual) || !actual.includes(delante) || cual === delante) return actual;
    const sin = actual.filter((uno) => uno !== cual);
    return sin.toSpliced(sin.indexOf(delante), 0, cual);
  }, orden);
}

export function iniciar(pedida: Configuracion): Estado {
  const efectos = EFECTOS.filter((uno) => pedida.efectos.includes(uno));
  const { minimo, maximo } = LIMITES.fotogramas;
  const pedidos = Number.isFinite(pedida.fotogramas) ? Math.round(pedida.fotogramas) : minimo;
  return {
    configuracion: { ...pedida, efectos, fotogramas: Math.min(maximo, Math.max(minimo, pedidos)) },
    efectos,
    orden: recolocar(pasesCon(efectos), pedida.antesDe),
    reparto: pedida.reparto,
    sinBarreras: pedida.sinBarreras,
    fase: pedida.desde,
    hechos: 0,
    fotograma: 0,
    empezo: 0,
    ejecutados: [],
    memoria: [],
    averias: [],
  };
}

/** Lo que sale de compilar el grafo que hay ahora. */
export const planDe = ({
  orden,
  efectos,
  reparto,
  configuracion: { historiaOlvidada },
}: Pick<Estado, 'orden' | 'efectos' | 'reparto' | 'configuracion'>): Plan =>
  compilar({ orden, efectos, reparto, historiaOlvidada });

/** Las que se cumplen: las del plan menos las que faltan. */
export const barrerasPuestas = ({ barreras }: Plan, sinBarreras: readonly string[]): readonly Barrera[] =>
  barreras.filter(({ id }) => !sinBarreras.includes(id));
