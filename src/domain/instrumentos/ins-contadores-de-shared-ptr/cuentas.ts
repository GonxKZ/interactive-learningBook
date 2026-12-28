/** Las dos cuentas de cada bloque, la memoria que sigue pedida y lo que pasa solo cuando una cuenta llega a cero. */
import type { Accion, Configuracion, Cuentas, Estado, IdNodo, Nodo, Puntero } from './estado.ts';

/** Lo que ocupa cada objeto, y su bloque según se haya pedido con él o aparte. */
const OBJETO: Readonly<Record<IdNodo, number>> = { textura: 1000, a: 24, b: 24 };
const BLOQUE: Readonly<Record<Configuracion['pedida'], number>> = { junta: 16, aparte: 24 };

export const bytesDelObjeto = (id: IdNodo): number => OBJETO[id];
export const bytesDelBloque = ({ pedida }: Pick<Configuracion, 'pedida'>): number => BLOQUE[pedida];

export const nodoDe = ({ nodos }: Estado, cual: IdNodo): Nodo | undefined =>
  nodos.find(({ id }) => id === cual);
export const punteroDe = ({ punteros }: Estado, cual: string): Puntero | undefined =>
  punteros.find(({ id }) => id === cual);

export function cuentasDe(estado: Estado, id: IdNodo): Cuentas {
  const suyos = estado.punteros.filter(({ lleva }) => lleva === id);
  const duenos = suyos.filter(({ clase }) => clase === 'dueno').length;
  const observadores = suyos.length - duenos;
  // Lo que cuentan entre todos los dueños no se resta hasta que el objeto ha acabado de morir.
  const porLosDuenos = nodoDe(estado, id)?.vive === true || estado.muriendo.includes(id) ? 1 : 0;
  return { duenos, observadores, memoria: observadores + porLosDuenos };
}

/** Lo que sigue pedido de un nodo, en bytes. */
export const pedidoDe = (estado: Estado, { id, objeto, bloque }: Nodo): number =>
  (objeto ? bytesDelObjeto(id) : 0) + (bloque ? bytesDelBloque(estado) : 0);

export const pedido = (estado: Estado): number =>
  estado.nodos.reduce((suma, nodo) => suma + pedidoDe(estado, nodo), 0);

/** Lo que ha puesto en marcha el último puntero que se ha soltado: alguien se queda sin dueños, o sin nadie que lo mire. */
function alSoltar(estado: Estado): Accion | null {
  const sinDuenos = estado.nodos.find(({ id, vive }) => vive && cuentasDe(estado, id).duenos === 0);
  if (sinDuenos !== undefined) return { tipo: 'destruir', cual: sinDuenos.id };
  const sinNadie = estado.nodos.find(
    ({ id, vive, bloque }) => !vive && bloque && cuentasDe(estado, id).memoria === 0,
  );
  return sinNadie === undefined ? null : { tipo: 'devolver', cual: sinNadie.id };
}

/**
 * Lo que tiene que pasar ahora sin que nadie lo pida. Va antes lo que se ha puesto en marcha dentro de un destructor, y
 * después acaba él, que resta la cuenta de los dueños y devuelve su memoria.
 */
export function pendiente(estado: Estado): Accion | null {
  const dentro = alSoltar(estado);
  if (dentro !== null) return dentro;
  const ultimo = estado.muriendo.at(-1);
  return ultimo === undefined ? null : { tipo: 'devolver', cual: ultimo };
}

/** Al que ha acabado de morir y lo mira alguien solo se le resta la cuenta de los dueños. Su bloque se queda. */
export function acabados(estado: Estado): Estado {
  const ultimo = estado.muriendo.at(-1);
  if (ultimo === undefined || alSoltar(estado) !== null || cuentasDe(estado, ultimo).observadores === 0) {
    return estado;
  }
  return acabados({ ...estado, muriendo: estado.muriendo.slice(0, -1) });
}

/** Los nodos a los que se llega desde alguna variable, siguiendo dueños y observadores. */
export function alcanzables(estado: Estado): ReadonlySet<IdNodo> {
  const vistos = new Set<IdNodo>();
  const seguir = (en: IdNodo | null): void => {
    for (const { en: donde, lleva } of estado.punteros) {
      if (donde !== en || lleva === null || vistos.has(lleva)) continue;
      vistos.add(lleva);
      seguir(lleva);
    }
  };
  seguir(null);
  return vistos;
}

/** Memoria pedida a la que ya no lleva nadie, y que por eso no se va a devolver nunca. */
export function perdida(estado: Estado): number {
  if (pendiente(estado) !== null) return 0;
  const seLlega = alcanzables(estado);
  return estado.nodos.reduce((suma, nodo) => suma + (seLlega.has(nodo.id) ? 0 : pedidoDe(estado, nodo)), 0);
}
