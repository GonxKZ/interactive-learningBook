/**
 * El rayado: cómo se convierte la luz en líneas.
 *
 * Un grabador no tiene grises. Tiene líneas paralelas que engorda en la sombra y adelgaza en la luz. Aquí se
 * hace igual, con una regla más, porque el papel se puede ampliar: entre cada dos líneas nace otra, muy fina,
 * que engorda según te acercas hasta que vuelve a haber el doble. El tono no cambia y el dibujo tiene el mismo
 * detalle a cualquier escala.
 *
 * El motor hace en la tarjeta gráfica las mismas cuentas que este archivo. Por eso la estampa impresa y el
 * primer fotograma de lo que se levanta coinciden línea a línea.
 */
import { LUZ } from '../montaje/camara.ts';
import type { Material, V3 } from '../montaje/montaje.ts';

/** Separación mínima entre dos líneas gruesas, en puntos de la estampa. */
export const PASO_MINIMO = 2.6;
/** Por encima de este tono se cruza una segunda serie de líneas. */
export const TONO_DE_CRUCE = 0.42;
export const TONO_MAXIMO = 0.62;
/** Grosor del contorno de un cuerpo, en puntos de la estampa. */
export const CONTORNO = 1.7;
/**
 * Grosor de las aristas de una cara, según los puntos que mide su lado corto. Lo pequeño se dibuja con pluma más
 * fina: con la misma, ocho resistencias serían una mancha.
 */
export const aristaPara = (corto: number): number => Math.min(0.9, corto * 0.12);

/** Tono de una cara según su orientación, con la normal respecto a quien mira. 0 es papel limpio. */
export function tonoDeLuz(normal: V3): number {
  const deFrente = normal[0] * LUZ[0] + normal[1] * LUZ[1] + normal[2] * LUZ[2];
  const luz = Math.min(1, Math.max(0, (deFrente + 0.35) / 1.2));
  return 0.6 - 0.56 * luz * luz * (3 - 2 * luz);
}

export interface Tinta {
  /** Cuánta tinta lleva de más que un papel con la misma luz, de 0 a 1. */
  readonly oscuridad: number;
  /** `apenas`: casi sin rayar. `de-pie`: las paredes se rayan de arriba abajo, como un metal torneado. */
  readonly trazo?: 'apenas' | 'de-pie';
}

/** Cómo se imprime cada material: en un grabado no hay color, y el cobre y la resina se distinguen por el rayado. */
export const TINTAS: Readonly<Record<Material, Tinta>> = {
  papel: { oscuridad: 0, trazo: 'apenas' },
  carton: { oscuridad: 0.08, trazo: 'apenas' },
  resina: { oscuridad: 0.56 },
  laca: { oscuridad: 0.16 },
  cobre: { oscuridad: 0.05, trazo: 'de-pie' },
  oro: { oscuridad: 0, trazo: 'de-pie' },
  estaño: { oscuridad: 0 },
  silicio: { oscuridad: 0.12 },
  oxido: { oscuridad: 0 },
  tungsteno: { oscuridad: 0.2, trazo: 'de-pie' },
  electrodo: { oscuridad: 0, trazo: 'de-pie' },
  aluminio: { oscuridad: 0 },
  plastico: { oscuridad: 0.36 },
  ceramica: { oscuridad: 0.05 },
  vidrio: { oscuridad: 0.3 },
  dato: { oscuridad: 0 },
};

export interface Lineas {
  /** Distancia entre líneas gruesas, en unidades de la cara. */
  readonly paso: number;
  /** Grosor de las líneas nuevas respecto a las gruesas, de 0 a 1. */
  readonly nuevas: number;
  /** Distancia entre líneas gruesas, en puntos. */
  readonly separacion: number;
}

/** Qué líneas tocan cuando una unidad de la cara ocupa `puntos` puntos de la estampa, que tienen que ser más de cero. */
export function lineasPara(puntos: number): Lineas {
  const nivel = Math.floor(Math.log2(puntos / PASO_MINIMO));
  const paso = 2 ** -nivel;
  const separacion = puntos * paso;
  const t = separacion / PASO_MINIMO - 1;
  return { paso, separacion, nuevas: t * t * (3 - 2 * t) };
}

/** Tono final: la luz que le da, lo oscuro que es el material y lo que se ha aclarado para distinguirlo de su vecino. */
export function tonoFinal(luz: number, { oscuridad, trazo }: Tinta, aclara = 0): number {
  const tono = Math.min(1, Math.max(0, luz * 0.82 + oscuridad * 0.62 - aclara * 0.12));
  return trazo === 'apenas' ? Math.max(0, tono - 0.1) * 0.8 : tono;
}
