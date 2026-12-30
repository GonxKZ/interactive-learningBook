/**
 * Cuatro tablas hash que guardan claves enteras de 64 bits: con listas enlazadas, con sondeo lineal, con
 * Robin Hood y con bytes de control, como las de Abseil.
 *
 * Todo lo que guardan está en la memoria, en las direcciones que da el asignador. Lo que un programa
 * llevaría en registros (dónde empiezan los arrays, cuántas claves hay) va aparte, en la cabecera.
 */
import {
  MONTON_NUEVO,
  direccionEnElMonton,
  liberar,
  normalizarPrincipio,
  pedir,
  posicionEnElMonton,
} from '../comun/asignador.ts';
import type { Monton } from '../comun/asignador.ts';
import { mezclar } from '../comun/celdas.ts';
import { escribirMemoria, leerMemoria } from '../comun/grabadora.ts';
import type { ConMemoria, Grabadora } from '../comun/grabadora.ts';
import { enteroEntre, potenciaDeDos } from '../comun/numeros.ts';

export type Estrategia = 'listas' | 'lineal' | 'robin-hood' | 'control';
/**
 * Qué se hace al quitar una clave de una tabla sin listas: dejar una marca, correr las de detrás o vaciar
 * la casilla sin más, que está mal y pierde claves.
 */
export type Borrado = 'lapidas' | 'desplazar' | 'a-lo-bruto';

export interface Forma {
  readonly estrategia: Estrategia;
  /** Casillas, o cubos si hay listas, con las que empieza. Potencia de dos. */
  readonly capacidad: number;
  /** Tanto por ciento de casillas que se llenan antes de crecer. */
  readonly carga: number;
  /** La semilla de la función hash. Si no se conoce, no se puede saber adónde irá una clave. */
  readonly semilla: number;
  readonly borrado: Borrado;
  /** Si los dieciséis bytes de control se miran con una instrucción o uno a uno. */
  readonly deUnVistazo: boolean;
  /** Bits de la huella que se guardan en el byte de control. */
  readonly bitsDeEtiqueta: number;
  /** Si el montón ya lo ha usado antes otra parte del programa. */
  readonly montonUsado: boolean;
  /** A cuántos bytes del principio de una línea empieza el montón: véase `normalizarPrincipio`. */
  readonly principio: number;
}

export interface Tabla {
  readonly capacidad: number;
  /** Dirección de los bytes de control, o `null` si la tabla no los tiene. */
  readonly control: number | null;
  /** Dirección de la primera casilla, o del primer cubo si hay listas. */
  readonly casillas: number;
}

export interface Cabecera {
  readonly tabla: Tabla;
  /** La tabla de la que se están mudando las claves, mientras crece. */
  readonly vieja: Tabla | null;
  /** Claves que hay dentro. */
  readonly n: number;
  /** Casillas vacías que se pueden ocupar antes de crecer. */
  readonly libres: number;
  readonly monton: Monton;
}

export interface EstadoDeTabla extends ConMemoria<Cabecera> {
  readonly forma: Forma;
}

export type Operacion =
  | { readonly tipo: 'poner'; readonly clave: number }
  | { readonly tipo: 'buscar'; readonly clave: number }
  | { readonly tipo: 'quitar'; readonly clave: number };

export const GRUPO = 16;
/** Lo que ocupa una casilla o un cubo: una clave de 64 bits o un puntero. */
export const CASILLA = 8;
/** Un nodo de lista: el puntero al siguiente y la clave. */
export const NODO = 16;
export const CLAVE_DE_NODO = 8;
export const NINGUNO = 0;

export const CLAVE_MAXIMA = 2 ** 31;
/** Lo que se escribe en una casilla sin clave. Ninguna clave llega tan alto. */
export const VACIA = 0xff_ff_ff_ff;
export const LAPIDA = 0xff_ff_ff_fe;
/** Los bytes de control de Abseil: el bit alto dice que ahí no hay clave. */
export const CONTROL_VACIA = 0x80;
export const CONTROL_LAPIDA = 0xfe;

export const CAPACIDAD_MAXIMA = 256;
const CARGA_DEL_CONTROL = 87.5;

