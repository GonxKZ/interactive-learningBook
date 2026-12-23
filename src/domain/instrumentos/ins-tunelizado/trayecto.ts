/**
 * Lo que recorre un cuerpo entre dos veces que se mira, y si se ve la pared. Es la misma cuenta que hacen
 * `ejemplos/deteccion-de-colisiones/bola` y `atravesar`.
 *
 * Todo va en una recta. La cara de la pared que ve primero está en 0 y la otra, en su grosor. El cuerpo viene del lado
 * negativo.
 */

/** Una pared de *DOOM* son dos líneas, una por cada cara. La otra es maciza, y saca al cuerpo por el lado más corto. */
export type Pared = 'dos-caras' | 'maciza';
export const REMEDIOS = ['ninguno', 'medios-pasos', 'cuatro-trozos', 'especulativo'] as const;
export type Remedio = (typeof REMEDIOS)[number];

export interface Configuracion {
  readonly pared: Pared;
  readonly grosor: number;
  readonly radio: number;
  /** Lo que recorre en un paso de la simulación. */
  readonly avance: number;
  readonly remedio: Remedio;
  /** De 0 a 99. Desde cuál de cien sitios seguidos sale, todos dentro de lo que recorre en un paso. */
  readonly salida: number;
}

export const SALIDAS = 100;
const TROZOS: Readonly<Record<Remedio, number>> = {
  ninguno: 1,
  'medios-pasos': 2,
  'cuatro-trozos': 4,
  especulativo: 1,
};
export const trozosPorPaso = ({ remedio }: Configuracion): number => TROZOS[remedio];
export const loQueAvanza = (configuracion: Configuracion): number =>
  configuracion.avance / trozosPorPaso(configuracion);

/** Sale a más de un paso de la pared. Cuánto más depende de la salida. */
export const deDondeSale = ({ radio, avance, salida }: Configuracion): number =>
  -(radio + (1 + (salida + 0.5) / SALIDAS) * avance);

/** Lo que queda libre entre el cuerpo y la pared. */
export const huecoDelante = ({ radio }: Configuracion, x: number): number => -radio - x;

/**
 * Lo que se queda sin mirar entre dos sitios seguidos: lo que no toca el cuerpo ni en uno ni en otro. Quien no avanza
 * más que el hueco ya ha mirado lo que hay por el camino.
 */
export const sinMirar = ({ radio, remedio }: Configuracion, avanza: number): number =>
  remedio === 'especulativo' ? 0 : Math.max(0, avanza - 2 * radio);

export type Encuentro =
  | { readonly tipo: 'nada' }
  /** Toca una de las dos caras. */
  | { readonly tipo: 'cara'; readonly cual: 1 | 2 }
  /** Está metido en una pared maciza. Es lo que hay que moverlo para sacarlo por cada lado. */
  | { readonly tipo: 'dentro'; readonly porDelante: number; readonly porDetras: number }
  /** Ya ha pasado entero al otro lado. */
  | { readonly tipo: 'pasado' };

/** Lo que se ve al mirar con el cuerpo en `x`. */
export function mirar({ pared, grosor, radio }: Configuracion, x: number): Encuentro {
  if (pared === 'dos-caras') {
    if (Math.abs(x) < radio) return { tipo: 'cara', cual: 1 };
    if (Math.abs(x - grosor) < radio) return { tipo: 'cara', cual: 2 };
  } else {
    const porDelante = x + radio;
    const porDetras = grosor + radio - x;
    if (porDelante > 0 && porDetras > 0) return { tipo: 'dentro', porDelante, porDetras };
  }
  return x >= grosor + radio ? { tipo: 'pasado' } : { tipo: 'nada' };
}

/** Por dónde se saca a un cuerpo que está dentro: por donde haya que moverlo menos. */
export const saleDetras = ({ porDelante, porDetras }: Encuentro & { tipo: 'dentro' }): boolean =>
  porDetras < porDelante;

/** El siguiente sitio en el que se mira. Con el contacto especulativo no se avanza más que el hueco. */
export function siguienteSitio(configuracion: Configuracion, x: number): number {
  const trozo = loQueAvanza(configuracion);
  if (configuracion.remedio !== 'especulativo') return x + trozo;
  return trozo < huecoDelante(configuracion, x) ? x + trozo : -configuracion.radio;
}

export const estaPegado = ({ remedio, radio }: Configuracion, x: number): boolean =>
  remedio === 'especulativo' && x === -radio;

/** Si acaba al otro lado de la pared. */
export function atraviesa(configuracion: Configuracion): boolean {
  let x = deDondeSale(configuracion);
  for (;;) {
    x = siguienteSitio(configuracion, x);
    if (estaPegado(configuracion, x)) return false;
    const encuentro = mirar(configuracion, x);
    if (encuentro.tipo === 'nada') continue;
    if (encuentro.tipo === 'dentro') return saleDetras(encuentro);
    return encuentro.tipo === 'pasado';
  }
}

/** De los cien sitios de los que puede salir, si atraviesa la pared desde cada uno. */
export const desdeCadaSitio = (configuracion: Configuracion): readonly boolean[] =>
  Array.from({ length: SALIDAS }, (_, salida) => atraviesa({ ...configuracion, salida }));
export const cuantasAtraviesan = (configuracion: Configuracion): number =>
  desdeCadaSitio(configuracion).filter(Boolean).length;
