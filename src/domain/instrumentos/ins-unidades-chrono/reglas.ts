/** Qué da cada manera de pasar una duración a otra unidad. */
import type { Configuracion, Manera, Unidad } from './estado.ts';

export const MILISEGUNDOS: Readonly<Record<Unidad, number>> = { ms: 1, s: 1000, min: 60_000, h: 3_600_000 };

/** Con cuentas enteras, solo si cada unidad de las que hay es un número entero de las que se piden. */
export const sePasaSola = ({ de, a }: Pick<Configuracion, 'de' | 'a'>): boolean =>
  MILISEGUNDOS[de] % MILISEGUNDOS[a] === 0;

export interface EnLaRegla {
  /** La raya que tiene debajo, o en la que cae. */
  readonly abajo: number;
  /** Lo que falta desde esa raya, y lo que hay de una a otra, en milisegundos. */
  readonly resto: number;
  readonly cada: number;
}

/** Entre qué dos rayas de la regla nueva cae. */
export function enLaRegla({ cuenta, de, a }: Configuracion): EnLaRegla {
  const total = cuenta * MILISEGUNDOS[de];
  const cada = MILISEGUNDOS[a];
  const resto = ((total % cada) + cada) % cada;
  return { abajo: (total - resto) / cada, resto, cada };
}

export function conDecimales(tiempo: Configuracion): number {
  const { abajo, resto, cada } = enLaRegla(tiempo);
  return abajo + resto / cada;
}

/** La cuenta que sale, o `null` si no compila. */
export function loQueSale(manera: Manera, tiempo: Configuracion): number | null {
  const { abajo, resto, cada } = enLaRegla(tiempo);
  if (manera === 'sola') return sePasaSola(tiempo) ? abajo : null;
  if (manera === 'decimales') return conDecimales(tiempo);
  if (resto === 0) return abajo;
  const arriba = abajo + 1;
  switch (manera) {
    case 'cast':
      return abajo < 0 ? arriba : abajo;
    case 'floor':
      return abajo;
    case 'ceil':
      return arriba;
    case 'round':
      if (2 * resto !== cada) return 2 * resto < cada ? abajo : arriba;
      return abajo % 2 === 0 ? abajo : arriba;
  }
}

/** Está igual de lejos de las dos rayas. */
export const aLaMitad = (tiempo: Configuracion): boolean => {
  const { resto, cada } = enLaRegla(tiempo);
  return 2 * resto === cada;
};