export function normalizar(forma: Forma): Forma {
  const { estrategia, borrado } = forma;
  const conControl = estrategia === 'control';
  const borrados: Readonly<Record<Estrategia, readonly Borrado[]>> = {
    listas: ['desplazar'],
    lineal: ['lapidas', 'desplazar', 'a-lo-bruto'],
    'robin-hood': ['desplazar'],
    control: ['lapidas', 'a-lo-bruto'],
  };
  const suyos = borrados[estrategia];
  return {
    ...forma,
    capacidad: potenciaDeDos(forma.capacidad, conControl ? GRUPO : 4, CAPACIDAD_MAXIMA),
    // Abseil llena siete de cada ocho. Una tabla con listas puede pasar del cien por cien.
    carga: conControl ? CARGA_DEL_CONTROL : enteroEntre(forma.carga, 25, estrategia === 'listas' ? 400 : 95),
    semilla: enteroEntre(forma.semilla, 0, CLAVE_MAXIMA),
    borrado: suyos.includes(borrado) ? borrado : (suyos[0] ?? 'desplazar'),
    bitsDeEtiqueta: enteroEntre(forma.bitsDeEtiqueta, 0, 7),
    principio: normalizarPrincipio(forma.principio),
  };
}

/** Las claves que caben antes de crecer. Una tabla sin listas deja siempre una casilla vacía. */
export function maximoDe({ carga, estrategia }: Forma, capacidad: number): number {
  const caben = Math.floor((capacidad * carga) / 100);
  return Math.max(1, estrategia === 'listas' ? caben : Math.min(caben, capacidad - 1));
}

/** Si una clave que no se encuentra es que no está. Vaciando la casilla sin más, puede estar detrás. */
export const seEncuentraLoQueHay = ({ borrado }: Forma): boolean => borrado !== 'a-lo-bruto';

/** Si basta con rehacer la tabla del mismo tamaño porque lo que la llena son lápidas. */
export const bastaConRehacerla = (forma: Forma, { capacidad }: Tabla, n: number): boolean =>
  2 * (n + 1) <= maximoDe(forma, capacidad);

/** La función hash de la mesa, de 32 bits. */
export const huellaDe = ({ semilla }: Forma, clave: number): number => mezclar(clave ^ semilla);

/** Los bits bajos de la huella, que van en el byte de control. */
export const etiquetaDe = (forma: Forma, clave: number): number =>
  huellaDe(forma, clave) & (2 ** forma.bitsDeEtiqueta - 1);

/** La casilla, el cubo o el grupo donde le toca estar a una clave. */
export const sitioDe = (forma: Forma, { capacidad }: Tabla, clave: number): number => {
  const huella = huellaDe(forma, clave);
  return forma.estrategia === 'control' ? (huella >>> 7) & (capacidad / GRUPO - 1) : huella & (capacidad - 1);
};

export const direccionDeCasilla = ({ casillas }: Tabla, casilla: number): number =>
  casillas + casilla * CASILLA;

/** Cuántas casillas hay desde donde le toca a una clave hasta donde está, dando la vuelta si hace falta. */
export const distancia = (forma: Forma, tabla: Tabla, clave: number, casilla: number): number =>
  (casilla - sitioDe(forma, tabla, clave) + tabla.capacidad) % tabla.capacidad;

type GrabadoraDeTabla = Grabadora<unknown, Cabecera>;

/** `malloc`: apunta el sitio en el montón y devuelve la dirección. */
export function reservar(
  g: Pick<GrabadoraDeTabla, 'cabecera' | 'ponerCabecera'>,
  { principio }: Forma,
  bytes: number,
): number {
  const { monton, posicion } = pedir(g.cabecera().monton, bytes);
  g.ponerCabecera({ monton });
  return direccionEnElMonton(principio, posicion);
}

export function devolver(
  g: Pick<GrabadoraDeTabla, 'cabecera' | 'ponerCabecera'>,
  { principio }: Forma,
  direccion: number,
): void {
  g.ponerCabecera({ monton: liberar(g.cabecera().monton, posicionEnElMonton(principio, direccion)) });
}

/** Lo que hay que pedir para una tabla de `capacidad` casillas, con sus bytes de control delante. */
export const bytesDeTabla = ({ estrategia }: Forma, capacidad: number): number =>
  capacidad * (estrategia === 'control' ? CASILLA + 1 : CASILLA);

