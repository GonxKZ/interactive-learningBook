/** Cómo se viene abajo una piedra cuando le quitan la de debajo. Solo números. */

/** En píxeles por segundo al cuadrado. Con la de verdad, en una hoja de este tamaño, no daría tiempo a verlo. */
export const GRAVEDAD = 2600;

/**
 * Cae con aceleración constante, así que lo recorrido va con el cuadrado del tiempo. Esta curva de Bézier es
 * exactamente t², y no una parecida.
 */
export const AL_CUADRADO = 'cubic-bezier(0.3333, 0, 0.6667, 0.3333)';

export interface Caida {
  /** Milisegundos hasta que se suelta, y hasta que ha salido de la hoja. */
  readonly espera: number;
  readonly dura: number;
  readonly abajo: number;
  /** Lo que se aparta y lo que gira, en píxeles y grados, a velocidad constante. */
  readonly aLado: number;
  readonly giro: number;
}

/**
 * `altura`: cuántas filas tiene por debajo hasta el hueco. `lado`, de -1 a 1: a qué lado del hueco está.
 * `suerte`, de 0 a 1: para que no caigan todas igual.
 */
export function caer(altura: number, lado: number, suerte: number, abajo: number): Caida {
  const segundos = Math.sqrt((2 * abajo) / GRAVEDAD);
  const empuje = lado * 90 + (suerte - 0.5) * 70;
  return {
    espera: Math.round(45 * (altura - 1) + 60 * suerte),
    dura: Math.round(1000 * segundos),
    abajo,
    aLado: empuje * segundos,
    giro: empuje * segundos * (0.35 + 0.4 * suerte),
  };
}
