/**
 * Un procesador de mentira que sigue la cuenta P ∝ C·V²·f.
 *
 * Los números están elegidos para que se parezcan a los de un procesador de sobremesa, y no salen de
 * ninguno en concreto. Las tres reglas sí son las de verdad: el gasto de trabajar crece con el cuadrado de
 * la tensión y con la frecuencia, ir más deprisa pide más tensión, y por debajo de cierta tensión el
 * transistor no funciona bien, así que hay un suelo.
 *
 * Todo va en enteros: MHz, milivoltios y milivatios.
 */

/** De cuánto en cuánto se cambia la frecuencia, en MHz. */
export const PASO = 200;
export const FRECUENCIA_MAXIMA = 5600;
export const MAXIMO_DE_NUCLEOS = 16;

/** Por debajo de esta tensión, los transistores del modelo no conmutan bien. */
const TENSION_MINIMA = 700;
/** Hasta esta frecuencia basta con la tensión mínima. */
const FRECUENCIA_CON_LA_MINIMA = 2000;
const MHZ_POR_MILIVOLTIO = 5;
/** Con 10 vatios por voltio al cuadrado y GHz, mV² · MHz / 100000 da milivatios. */
const DIVISOR_DE_TRABAJAR = 100_000;
/** Corriente que se escapa de cada núcleo, trabaje o no, en amperios. */
const CORRIENTE_DE_FUGA = 3;

export interface Ajuste {
  readonly nucleos: number;
  readonly frecuencia: number;
}

export interface Consumo {
  /** Lo que cuesta cargar y descargar los cables en cada ciclo. */
  readonly trabajando: number;
  /** Lo que se escapa por los transistores apagados. */
  readonly fuga: number;
  readonly total: number;
}

export const tensionPara = (frecuencia: number): number =>
  TENSION_MINIMA + Math.max(0, frecuencia - FRECUENCIA_CON_LA_MINIMA) / MHZ_POR_MILIVOLTIO;

export function consumo({ nucleos, frecuencia }: Ajuste): Consumo {
  const tension = tensionPara(frecuencia);
  const trabajando = nucleos * Math.round((tension ** 2 * frecuencia) / DIVISOR_DE_TRABAJAR);
  const fuga = nucleos * CORRIENTE_DE_FUGA * tension;
  return { trabajando, fuga, total: trabajando + fuga };
}

/** Millones de instrucciones por segundo, si cada núcleo termina una por ciclo y todos tienen qué hacer. */
export const trabajoPorSegundo = ({ nucleos, frecuencia }: Ajuste): number => nucleos * frecuencia;
