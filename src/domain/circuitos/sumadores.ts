/**
 * Tres maneras de sumar dos números de `n` bits. Las tres dan lo mismo y se diferencian en cuánto hay que
 * esperar al último acarreo y en cuántas puertas cuesta no esperarlo.
 *
 * - `cascada`: cada cifra espera el acarreo de la anterior.
 * - `bloques`: de cuatro en cuatro cifras se averigua de antemano si el bloque saca un acarreo o deja
 *   pasar el que le llegue, y así el acarreo salta los bloques en lugar de recorrerlos.
 * - `arbol`: la misma pregunta se hace a grupos cada vez mayores (2, 4, 8…), todos a la vez.
 */
import { BIBLIOTECA, cifras, enCascada, hasta, tablero } from './biblioteca.ts';
import { abrirHastaPuertas, ordenar } from './puertas.ts';
import { aplanar, type Tablero } from './red.ts';

export const DISENOS = ['cascada', 'bloques', 'arbol'] as const;
export type Diseno = (typeof DISENOS)[number];

type Piezas = Record<string, readonly [clase: string, columna: number, fila: number]>;

const puertosDe = (n: number): string => `${cifras('a', n)} ${cifras('b', n)} entra → ${cifras('s', n)} sale`;

/** Lo que tienen en común los dos que anticipan: preparar cada cifra y rematarla cuando llega su acarreo. */
function extremos(n: number, piezas: Piezas, redes: string[]): void {
  for (const i of hasta(n)) {
    piezas[`prepara-${i}`] = ['semisumador', 2 * (n - i), 1];
    piezas[`remata-${i}`] = ['xor', 2 * (n - i), 12];
    redes.push(
      `a${i} prepara-${i}/a`,
      `b${i} prepara-${i}/b`,
      `prepara-${i}/s remata-${i}/a`,
      `s${i} remata-${i}/s`,
    );
  }
  redes.push('entra remata-0/b');
}

/** Dónde salen la generación y la propagación de un grupo de cifras seguidas. */
interface Grupo {
  readonly g: string;
  readonly p: string;
}

const cifraSola = (i: number): Grupo => ({ g: `prepara-${i}/acarreo`, p: `prepara-${i}/s` });

function fundir(
  id: string,
  columna: number,
  fila: number,
  alto: Grupo,
  bajo: Grupo,
  piezas: Piezas,
  redes: string[],
): Grupo {
  piezas[id] = ['funde', columna, fila];
  redes.push(`${alto.g} ${id}/g1`, `${alto.p} ${id}/p1`, `${bajo.g} ${id}/g0`, `${bajo.p} ${id}/p0`);
  return { g: `${id}/g`, p: `${id}/p` };
}

function llevar(
  id: string,
  columna: number,
  fila: number,
  grupo: Grupo,
  acarreo: string,
  piezas: Piezas,
  redes: string[],
): string {
  piezas[id] = ['lleva', columna, fila];
  redes.push(`${grupo.g} ${id}/g`, `${grupo.p} ${id}/p`, `${acarreo} ${id}/c`);
  return `${id}/s`;
}

export const CIFRAS_POR_BLOQUE = 4;

