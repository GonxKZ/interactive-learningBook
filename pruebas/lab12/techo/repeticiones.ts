/** Las repeticiones de un programa, con la velocidad a la que iban los SM y la memoria en cada una. */

export interface Repeticion {
  readonly ritmo: number;
  /** El reloj de los SM. */
  readonly mhz: number;
  /** A qué parte de su reloj más alto iba la memoria. */
  readonly escalon: number;
}

/** Los relojes de la memoria con la tarjeta trabajando, según `nvidia-smi --query-supported-clocks=mem`. */
const RELOJES = [8001, 7001, 6001] as const;

/**
 * En un portátil la memoria baja de reloj cuando la tarjeta se acerca a su límite de consumo. Lo que dice el
 * controlador llega tarde, así que se mira la lectura que se hace antes y después de cada repetición, y se busca
 * el escalón que le queda más cerca.
 */
function escalonDe(lectura: number, laMasAlta: number): number {
  const parte = lectura / laMasAlta;
  const escalones = RELOJES.map((reloj) => reloj / RELOJES[0]);
  return escalones.reduce((mejor, uno) => (Math.abs(uno - parte) < Math.abs(mejor - parte) ? uno : mejor));
}

export const repeticionesDe = (
  { ritmos, mhz, memoria }: Readonly<Record<'ritmos' | 'mhz' | 'memoria', readonly number[]>>,
  laMasAlta: number,
): readonly Repeticion[] =>
  ritmos.map((ritmo, i) => ({
    ritmo,
    mhz: mhz[i] ?? Number.NaN,
    escalon: escalonDe(memoria[i] ?? Number.NaN, laMasAlta),
  }));

/** La del medio, o la primera de las dos del medio. */
export function mediana(valores: readonly number[]): number {
  const enOrden = [...valores].sort((a, b) => a - b);
  return enOrden[Math.floor((enOrden.length - 1) / 2)] ?? Number.NaN;
}

/**
 * Las que se hicieron con los SM cerca de un reloj, o todas si no hay ninguna. El caudal de la L2 no va del todo al
 * paso de ese reloj, así que las que se hicieron a otro no se pueden pasar a este multiplicando.
 */
export function cercaDe(repeticiones: readonly Repeticion[], reloj: number): readonly Repeticion[] {
  const cerca = repeticiones.filter(({ mhz }) => Math.abs(mhz / reloj - 1) < 0.03);
  return cerca.length > 0 ? cerca : repeticiones;
}
