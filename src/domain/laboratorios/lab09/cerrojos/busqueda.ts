/**
 * Todos los estados a los que puede llegar un algoritmo, y a cuántos pasos está cada uno de lo que se busca:
 * que haya dos dentro a la vez, o que todos se queden esperando para siempre.
 *
 * Si la tabla está entera y ningún estado llega, no es que no se haya encontrado: no existe.
 */
import {
  avanzar,
  estaAtascada,
  estaEnMarcha,
  hayDosDentro,
  iniciarMaquina,
  losQuePueden,
  vaciar,
} from './maquina.ts';
import type { Algoritmo } from './programa.ts';
import type { Accion, Maquina, Memoria, Meta } from './tipos.ts';

/** Estados que se miran como mucho. */
export const MAXIMO_DE_ESTADOS = 60_000;

export type Paso = Exclude<Accion, { tipo: 'buscar' }>;

export interface Tabla {
  /** Cuántos estados distintos hay. */
  readonly estados: number;
  /** Los pasos que faltan desde un estado; `null` si desde ahí no se puede llegar. */
  readonly faltan: (maquina: Maquina, meta: Meta) => number | null;
}

/** Un texto que comparten dos máquinas del mismo algoritmo si y solo si están igual. */
export function claveDeMaquina({ hilos, memoria, cerrojos, dormidos }: Maquina): string {
  const suyos = hilos.map(({ linea, registros, bufer }) =>
    [
      linea,
      ...Object.entries(registros).flat(),
      ...bufer.map(({ lugar, valor }) => `>${lugar}=${valor}`),
    ].join(' '),
  );
  return [
    ...suyos,
    Object.values(memoria).join(' '),
    Object.values(cerrojos).join(' '),
    dormidos.map(({ hilo }) => hilo).join(' '),
  ].join('|');
}

export function pasosPosibles(algoritmo: Algoritmo, maquina: Maquina): readonly Paso[] {
  const { avanzan, vacian } = losQuePueden(algoritmo, maquina);
  return [
    ...avanzan.map((hilo) => ({ tipo: 'avanzar', hilo }) as const),
    ...vacian.map((hilo) => ({ tipo: 'vaciar', hilo }) as const),
  ];
}

export function dar(
  algoritmo: Algoritmo,
  memoria: Memoria,
  maquina: Maquina,
  { tipo, hilo }: Paso,
): Maquina | null {
  if (tipo === 'vaciar') return vaciar(algoritmo, maquina, hilo)?.maquina ?? null;
  const avance = avanzar(algoritmo, memoria, maquina, hilo);
  return estaEnMarcha(avance) ? avance.maquina : null;
}

interface Nodo {
  readonly maquina: Maquina;
  /** Desde qué nodos se llega a este en un paso. */
  readonly desde: number[];
}

/** Distancia de cada nodo al más cercano de los señalados, yendo hacia atrás desde ellos. */
function distancias(nodos: readonly Nodo[], senalado: (nodo: Nodo) => boolean): readonly (number | null)[] {
  const pasos: (number | null)[] = nodos.map((nodo) => (senalado(nodo) ? 0 : null));
  let capa = pasos.flatMap((paso, indice) => (paso === 0 ? [indice] : []));
  for (let distancia = 1; capa.length > 0; distancia += 1) {
    const siguiente: number[] = [];
    for (const indice of capa) {
      for (const anterior of nodos[indice]?.desde ?? []) {
        if (pasos[anterior] !== null) continue;
        pasos[anterior] = distancia;
        siguiente.push(anterior);
      }
    }
    capa = siguiente;
  }
  return pasos;
}

function recorrer(algoritmo: Algoritmo, memoria: Memoria): Tabla | null {
  const inicial = iniciarMaquina(algoritmo);
  const indices = new Map([[claveDeMaquina(inicial), 0]]);
  const nodos: Nodo[] = [{ maquina: inicial, desde: [] }];
  for (let actual = 0; actual < nodos.length; actual += 1) {
    const maquina = nodos[actual]?.maquina ?? inicial;
    for (const paso of pasosPosibles(algoritmo, maquina)) {
      const destino = dar(algoritmo, memoria, maquina, paso);
      if (destino === null) continue;
      const clave = claveDeMaquina(destino);
      const indice = indices.get(clave);
      if (indice !== undefined) {
        nodos[indice]?.desde.push(actual);
        continue;
      }
      if (nodos.length === MAXIMO_DE_ESTADOS) return null;
      indices.set(clave, nodos.length);
      nodos.push({ maquina: destino, desde: [actual] });
    }
  }
  const metas: Readonly<Record<Meta, readonly (number | null)[]>> = {
    'dos-dentro': distancias(nodos, ({ maquina }) => hayDosDentro(algoritmo, maquina)),
    atasco: distancias(nodos, ({ maquina }) => estaAtascada(algoritmo, maquina)),
  };
  return {
    estados: nodos.length,
    faltan: (maquina, meta) => metas[meta][indices.get(claveDeMaquina(maquina)) ?? -1] ?? null,
  };
}

const TABLAS_A_MANO = 32;
const tablas = new Map<string, Tabla | null>();

/** La tabla de un algoritmo; `null` si tiene demasiados estados. La segunda vez no se calcula. */
export function buscar(algoritmo: Algoritmo, memoria: Memoria): Tabla | null {
  const clave = `${memoria} ${JSON.stringify([algoritmo.hilos, algoritmo.inicio, algoritmo.varios])}`;
  const sabida = tablas.get(clave);
  if (sabida !== undefined) return sabida;
  const tabla = recorrer(algoritmo, memoria);
  if (tablas.size >= TABLAS_A_MANO) tablas.clear();
  tablas.set(clave, tabla);
  return tabla;
}

/** El primer paso del camino más corto a una meta; `null` si no se puede llegar o ya se está allí. */
export function pasoHacia(algoritmo: Algoritmo, memoria: Memoria, maquina: Maquina, meta: Meta): Paso | null {
  const tabla = buscar(algoritmo, memoria);
  const quedan = tabla?.faltan(maquina, meta) ?? 0;
  if (tabla === null || quedan === 0) return null;
  return (
    pasosPosibles(algoritmo, maquina).find((paso) => {
      const destino = dar(algoritmo, memoria, maquina, paso);
      return destino !== null && tabla.faltan(destino, meta) === quedan - 1;
    }) ?? null
  );
}
