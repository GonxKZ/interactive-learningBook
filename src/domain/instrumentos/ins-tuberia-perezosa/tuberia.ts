/**
 * Cómo recorre Java una tubería, sin hilos. La última operación pone en marcha un bucle que pide los elementos de uno
 * en uno, y cada uno baja por las operaciones hasta donde llegue. `sorted` se los queda y empieza otro bucle.
 */
import { evaluar } from './expresion.ts';
import type { Valor } from './expresion.ts';
import { leer, sabeCuantos, siguienteDe } from './programa.ts';
import type { Etapa, Tuberia } from './programa.ts';

export interface Elemento {
  /** Qué lugar ocupa en la fuente, contando desde uno. */
  readonly id: number;
  readonly valor: Valor;
  /** Lo que valía al salir de cada fila por la que ha pasado, empezando por la fuente. */
  readonly pasos: readonly Valor[];
  /** En qué fila está: la 0 es la fuente, después las operaciones y al final la última. */
  readonly en: number;
  /** En qué columna ha estado en cada fila, hasta la suya. Solo cambia en la de un `sorted`. */
  readonly columnas: readonly number[];
  /**
   * `espera` es que nadie lo ha pedido; `va`, que está bajando; `fuera`, que una operación lo ha descartado;
   * `guardado`, que lo tiene `sorted`, y `llega`, que ha llegado al final.
   */
  readonly como: 'espera' | 'va' | 'fuera' | 'guardado' | 'llega';
}

/** De lo que tiene que acordarse una operación. */
export interface Memoria {
  /** Los que faltan por contar, en `limit` y en `skip`. */
  readonly quedan: number;
  /** `takeWhile` ha dejado de dejar pasar. */
  readonly cerrada: boolean;
  /** Los que ha visto `distinct`. */
  readonly vistos: readonly Valor[];
}

export interface Estado {
  readonly programa: string;
  readonly elementos: readonly Elemento[];
  readonly memorias: readonly Memoria[];
  /** La fila de donde salen los elementos: la fuente o un `sorted`. */
  readonly bucle: number;
  /** El que está bajando. */
  readonly va: number | null;
  /** El próximo que dará `iterate`. */
  readonly proximo: Valor | null;
  /** Lo que ha recibido la última operación. */
  readonly salida: readonly Valor[];
  readonly resultado: string | null;
  readonly fallo: string | null;
  readonly acabado: boolean;
}

export type Hecho =
  | { readonly tipo: 'pide'; readonly elemento: number }
  | { readonly tipo: 'pasa'; readonly elemento: number; readonly fila: number; readonly antes: Valor }
  | { readonly tipo: 'descarta'; readonly elemento: number; readonly fila: number }
  | { readonly tipo: 'guarda'; readonly elemento: number; readonly fila: number }
  | { readonly tipo: 'llega'; readonly elemento: number }
  /** El bucle acaba porque una operación ya tiene bastante, o porque no quedan elementos. */
  | { readonly tipo: 'para'; readonly basta: number | null }
  | { readonly tipo: 'ordena'; readonly fila: number; readonly cuantos: number }
  | { readonly tipo: 'sin-recorrer' }
  | { readonly tipo: 'da'; readonly resultado: string }
  | { readonly tipo: 'falla'; readonly elemento: number; readonly fila: number }
  | { readonly tipo: 'ya-acabada' };

export interface Paso {
  readonly estado: Estado;
  readonly hechos: readonly Hecho[];
}

/** Se lee en cada paso, y basta con recordar las últimas. */
const RECORDADAS = 8;
const recordadas = new Map<string, Tuberia | null>();

export function tuberiaDe(programa: string): Tuberia | null {
  const conocida = recordadas.get(programa);
  if (conocida !== undefined) return conocida;
  const leida = leer(programa);
  const tuberia = 'error' in leida ? null : leida;
  const [masAntigua] = recordadas.keys();
  if (recordadas.size >= RECORDADAS && masAntigua !== undefined) recordadas.delete(masAntigua);
  recordadas.set(programa, tuberia);
  return tuberia;
}

