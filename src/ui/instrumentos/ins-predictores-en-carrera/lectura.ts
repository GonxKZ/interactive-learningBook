/** Lo que se dibuja y no está escrito en el estado: qué va a apostar cada uno y qué contador va a mirar gshare. */
import type { Estado } from '#dominio/instrumentos/ins-predictores-en-carrera/motor.ts';
import {
  BITS_DE_HISTORIA,
  DIRECCION,
  PREDICTORES,
} from '#dominio/instrumentos/ins-predictores-en-carrera/predictores.ts';
import type {
  IdCorredor,
  Salto,
  Sitio,
} from '#dominio/instrumentos/ins-predictores-en-carrera/predictores.ts';

/** El salto que viene. Cuando se acaba la carrera, ninguno. */
export const proximo = ({ tira, hechos, total }: Estado): Salto | undefined =>
  hechos < total ? tira[hechos % tira.length] : undefined;

/** Lo que apuesta para el salto que viene. */
export function apuestaDe(estado: Estado, id: IdCorredor): boolean | undefined {
  const salto = proximo(estado);
  if (salto === undefined) return undefined;
  const { entrada, alEmpezar, apostar } = PREDICTORES[id];
  const { historia, tabla } = estado.recorridos[id];
  return apostar(tabla[entrada(salto.sitio, historia)] ?? alEmpezar, historia);
}

/** Los saltos que hay en la tira, en orden. */
export const sitiosDe = ({ tira }: Estado): readonly Sitio[] =>
  Array.from(new Set(tira.map(({ sitio }) => sitio))).sort();

const HISTORIAS = 2 ** BITS_DE_HISTORIA;

/** Los contadores que tiene gshare para un salto, uno por historia, o `null` si aún no lo ha estrenado. */
export const vasosDe = ({ recorridos }: Estado, sitio: Sitio): readonly (number | null)[] =>
  Array.from(
    { length: HISTORIAS },
    (_, historia) => recorridos.gshare.tabla[DIRECCION[sitio] ^ historia]?.[0] ?? null,
  );

/** El que va a mirar en el salto que viene, o -1 si el que viene es otro. */
export function vasoQueToca(estado: Estado, sitio: Sitio): number {
  if (proximo(estado)?.sitio !== sitio) return -1;
  return PREDICTORES.gshare.entrada(sitio, estado.recorridos.gshare.historia) ^ DIRECCION[sitio];
}
