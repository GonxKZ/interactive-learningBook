/** Qué se mueve en cada paso, de dónde sale de verdad y adónde llega. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { FLASH, simboloDe, variables } from '#dominio/instrumentos/ins-guion-de-enlazado/arranque.ts';
import type { Particula } from '#dominio/instrumentos/ins-guion-de-enlazado/arranque.ts';
import {
  colocadas,
  deLaFlash,
  deLaSram,
  enOtroSitio,
  memoriaDe,
  seccionEn,
  sitioDe,
} from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import type { ConId } from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import type { SeccionColocada } from '#dominio/instrumentos/ins-guion-de-enlazado/enlace.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { enHexadecimal } from '#dominio/instrumentos/ins-guion-de-enlazado/rotulos.ts';
import { trozosDe } from '#dominio/instrumentos/ins-guion-de-enlazado/trozos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Lo más pequeño que hay dibujado en una dirección. */
export function piezaEn(estado: Estado, direccion: number): IdPieza | null {
  const trozo = trozosDe(estado).find(
    ({ donde, entrada }) =>
      donde.en === 'memoria' && direccion >= donde.direccion && direccion < donde.direccion + entrada.tamano,
  );
  return trozo?.id ?? seccionEn(estado, direccion)?.id ?? memoriaDe(direccion);
}

/** «3 ←»: la casilla y hacia dónde va. Un sentido que no es 1 ni −1 no es de una partícula, y se dice cuánto vale. */
export const escribirParticula = ({ x, v }: Particula): string => {
  if (x === null || v === null) return 'ruido';
  if (v === 1) return `${x} →`;
  return v === -1 ? `${x} ←` : `${x} ${v < 0 ? '−' : '+'}${Math.abs(v)}`;
};

/** Uno detrás de otro, montados a medias: se ve que van en orden sin que el paso se haga eterno. */
const tramo = (cual: number, cuantos: number): readonly [number, number] => {
  const largo = 0.9 / (1 + (cuantos - 1) / 2);
  return [(cual * largo) / 2, (cual * largo) / 2 + largo];
};
const seguidos = (viajes: readonly Omit<Viaje, 'tramo'>[]): readonly Viaje[] =>
  viajes.map((viaje, i) => ({ ...viaje, tramo: tramo(i, viajes.length) }));

/** Los sitios de una sección. `.data` tiene dos: donde viaja y donde se usa. */
const sitiosDe = (estado: Estado, { nombre, vma }: SeccionColocada): readonly ConId[] =>
  [...deLaFlash(estado), ...deLaSram(estado), ...enOtroSitio(estado)].filter(
    ({ seccion }) => seccion.nombre === nombre && seccion.vma === vma,
  );

/** Del guion sale la dirección de cada sección. Si tiene dos, salen dos. */
const alColocar = (estado: Estado, seccion: SeccionColocada): readonly Viaje[] =>
  sitiosDe(estado, seccion).map((una) => ({
    desde: 'guion',
    hacia: una.id,
    que: enHexadecimal(sitioDe(una)),
    tramo: [0, 0.6],
  }));

/** Dónde se nota el último paso. Si las memorias no caben enteras, es lo que tiene que quedar a la vista. */
export function dondeMirar(estado: Estado): readonly IdPieza[] {
  const { fase, escrito } = estado;
  switch (fase.tipo) {
    case 'colocando': {
      const ultima = colocadas(estado).at(-1);
      return ultima === undefined ? [] : sitiosDe(estado, ultima).map(({ id }) => id);
    }
    case 'grabado':
    case 'leida':
      return [seccionEn(estado, FLASH.desde)?.id ?? 'flash'];
    case 'copiada': {
      const sale = escrito.copia === null ? null : seccionEn(estado, escrito.copia.origen);
      return sale === null ? ['caja'] : [sale.id, 'caja'];
    }
    case 'borrada':
      return ['pasos', 'huella'];
    case 'en-marcha':
      return ['caja', 'pasos', 'huella'];
    case 'escrito':
    case 'enlazado':
    case 'no-enlaza':
    case 'perdido':
      return [];
  }
}

const PARTICULAS = [0, 1, 2, 3];
const MIDE_UNA = 8;

function alCopiar(estado: Estado, { desde, hasta, origen }: NonNullable<Estado['escrito']['copia']>) {
  const { enlace } = estado;
  if (enlace === null) return [];
  const empieza = simboloDe(enlace, 'caja') ?? 0;
  const { caja } = variables(enlace, estado.escrito);
  return seguidos(
    PARTICULAS.flatMap((i) => {
      const direccion = empieza + MIDE_UNA * i;
      const una = caja[i];
      if (una === undefined || direccion < desde || direccion >= hasta) return [];
      const sale = piezaEn(estado, origen + direccion - desde);
      return sale === null ? [] : [{ desde: sale, hacia: `caja/${i}`, que: escribirParticula(una) }];
    }),
  );
}

export function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap(({ hecho }): readonly Viaje[] => {
    const { enlace } = estado;
    switch (hecho.tipo) {
      case 'coloca':
        return alColocar(estado, hecho.seccion);
      case 'lee-la-tabla':
        return seguidos(
          [hecho.pila, hecho.entra].map((palabra) => ({
            desde: seccionEn(estado, FLASH.desde)?.id ?? 'flash',
            hacia: 'procesador',
            que: enHexadecimal(palabra),
          })),
        );
      case 'copia':
        return alCopiar(estado, hecho.tramo);
      case 'borra':
        return seguidos(
          ['pasos', 'huella']
            .filter((nombre) => {
              const direccion = enlace === null ? null : simboloDe(enlace, nombre);
              return direccion !== null && direccion >= hecho.tramo.desde && direccion < hecho.tramo.hasta;
            })
            .map((nombre) => ({ desde: 'procesador', hacia: nombre, que: '0' })),
        );
      case 'corre': {
        const { caja, pasos, huella } = hecho.final;
        return seguidos([
          ...caja.map((una, i) => ({
            desde: 'procesador',
            hacia: `caja/${i}`,
            que: escribirParticula(una),
          })),
          { desde: 'procesador', hacia: 'pasos', que: pasos === null ? 'ruido' : `${pasos}` },
          {
            desde: 'procesador',
            hacia: 'huella',
            que: huella === null ? 'no se sabe' : `0x${huella.toString(16)}`,
          },
        ]);
      }
      // Aquí no se mueve nada, o lo que se mueve son los trozos y lo mueve el banco.
      case 'enlaza':
      case 'se-queja':
      case 'graba':
      case 'falla':
      case 'guion-nuevo':
      case 'programa-nuevo':
      case 'no-queda-nada':
        return [];
    }
  });
}