export function arrancar(programa: string): Estado {
  const tuberia = tuberiaDe(programa);
  const fuente = tuberia?.fuente;
  return {
    programa: tuberia === null ? '' : programa,
    elementos:
      fuente?.tipo === 'lista'
        ? fuente.valores.map((valor, lugar) => ({
            id: lugar + 1,
            valor,
            pasos: [valor],
            en: 0,
            columnas: [lugar + 1],
            como: 'espera',
          }))
        : [],
    memorias: (tuberia?.etapas ?? []).map((etapa) => ({
      quedan: 'cuantos' in etapa ? etapa.cuantos : 0,
      cerrada: false,
      vistos: [],
    })),
    bucle: 0,
    va: null,
    proximo: fuente?.tipo === 'iterate' ? fuente.primero : null,
    salida: [],
    resultado: null,
    fallo: null,
    acabado: tuberia === null,
  };
}

/* — Bajar una fila ————————————————————————————————————————————————————————— */

const mover = (estado: Estado, id: number, cambios: Partial<Elemento>): readonly Elemento[] =>
  estado.elementos.map((uno) => (uno.id === id ? { ...uno, ...cambios } : uno));
/** La columna en la que está. */
export const columnaDe = ({ id, columnas }: Pick<Elemento, 'id' | 'columnas'>): number =>
  columnas.at(-1) ?? id;
/** Una fila más abajo, por la misma columna. */
const aLaSiguiente = (elemento: Elemento): Pick<Elemento, 'en' | 'columnas'> => ({
  en: elemento.en + 1,
  columnas: [...elemento.columnas, columnaDe(elemento)],
});
const recordar = (estado: Estado, fila: number, cambios: Partial<Memoria>): readonly Memoria[] =>
  estado.memorias.map((una, lugar) => (lugar === fila - 1 ? { ...una, ...cambios } : una));

type Destino =
  { readonly tipo: 'pasa'; readonly valor: Valor } | { readonly tipo: 'descarta' | 'guarda' | 'falla' };

/** Lo que hace una operación con un elemento, y con qué se queda ella. */
function decidir(
  etapa: Etapa,
  { valor }: Elemento,
  { quedan, cerrada, vistos }: Memoria,
): readonly [Destino, Partial<Memoria>] {
  const pasa = { tipo: 'pasa', valor } as const;
  const descarta = { tipo: 'descarta' } as const;
  switch (etapa.op) {
    case 'boxed':
      return [pasa, {}];
    case 'map':
    case 'mapToObj': {
      const da = evaluar(etapa.expresion, valor);
      return [da === null || typeof da === 'boolean' ? { tipo: 'falla' } : { tipo: 'pasa', valor: da }, {}];
    }
    case 'filter': {
      const cumple = evaluar(etapa.expresion, valor);
      return [cumple === null ? { tipo: 'falla' } : cumple === true ? pasa : descarta, {}];
    }
    case 'takeWhile': {
      const cumple = cerrada ? false : evaluar(etapa.expresion, valor);
      if (cumple === null) return [{ tipo: 'falla' }, {}];
      return cumple === true ? [pasa, {}] : [descarta, { cerrada: true }];
    }
    case 'limit':
      return quedan > 0 ? [pasa, { quedan: quedan - 1 }] : [descarta, {}];
    case 'skip':
      return quedan > 0 ? [descarta, { quedan: quedan - 1 }] : [pasa, {}];
    case 'distinct':
      return vistos.includes(valor) ? [descarta, {}] : [pasa, { vistos: [...vistos, valor] }];
    case 'sorted':
      return [etapa.yaLoEstan ? pasa : { tipo: 'guarda' }, {}];
  }
}

const SIN_MEMORIA: Memoria = { quedan: 0, cerrada: false, vistos: [] };

