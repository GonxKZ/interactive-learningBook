/**
 * Una lámina lista para publicarse: sus datos, su dibujo compuesto y medido, sus vínculos trazados y
 * todo lo que falla. Una lámina con un solo problema no se publica: la construcción se detiene y dice
 * cuál es.
 */
import type { ReactNode } from 'react';
import type { Vinculo } from '#dominio/anatomia/anatomia.ts';
import { defectosDeDibujo, numerarPiezas } from '#dominio/anatomia/cotejo.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas, vinculosQueLlegan } from '#dominio/anatomia/lamina.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { componer } from '../dibujo/componer.ts';
import { estampar } from '../dibujo/estampar.tsx';
import type { Estampa } from './estampa.ts';
import { trazarVinculos } from './vinculos.ts';

export interface LaminaCompuesta {
  readonly lamina: Lamina;
  /** El dibujo hecho al construir; `null` si la lámina solo tiene sus datos. */
  readonly estampa: Estampa | null;
  /** Número de cada pieza en la leyenda y en su globo del dibujo. */
  readonly numeros: ReadonlyMap<IdPieza, number>;
  /** Vínculos que otras láminas declaran hacia piezas de esta, leídos desde aquí. */
  readonly entrantes: ReadonlyMap<IdPieza, readonly Vinculo[]>;
}

export interface Composicion {
  readonly compuesta: LaminaCompuesta;
  readonly problemas: readonly string[];
}

interface Estampado {
  readonly estampa: Estampa | null;
  readonly problemas: readonly string[];
}

function estamparLamina(lamina: Lamina, dibujo: ReactNode, numeros: ReadonlyMap<IdPieza, number>): Estampado {
  const { escena, problemas: delDibujo } = componer(dibujo, { numeros });
  const { vinculos, problemas: deLosVinculos } = trazarVinculos(escena, lamina);
  const estampa = estampar(escena, lamina.id, vinculos);
  return {
    estampa,
    problemas: [...delDibujo, ...defectosDeDibujo(lamina.piezas, estampa.piezas), ...deLosVinculos],
  };
}

/**
 * `todas` son las láminas del libro, esta incluida: se comprueba también cómo se unen entre ellas. Sin
 * `dibujo` se comprueban solo los datos, y la lámina se enseña con su leyenda.
 */
export function componerLamina(
  lamina: Lamina,
  dibujo: ReactNode | null,
  todas: readonly Lamina[],
): Composicion {
  const numeros = numerarPiezas(lamina.piezas);
  const { estampa, problemas } =
    dibujo === null ? { estampa: null, problemas: [] } : estamparLamina(lamina, dibujo, numeros);
  return {
    compuesta: { lamina, estampa, numeros, entrantes: vinculosQueLlegan(todas, lamina.id) },
    problemas: [
      ...defectosDeAnatomia(lamina),
      ...defectosDeLaminas(todas).filter((defecto) => defecto.startsWith(`${lamina.id} `)),
      ...problemas,
    ],
  };
}
