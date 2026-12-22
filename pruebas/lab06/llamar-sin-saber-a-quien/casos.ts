/** Listas de figuras al azar, con semilla, para cada forma de escribir la llamada. */
import { OPERACIONES } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/tipos.ts';
import type { Familia, Modo } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/tipos.ts';
import { FIGURAS, TIPOS_DE_FIGURA } from '#dominio/laboratorios/lab06/comun/figuras.ts';
import type { Figura } from '#dominio/laboratorios/lab06/comun/figuras.ts';
import type { Caso } from './imagen.ts';

export const SEMILLA = 4427;
/** Cuántas listas distintas se prueban de cada variante. */
export const LISTAS = 25;

/**
 * Con menos de 4 GB de montón, HotSpot guarda las direcciones enteras en cuatro bytes. Con 8 las parte por
 * ocho, que es lo que hace en casi cualquier máquina de hoy y lo que enseña la mesa.
 */
export const MONTON_DE_JAVA = '-Xmx8g';

export const FAMILIAS: readonly Familia[] = ['forma', 'forma-y-nombrado', 'nombrado-y-forma'];
export const MODOS: readonly Modo[] = [
  { lenguaje: 'c', llamada: 'tabla' },
  { lenguaje: 'c', llamada: 'funcion-en-el-objeto' },
  { lenguaje: 'c', llamada: 'directa' },
  { lenguaje: 'cpp', llamada: 'virtual' },
  { lenguaje: 'cpp', llamada: 'final' },
  { lenguaje: 'cpp', llamada: 'plantilla' },
  { lenguaje: 'cpp', llamada: 'function' },
  { lenguaje: 'java', llamada: 'virtual' },
  { lenguaje: 'java', llamada: 'final' },
  { lenguaje: 'rust', llamada: 'dyn' },
  { lenguaje: 'rust', llamada: 'generico' },
];

export type Variante = Omit<Caso, 'figuras'>;

export const VARIANTES: readonly Variante[] = MODOS.flatMap((modo) =>
  FAMILIAS.flatMap((familia) =>
    OPERACIONES.map((_, posicion) => ({ modo, familia, operaciones: posicion + 1 })),
  ),
);

/** Un generador congruencial de 32 bits (mulberry32): la misma semilla da siempre los mismos casos. */
export function azar(semilla: number): (hasta: number) => number {
  let estado = semilla >>> 0;
  return (hasta) => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let mezcla = Math.imul(estado ^ (estado >>> 15), estado | 1);
    mezcla ^= mezcla + Math.imul(mezcla ^ (mezcla >>> 7), mezcla | 61);
    return ((mezcla ^ (mezcla >>> 14)) >>> 0) % hasta;
  };
}

function figuraAlAzar(numero: (hasta: number) => number): Figura {
  const tipo = TIPOS_DE_FIGURA[numero(TIPOS_DE_FIGURA.length)] ?? 'circulo';
  // Octavos exactos: el número que se escribe al programa es el mismo que guarda la memoria.
  return { tipo, medidas: FIGURAS[tipo].campos.map(() => (1 + numero(800)) / 8) };
}

export function casosDe(variante: Variante, indice: number): readonly Caso[] {
  const numero = azar(SEMILLA + 1000 * indice);
  return Array.from({ length: LISTAS }, () => ({
    ...variante,
    figuras: Array.from({ length: 1 + numero(10) }, () => figuraAlAzar(numero)),
  }));
}