function bajar(estado: Estado, { etapas, final }: Tuberia, elemento: Elemento): Paso {
  const { id, valor, en } = elemento;
  const abajo = aLaSiguiente(elemento);
  const fila = abajo.en;
  const etapa = etapas[en];
  if (etapa === undefined) {
    // `anyMatch` también mira, y puede fallar.
    if (final.op === 'anyMatch' && evaluar(final.expresion, valor) === null) return fallo(estado, id, fila);
    return {
      estado: {
        ...estado,
        va: null,
        elementos: mover(estado, id, { ...abajo, como: 'llega' }),
        salida: [...estado.salida, valor],
      },
      hechos: [{ tipo: 'llega', elemento: id }],
    };
  }
  const [destino, recuerda] = decidir(etapa, elemento, estado.memorias[en] ?? SIN_MEMORIA);
  const memorias = recordar(estado, fila, recuerda);
  switch (destino.tipo) {
    case 'pasa':
      return {
        estado: {
          ...estado,
          memorias,
          elementos: mover(estado, id, {
            ...abajo,
            valor: destino.valor,
            pasos: [...elemento.pasos, destino.valor],
          }),
        },
        hechos: [{ tipo: 'pasa', elemento: id, fila, antes: valor }],
      };
    case 'falla':
      return fallo(estado, id, fila);
    case 'guarda':
    case 'descarta': {
      const como = destino.tipo === 'guarda' ? 'guardado' : 'fuera';
      return {
        estado: { ...estado, memorias, va: null, elementos: mover(estado, id, { ...abajo, como }) },
        hechos: [{ tipo: destino.tipo, elemento: id, fila }],
      };
    }
  }
}

const fallo = (estado: Estado, id: number, fila: number): Paso => ({
  estado: {
    ...estado,
    va: null,
    acabado: true,
    fallo: 'ArithmeticException: / by zero',
    elementos: mover(estado, id, { en: fila, como: 'fuera' }),
  },
  hechos: [{ tipo: 'falla', elemento: id, fila }],
});

/* — El bucle —————————————————————————————————————————————————————————————— */

/** El orden natural de Java: los números por su valor y los textos letra a letra, por su código. */
const enOrden = (uno: Elemento, otro: Elemento): number =>
  uno.valor < otro.valor ? -1 : uno.valor > otro.valor ? 1 : uno.id - otro.id;

const esBarrera = (etapa: Etapa | undefined): boolean => etapa?.op === 'sorted' && !etapa.yaLoEstan;

/** Los que quedan por pedir en el bucle de ahora. */
function porPedir({ elementos, bucle }: Estado): readonly Elemento[] {
  return bucle === 0
    ? elementos.filter(({ como }) => como === 'espera')
    : elementos.filter(({ en, como }) => en === bucle && como === 'guardado').toSorted(enOrden);
}

/**
 * La primera fila que ya tiene bastante, mirando desde el bucle hacia abajo. Lo que hay detrás de un `sorted` no se
 * oye desde delante.
 */
function quienTieneBastante(estado: Estado, { etapas, final }: Tuberia): number | null {
  for (let fila = estado.bucle + 1; fila <= etapas.length; fila += 1) {
    const etapa = etapas[fila - 1];
    const memoria = estado.memorias[fila - 1] ?? SIN_MEMORIA;
    if (esBarrera(etapa)) return null;
    if ((etapa?.op === 'limit' && memoria.quedan === 0) || memoria.cerrada) return fila;
  }
  const ultimo = estado.salida.at(-1);
  const basta =
    ultimo !== undefined &&
    (final.op === 'findFirst' || (final.op === 'anyMatch' && evaluar(final.expresion, ultimo) === true));
  return basta ? etapas.length + 1 : null;
}

export const escribir = (valores: readonly Valor[]): string => `[${valores.join(', ')}]`;

