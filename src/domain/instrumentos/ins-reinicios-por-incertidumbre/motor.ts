/**
 * Una transacción que lee cinco datos con la hora de su nodo, sin saber cuánto se equivocan los relojes de los demás. Lo
 * que encuentra con una marca mayor que la suya, pero dentro del margen, lo da por bueno y sube su marca. Si con eso
 * cambia algo que ya había leído, tiene que empezar otra vez.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export type Dato = 'A' | 'B' | 'C' | 'D' | 'E';

export interface Configuracion {
  /** Lo más que se supone que se separan dos relojes, en milisegundos. */
  readonly margen: number;
  /** Lo que va adelantado el reloj del nodo que lee. Si es negativo, atrasado. */
  readonly reloj: number;
}

export interface Version {
  /** La hora que le puso el nodo que la escribió. */
  readonly marca: number;
  /** Cuándo se escribió de verdad. */
  readonly escrita: number;
}

export interface Lectura {
  readonly dato: Dato;
  /** La marca de la versión que ha leído. */
  readonly version: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  /** La hora de verdad. */
  readonly ahora: number;
  readonly intentos: number;
  /** `null` si todavía no ha empezado. */
  readonly marca: number | null;
  /** Hasta dónde duda. No se mueve aunque empiece otra vez. */
  readonly limite: number;
  readonly leidos: readonly Lectura[];
  /** Cuántas veces ha encontrado algo dudoso. */
  readonly dudas: number;
  /** Si lo último que ha encontrado la obliga a empezar otra vez, con qué marca. */
  readonly vuelve: number | null;
  readonly confirmada: boolean;
  /** Los que ha leído en una versión vieja, cuando la nueva estaba escrita antes de que empezara. */
  readonly atrasados: readonly Dato[];
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'empieza';
      readonly marca: number;
      readonly margen: number;
      readonly otraVez: boolean;
      readonly limite: number;
    }
  | {
      readonly tipo: 'lee';
      readonly dato: Dato;
      readonly version: number;
      /** Una versión posterior que hay y que deja sin leer. */
      readonly descarta: {
        readonly marca: number;
        /** Si en realidad era de antes, por cuánto, y lo que adelantaba el reloj que la escribió. */
        readonly eraDeAntes: { readonly por: number; readonly adelanto: number } | null;
      } | null;
    }
  | {
      readonly tipo: 'duda';
      readonly dato: Dato;
      readonly version: number;
      readonly yaLeidos: readonly Dato[];
      /** Lo que ya había leído y ha cambiado desde entonces. */
      readonly cambio: { readonly dato: Dato; readonly marca: number } | null;
    }
  | { readonly tipo: 'confirma'; readonly marca: number; readonly atrasados: readonly Dato[] }
  | { readonly tipo: 'no-procede' };

export const DATOS: readonly Dato[] = ['A', 'B', 'C', 'D', 'E'];
/** Cada uno, con la hora de verdad a la que se escribió y la que le puso un reloj que se separa hasta 10 ms. */
export const VERSIONES: Readonly<Record<Dato, readonly Version[]>> = {
  A: [
    { marca: 64, escrita: 60 },
    { marca: 337, escrita: 340 },
  ],
  B: [
    { marca: 114, escrita: 120 },
    { marca: 204, escrita: 195 },
  ],
  C: [
    { marca: 27, escrita: 30 },
    { marca: 262, escrita: 260 },
  ],
  D: [
    { marca: 96, escrita: 90 },
    { marca: 295, escrita: 300 },
  ],
  E: [
    { marca: 141, escrita: 150 },
    { marca: 358, escrita: 352 },
  ],
};
/** Lo que se equivoca como mucho un reloj de verdad. Dos pueden separarse el doble. */
export const ATRASO = 10;
const EMPIEZA = 200;
const ENTRE_LECTURAS = 40;

/** Las versiones que ya están escritas. */
export const lasQueHay = (dato: Dato, ahora: number): readonly Version[] =>
  VERSIONES[dato].filter(({ escrita }) => escrita <= ahora);

/** La que se ve con una marca. */
const laQueSeVe = (dato: Dato, marca: number, ahora: number): number =>
  lasQueHay(dato, ahora).findLast((una) => una.marca <= marca)?.marca ?? 0;

