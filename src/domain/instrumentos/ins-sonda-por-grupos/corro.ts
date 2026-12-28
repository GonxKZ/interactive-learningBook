/** Ocho grupos de dieciséis casillas y la manera de pasar de uno a otro. */
export const GRUPOS = 8;
export const CASILLAS = 16;

/** Ir siempre al de al lado, o saltar uno, luego dos, luego tres. */
export type Paso = 'de-uno-en-uno' | 'creciente';

export interface Grupo {
  /** Casillas con una clave de las que no se siguen. */
  readonly llenas: number;
  readonly borradas: number;
  /** Las claves que se siguen y han acabado aquí. */
  readonly claves: readonly string[];
}

export const grupoCon = (llenas: number, borradas = 0, claves: readonly string[] = []): Grupo => ({
  ...{ llenas, borradas, claves },
});

export const vaciasDe = ({ llenas, borradas, claves }: Grupo): number =>
  CASILLAS - llenas - borradas - claves.length;

/** Cuentan también las borradas, que se pueden volver a usar al meter. */
export const cabeOtra = (grupo: Grupo): boolean => vaciasDe(grupo) + grupo.borradas > 0;

/** El grupo que se mira en cada intento, contando desde 0. En `suiza.hpp` es `g = (g + salto) & mascara()`. */
export function grupoEn(paso: Paso, desde: number, intento: number): number {
  const lejos = paso === 'creciente' ? (intento * (intento + 1)) / 2 : intento;
  return (desde + lejos) % GRUPOS;
}

/** La clave entra en la primera casilla sin ocupar. Si solo quedan borradas, gasta una de esas. */
export function conOtra(grupo: Grupo, clave: string): Grupo {
  const borradas = vaciasDe(grupo) > 0 ? grupo.borradas : grupo.borradas - 1;
  return { ...grupo, borradas, claves: [...grupo.claves, clave] };
}