function resultadoDe({ salida }: Estado, { final }: Tuberia): string {
  const [primero] = salida;
  switch (final.op) {
    case 'toList':
      return escribir(salida);
    case 'findFirst': {
      const caja = final.deInt ? 'OptionalInt' : 'Optional';
      return primero === undefined ? `${caja}.empty` : `${caja}[${primero}]`;
    }
    case 'count':
      return String(salida.length);
    case 'anyMatch': {
      const ultimo = salida.at(-1);
      return String(ultimo !== undefined && evaluar(final.expresion, ultimo) === true);
    }
    case 'forEach':
      return 'nada';
  }
}

/** Los que ha guardado un `sorted` se reparten, ya en orden, las columnas que ocupaban en su fila. */
function ordenar(estado: Estado): readonly Elemento[] {
  const enSuOrden = porPedir(estado);
  const libres = enSuOrden.map(columnaDe).toSorted((una, otra) => una - otra);
  const nueva = new Map(enSuOrden.map(({ id }, lugar) => [id, libres[lugar] ?? id]));
  return estado.elementos.map((uno) => {
    const columna = nueva.get(uno.id);
    return columna === undefined ? uno : { ...uno, columnas: uno.columnas.with(-1, columna) };
  });
}

/** El bucle ha acabado. Si más abajo hay un `sorted`, ahora le toca a él. */
function cerrarElBucle(estado: Estado, tuberia: Tuberia, basta: number | null): Paso {
  const para: Hecho = { tipo: 'para', basta };
  const fila = tuberia.etapas.findIndex((etapa, lugar) => lugar + 1 > estado.bucle && esBarrera(etapa)) + 1;
  if (fila > 0) {
    const ahora = { ...estado, bucle: fila };
    const cuantos = porPedir(ahora).length;
    return {
      estado: { ...ahora, elementos: ordenar(ahora) },
      hechos: [para, { tipo: 'ordena', fila, cuantos }],
    };
  }
  const resultado = resultadoDe(estado, tuberia);
  return { estado: { ...estado, acabado: true, resultado }, hechos: [para, { tipo: 'da', resultado }] };
}

function pedir(estado: Estado, tuberia: Tuberia): Paso {
  const basta = quienTieneBastante(estado, tuberia);
  if (basta !== null) return cerrarElBucle(estado, tuberia, basta);
  const { fuente } = tuberia;
  if (estado.bucle === 0 && fuente.tipo === 'iterate') {
    // El siguiente se calcula al pedirlo, y no antes.
    const anterior = estado.elementos.at(-1)?.pasos[0];
    const valor = anterior === undefined ? fuente.primero : siguienteDe(fuente, anterior);
    const id = estado.elementos.length + 1;
    if (valor === null) return fallo(estado, id - 1, 0);
    const nuevo: Elemento = { id, valor, pasos: [valor], en: 0, columnas: [id], como: 'va' };
    return {
      estado: { ...estado, elementos: [...estado.elementos, nuevo], va: id },
      hechos: [{ tipo: 'pide', elemento: id }],
    };
  }
  const [siguiente] = porPedir(estado);
  if (siguiente === undefined) return cerrarElBucle(estado, tuberia, null);
  return {
    estado: { ...estado, va: siguiente.id, elementos: mover(estado, siguiente.id, { como: 'va' }) },
    hechos: [{ tipo: 'pide', elemento: siguiente.id }],
  };
}

export function darPaso(estado: Estado): Paso {
  const tuberia = tuberiaDe(estado.programa);
  if (estado.acabado || tuberia === null) return { estado, hechos: [{ tipo: 'ya-acabada' }] };
  const baja = estado.elementos.find(({ id }) => id === estado.va);
  if (baja !== undefined) return bajar(estado, tuberia, baja);
  const cuantos = tuberia.final.op === 'count' ? sabeCuantos(tuberia) : null;
  if (cuantos !== null) {
    const resultado = String(cuantos);
    return {
      estado: { ...estado, acabado: true, resultado },
      hechos: [{ tipo: 'sin-recorrer' }, { tipo: 'da', resultado }],
    };
  }
  return pedir(estado, tuberia);
}
