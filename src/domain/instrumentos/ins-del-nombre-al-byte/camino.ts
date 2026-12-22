/**
 * El camino del nombre al primer byte, bloque a bloque.
 *
 * El núcleo solo sabe leer bloques enteros. En cada momento necesita uno, y cuál es lo ha aprendido del
 * anterior. Quien maneja el instrumento puede leer ese o cualquier otro.
 */
import { BLOQUES_DEL_DISCO, BYTES_DE_UN_BLOQUE, byteDelDisco } from '../comun-discos/disco.ts';
import type { NombreDeDisco } from '../comun-discos/disco.ts';
import {
  INODO_RAIZ,
  bloquesDelInodo,
  entradasDelBloque,
  inodoDelDisco,
  leerDescriptor,
  leerSuperbloque,
  sitioDelInodo,
} from '../comun-discos/ext2.ts';

export interface Configuracion {
  readonly disco: NombreDeDisco;
  readonly ruta: string;
}

/** Lo que el núcleo está buscando ahora, que decide qué bloque tiene que leer. */
export type Necesita =
  | { readonly que: 'superbloque' }
  | { readonly que: 'descriptor' }
  | { readonly que: 'inodo'; readonly inodo: number }
  | { readonly que: 'nombre'; readonly nombre: string; readonly orden: number }
  | { readonly que: 'datos' };

export interface Parada {
  readonly nombre: string;
  readonly inodo: number;
}

export type Desenlace =
  | {
      readonly clase: 'encontrado';
      readonly inodo: number;
      readonly bloque: number;
      readonly posicion: number;
      readonly byte: number;
    }
  | { readonly clase: 'no-existe'; readonly nombre: string; readonly en: string }
  | { readonly clase: 'no-es-directorio'; readonly nombre: string };

export interface Estado {
  readonly disco: NombreDeDisco;
  readonly ruta: string;
  /** Los nombres de la ruta que faltan por buscar. */
  readonly pendientes: readonly string[];
  /** Los inodos a los que ha llegado, en orden. El último es donde está. */
  readonly recorrido: readonly Parada[];
  /** `null` cuando ha terminado. */
  readonly necesita: Necesita | null;
  /** Los bloques que ya ha leído, en el orden en que llegaron. */
  readonly enMemoria: readonly number[];
  /** Veces que ha tenido que ir al disco desde que se pidió esta ruta. */
  readonly lecturas: number;
  readonly desenlace: Desenlace | null;
}

export type Accion =
  | { readonly tipo: 'leer'; readonly bloque: number }
  | { readonly tipo: 'pedir'; readonly ruta: string }
  | { readonly tipo: 'olvidar' };

interface Lectura {
  readonly bloque: number;
  /** Falso si ya estaba en la memoria. */
  readonly delDisco: boolean;
}

export type Suceso =
  | (Lectura & { readonly tipo: 'monta'; readonly bytesPorBloque: number; readonly bytesPorInodo: number })
  | (Lectura & { readonly tipo: 'situa-tabla'; readonly tabla: number })
  | (Lectura & {
      readonly tipo: 'abre-inodo';
      readonly inodo: number;
      readonly nombre: string;
      readonly clase: 'archivo' | 'directorio';
      readonly primero: number;
    })
  | (Lectura & { readonly tipo: 'sigue-enlace'; readonly inodo: number; readonly ruta: string })
  | (Lectura & { readonly tipo: 'no-se-puede-entrar'; readonly nombre: string })
  | (Lectura & { readonly tipo: 'encuentra'; readonly nombre: string; readonly inodo: number })
  | (Lectura & { readonly tipo: 'no-esta-aqui'; readonly nombre: string; readonly quedan: number })
  | (Lectura & { readonly tipo: 'llega'; readonly posicion: number; readonly byte: number })
  | { readonly tipo: 'sin-motivo'; readonly bloque: number; readonly esElFinal: boolean }
  | { readonly tipo: 'ya-en-memoria'; readonly bloque: number }
  | { readonly tipo: 'fuera-del-disco'; readonly bloque: number | null }
  | { readonly tipo: 'terminado' }
  | { readonly tipo: 'pide'; readonly ruta: string; readonly recuerda: number }
  | { readonly tipo: 'olvida'; readonly bloques: number };

