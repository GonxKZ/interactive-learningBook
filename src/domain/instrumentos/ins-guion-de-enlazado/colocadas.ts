/** Las secciones que ya ha colocado el enlazador, con el identificador que tienen en cada memoria. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { enFlash, enSram, FLASH, seGraba, SRAM } from './arranque.ts';
import type { SeccionColocada } from './enlace.ts';
import type { Estado } from './estado.ts';
import { idsDe } from './rotulos.ts';

export interface ConId {
  readonly id: IdPieza;
  readonly seccion: SeccionColocada;
}

/** Las vacías no llegan al ejecutable. */
export function colocadas({ enlace, fase }: Estado): readonly SeccionColocada[] {
  const todas = (enlace?.secciones ?? []).filter(({ tamano }) => tamano > 0);
  return fase.tipo === 'colocando' ? todas.slice(0, fase.hechas) : todas;
}

const con = (prefijo: string, secciones: readonly SeccionColocada[]): readonly ConId[] => {
  const ids = idsDe(
    prefijo,
    secciones.map(({ nombre }) => nombre),
  );
  return secciones.flatMap((seccion, i) => {
    const id = ids[i];
    return id === undefined ? [] : [{ id, seccion }];
  });
};

export const deLaFlash = (estado: Estado): readonly ConId[] =>
  con('flash', colocadas(estado).filter(seGraba));

export const deLaSram = (estado: Estado): readonly ConId[] =>
  con(
    'sram',
    colocadas(estado).filter(({ vma }) => enSram(vma)),
  );

export const enOtroSitio = (estado: Estado): readonly ConId[] =>
  con(
    'fuera',
    colocadas(estado).filter((una) => !seGraba(una) && !enSram(una.vma)),
  );

/** Dónde empieza una de esas secciones en la memoria en la que se dibuja. */
export const sitioDe = ({ id, seccion }: ConId): number =>
  id.startsWith('flash/') || (id.startsWith('fuera/') && enFlash(seccion.vma)) ? seccion.lma : seccion.vma;

const contiene =
  (direccion: number) =>
  (una: ConId): boolean =>
    direccion >= sitioDe(una) && direccion < sitioDe(una) + una.seccion.tamano;

/** La sección en la que cae una dirección. */
export const seccionEn = (estado: Estado, direccion: number): ConId | null =>
  [...deLaFlash(estado), ...deLaSram(estado), ...enOtroSitio(estado)].find(contiene(direccion)) ?? null;

const esDe = ({ desde, cuantos }: typeof FLASH | typeof SRAM, direccion: number): boolean =>
  direccion >= desde && direccion <= desde + cuantos;

/** La memoria a la que pertenece una dirección. La de detrás del último byte también es suya: es su tope. */
export const memoriaDe = (direccion: number): 'flash' | 'sram' | null =>
  esDe(FLASH, direccion) ? 'flash' : esDe(SRAM, direccion) ? 'sram' : null;