function enBloques(n: number): Tablero {
  const piezas: Piezas = {};
  const redes: string[] = [];
  extremos(n, piezas, redes);
  let entra = 'entra';
  for (let base = 0; base < n; base += CIFRAS_POR_BLOQUE) {
    const columna = (i: number): number => 2 * (n - base - i);
    const [c0, c1, c2, c3] = [0, 1, 2, 3].map((i) => cifraSola(base + i));
    if (c0 === undefined || c1 === undefined || c2 === undefined || c3 === undefined) break;
    const juntar = (nombre: string, i: number, fila: number, alto: Grupo, bajo: Grupo): Grupo =>
      fundir(`${nombre}-${base}`, columna(i), fila, alto, bajo, piezas, redes);
    const hasta1 = juntar('dos', 1, 4, c1, c0);
    const de2a3 = juntar('otras-dos', 3, 4, c3, c2);
    const hasta2 = juntar('tres', 2, 6, c2, hasta1);
    const bloque = juntar('cuatro', 3, 6, de2a3, hasta1);
    [c0, hasta1, hasta2].forEach((grupo, i) => {
      const acarreo = llevar(`lleva-${base + i + 1}`, columna(i + 1), 10, grupo, entra, piezas, redes);
      redes.push(`${acarreo} remata-${base + i + 1}/b`);
    });
    entra = llevar(`salta-${base}`, columna(3), 8, bloque, entra, piezas, redes);
    if (base + CIFRAS_POR_BLOQUE < n) redes.push(`${entra} remata-${base + CIFRAS_POR_BLOQUE}/b`);
  }
  redes.push(`${entra} sale`);
  return tablero(puertosDe(n), piezas, redes);
}

/**
 * En cada nivel, la mitad alta de cada grupo pregunta a la baja de una sola vez. El acarreo de entrada
 * hace de cifra número −1: genera si vale 1 y no propaga nunca.
 */
function enArbol(n: number): Tablero {
  const piezas: Piezas = {};
  const redes: string[] = [];
  extremos(n, piezas, redes);
  // grupos[k] abarca desde la entrada hasta la cifra k − 1, y su generación es el acarreo que entra en k.
  let grupos: Grupo[] = [{ g: 'entra', p: 'gnd' }, ...hasta(n - 1).map(cifraSola)];
  for (let tramo = 1, nivel = 0; tramo < n; tramo *= 2, nivel += 1) {
    grupos = grupos.map((grupo, k) => {
      const mitad = Math.floor(k / tramo) * tramo;
      const bajo = grupos[mitad - 1];
      if (Math.floor(k / tramo) % 2 === 0 || bajo === undefined) return grupo;
      return fundir(`funde-${nivel}-${k}`, 2 * (n - k), 3 + nivel, grupo, bajo, piezas, redes);
    });
  }
  grupos.forEach(({ g }, k) => {
    if (k > 0) redes.push(`${g} remata-${k}/b`);
  });
  const ultimo = grupos.at(-1);
  if (ultimo !== undefined)
    redes.push(`${llevar('ultima', 0, 10, cifraSola(n - 1), ultimo.g, piezas, redes)} sale`);
  return tablero(puertosDe(n), piezas, redes);
}

/** Un sumador de `n` bits con ese diseño. Los que anticipan necesitan que `n` sea múltiplo de cuatro. */
export function sumadorDe(diseno: Diseno, n: number): Tablero {
  switch (diseno) {
    case 'cascada':
      return enCascada(n);
    case 'bloques':
      return enBloques(n);
    case 'arbol':
      return enArbol(n);
  }
}

export interface MedidasDeSumador {
  readonly puertas: number;
  readonly transistores: number;
  /** Puertas seguidas del camino más largo. */
  readonly camino: number;
  /** A cuántas entradas tiene que mover la puerta que más mueve. */
  readonly reparto: number;
}

export function medidasDe(diseno: Diseno, n: number): MedidasDeSumador {
  const circuito = sumadorDe(diseno, n);
  const red = abrirHastaPuertas(circuito, BIBLIOTECA);
  const orden = ordenar(red);
  const cuantasMueve = new Map<string, number>(red.puertas.map(({ salida }) => [salida, 0]));
  for (const { entradas } of red.puertas) {
    for (const nodo of entradas) {
      const mueve = cuantasMueve.get(nodo);
      if (mueve !== undefined) cuantasMueve.set(nodo, mueve + 1);
    }
  }
  return {
    puertas: red.puertas.length,
    transistores: aplanar(circuito, BIBLIOTECA).interruptores.length,
    camino: Math.max(...Object.values(orden?.nivel ?? { ninguno: 0 })),
    reparto: Math.max(...cuantasMueve.values()),
  };
}
