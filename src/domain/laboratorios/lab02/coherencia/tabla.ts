/**
 * Tablas de transición de coherencia de caché (MSI, MESI, MOESI en bus y MESI sobre directorio).
 *
 * Esta tabla gobierna directamente el motor y es la misma que se presenta en pantalla.
 * Fuente: Nagarajan, Sorin, Hill y Wood (2020), *A Primer on Memory Consistency and Cache Coherence*,
 * 2.ª ed., cap. 7 (tablas 7.5, 7.11 y 7.14; figs. 7.4 y 7.6) y cap. 8 (fig. 8.3 y tabla 8.1).
 */

export type Protocolo = 'msi' | 'mesi' | 'moesi' | 'directorio';
export type EstadoDeLinea = 'M' | 'O' | 'E' | 'S' | 'I';
export type EventoLocal = 'leer' | 'escribir' | 'expulsar';
export type MensajeDePeticion = 'GetS' | 'GetM';
export type MensajeDeRed = 'GetS' | 'GetM' | 'PutM' | 'PutS';

export interface TransicionLocal {
  /** Estado destino cuando el protocolo no distingue copia compartida frente a exclusiva. */
  readonly siguiente: EstadoDeLinea;
  /** Estado destino si al pedir `GetS` ningún otro núcleo tenía la línea (solo MESI/MOESI/directorio). */
  readonly siguienteSiSolo?: EstadoDeLinea;
  /** Mensaje emitido al bus o al directorio, o `null` si es acierto local o transición silenciosa. */
  readonly mensaje: MensajeDeRed | null;
  /** Si la transición escribe el bloque modificado en la memoria principal. */
  readonly escribeMemoria: boolean;
  /** Si la transición aprovecha E -> M sin tráfico de red. */
  readonly silenciosa?: true;
}

export interface TransicionDeEspionaje {
  readonly siguiente: EstadoDeLinea;
  /** Si este núcleo entrega el bloque directamente al solicitante (caché a caché). */
  readonly entregaDato: boolean;
  /** Si al bajar de dueño a compartido debe volcar el bloque modificado a la memoria principal. */
  readonly escribeMemoria: boolean;
  /** Si la copia del núcleo queda invalidada. */
  readonly invalida: boolean;
}

type FilaLocal = Readonly<Record<EventoLocal, TransicionLocal>>;
type TablaProtocoloLocal = Readonly<Record<EstadoDeLinea, FilaLocal>>;
type FilaEspionaje = Readonly<Record<MensajeDePeticion, TransicionDeEspionaje>>;
type TablaProtocoloEspionaje = Readonly<Record<EstadoDeLinea, FilaEspionaje>>;

const NADA_ESPIONAJE: TransicionDeEspionaje = {
  siguiente: 'I',
  entregaDato: false,
  escribeMemoria: false,
  invalida: false,
};

const COMPARTIDA_SIN_CAMBIO: TransicionDeEspionaje = {
  siguiente: 'S',
  entregaDato: false,
  escribeMemoria: false,
  invalida: false,
};

const INVALIDAR: TransicionDeEspionaje = {
  siguiente: 'I',
  entregaDato: false,
  escribeMemoria: false,
  invalida: true,
};

const TABLA_LOCAL_MSI: TablaProtocoloLocal = {
  I: {
    leer: { siguiente: 'S', mensaje: 'GetS', escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: null, escribeMemoria: false },
  },
  S: {
    leer: { siguiente: 'S', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: null, escribeMemoria: false },
  },
  E: {
    leer: { siguiente: 'S', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: null, escribeMemoria: false },
  },
  O: {
    leer: { siguiente: 'S', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: 'PutM', escribeMemoria: true },
  },
  M: {
    leer: { siguiente: 'M', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: null, escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: 'PutM', escribeMemoria: true },
  },
};

