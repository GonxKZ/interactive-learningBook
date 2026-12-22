/**
 * Lo que la teoría promete del reparto. Se comprueba con otro algoritmo que el del motor: en vez de buscar
 * en el círculo ordenado, mide la distancia de cada foto a todos los puntos.
 */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import { dentro, estaPerdida, posicionDeFoto } from './estado.ts';
import type { EstadoDeAnillo } from './estado.ts';
import { VUELTA, circuloDe } from './reparto.ts';
import type { Circulo, IdServidor } from './reparto.ts';

/** Los servidores más cercanos a una posición, midiendo hacia delante, sin repetir si así se pide. */
function losMasCercanos(circulo: Circulo, estado: EstadoDeAnillo, posicion: number): readonly IdServidor[] {
  const elegidos: { readonly distancia: number; readonly servidor: IdServidor }[] = [];
  for (const { posicion: suya, servidor } of circulo) {
    const distancia = suya >= posicion ? suya - posicion : suya - posicion + VUELTA;
    const repetido = estado.saltarRepetidos ? elegidos.findIndex((uno) => uno.servidor === servidor) : -1;
    if (repetido !== -1) {
      if ((elegidos[repetido]?.distancia ?? 0) <= distancia) continue;
      elegidos.splice(repetido, 1);
    }
    const orden = elegidos.findIndex((uno) => uno.distancia > distancia);
    elegidos.splice(orden === -1 ? elegidos.length : orden, 0, { distancia, servidor });
    if (elegidos.length > estado.copias) elegidos.pop();
  }
  return elegidos.map(({ servidor }) => servidor);
}

function losDelResto(estado: EstadoDeAnillo, posicion: number): readonly IdServidor[] {
  const vivos = dentro(estado).map(({ id }) => id);
  return vivos.filter((_, orden) => {
    const turno = (orden - (posicion % vivos.length) + vivos.length) % vivos.length;
    return turno < estado.copias;
  });
}

/** Sin una mudanza a medias, cada foto está justo en los servidores que le tocan. */
export function cadaFotoEnSuSitio(estado: EstadoDeAnillo): boolean {
  if (estado.mudanza !== null) return true;
  const circulo = circuloDe(dentro(estado));
  return estado.guarda.every((huecos, foto) => {
    if (estaPerdida(huecos)) return true;
    const posicion = posicionDeFoto(foto);
    const deberian =
      estado.reparto === 'circulo'
        ? losMasCercanos(circulo, estado, posicion)
        : losDelResto(estado, posicion);
    const estan = huecos.filter((id) => id !== null);
    return estan.toSorted().join() === deberian.toSorted().join();
  });
}

export const nadaSeMueveSinMotivo = ({ copiadasSinMotivo }: EstadoDeAnillo): boolean =>
  copiadasSinMotivo === 0;

export const copiasEnMaquinasDistintas = ({ guarda }: EstadoDeAnillo): boolean =>
  guarda.every((huecos) => {
    const estan = huecos.filter((id) => id !== null);
    return new Set(estan).size === estan.length;
  });

export const nadaSePierdeAntesDeTiempo = ({ perdidasAntesDeTiempo }: EstadoDeAnillo): boolean =>
  perdidasAntesDeTiempo === 0;

export const invariantesDeAnillo: readonly Invariante<EstadoDeAnillo>[] = [
  {
    nombre: 'cuando no hay mudanzas a medias, cada foto está en el servidor que le toca',
    seCumple: cadaFotoEnSuSitio,
  },
  {
    nombre: 'solo se mueven las fotos que van al servidor que llega o las que tenía el que falta',
    seCumple: nadaSeMueveSinMotivo,
    exigible: ({ reparto }) => reparto === 'circulo',
  },
  {
    nombre: 'dos copias de la misma foto nunca están en la misma máquina',
    seCumple: copiasEnMaquinasDistintas,
    exigible: ({ saltarRepetidos }) => saltarRepetidos,
  },
  {
    nombre: 'no se pierde ninguna foto si caen a la vez menos máquinas que copias había de ella',
    seCumple: nadaSePierdeAntesDeTiempo,
    exigible: ({ saltarRepetidos }) => saltarRepetidos,
  },
];
