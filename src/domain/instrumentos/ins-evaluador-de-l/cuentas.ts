/**
 * Una cuenta guardada de tres maneras, y lo que queda a medias en cada una mientras se calcula.
 *
 * La cuenta va siempre en el orden del array del capítulo. Los dos lados de un signo están delante de él, y el derecho es el
 * nodo de justo antes.
 */
export const MANERAS = ['objetos', 'array', 'ordenes'] as const;
export type Manera = (typeof MANERAS)[number];

type Signo = '+' | '-' | '*';
export type Nodo =
  | { readonly clase: 'numero'; readonly valor: number }
  | { readonly clase: 'signo'; readonly signo: Signo; readonly izquierda: number };
export type Arbol = readonly Nodo[];

const numero = (valor: number): Nodo => ({ clase: 'numero', valor });
const signo = (cual: Signo, izquierda: number): Nodo => ({ clase: 'signo', signo: cual, izquierda });

export const CUALES = ['repartida', 'a-la-izquierda', 'a-la-derecha'] as const;
export type Cual = (typeof CUALES)[number];
const CUENTAS: Readonly<Record<Cual, Arbol>> = {
  repartida: [numero(1), numero(2), signo('+', 0), numero(3), numero(4), signo('-', 3), signo('*', 2)],
  'a-la-izquierda': [numero(1), numero(1), signo('+', 0), numero(1), signo('+', 2), numero(1), signo('+', 4)],
  'a-la-derecha': [numero(1), numero(1), numero(1), numero(1), signo('+', 2), signo('+', 1), signo('+', 0)],
};

/* — Un número que se cambia por una cuenta ——————————————————————————————————————— */

/** El número que se cambia, el segundo de cada cuenta, y por cuánto se multiplica. */
export const EL_QUE_CAMBIA = 1;
export const POR = 5;
const NUEVOS = [numero(POR), signo('*', EL_QUE_CAMBIA)];
const DETRAS = EL_QUE_CAMBIA + 1;

/** El sitio que le toca a un nodo cuando se meten dos detrás del que cambia. */
const correr = (sitio: number): number => (sitio < EL_QUE_CAMBIA ? sitio : sitio + NUEVOS.length);
const conDosMas = (arbol: Arbol): Arbol => [
  ...arbol.slice(0, DETRAS),
  ...NUEVOS,
  ...arbol
    .slice(DETRAS)
    .map((nodo) => (nodo.clase === 'numero' ? nodo : { ...nodo, izquierda: correr(nodo.izquierda) })),
];

export interface Cuenta {
  readonly cual: Cual;
  /** Donde estaba el segundo número hay ahora una multiplicación. */
  readonly cambiada: boolean;
}
export const arbolDe = ({ cual, cambiada }: Cuenta): Arbol =>
  cambiada ? conDosMas(CUENTAS[cual]) : CUENTAS[cual];

/** Qué le ha pasado a un nodo al cambiar la cuenta. `null` si sigue como estaba. */
export function loQueLePasa(manera: Manera, cuenta: Cuenta, sitio: number): 'nuevo' | 'corrido' | null {
  if (!cuenta.cambiada || sitio < DETRAS) return null;
  if (sitio < DETRAS + NUEVOS.length) return 'nuevo';
  return manera === 'objetos' ? null : 'corrido';
}
/** El signo que tenía la dirección del número que se cambia, y ahora tiene otra. */
export const elQueLoTenia = (cuenta: Cuenta): number =>
  arbolDe(cuenta).findIndex((_, sitio) => ladosDe(arbolDe(cuenta), sitio)?.includes(DETRAS + 1));

/** Lo que hay que mover y corregir de lo que ya estaba, para meter los nodos nuevos. */
export function loQueCuestaCambiar(cual: Cual): {
  readonly nodos: number;
  readonly sitios: number;
  readonly bytes: number;
} {
  const detras = CUENTAS[cual].slice(DETRAS);
  return {
    nodos: detras.length,
    sitios: detras.filter((nodo) => nodo.clase === 'signo' && correr(nodo.izquierda) !== nodo.izquierda)
      .length,
    bytes: ocupa('ordenes', detras).bytes,
  };
}

/* — Lo que hay en el árbol ———————————————————————————————————————————————————— */

/** Los sitios de los dos lados de un signo, o `null` si es un número. */
export function ladosDe(arbol: Arbol, sitio: number): readonly [izquierda: number, derecha: number] | null {
  const nodo = arbol[sitio];
  return nodo?.clase === 'signo' ? [nodo.izquierda, sitio - 1] : null;
}

const OPERA: Readonly<Record<Signo, (a: number, b: number) => number>> = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
};
/** Lo que vale cada nodo. Se calcula como en el capítulo, del primero al último. */
export function valoresDe(arbol: Arbol): readonly number[] {
  const sale: number[] = [];
  arbol.forEach((nodo, sitio) => {
    sale.push(
      nodo.clase === 'numero'
        ? nodo.valor
        : OPERA[nodo.signo](sale[nodo.izquierda] ?? NaN, sale[sitio - 1] ?? NaN),
    );
  });
  return sale;
}

export const enCifras = (valor: number): string => String(valor).replace('-', '−');
/** Lo que se lee en un nodo. */
export const diceEl = (nodo: Nodo): string =>
  nodo.clase === 'numero' ? enCifras(nodo.valor) : nodo.signo.replace('-', '−');

