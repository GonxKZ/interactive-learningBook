/** Los tipos, sus letras y cómo se resuelve una igualdad entre dos. */

export type Tipo =
  | { readonly clase: 'letra'; readonly numero: number }
  | { readonly clase: 'cosa'; readonly nombre: string; readonly partes: readonly Tipo[] };

export const letra = (numero: number): Tipo => ({ clase: 'letra', numero });
const cosa = (nombre: string, ...partes: readonly Tipo[]): Tipo => ({ clase: 'cosa', nombre, partes });

export const ENTERO = cosa('int');
export const BOOLEANO = cosa('bool');
export const flecha = (entra: Tipo, sale: Tipo): Tipo => cosa('->', entra, sale);
export const pareja = (uno: Tipo, otro: Tipo): Tipo => cosa('*', uno, otro);
export const caja = (dentro: Tipo): Tipo => cosa('ref', dentro);

/** Lo que se ha averiguado de cada letra. La `t1` está en la primera casilla. */
export type Sabido = readonly (Tipo | null)[];

const averiguado = (tipo: Tipo, sabido: Sabido): Tipo | null =>
  tipo.clase === 'letra' ? (sabido[tipo.numero - 1] ?? null) : null;

/** Si es una letra ya resuelta, lo que resultó ser. */
function alDia(tipo: Tipo, sabido: Sabido): Tipo {
  let actual = tipo;
  for (let otro = averiguado(actual, sabido); otro !== null; otro = averiguado(actual, sabido)) actual = otro;
  return actual;
}

/** El tipo con todas sus letras resueltas cambiadas por lo que son. */
export function entero(tipo: Tipo, sabido: Sabido): Tipo {
  const actual = alDia(tipo, sabido);
  return actual.clase === 'letra'
    ? actual
    : { ...actual, partes: actual.partes.map((parte) => entero(parte, sabido)) };
}

/** Las letras que quedan sin resolver, en el orden en que aparecen y sin repetir. */
export function sueltas(tipo: Tipo, sabido: Sabido): readonly number[] {
  const actual = alDia(tipo, sabido);
  if (actual.clase === 'letra') return [actual.numero];
  return [...new Set(actual.partes.flatMap((parte) => sueltas(parte, sabido)))];
}

export type Choque =
  | { readonly clase: 'chocan'; readonly uno: Tipo; readonly otro: Tipo }
  | { readonly clase: 'se-contiene'; readonly numero: number; readonly tipo: Tipo };

export interface Averiguada {
  readonly numero: number;
  readonly tipo: Tipo;
}

export interface Arreglo {
  readonly sabido: Sabido;
  /** Las letras que se han resuelto con esta igualdad, por orden. */
  readonly nuevas: readonly Averiguada[];
  readonly choque: Choque | null;
}

export function unificar(uno: Tipo, otro: Tipo, sabido: Sabido): Arreglo {
  const a = alDia(uno, sabido);
  const b = alDia(otro, sabido);
  if (a.clase === 'letra') {
    if (b.clase === 'letra' && b.numero === a.numero) return { sabido, nuevas: [], choque: null };
    if (sueltas(b, sabido).includes(a.numero))
      return {
        sabido,
        nuevas: [],
        choque: { clase: 'se-contiene', numero: a.numero, tipo: entero(b, sabido) },
      };
    return {
      sabido: sabido.map((lo, indice) => (indice === a.numero - 1 ? b : lo)),
      nuevas: [{ numero: a.numero, tipo: b }],
      choque: null,
    };
  }
  if (b.clase === 'letra') return unificar(b, a, sabido);
  if (a.nombre !== b.nombre)
    return {
      sabido,
      nuevas: [],
      choque: { clase: 'chocan', uno: entero(a, sabido), otro: entero(b, sabido) },
    };
  let hasta: Arreglo = { sabido, nuevas: [], choque: null };
  for (const [indice, parte] of a.partes.entries()) {
    const suya = b.partes[indice];
    if (suya === undefined || hasta.choque !== null) break;
    const { sabido: ahora, nuevas, choque } = unificar(parte, suya, hasta.sabido);
    hasta = { sabido: ahora, nuevas: [...hasta.nuevas, ...nuevas], choque };
  }
  return hasta;
}

/** Cómo se escribe cada letra: con su número mientras se busca, o como `'a`, `'b` al acabar. */
export type Rotulo = (numero: number) => string;
export const conNumero: Rotulo = (numero) => `t${numero}`;

/** Al acabar, las letras que quedan se llaman `'a`, `'b`… `'z`, `'a1`… en el orden en que salen. */
export const comoEnMl =
  (letras: readonly number[]): Rotulo =>
  (numero) => {
    const lugar = letras.indexOf(numero);
    const vuelta = Math.floor(lugar / 26);
    return `'${String.fromCodePoint(97 + (lugar % 26))}${vuelta === 0 ? '' : vuelta}`;
  };

export function escribirTipo(tipo: Tipo, rotulo: Rotulo = conNumero): string {
  const envuelto = (parte: Tipo, ...cuales: readonly string[]): string =>
    parte.clase === 'cosa' && cuales.includes(parte.nombre)
      ? `(${escribirTipo(parte, rotulo)})`
      : escribirTipo(parte, rotulo);
  if (tipo.clase === 'letra') return rotulo(tipo.numero);
  const [uno, otro] = tipo.partes;
  if (uno === undefined) return tipo.nombre;
  if (otro === undefined) return `${envuelto(uno, '->', '*')} ${tipo.nombre}`;
  return tipo.nombre === '*'
    ? `${envuelto(uno, '->', '*')} * ${envuelto(otro, '->', '*')}`
    : `${envuelto(uno, '->')} -> ${escribirTipo(otro, rotulo)}`;
}
