/** A qué va cogida cada pieza cuando se puede tocar con las manos: qué la sujeta a su vecina. */
import type { IdPieza } from '../compartido/identificadores.ts';

/**
 * `cristal` es para lo que está hecho en el mismo trozo de silicio, que no se separa por ningún sitio. Las cinco
 * últimas son de papel: una `ranura` es una tira metida en un corte, un `cajón` se desliza sin soltarse y un
 * `hilo` une dos solapas, que es como se hace un puntero.
 */
export const UNIONES = [
  'cristal',
  'soldadura',
  'hilos',
  'adhesivo',
  'apoyo',
  'encaje',
  'pliegue',
  'pestaña',
  'ranura',
  'cajón',
  'hilo',
] as const;
export type TipoDeUnion = (typeof UNIONES)[number];

/** Cómo se lee desde la pieza, con el nombre de la otra detrás. */
export const LECTURAS_DE_UNION: Readonly<Record<TipoDeUnion, string>> = {
  cristal: 'Comparte cristal con',
  soldadura: 'Se suelda a',
  hilos: 'Se une con hilos de metal a',
  adhesivo: 'Se pega a',
  apoyo: 'Se apoya en',
  encaje: 'Encaja en',
  pliegue: 'Comparte un pliegue con',
  pestaña: 'Se engancha con una pestaña a',
  ranura: 'Entra por una ranura en',
  cajón: 'Se desliza dentro de',
  hilo: 'Se une con un hilo a',
};

export const DE_PAPEL: ReadonlySet<TipoDeUnion> = new Set(['pliegue', 'pestaña', 'ranura', 'cajón', 'hilo']);

export interface Union {
  /** Una hermana o su madre. */
  readonly a: IdPieza;
  readonly con: TipoDeUnion;
  /** Lo que se dice al separarlas: qué las mantiene juntas y qué pasa por ahí. */
  readonly explicacion: string;
}