const TABLA_LOCAL_MESI: TablaProtocoloLocal = {
  I: {
    leer: { siguiente: 'S', siguienteSiSolo: 'E', mensaje: 'GetS', escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: null, escribeMemoria: false },
  },
  S: {
    leer: { siguiente: 'S', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: null, escribeMemoria: false },
  },
  E: {
    leer: { siguiente: 'E', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: null, escribeMemoria: false, silenciosa: true },
    expulsar: { siguiente: 'I', mensaje: null, escribeMemoria: false },
  },
  O: {
    leer: { siguiente: 'O', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: 'PutM', escribeMemoria: true },
  },
  M: {
    leer: { siguiente: 'M', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: null, escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: 'PutM', escribeMemoria: true },
  },
};

const TABLA_LOCAL_DIRECTORIO: TablaProtocoloLocal = {
  ...TABLA_LOCAL_MESI,
  S: {
    leer: { siguiente: 'S', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: 'GetM', escribeMemoria: false },
    expulsar: { siguiente: 'I', mensaje: 'PutS', escribeMemoria: false },
  },
  E: {
    leer: { siguiente: 'E', mensaje: null, escribeMemoria: false },
    escribir: { siguiente: 'M', mensaje: null, escribeMemoria: false, silenciosa: true },
    expulsar: { siguiente: 'I', mensaje: 'PutM', escribeMemoria: false },
  },
};

export const TABLA_LOCAL: Readonly<Record<Protocolo, TablaProtocoloLocal>> = {
  msi: TABLA_LOCAL_MSI,
  mesi: TABLA_LOCAL_MESI,
  moesi: TABLA_LOCAL_MESI,
  directorio: TABLA_LOCAL_DIRECTORIO,
};

const TABLA_ESPIONAJE_MSI: TablaProtocoloEspionaje = {
  I: { GetS: NADA_ESPIONAJE, GetM: NADA_ESPIONAJE },
  S: { GetS: COMPARTIDA_SIN_CAMBIO, GetM: INVALIDAR },
  E: {
    GetS: { siguiente: 'S', entregaDato: true, escribeMemoria: false, invalida: false },
    GetM: { siguiente: 'I', entregaDato: true, escribeMemoria: false, invalida: true },
  },
  O: {
    GetS: { siguiente: 'S', entregaDato: true, escribeMemoria: true, invalida: false },
    GetM: { siguiente: 'I', entregaDato: true, escribeMemoria: false, invalida: true },
  },
  M: {
    GetS: { siguiente: 'S', entregaDato: true, escribeMemoria: true, invalida: false },
    GetM: { siguiente: 'I', entregaDato: true, escribeMemoria: false, invalida: true },
  },
};

const TABLA_ESPIONAJE_MOESI: TablaProtocoloEspionaje = {
  ...TABLA_ESPIONAJE_MSI,
  O: {
    GetS: { siguiente: 'O', entregaDato: true, escribeMemoria: false, invalida: false },
    GetM: { siguiente: 'I', entregaDato: true, escribeMemoria: false, invalida: true },
  },
  M: {
    GetS: { siguiente: 'O', entregaDato: true, escribeMemoria: false, invalida: false },
    GetM: { siguiente: 'I', entregaDato: true, escribeMemoria: false, invalida: true },
  },
};

export const TABLA_ESPIONAJE: Readonly<Record<Protocolo, TablaProtocoloEspionaje>> = {
  msi: TABLA_ESPIONAJE_MSI,
  mesi: TABLA_ESPIONAJE_MSI,
  moesi: TABLA_ESPIONAJE_MOESI,
  directorio: TABLA_ESPIONAJE_MSI,
};

export const ESTADOS_DEL_PROTOCOLO: Readonly<Record<Protocolo, readonly EstadoDeLinea[]>> = {
  msi: ['M', 'S', 'I'],
  mesi: ['M', 'E', 'S', 'I'],
  moesi: ['M', 'O', 'E', 'S', 'I'],
  directorio: ['M', 'E', 'S', 'I'],
};
