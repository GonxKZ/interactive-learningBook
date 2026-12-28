/** Lo que se lee de los pasos dados: qué puertas van a cambiar y si D estuvo quieto alrededor de cada flanco. */
import { pasoDeNand } from '#dominio/circuitos/con-memoria.ts';
import { redDe } from './motor.ts';
import type { Estado } from './motor.ts';

/** Las puertas que no valen todavía lo que mandan sus entradas: cambiarán en el paso siguiente. */
export function porCambiar(estado: Estado): readonly string[] {
  const red = redDe(estado);
  const siguientes = pasoDeNand(red, estado.bits);
  return red.map(({ salida }) => salida).filter((salida) => siguientes[salida] !== estado.bits[salida]);
}

/** Los pasos de alrededor de un flanco en los que D no puede cambiar. En los dos de los extremos, sí. */
export interface Ventana {
  readonly desde: number;
  readonly hasta: number;
  readonly cumplida: boolean;
}

/** Lo que tarda D en asentarse en las dos puertas cruzadas del primer latch. */
const PASOS_ANTES = 2;
/** Lo que tarda el inversor del reloj en quitarle el permiso. */
const PASOS_DESPUES = 1;

export function ventanasDelFlanco({ circuito, historia, bits }: Estado): readonly Ventana[] {
  if (circuito !== 'flanco') return [];
  const pasos = [...historia, bits];
  const cambia = (punto: string, paso: number): boolean =>
    pasos[paso] !== undefined && pasos[paso - 1]?.[punto] === (pasos[paso][punto] === 1 ? 0 : 1);
  return pasos.flatMap((ahora, paso) => {
    if (ahora['reloj'] !== 1 || !cambia('reloj', paso)) return [];
    const [desde, hasta] = [paso - PASOS_ANTES, paso + PASOS_DESPUES];
    const cumplida = !pasos.some((_, otro) => otro > desde && otro < hasta && cambia('d', otro));
    return [{ desde, hasta, cumplida }];
  });
}
