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
import { piezasDe } from '../dibujo/escena.ts';
import type { Escena } from '../dibujo/escena.ts';
import type { VinculoPintado } from '../dibujo/pintar.tsx';
import { trazarVinculos } from './vinculos.ts';

export interface LaminaCompuesta {
  readonly lamina: Lamina;
  readonly escena: Escena;
  readonly vinculos: readonly VinculoPintado[];
  /** Número de cada pieza en la leyenda y en su globo del dibujo. */
  readonly numeros: ReadonlyMap<IdPieza, number>;
  /** Vínculos que otras láminas declaran hacia piezas de esta, leídos desde aquí. */
  readonly entrantes: ReadonlyMap<IdPieza, readonly Vinculo[]>;
}

export interface Composicion {
  readonly compuesta: LaminaCompuesta;
  readonly problemas: readonly string[];
}

/** `todas` son las láminas del libro, esta incluida: se comprueba también cómo se unen entre ellas. */
export function componerLamina(lamina: Lamina, dibujo: ReactNode, todas: readonly Lamina[]): Composicion {
  const numeros = numerarPiezas(lamina.piezas);
  const { escena, problemas: delDibujo } = componer(dibujo, { numeros });
  const dibujadas = piezasDe(escena.elementos).map(({ id, dentroDe }) => ({ id, dentroDe }));
  const { vinculos, problemas: deLosVinculos } = trazarVinculos(escena, lamina);
  const propio = `${lamina.id} `;
  const problemas = [
    ...defectosDeAnatomia(lamina),
    ...defectosDeLaminas(todas).filter((defecto) => defecto.startsWith(propio)),
    ...delDibujo,
    ...defectosDeDibujo(lamina.piezas, dibujadas),
    ...deLosVinculos,
  ];
  return {
    compuesta: { lamina, escena, vinculos, numeros, entrantes: vinculosQueLlegan(todas, lamina.id) },
    problemas,
  };
}
