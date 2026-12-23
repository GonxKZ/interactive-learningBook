/**
 * De una tabla de verdad a un circuito: un producto por cada fila que vale 1, luego menos productos que
 * hagan lo mismo, y al final las NAND que los construyen.
 *
 * Un producto se escribe con un carácter por entrada, de la que más pesa a la que menos: `1` si la quiere
 * a 1, `0` si la quiere a 0 y `-` si le da igual. Juntar de dos en dos y quedarse con los menos posibles
 * es el método de Quine y McCluskey.
 */
import { tablero } from './biblioteca.ts';
import type { Tablero } from './red.ts';

export type Producto = string;

const enBinario = (fila: number, entradas: number): Producto => fila.toString(2).padStart(entradas, '0');

/** ¿Vale 1 el producto siempre que lo vale el otro? */
export const cabeEn = (producto: Producto, otro: Producto): boolean =>
  Array.from(producto).every((pide, i) => pide === '-' || pide === otro[i]);

/** ¿Vale 1 el producto en esa fila? */
export const contiene = (producto: Producto, fila: number): boolean =>
  cabeEn(producto, enBinario(fila, producto.length));

/** El producto que cubre lo mismo que los dos, si solo se diferencian en una entrada que ambos miran. */
export function juntar(uno: Producto, otro: Producto): Producto | null {
  const distintas = Array.from(uno).flatMap((cifra, i) => (cifra === otro[i] ? [] : [i]));
  const [lugar, segunda] = distintas;
  if (lugar === undefined || segunda !== undefined) return null;
  if (uno[lugar] === '-' || otro[lugar] === '-') return null;
  return `${uno.slice(0, lugar)}-${uno.slice(lugar + 1)}`;
}

const entradasDe = (columna: readonly number[]): number => Math.log2(columna.length);

const filasConUno = (columna: readonly number[]): readonly number[] =>
  columna.flatMap((bit, fila) => (bit === 1 ? [fila] : []));

/** Un producto por cada fila que vale 1. */
export const productosDe = (columna: readonly number[]): readonly Producto[] =>
  filasConUno(columna).map((fila) => enBinario(fila, entradasDe(columna)));

const sinRepetir = (productos: readonly Producto[]): readonly Producto[] => [...new Set(productos)];

/** Los productos que ya no se pueden juntar con ningún otro. */
export function primosDe(columna: readonly number[]): readonly Producto[] {
  const primos: Producto[] = [];
  let quedan = productosDe(columna);
  while (quedan.length > 0) {
    const actuales = quedan;
    const juntados = new Set<Producto>();
    quedan = sinRepetir(
      actuales.flatMap((uno, i) =>
        actuales.slice(i + 1).flatMap((otro) => {
          const junto = juntar(uno, otro);
          if (junto === null) return [];
          juntados.add(uno).add(otro);
          return [junto];
        }),
      ),
    );
    primos.push(...actuales.filter((producto) => !juntados.has(producto)));
  }
  return primos.sort();
}

/** Los menos candidatos que entre todos cubren todas las filas. Prueba primero con uno, luego con dos… */
export function cubreMinima<Candidato>(
  candidatos: readonly Candidato[],
  filas: readonly number[],
  cubre: (candidato: Candidato, fila: number) => boolean,
): readonly Candidato[] {
  const buscar = (desde: number, faltan: readonly number[], quedan: number): readonly Candidato[] | null => {
    if (faltan.length === 0) return [];
    if (quedan === 0) return null;
    for (const [i, candidato] of candidatos.entries()) {
      if (i < desde) continue;
      const resto = buscar(
        i + 1,
        faltan.filter((fila) => !cubre(candidato, fila)),
        quedan - 1,
      );
      if (resto !== null) return [candidato, ...resto];
    }
    return null;
  };
  for (let cuantos = 0; cuantos <= candidatos.length; cuantos += 1) {
    const elegidos = buscar(0, filas, cuantos);
    if (elegidos !== null) return elegidos;
  }
  throw new RangeError('Los candidatos no cubren todas las filas');
}

/** La suma con menos productos que tiene esa columna. */
export const simplificar = (columna: readonly number[]): readonly Producto[] =>
  cubreMinima(primosDe(columna), filasConUno(columna), contiene);

/**
 * La suma de productos hecha con NAND: un NO por cada entrada que alguien pide a 0, una NAND por producto y
 * otra que las junta. Las de más de dos entradas se hacen en cadena, porque en el cajón solo hay de dos.
 */
export function enNand(entradas: readonly string[], productos: readonly Producto[]): Tablero {
  const piezas: Record<string, readonly [clase: string, columna: number, fila: number]> = {};
  const redes: string[] = [];
  let fila = 0;
  const poner = (id: string, clase: string, columna: number, ...llegan: readonly string[]): string => {
    piezas[id] = [clase, columna, fila];
    fila += 1;
    llegan.forEach((terminal, i) => redes.push(`${terminal} ${id}/${'ab'[i] ?? 'a'}`));
    return `${id}/s`;
  };

  const negadas = new Map<string, string>();
  const negar = (hilo: string): string => {
    const hecha = negadas.get(hilo);
    if (hecha !== undefined) return hecha;
    const salida = poner(`no-${hilo.replace('/s', '')}`, 'no', hilo.includes('/') ? 4 : 1, hilo);
    negadas.set(hilo, salida);
    return salida;
  };
  /** La NAND de todos los hilos. Con más de dos, hace la Y de los primeros y sigue. */
  const nandDe = (id: string, columna: number, hilos: readonly string[]): string => {
    const [primero, segundo, ...resto] = hilos;
    if (primero === undefined) return 'gnd';
    if (segundo === undefined) return negar(primero);
    if (resto.length === 0) return poner(id, 'nand', columna, primero, segundo);
    return nandDe(id, columna, [
      negar(poner(`${id}-${resto.length}`, 'nand', columna - 1, primero, segundo)),
      ...resto,
    ]);
  };

  const parciales = productos.map((producto, i) => {
    const hilos = entradas.flatMap((entrada, lugar) => {
      const pide = producto[lugar];
      if (pide === '-') return [];
      return [pide === '1' ? entrada : negar(entrada)];
    });
    return nandDe(`producto-${i + 1}`, 6, hilos);
  });
  // Sin productos la función vale siempre 0, que es lo que contesta tierra.
  redes.push(`${nandDe('suma', 10, parciales)} s`);
  return tablero(`${entradas.join(' ')} → s`, piezas, redes);
}