const iniciar = (configuracion: Configuracion): Estado => ({
  configuracion,
  ahora: EMPIEZA,
  intentos: 0,
  marca: null,
  limite: EMPIEZA + configuracion.reloj + configuracion.margen,
  leidos: [],
  dudas: 0,
  vuelve: null,
  confirmada: false,
  atrasados: [],
});

function empezar(estado: Estado): Transicion<Estado, Suceso> {
  const { configuracion, vuelve, limite, intentos } = estado;
  const marca = vuelve ?? EMPIEZA + configuracion.reloj;
  return {
    estado: { ...estado, marca, vuelve: null, leidos: [], intentos: intentos + 1 },
    sucesos: [{ tipo: 'empieza', marca, margen: configuracion.margen, otraVez: vuelve !== null, limite }],
  };
}

function leer(estado: Estado, marca: number, dato: Dato): Transicion<Estado, Suceso> {
  const { leidos, limite } = estado;
  const cuando = leidos.length === 0 ? estado.ahora : estado.ahora + ENTRE_LECTURAS;
  const antes = { ...estado, ahora: cuando };
  const posteriores = lasQueHay(dato, cuando).filter((una) => una.marca > marca);
  const dudosa = posteriores.findLast((una) => una.marca <= limite);
  if (dudosa !== undefined) {
    const cambio = leidos
      .flatMap((leido) =>
        lasQueHay(leido.dato, cuando)
          .filter((una) => una.marca > marca && una.marca <= dudosa.marca)
          .map((una) => ({ dato: leido.dato, marca: una.marca })),
      )
      .at(0);
    const duda = {
      tipo: 'duda',
      dato,
      version: dudosa.marca,
      yaLeidos: leidos.map((leido) => leido.dato),
      cambio: cambio ?? null,
    } as const;
    const conDuda = { ...antes, dudas: estado.dudas + 1 };
    return {
      estado:
        cambio === undefined
          ? { ...conDuda, marca: dudosa.marca, leidos: [...leidos, { dato, version: dudosa.marca }] }
          : { ...conDuda, vuelve: dudosa.marca },
      sucesos: [duda],
    };
  }
  const version = laQueSeVe(dato, marca, cuando);
  const [siguiente] = posteriores;
  const eraDeAntes =
    siguiente !== undefined && siguiente.escrita < EMPIEZA
      ? { por: EMPIEZA - siguiente.escrita, adelanto: siguiente.marca - siguiente.escrita }
      : null;
  return {
    estado: {
      ...antes,
      leidos: [...leidos, { dato, version }],
      atrasados: eraDeAntes === null ? estado.atrasados : [...estado.atrasados, dato],
    },
    sucesos: [
      {
        tipo: 'lee',
        dato,
        version,
        descarta: siguiente === undefined ? null : { marca: siguiente.marca, eraDeAntes },
      },
    ],
  };
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { marca, vuelve, leidos, confirmada, atrasados } = estado;
  if (confirmada) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  if (marca === null || vuelve !== null) return empezar(estado);
  const dato = DATOS[leidos.length];
  if (dato !== undefined) return leer(estado, marca, dato);
  return { estado: { ...estado, confirmada: true }, sucesos: [{ tipo: 'confirma', marca, atrasados }] };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'todo lo que ha leído es de la misma hora',
    seCumple: ({ leidos, marca, ahora, vuelve }) =>
      vuelve !== null ||
      leidos.every(({ dato, version }) => marca !== null && laQueSeVe(dato, marca, ahora) === version),
  },
  {
    nombre: 'no lee nada atrasado',
    seCumple: ({ atrasados }) => atrasados.length === 0,
    // Solo se promete si el margen es de verdad lo más que se separan dos relojes.
    exigible: ({ configuracion }) => configuracion.margen >= 2 * ATRASO,
  },
  {
    nombre: 'la marca no pasa del margen',
    seCumple: ({ marca, limite }) => marca === null || marca <= limite,
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-reinicios-por-incertidumbre',
  iniciar,
  reducir: seguir,
  siguiente: ({ confirmada }) => (confirmada ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
