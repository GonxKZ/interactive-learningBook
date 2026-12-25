/**
 * La plaza del programa del capítulo, con su árbol de cajas ya construido. Lo que mira el rayo se vuelve a contar aquí
 * con el mismo recorrido, y una prueba lo compara con lo que imprime el programa.
 */
export type Punto = readonly [x: number, y: number, z: number];
export interface Caja {
  readonly desde: Punto;
  readonly hasta: Punto;
}

export type Clase = 'fuente' | 'banco' | 'farola' | 'quiosco' | 'papelera' | 'coche';
export interface Cosa {
  readonly nombre: string;
  readonly clase: Clase;
  /** Su esquina de menos, en metros. Todas miden uno de alto. */
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo: number;
}
const cosa = (nombre: string, clase: Clase, x: number, z: number, ancho: number, fondo: number): Cosa => ({
  nombre,
  clase,
  x,
  z,
  ancho,
  fondo,
});
/** En el orden en que se meten en el árbol. */
export const PLAZA: readonly Cosa[] = [
  cosa('fuente', 'fuente', 9, 6, 4, 4),
  cosa('banco 1', 'banco', 5, 7, 1, 2),
  cosa('banco 2', 'banco', 15, 7, 1, 2),
  cosa('farola 1', 'farola', 3, 3, 1, 1),
  cosa('farola 2', 'farola', 18, 3, 1, 1),
  cosa('farola 3', 'farola', 3, 12, 1, 1),
  cosa('farola 4', 'farola', 18, 12, 1, 1),
  cosa('quiosco', 'quiosco', 0, 14, 3, 3),
  cosa('papelera', 'papelera', 5, 14, 1, 1),
  cosa('coche 1', 'coche', 15, 16, 4, 2),
  cosa('coche 2', 'coche', 9, 16, 4, 2),
];

/** Los hijos de cada nodo de dentro. Los números son su posición en el array, según se crearon. */
const HIJOS: Readonly<Record<number, readonly [number, number]>> = {
  2: [0, 4],
  4: [1, 3],
  6: [10, 8],
  8: [5, 7],
  10: [2, 12],
  12: [9, 11],
  14: [6, 18],
  16: [13, 15],
  18: [16, 20],
  20: [17, 19],
};
export const RAIZ = 14;
/** El que se pone donde no hay ninguno. */
export const NADIE = -1;

export interface Nodo {
  readonly numero: number;
  readonly caja: Caja;
  /** Qué cosa es, por su posición en la plaza. */
  readonly objeto: number;
  readonly padre: number;
  readonly hijos: readonly [number, number];
  readonly esHoja: boolean;
  /** Cuántos hay por encima. */
  readonly nivel: number;
  /** Las posiciones en la plaza de todo lo que cuelga de él. */
  readonly cosas: readonly number[];
}

const unir = (a: Caja, b: Caja): Caja => ({
  desde: [
    Math.min(a.desde[0], b.desde[0]),
    Math.min(a.desde[1], b.desde[1]),
    Math.min(a.desde[2], b.desde[2]),
  ],
  hasta: [
    Math.max(a.hasta[0], b.hasta[0]),
    Math.max(a.hasta[1], b.hasta[1]),
    Math.max(a.hasta[2], b.hasta[2]),
  ],
});
/** Las seis caras. */
export const areaDe = ({ desde, hasta }: Caja): number => {
  const [x, y, z] = [hasta[0] - desde[0], hasta[1] - desde[1], hasta[2] - desde[2]];
  return 2 * (x * y + y * z + z * x);
};

/** De izquierda a derecha, primero cada padre y luego sus dos ramas. */
function desde(numero: number, padre: number, nivel: number): readonly [Nodo, ...Nodo[]] {
  const suyos = HIJOS[numero];
  if (suyos === undefined) {
    // La primera hoja es el nodo 0. A partir de ahí, cada cosa que se mete crea su hoja y un padre.
    const objeto = Math.ceil(numero / 2);
    const una = PLAZA[objeto];
    if (una === undefined) throw new RangeError(`No hay ninguna cosa en el nodo ${String(numero)}`);
    const caja: Caja = { desde: [una.x, 0, una.z], hasta: [una.x + una.ancho, 1, una.z + una.fondo] };
    return [{ numero, caja, objeto, padre, hijos: [NADIE, NADIE], esHoja: true, nivel, cosas: [objeto] }];
  }
  const [uno, otro] = suyos.map((hijo) => desde(hijo, numero, nivel + 1));
  if (uno === undefined || otro === undefined) throw new RangeError('A un nodo de dentro le falta un hijo');
  const caja = unir(uno[0].caja, otro[0].caja);
  const cosas = [...uno[0].cosas, ...otro[0].cosas];
  return [{ numero, caja, objeto: NADIE, padre, hijos: suyos, esHoja: false, nivel, cosas }, ...uno, ...otro];
}
/** De izquierda a derecha en el árbol. */
export const NODOS = desde(RAIZ, NADIE, 0);
export const nodo = (numero: number): Nodo => {
  const suyo = NODOS.find((uno) => uno.numero === numero);
  if (suyo === undefined) throw new RangeError(`No hay ningún nodo ${String(numero)}`);
  return suyo;
};

/** Desde dónde y hacia dónde, que es también lo lejos que llega. */
export const RAYO: { readonly p: Punto; readonly d: Punto } = { p: [1, 0.5, 1], d: [19, 0, 10] };
export const enElRayo = (t: number): Punto => [
  RAYO.p[0] + RAYO.d[0] * t,
  RAYO.p[1] + RAYO.d[1] * t,
  RAYO.p[2] + RAYO.d[2] * t,
];
/** Entre qué dos momentos está el rayo dentro de la caja, o nada si no la toca. */
export function toca({ desde: min, hasta: max }: Caja): readonly [entra: number, sale: number] | null {
  let [entra, sale] = [0, 1];
  for (const eje of [0, 1, 2] as const) {
    const [uno, otro] = [(min[eje] - RAYO.p[eje]) / RAYO.d[eje], (max[eje] - RAYO.p[eje]) / RAYO.d[eje]];
    entra = Math.max(entra, Math.min(uno, otro));
    sale = Math.min(sale, Math.max(uno, otro));
  }
  return entra <= sale ? [entra, sale] : null;
}

/** Los nodos que se miran, en su orden. Los hijos se apilan, así que el último es el primero que sale. */
function recorre(): readonly Nodo[] {
  const miradas: Nodo[] = [];
  const pila = [RAIZ];
  for (let i = pila.pop(); i !== undefined; i = pila.pop()) {
    const este = nodo(i);
    miradas.push(este);
    if (toca(este.caja) !== null && !este.esHoja) pila.push(...este.hijos);
  }
  return miradas;
}
export const MIRADAS = recorre();
