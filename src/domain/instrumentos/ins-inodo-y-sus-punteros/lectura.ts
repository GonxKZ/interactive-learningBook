/**
 * Leer un byte de un archivo que ya está abierto: el inodo está en la memoria y falta llegar hasta los
 * datos siguiendo sus punteros. Cada parada es un bloque, que se trae del disco si no estaba.
 */
import { bloquesQueGasta, mayorArchivo, rutaDelTrozo } from './geometria.ts';
import type { Gasto, Nivel } from './geometria.ts';

export interface Configuracion {
  readonly bytesPorBloque: 1024 | 2048 | 4096;
  readonly tamano: number;
  /** El byte que se pide, o `null` si todavía no se ha pedido ninguno. */
  readonly posicion: number | null;
}

export interface Estado extends Configuracion {
  /** Paradas del camino que ya se han hecho. */
  readonly hechas: number;
  readonly enMemoria: readonly string[];
  /** Veces que se ha ido al disco para el byte pedido. */
  readonly lecturas: number;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'pedir'; readonly posicion: number }
  | { readonly tipo: 'cambiar-tamano'; readonly tamano: number }
  | { readonly tipo: 'olvidar' };

export interface Parada {
  readonly bloque: string;
  /** Qué puntero lleva hasta él, contando desde cero en el sitio de donde se viene. */
  readonly puntero: number;
  readonly desde: string;
}

export type Suceso =
  | (Parada & { readonly tipo: 'sigue-puntero'; readonly delDisco: boolean })
  | {
      readonly tipo: 'llega';
      readonly posicion: number;
      readonly trozo: number;
      readonly resto: number;
      readonly lecturas: number;
    }
  | { readonly tipo: 'pide'; readonly posicion: number; readonly trozo: number }
  | { readonly tipo: 'fin-del-archivo'; readonly posicion: number; readonly tamano: number }
  | { readonly tipo: 'nada-que-leer' }
  | {
      readonly tipo: 'cambia-tamano';
      readonly tamano: number;
      readonly antes: Gasto;
      readonly ahora: Gasto;
    }
  | { readonly tipo: 'no-cabe'; readonly tamano: number; readonly mayor: number }
  | { readonly tipo: 'no-vale'; readonly que: 'posicion' | 'tamano' }
  | { readonly tipo: 'olvida'; readonly bloques: number };

export interface Transicion {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const NOMBRES = ['directo', 'indirecto', 'doble', 'triple'] as const;

/** Los tres punteros especiales van en el inodo detrás de los doce directos. */
const punteroDelInodo = (nivel: Nivel): number => 11 + nivel;

export function iniciar(configuracion: Configuracion): Estado {
  return { ...configuracion, hechas: 0, enMemoria: [], lecturas: 0 };
}

/** Los bloques que separan el inodo del byte pedido, en orden. El último es el de los datos. */
export function paradas({ posicion, tamano, bytesPorBloque }: Configuracion): readonly Parada[] {
  if (posicion === null || posicion >= tamano) return [];
  const trozo = Math.floor(posicion / bytesPorBloque);
  const ruta = rutaDelTrozo(trozo, bytesPorBloque);
  if (ruta === null) return [];
  const { nivel, indices } = ruta;
  const datos = `trozo-${trozo}`;
  if (nivel === 0) return [{ bloque: datos, puntero: trozo, desde: 'inodo' }];
  const camino: Parada[] = [{ bloque: NOMBRES[nivel], puntero: punteroDelInodo(nivel), desde: 'inodo' }];
  let desde: string = NOMBRES[nivel];
  for (const [i, puntero] of indices.entries()) {
    const bloque = i === indices.length - 1 ? datos : `${desde}-${puntero}`;
    camino.push({ bloque, puntero, desde });
    desde = bloque;
  }
  return camino;
}

function avanzar(estado: Estado): Transicion {
  const { hechas, enMemoria, lecturas, posicion, bytesPorBloque } = estado;
  const camino = paradas(estado);
  const parada = camino[hechas];
  if (parada === undefined || posicion === null) return { estado, sucesos: [{ tipo: 'nada-que-leer' }] };
  const delDisco = !enMemoria.includes(parada.bloque);
  const despues: Estado = {
    ...estado,
    hechas: hechas + 1,
    enMemoria: delDisco ? [...enMemoria, parada.bloque] : enMemoria,
    lecturas: delDisco ? lecturas + 1 : lecturas,
  };
  const sigue: Suceso = { tipo: 'sigue-puntero', ...parada, delDisco };
  if (despues.hechas < camino.length) return { estado: despues, sucesos: [sigue] };
  const trozo = Math.floor(posicion / bytesPorBloque);
  return {
    estado: despues,
    sucesos: [
      sigue,
      { tipo: 'llega', posicion, trozo, resto: posicion % bytesPorBloque, lecturas: despues.lecturas },
    ],
  };
}

/** Una posición o un tamaño que puede existir. */
export const vale = (numero: number): boolean => Number.isSafeInteger(numero) && numero >= 0;

export function reducir(estado: Estado, accion: Accion): Transicion {
  const { tamano, bytesPorBloque, enMemoria } = estado;
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado);
    case 'pedir': {
      const { posicion } = accion;
      if (!vale(posicion)) return { estado, sucesos: [{ tipo: 'no-vale', que: 'posicion' }] };
      return {
        estado: { ...estado, posicion, hechas: 0, lecturas: 0 },
        sucesos: [
          posicion >= tamano
            ? { tipo: 'fin-del-archivo', posicion, tamano }
            : { tipo: 'pide', posicion, trozo: Math.floor(posicion / bytesPorBloque) },
        ],
      };
    }
    case 'cambiar-tamano': {
      const mayor = mayorArchivo(bytesPorBloque);
      if (!vale(accion.tamano)) return { estado, sucesos: [{ tipo: 'no-vale', que: 'tamano' }] };
      if (accion.tamano > mayor) {
        return { estado, sucesos: [{ tipo: 'no-cabe', tamano: accion.tamano, mayor }] };
      }
      return {
        estado: iniciar({ bytesPorBloque, tamano: accion.tamano, posicion: null }),
        sucesos: [
          {
            tipo: 'cambia-tamano',
            tamano: accion.tamano,
            antes: bloquesQueGasta(tamano, bytesPorBloque),
            ahora: bloquesQueGasta(accion.tamano, bytesPorBloque),
          },
        ],
      };
    }
    case 'olvidar':
      return {
        estado: enMemoria.length === 0 ? estado : { ...estado, enMemoria: [] },
        sucesos: [{ tipo: 'olvida', bloques: enMemoria.length }],
      };
  }
}

export function siguiente(estado: Estado): Accion | null {
  return estado.hechas < paradas(estado).length ? { tipo: 'avanzar' } : null;
}
