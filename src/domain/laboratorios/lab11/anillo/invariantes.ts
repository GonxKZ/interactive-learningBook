/**
 * Lo que la teoría promete del reparto. Se comprueba con otro algoritmo que el del motor: en vez de buscar
 * en el círculo ordenado, mide la distancia de cada foto a todos los puntos.
 */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import { dentro, estaPerdida, perdidas, posicionDeFoto } from './estado.ts';
import type { EstadoDeAnillo } from './estado.ts';
import { VUELTA, circuloDe } from './reparto.ts';
import type { IdServidor } from './reparto.ts';

/** Los servidores más cercanos a una posición, midiendo hacia delante, sin repetir si así se pide. */
function losMasCercanos(estado: EstadoDeAnillo, posicion: number): readonly IdServidor[] {
  const puntos = circuloDe(dentro(estado)).map(({ posicion: suya, servidor }) => ({
    distancia: (suya - posicion + VUELTA) % VUELTA,
    servidor,
  }));
  if (!estado.saltarRepetidos) {
    return puntos
      .toSorted((uno, otro) => uno.distancia - otro.distancia)
      .slice(0, estado.copias)
      .map(({ servidor }) => servidor);
  }
  const minimas = new Map<IdServidor, number>();
  for (const { distancia, servidor } of puntos) {
    minimas.set(servidor, Math.min(distancia, minimas.get(servidor) ?? VUELTA));
  }
  return [...minimas]
    .sort(([, una], [, otra]) => una - otra)
    .slice(0, estado.copias)
    .map(([servidor]) => servidor);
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
  return estado.guarda.every((huecos, foto) => {
    if (estaPerdida(huecos)) return true;
    const posicion = posicionDeFoto(foto);
    const deberian =
      estado.reparto === 'circulo' ? losMasCercanos(estado, posicion) : losDelResto(estado, posicion);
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

export const nadaSePierde = (estado: EstadoDeAnillo): boolean =>
  estado.caidasALaVez >= estado.copias || perdidas(estado) === 0;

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
    nombre: 'no se pierde ninguna foto si caen a la vez menos máquinas que copias hay',
    seCumple: nadaSePierde,
    exigible: ({ saltarRepetidos }) => saltarRepetidos,
  },
];
