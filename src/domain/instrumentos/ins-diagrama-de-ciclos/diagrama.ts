/**
 * El diagrama de ciclos de un cauce de cinco etapas: en qué ciclos ocupa cada instrucción cada etapa.
 *
 * No simula ciclo a ciclo. Calcula en qué ciclo puede entrar cada una en EX, que es donde hacen falta
 * los operandos, y de ahí salen las demás etapas. Lleva las reglas de la mesa `canal` del laboratorio 2
 * para un programa sin saltos: una instrucción por etapa, en orden, y el banco de registros se escribe
 * en la primera mitad del ciclo y se lee en la segunda.
 */
import { registrosQueLee } from './programa.ts';
import type { Instruccion, Registro } from './programa.ts';

export const ETAPAS = ['IF', 'ID', 'EX', 'MEM', 'WB'] as const;
export type Etapa = (typeof ETAPAS)[number];

/** El primer ciclo y el último que pasa en una etapa. */
export type Tramo = readonly [number, number];

/** De quién sale un operando y por dónde le llega: por un atajo o ya escrito en el banco. */
export interface Uso {
  readonly de: number;
  readonly registro: Registro;
  /** El atajo que sale de detrás de esa etapa; `null` si ya se ha escrito en el banco. */
  readonly atajo: 'EX' | 'MEM' | null;
}

export interface Fila {
  readonly tramos: Readonly<Record<Etapa, Tramo>>;
  /** A qué instrucción se ha quedado esperando, por qué registro y cuántos ciclos. */
  readonly espera: { readonly a: number; readonly registro: Registro; readonly ciclos: number } | null;
  readonly usa: readonly Uso[];
}

export interface Diagrama {
  readonly filas: readonly Fila[];
  readonly ciclos: number;
  readonly burbujas: number;
}

const DE_EX_A_WB = 2;
const ETAPAS_ANTES_DE_SALIR = ETAPAS.length - 1;

/** Cuántos ciclos después de entrar en EX se puede entrar en EX con el resultado de esta instrucción. */
function distancia({ operacion }: Instruccion, conAtajos: boolean): number {
  if (!conAtajos) return DE_EX_A_WB + 1;
  return operacion === 'lw' ? 2 : 1;
}

function atajoSegun(ciclosDespues: number): Uso['atajo'] {
  if (ciclosDespues === 1) return 'EX';
  return ciclosDespues === 2 ? 'MEM' : null;
}

export function dibujar(programa: readonly Instruccion[], conAtajos: boolean): Diagrama {
  const filas: Fila[] = [];
  programa.forEach((instruccion, indice) => {
    const anterior = filas[indice - 1]?.tramos;
    const buscar = anterior?.ID[0] ?? 1;
    const decodificar = anterior?.EX[0] ?? buscar + 1;
    const cuantoAntes = decodificar + 1;
    const productoras = registrosQueLee(instruccion).flatMap((registro) => {
      const de = programa.slice(0, indice).findLastIndex(({ rd }) => rd === registro);
      const [productora, fila] = [programa[de], filas[de]];
      if (productora === undefined || fila === undefined) return [];
      return [
        { de, registro, listo: fila.tramos.EX[0] + distancia(productora, conAtajos), en: fila.tramos.EX[0] },
      ];
    });
    const ejecutar = Math.max(cuantoAntes, ...productoras.map(({ listo }) => listo));
    const culpable = productoras.find(({ listo }) => listo === ejecutar && listo > cuantoAntes);
    filas.push({
      tramos: {
        IF: [buscar, decodificar - 1],
        ID: [decodificar, ejecutar - 1],
        EX: [ejecutar, ejecutar],
        MEM: [ejecutar + 1, ejecutar + 1],
        WB: [ejecutar + DE_EX_A_WB, ejecutar + DE_EX_A_WB],
      },
      espera:
        culpable === undefined
          ? null
          : { a: culpable.de, registro: culpable.registro, ciclos: ejecutar - cuantoAntes },
      usa: productoras.map(({ de, registro, en }) => ({ de, registro, atajo: atajoSegun(ejecutar - en) })),
    });
  });
  const ciclos = filas.at(-1)?.tramos.WB[1] ?? 0;
  return { filas, ciclos, burbujas: Math.max(0, ciclos - programa.length - ETAPAS_ANTES_DE_SALIR) };
}

/** En qué etapa está una instrucción en un ciclo; `null` si no ha entrado o ya ha salido. */
export const etapaEn = ({ tramos }: Fila, ciclo: number): Etapa | null =>
  ETAPAS.find((etapa) => tramos[etapa][0] <= ciclo && ciclo <= tramos[etapa][1]) ?? null;
