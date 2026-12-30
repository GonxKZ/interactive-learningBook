/**
 * Lo que se da es un tubo con bolas dentro. Se meten por la boca, a la derecha, y en eso todos son iguales. Se distinguen
 * en por dónde salen, en si dejan entrar a una repetida y en si se estiran al llenarse.
 */
import { TOPE } from '#dominio/instrumentos/ins-sustitucion-de-liskov/bolsas.ts';
import type { Estado } from '#dominio/instrumentos/ins-sustitucion-de-liskov/motor.ts';

/**
 * La columna 0 es la salida de detrás. Vienen luego los sitios del tubo, y la siguiente es su boca. A la elástica se le
 * guarda desde el principio lo que va a crecer.
 */
export const columnasDe = ({ candidato }: Pick<Estado, 'candidato'>): number =>
  (candidato === 'creciente' ? 2 * TOPE : TOPE) + 2;

export interface Bola {
  readonly numero: number;
  readonly columna: number;
  /**
   * `entra`: es la que se acaba de meter. `sale`: la que se acaba de sacar. `rebota`: se quiso meter y no ha entrado.
   * `esperada`: se ha sacado otra, y quien lo pidió contaba con esta.
   */
  readonly como: 'dentro' | 'entra' | 'sale' | 'rebota' | 'esperada';
}

export const bocaDe = ({ objeto }: Pick<Estado, 'objeto'>): number => objeto.tope + 1;

export function bolasDe(estado: Estado): readonly Bola[] {
  const { candidato, objeto, hechas, rota } = estado;
  const ultima = hechas.at(-1);
  const ultimoSitio = objeto.dentro.length - 1;
  const comoEsta = (sitio: number): Bola['como'] => {
    if (sitio !== ultimoSitio) return 'dentro';
    if (rota === 'la-ultima') return 'esperada';
    return ultima?.operacion.tipo === 'mete' && rota !== 'una-mas' ? 'entra' : 'dentro';
  };
  const dentro = objeto.dentro.map((numero, sitio): Bola => ({
    numero,
    columna: sitio + 1,
    como: comoEsta(sitio),
  }));
  if (ultima === undefined) return dentro;
  const { operacion, da } = ultima;
  if (operacion.tipo === 'mete')
    return rota === 'una-mas'
      ? [...dentro, { numero: operacion.numero, columna: bocaDe(estado), como: 'rebota' }]
      : dentro;
  return da === null
    ? dentro
    : [...dentro, { numero: da, columna: candidato === 'cola' ? 0 : bocaDe(estado), como: 'sale' }];
}

/* — Lo que se le pide ———————————————————————————————————————————————————————— */

export interface Encargo {
  readonly orden: number;
  readonly que: 'mete' | 'saca';
  /** El que se mete, o el que ha salido. */
  readonly numero: number | null;
  readonly como: 'hecho' | 'ultimo' | 'falta';
}

export const A_LA_VISTA = 6;

/** Lo hecho y lo que falta, por orden. Si son muchos, los que hay alrededor del último hecho. */
export function encargosDe({ hechas, guion }: Estado): readonly Encargo[] {
  const todos: readonly Encargo[] = [
    ...hechas.map(({ operacion, da }, cual): Encargo => ({
      orden: cual + 1,
      que: operacion.tipo,
      numero: operacion.tipo === 'mete' ? operacion.numero : da,
      como: cual === hechas.length - 1 ? 'ultimo' : 'hecho',
    })),
    ...guion.map((operacion, cual): Encargo => ({
      orden: hechas.length + cual + 1,
      que: operacion.tipo,
      numero: operacion.tipo === 'mete' ? operacion.numero : null,
      como: 'falta',
    })),
  ];
  const desde = Math.max(0, Math.min(hechas.length - A_LA_VISTA / 2, todos.length - A_LA_VISTA));
  return todos.slice(desde, desde + A_LA_VISTA);
}