export interface Transicion {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const nombresDe = (ruta: string): readonly string[] => ruta.split('/').filter((nombre) => nombre !== '');

const RAIZ: Parada = { nombre: '/', inodo: INODO_RAIZ };

function empezar(disco: NombreDeDisco, ruta: string, enMemoria: readonly number[]): Estado {
  const comun = { disco, ruta, pendientes: nombresDe(ruta), enMemoria, lecturas: 0, desenlace: null };
  if (!enMemoria.includes(0)) return { ...comun, recorrido: [], necesita: { que: 'superbloque' } };
  if (!enMemoria.includes(1)) return { ...comun, recorrido: [], necesita: { que: 'descriptor' } };
  return { ...comun, recorrido: [RAIZ], necesita: { que: 'inodo', inodo: INODO_RAIZ } };
}

export function iniciar({ disco, ruta }: Configuracion): Estado {
  return empezar(disco, ruta, []);
}

const dondeEsta = ({ recorrido }: Estado): Parada => recorrido.at(-1) ?? RAIZ;

/** El bloque que hace falta leer ahora, o `null` si ya no hace falta ninguno. */
export function bloqueNecesario(estado: Estado): number | null {
  const { disco, necesita } = estado;
  if (necesita === null) return null;
  switch (necesita.que) {
    case 'superbloque':
      return 0;
    case 'descriptor':
      return 1;
    case 'inodo':
      return Math.floor(sitioDelInodo(disco, necesita.inodo) / BYTES_DE_UN_BLOQUE);
    case 'nombre':
      return bloquesDelInodo(disco, dondeEsta(estado).inodo).datos[necesita.orden] ?? null;
    case 'datos':
      return bloquesDelInodo(disco, dondeEsta(estado).inodo).datos[0] ?? null;
  }
}

/** Lo que cambia y lo que se cuenta al mirar el inodo en el que está. */
function mirarInodo(estado: Estado, inodo: number, lectura: Lectura): Transicion {
  const { disco, pendientes, recorrido } = estado;
  const { nombre } = dondeEsta(estado);
  const { tipo, ruta } = inodoDelDisco(disco, inodo);
  if (ruta !== null) {
    // La ruta de un enlace simbólico se sigue desde el directorio en el que está el enlace.
    const directorio = recorrido.at(-2) ?? RAIZ;
    return {
      estado: {
        ...estado,
        pendientes: [...nombresDe(ruta), ...pendientes],
        recorrido: [...recorrido, directorio],
        necesita: { que: 'inodo', inodo: directorio.inodo },
      },
      sucesos: [{ tipo: 'sigue-enlace', inodo, ruta, ...lectura }],
    };
  }
  const [busca] = pendientes;
  const clase = tipo === 'directorio' ? 'directorio' : 'archivo';
  if (busca !== undefined && clase === 'archivo') {
    return {
      estado: { ...estado, necesita: null, desenlace: { clase: 'no-es-directorio', nombre } },
      sucesos: [{ tipo: 'no-se-puede-entrar', nombre, ...lectura }],
    };
  }
  const primero = bloquesDelInodo(disco, inodo).datos[0] ?? 0;
  return {
    estado: {
      ...estado,
      necesita: busca === undefined ? { que: 'datos' } : { que: 'nombre', nombre: busca, orden: 0 },
    },
    sucesos: [{ tipo: 'abre-inodo', inodo, nombre, clase, primero, ...lectura }],
  };
}

function buscarNombre(estado: Estado, nombre: string, orden: number, lectura: Lectura): Transicion {
  const { disco, pendientes, recorrido } = estado;
  const directorio = dondeEsta(estado);
  const entrada = entradasDelBloque(disco, lectura.bloque).find((e) => e.inodo !== 0 && e.nombre === nombre);
  if (entrada !== undefined) {
    const { inodo } = entrada;
    return {
      estado: {
        ...estado,
        pendientes: pendientes.slice(1),
        recorrido: [...recorrido, { nombre, inodo }],
        necesita: { que: 'inodo', inodo },
      },
      sucesos: [{ tipo: 'encuentra', nombre, inodo, ...lectura }],
    };
  }
  const quedan = bloquesDelInodo(disco, directorio.inodo).datos.length - orden - 1;
  return {
    estado:
      quedan > 0
        ? { ...estado, necesita: { que: 'nombre', nombre, orden: orden + 1 } }
        : { ...estado, necesita: null, desenlace: { clase: 'no-existe', nombre, en: directorio.nombre } },
    sucesos: [{ tipo: 'no-esta-aqui', nombre, quedan, ...lectura }],
  };
}

function averiguar(estado: Estado, necesita: Necesita, lectura: Lectura): Transicion {
  const { disco } = estado;
  switch (necesita.que) {
    case 'superbloque': {
      const { bytesPorBloque, bytesPorInodo } = leerSuperbloque(disco);
      return {
        estado: { ...estado, necesita: { que: 'descriptor' } },
        sucesos: [{ tipo: 'monta', bytesPorBloque, bytesPorInodo, ...lectura }],
      };
    }
    case 'descriptor':
      return {
        estado: { ...estado, recorrido: [RAIZ], necesita: { que: 'inodo', inodo: INODO_RAIZ } },
        sucesos: [{ tipo: 'situa-tabla', tabla: leerDescriptor(disco).tablaDeInodos, ...lectura }],
      };
    case 'inodo':
      return mirarInodo(estado, necesita.inodo, lectura);
    case 'nombre':
      return buscarNombre(estado, necesita.nombre, necesita.orden, lectura);
    case 'datos': {
      const { bloque } = lectura;
      const posicion = bloque * BYTES_DE_UN_BLOQUE;
      const byte = byteDelDisco(disco, posicion);
      const { inodo } = dondeEsta(estado);
      return {
        estado: {
          ...estado,
          necesita: null,
          desenlace: { clase: 'encontrado', inodo, bloque, posicion, byte },
        },
        sucesos: [{ tipo: 'llega', posicion, byte, ...lectura }],
      };
    }
  }
}

/** El bloque donde está la primera letra, que el núcleo no puede saber hasta el final del camino. */
function bloqueFinal(estado: Estado): number | null {
  let actual = estado;
  while (actual.necesita !== null) {
    const bloque = bloqueNecesario(actual);
    if (bloque === null) return null;
    actual = averiguar(actual, actual.necesita, { bloque, delDisco: false }).estado;
  }
  return actual.desenlace?.clase === 'encontrado' ? actual.desenlace.bloque : null;
}

function leer(estado: Estado, bloque: number): Transicion {
  const { necesita, enMemoria, lecturas } = estado;
  if (necesita === null) return { estado, sucesos: [{ tipo: 'terminado' }] };
  if (!Number.isInteger(bloque) || bloque < 0 || bloque >= BLOQUES_DEL_DISCO) {
    return {
      estado,
      sucesos: [{ tipo: 'fuera-del-disco', bloque: Number.isFinite(bloque) ? bloque : null }],
    };
  }
  const delDisco = !enMemoria.includes(bloque);
  const leido: Estado = delDisco
    ? { ...estado, enMemoria: [...enMemoria, bloque], lecturas: lecturas + 1 }
    : estado;
  if (bloque === bloqueNecesario(estado)) return averiguar(leido, necesita, { bloque, delDisco });
  if (!delDisco) return { estado, sucesos: [{ tipo: 'ya-en-memoria', bloque }] };
  return {
    estado: leido,
    sucesos: [{ tipo: 'sin-motivo', bloque, esElFinal: bloque === bloqueFinal(estado) }],
  };
}

export function reducir(estado: Estado, accion: Accion): Transicion {
  switch (accion.tipo) {
    case 'leer':
      return leer(estado, accion.bloque);
    case 'pedir':
      return {
        estado: empezar(estado.disco, accion.ruta, estado.enMemoria),
        sucesos: [{ tipo: 'pide', ruta: accion.ruta, recuerda: estado.enMemoria.length }],
      };
    case 'olvidar': {
      const bloques = estado.enMemoria.length;
      return {
        estado: bloques === 0 ? estado : { ...estado, enMemoria: [] },
        sucesos: [{ tipo: 'olvida', bloques }],
      };
    }
  }
}

/** Lo que haría el núcleo: leer justo el bloque que necesita. */
export function siguiente(estado: Estado): Accion | null {
  const bloque = bloqueNecesario(estado);
  return bloque === null ? null : { tipo: 'leer', bloque };
}
