/** El hilo del control: el tiempo va hacia la derecha, en pasos, y cada uno corre en su carril. */
import type { Quien } from '#dominio/instrumentos/ins-estados-de-una-corutina/motor.ts';

/** De arriba abajo. */
export const CARRILES = ['main', 'corutina', 'otra'] as const satisfies readonly Quien[];
export const carrilDe = (quien: Quien): number => CARRILES.indexOf(quien);

export interface Punto {
  readonly paso: number;
  readonly carril: number;
}

/** Va por el carril de quien ha corrido durante el paso, y al acabarlo cambia al de quien se queda con el control. */
export const hiloDe = (turnos: readonly Quien[]): readonly Punto[] =>
  turnos.flatMap((quien, paso) => {
    const antes = turnos[paso - 1] ?? quien;
    const llega: Punto = { paso, carril: carrilDe(antes) };
    return antes === quien ? [llega] : [llega, { paso, carril: carrilDe(quien) }];
  });

/** Desde qué paso hay marco, o `null` si todavía no se la ha llamado. */
export function naceElMarco(turnos: readonly Quien[]): number | null {
  const paso = turnos.indexOf('corutina');
  return paso === -1 ? null : paso;
}