/** La cuenta escrita, con los paréntesis que hacen falta y ninguno más. */
export function escrita(arbol: Arbol, sitio = arbol.length - 1): string {
  const nodo = arbol[sitio];
  const lados = ladosDe(arbol, sitio);
  if (nodo === undefined || lados === null) return nodo === undefined ? '' : diceEl(nodo);
  const fuerza = (cual: number): number => {
    const otro = arbol[cual];
    return otro?.clase !== 'signo' ? 3 : otro.signo === '*' ? 2 : 1;
  };
  const [a, b] = lados;
  const con = (cual: number, hacenFalta: boolean): string =>
    hacenFalta ? `(${escrita(arbol, cual)})` : escrita(arbol, cual);
  return `${con(a, fuerza(a) < fuerza(sitio))} ${diceEl(nodo)} ${con(b, fuerza(b) <= fuerza(sitio))}`;
}

/** Dónde cae cada nodo al dibujar el árbol: su columna, leyendo la cuenta seguida, y cuántos escalones baja. */
export interface Lugar {
  readonly columna: number;
  readonly nivel: number;
}
export function enElArbol(arbol: Arbol): readonly Lugar[] {
  const lugares = new Map<number, Lugar>();
  const baja = (sitio: number, nivel: number): void => {
    const lados = ladosDe(arbol, sitio);
    if (lados !== null) baja(lados[0], nivel + 1);
    lugares.set(sitio, { columna: lugares.size, nivel });
    if (lados !== null) baja(lados[1], nivel + 1);
  };
  baja(arbol.length - 1, 0);
  return arbol.map((_, sitio) => lugares.get(sitio) ?? { columna: 0, nivel: 0 });
}

/* — Lo que ocupa ————————————————————————————————————————————————————————————— */

/** Los bytes de un número y de un signo. Con objetos llevan delante la dirección de su tabla. */
export const BYTES: Readonly<Record<Manera, Readonly<Record<Nodo['clase'], number>>>> = {
  objetos: { numero: 16, signo: 32 },
  array: { numero: 16, signo: 16 },
  ordenes: { numero: 9, signo: 1 },
};
export const ocupa = (
  manera: Manera,
  arbol: Arbol,
): { readonly bytes: number; readonly peticiones: number } => ({
  bytes: arbol.reduce((suma, { clase }) => suma + BYTES[manera][clase], 0),
  peticiones: manera === 'objetos' ? arbol.length : 1,
});

/** Lo que se midió en el capítulo al calcular medio millón de hojas, por cada nodo. */
export const MEDIDAS: Readonly<
  Record<Manera, { readonly instrucciones: number; readonly saltos: number; readonly lineas: number }>
> = {
  objetos: { instrucciones: 13.4, saltos: 1, lineas: 0.63 },
  array: { instrucciones: 15, saltos: 0, lineas: 0.38 },
  ordenes: { instrucciones: 17.1, saltos: 0, lineas: 0.05 },
};

/* — Calcular ————————————————————————————————————————————————————————————————— */

/** Un paso. Con objetos, un signo sale dos veces: cuando lo llaman y cuando devuelve lo suyo. */
export interface Paso {
  readonly sitio: number;
  readonly que: 'llama' | 'acaba';
}
export function pasosDe(manera: Manera, arbol: Arbol): readonly Paso[] {
  if (manera !== 'objetos') return arbol.map((_, sitio) => ({ sitio, que: 'acaba' }));
  const baja = (sitio: number): readonly Paso[] => {
    const lados = ladosDe(arbol, sitio);
    const acaba: Paso = { sitio, que: 'acaba' };
    return lados === null ? [acaba] : [{ sitio, que: 'llama' }, ...lados.flatMap(baja), acaba];
  };
  return baja(arbol.length - 1);
}

export interface Momento {
  /** Los nodos que ya tienen su resultado, en el orden en que lo han tenido. */
  readonly hechos: readonly number[];
  /**
   * Los sitios de lo que hay que recordar. Con objetos, los signos que esperan. En el array, todos los resultados. Con
   * órdenes, los que siguen en la pila, y el último es el de arriba.
   */
  readonly pendientes: readonly number[];
}
export function momentoDe(manera: Manera, arbol: Arbol, dados: number): Momento {
  let [hechos, pendientes]: [readonly number[], readonly number[]] = [[], []];
  for (const { sitio, que } of pasosDe(manera, arbol).slice(0, dados)) {
    if (que === 'llama') pendientes = [...pendientes, sitio];
    else {
      hechos = [...hechos, sitio];
      const lados = ladosDe(arbol, sitio);
      const quedan =
        manera === 'array'
          ? pendientes
          : pendientes.filter((uno) => (manera === 'objetos' ? uno !== sitio : !lados?.includes(uno)));
      pendientes = manera === 'objetos' ? quedan : [...quedan, sitio];
    }
  }
  return { hechos, pendientes };
}

/** Lo más que ha habido que recordar a la vez en los pasos que van. */
export const comoMucho = (manera: Manera, arbol: Arbol, dados: number): number =>
  Math.max(...Array.from({ length: dados + 1 }, (_, van) => momentoDe(manera, arbol, van).pendientes.length));
