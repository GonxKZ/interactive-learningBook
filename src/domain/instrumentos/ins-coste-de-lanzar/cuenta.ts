/**
 * Las instrucciones que se ejecutan en una llamada según a cuántos niveles esté la función que puede fallar y según cómo se
 * avise del fallo. Son las que contó `cachegrind` en el ejemplo `errores-y-excepciones/coste`, con GCC 15.2 y `-O2`. Cada
 * nivel suma siempre lo mismo, así que basta con dos números por fila. Comprobado de 1 a 16.
 */
export type Manera = 'codigo' | 'excepcion';
export type ComoAcaba = 'bien' | 'mal';

export const MAS_NIVELES = 16;

interface Recta {
  readonly fijo: number;
  readonly porNivel: number;
}
export const RECTAS: Readonly<Record<Manera, Readonly<Record<ComoAcaba, Recta>>>> = {
  codigo: { bien: { fijo: 27, porNivel: 14 }, mal: { fijo: 25, porNivel: 12 } },
  excepcion: { bien: { fijo: 23, porNivel: 10 }, mal: { fijo: 12_553, porNivel: 2395 } },
};

export function instrucciones(manera: Manera, como: ComoAcaba, niveles: number): number {
  const { fijo, porNivel } = RECTAS[manera][como];
  return fijo + porNivel * niveles;
}

/** Lo que se ahorra la excepción en cada llamada que va bien, porque no pregunta en ningún nivel. */
export const seAhorra = (niveles: number): number =>
  instrucciones('codigo', 'bien', niveles) - instrucciones('excepcion', 'bien', niveles);

/** Lo que cuesta lanzar de más, comparado con devolver un código. */
export const cuestaDeMas = (niveles: number): number =>
  instrucciones('excepcion', 'mal', niveles) - instrucciones('codigo', 'mal', niveles);

/** Cuántas llamadas que vayan bien hacen falta para pagar una que falle. */
export const quePagan = (niveles: number): number => Math.ceil(cuestaDeMas(niveles) / seAhorra(niveles));
