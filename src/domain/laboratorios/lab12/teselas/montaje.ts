/** Un programa con las mesas donde trabaja, y lo que se le puede cambiar. */
import { ORDENES } from './programa.ts';
import type { Atencion, Orden, Programa } from './programa.ts';

/** Lo que se puede cambiar, y el valor al que se cambia. */
export type Cambio =
  | { readonly mando: 'orden'; readonly a: Orden }
  | { readonly mando: 'manera'; readonly a: Atencion['manera'] }
  | { readonly mando: 'tesela' | 'grande' | 'posiciones'; readonly a: number }
  /** Cuántos números caben en la mesa y en la mesa grande. Cero es no tenerla. */
  | { readonly mando: 'sitio' | 'sitio-grande'; readonly a: number };

export type AccionDeTeselas =
  /** Sigue hasta que el bucle `n`, contando desde fuera, acabe una vuelta. Con -1, hasta el final. */
  | { readonly tipo: 'avanzar'; readonly bucle: number }
  | { readonly tipo: 'cambiar'; readonly cambio: Cambio };

export interface Montaje {
  readonly programa: Programa;
  /** Cuántos números caben en cada mesa, de la pequeña a la grande. */
  readonly sitios: readonly number[];
}

/** Un programa acabado, con lo que ha viajado entre cada mesa y lo que tiene debajo. */
export interface Acabado extends Montaje {
  readonly traidos: readonly number[];
  readonly devueltos: readonly number[];
}

/** Lo que da la GPU del libro, para decir qué techo tendría un programa que hiciera estos viajes. */
export interface Tarjeta {
  /** Bytes por nanosegundo de su memoria. */
  readonly memoria: number;
  /** Operaciones por nanosegundo de sus unidades. */
  readonly unidades: number;
}

export const LADOS_DE_TESELA: readonly number[] = [1, 2, 3, 4, 6, 8, 12, 24];
export const SITIOS: readonly number[] = [25, 36, 64, 100, 144, 225];
export const SITIOS_GRANDES: readonly number[] = [0, 300, 450, 600];
export const POSICIONES: readonly number[] = [12, 24];

/** ¿Se puede trocear así? */
export const vale = ({ programa, sitios }: Montaje): boolean => {
  const [cerca = 0, lejos = 0] = sitios;
  if (!SITIOS.includes(cerca) || !SITIOS_GRANDES.includes(lejos)) return false;
  if (programa.que === 'atencion') {
    const { posiciones, tesela } = programa;
    return POSICIONES.includes(posiciones) && LADOS_DE_TESELA.includes(tesela) && posiciones % tesela === 0;
  }
  const { lado, orden, tesela, grande } = programa;
  const cabe = (menor: number, mayor: number): boolean => mayor % menor === 0;
  return (
    ORDENES.includes(orden) &&
    LADOS_DE_TESELA.includes(tesela) &&
    cabe(tesela, lado) &&
    (grande === 0 ||
      (LADOS_DE_TESELA.includes(grande) &&
        grande > tesela &&
        grande < lado &&
        cabe(tesela, grande) &&
        cabe(grande, lado)))
  );
};

/** El montaje después de un cambio, o `null` si ese programa no tiene ese mando. */
export function conElCambio({ programa, sitios }: Montaje, cambio: Cambio): Montaje | null {
  const [cerca = 0, ...lejos] = sitios;
  switch (cambio.mando) {
    case 'sitio':
      return { programa, sitios: [cambio.a, ...lejos] };
    case 'sitio-grande':
      return { programa, sitios: cambio.a === 0 ? [cerca] : [cerca, cambio.a] };
    case 'tesela':
      return { programa: { ...programa, tesela: cambio.a }, sitios };
    case 'orden':
    case 'grande':
      return programa.que === 'producto'
        ? { programa: { ...programa, [cambio.mando]: cambio.a }, sitios }
        : null;
    case 'manera':
    case 'posiciones':
      return programa.que === 'atencion'
        ? { programa: { ...programa, [cambio.mando]: cambio.a }, sitios }
        : null;
  }
}

/** Dos montajes iguales tienen la misma clave. La tesela no cuenta si no se usa. */
export function claveDe({ programa, sitios }: Montaje): string {
  const suyo =
    programa.que === 'producto'
      ? [programa.que, programa.lado, programa.orden, programa.tesela, programa.grande]
      : [
          programa.que,
          programa.posiciones,
          programa.manera,
          programa.manera === 'guardada' ? 0 : programa.tesela,
        ];
  return [...suyo, ...sitios].join('-');
}