export const tablaEn = ({ estrategia }: Forma, capacidad: number, direccion: number): Tabla =>
  estrategia === 'control'
    ? { capacidad, control: direccion, casillas: direccion + capacidad }
    : { capacidad, control: null, casillas: direccion };

/** Dónde empieza el trozo de memoria de una tabla. */
export const principioDe = ({ control, casillas }: Tabla): number => control ?? casillas;

const NODOS_DE_ANTES = 48;

/**
 * Un montón por el que ya ha pasado el programa: se pidieron 48 nodos y se devolvieron dos de cada tres,
 * en desorden. Los que se pidan ahora irán a esos huecos.
 */
export function usarMonton(monton: Monton): Monton {
  const posiciones: number[] = [];
  let actual = monton;
  for (let vez = 0; vez < NODOS_DE_ANTES; vez += 1) {
    const entrega = pedir(actual, NODO);
    actual = entrega.monton;
    posiciones.push(entrega.posicion);
  }
  return posiciones
    .map((posicion, orden) => ({ posicion, turno: mezclar(orden) }))
    .filter(({ turno }) => turno % 3 !== 0)
    .sort((uno, otro) => uno.turno - otro.turno)
    .reduce((antes, { posicion }) => liberar(antes, posicion), actual);
}

export function iniciarTabla(forma: Forma): EstadoDeTabla {
  const { capacidad, estrategia } = forma;
  const { monton, posicion } = pedir(
    forma.montonUsado ? usarMonton(MONTON_NUEVO) : MONTON_NUEVO,
    bytesDeTabla(forma, capacidad),
  );
  const tabla = tablaEn(forma, capacidad, direccionEnElMonton(forma.principio, posicion));
  const memoria: Record<string, number> = {};
  for (let casilla = 0; casilla < capacidad; casilla += 1) {
    if (tabla.control === null)
      memoria[direccionDeCasilla(tabla, casilla)] = estrategia === 'listas' ? NINGUNO : VACIA;
    else memoria[tabla.control + casilla] = CONTROL_VACIA;
  }
  return {
    forma,
    memoria: escribirMemoria(memoria),
    cabecera: { tabla, vieja: null, n: 0, libres: maximoDe(forma, capacidad), monton },
  };
}

/** Lo que hay en una dirección, sin que cuente como acceso: para dibujarlo. */
export const mirar = (memoria: string, direccion: number): number | null =>
  leerMemoria(memoria)[direccion] ?? null;

/** La clave que hay en una casilla, o `null` si está vacía o tiene una marca. */
export function claveEn(memoria: string, tabla: Tabla, casilla: number): number | null {
  if (tabla.control !== null && (mirar(memoria, tabla.control + casilla) ?? CONTROL_VACIA) >= CONTROL_VACIA)
    return null;
  const contenido = mirar(memoria, direccionDeCasilla(tabla, casilla));
  return contenido === null || contenido >= LAPIDA ? null : contenido;
}

export interface NodoALaVista {
  readonly direccion: number;
  readonly clave: number;
  readonly siguiente: number;
}

/** Los nodos que cuelgan de un cubo, por orden. */
export function nodosDe(memoria: string, tabla: Tabla, cubo: number): readonly NodoALaVista[] {
  const nodos: NodoALaVista[] = [];
  let direccion = mirar(memoria, direccionDeCasilla(tabla, cubo)) ?? NINGUNO;
  while (direccion !== NINGUNO) {
    const siguiente = mirar(memoria, direccion) ?? NINGUNO;
    nodos.push({ direccion, clave: mirar(memoria, direccion + CLAVE_DE_NODO) ?? 0, siguiente });
    direccion = siguiente;
  }
  return nodos;
}

/** Las claves que guarda una tabla, por orden de casilla. Puede haber repetidas si se ha borrado mal. */
export function clavesDe({ memoria, forma }: EstadoDeTabla, tabla: Tabla): readonly number[] {
  return Array.from({ length: tabla.capacidad }, (_, casilla) => casilla).flatMap((casilla) => {
    if (forma.estrategia === 'listas') return nodosDe(memoria, tabla, casilla).map(({ clave }) => clave);
    const clave = claveEn(memoria, tabla, casilla);
    return clave === null ? [] : [clave];
  });
}
