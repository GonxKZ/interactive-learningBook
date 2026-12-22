/**
 * La CPU mínima del libro: ocho cifras por celda, dieciséis celdas y siete órdenes.
 *
 * Todo lo que ocurre en un ciclo lo deciden seis mandos. La unidad de control es la función `mandosDe`,
 * que mira en qué fase está y qué código tiene delante y contesta qué mandos se activan. Quien quiera
 * hacer su trabajo puede pasarle a `ciclo` los suyos, y las piezas no notan la diferencia.
 */
import { calcular } from './alu.ts';
import type { Operacion } from './alu.ts';

export const ORDENES = ['HALT', 'LOAD', 'STORE', 'ADD', 'AND', 'JUMP', 'JZ'] as const;
export type Orden = (typeof ORDENES)[number];

export const CELDAS = 16;

export type Fase = 'buscar' | 'preparar' | 'ejecutar' | 'parada';

export interface Maquina {
  readonly memoria: readonly number[];
  /** Dirección de la próxima orden. */
  readonly contador: number;
  /** Registro de instrucción: la orden que se está ejecutando. */
  readonly instruccion: number;
  /** Registro de dato: lo último que se leyó de la memoria para operar. */
  readonly dato: number;
  readonly acumulador: number;
  readonly fase: Fase;
  readonly ciclo: number;
  readonly viajes: { readonly ordenes: number; readonly datos: number };
  /** Por qué se ha parado: se lo mandó una orden o no conoce el código que ha leído. */
  readonly motivo: 'orden' | 'codigo' | null;
}

export interface Mandos {
  /** Quién le dice a la memoria qué celda. Un número son los interruptores del panel, puestos a mano. */
  readonly direccion: 'contador' | 'instruccion' | number | null;
  readonly memoria: 'lee' | 'escribe' | null;
  /** Si el registro de instrucción copia lo que sale de la memoria. */
  readonly instruccion: boolean;
  /** Si el registro de dato copia lo que sale de la memoria. */
  readonly dato: boolean;
  /** Qué copia el acumulador: la suma, la Y, o el dato tal cual. */
  readonly alu: Operacion | null;
  readonly contador: 'sube' | 'salta' | null;
}

export type Problema = 'nada' | 'sin-direccion' | 'no-hay-celda' | 'sin-leer';

export const codificar = (orden: Orden, direccion: number): number =>
  ORDENES.indexOf(orden) * CELDAS + direccion;

export const codigoDe = (numero: number): number => Math.floor(numero / CELDAS);
export const direccionDe = (numero: number): number => numero % CELDAS;
export const ordenDe = (numero: number): Orden | null => ORDENES[codigoDe(numero)] ?? null;

const esOrden = (nombre: string): nombre is Orden => ORDENES.some((orden) => orden === nombre);

/** Cada línea es una orden escrita, como «LOAD 10», o un número que se guarda tal cual. */
export function ensamblar(lineas: readonly (string | number)[]): readonly number[] {
  return lineas.map((linea) => {
    if (typeof linea === 'number') return linea;
    const [nombre = '', direccion = '0'] = linea.split(' ');
    if (!esOrden(nombre)) throw new RangeError(`«${linea}» no es una orden de esta máquina`);
    return codificar(nombre, Number(direccion));
  });
}

export function desensamblar(numero: number): string {
  const orden = ordenDe(numero);
  if (orden === null) return 'ninguna orden';
  return orden === 'HALT' ? orden : `${orden} ${direccionDe(numero)}`;
}

/** Enciende la máquina con ese contenido. Las celdas que falten valen 0. */
export function arrancar(memoria: readonly number[]): Maquina {
  return {
    memoria: Array.from({ length: CELDAS }, (_, celda) => memoria[celda] ?? 0),
    contador: 0,
    instruccion: 0,
    dato: 0,
    acumulador: 0,
    fase: 'buscar',
    ciclo: 0,
    viajes: { ordenes: 0, datos: 0 },
    motivo: null,
  };
}

export const MANDOS_SUELTOS: Mandos = {
  direccion: null,
  memoria: null,
  instruccion: false,
  dato: false,
  alu: null,
  contador: null,
};

const LEEN_DATO: ReadonlySet<Orden | null> = new Set(['LOAD', 'ADD', 'AND']);

/** Los mandos de la fase de ejecutar, según la orden. */
function alEjecutar(orden: Orden | null, acumulador: number): Mandos {
  switch (orden) {
    case 'LOAD':
      return { ...MANDOS_SUELTOS, alu: 'pasa' };
    case 'ADD':
      return { ...MANDOS_SUELTOS, alu: 'suma' };
    case 'AND':
      return { ...MANDOS_SUELTOS, alu: 'y' };
    case 'STORE':
      return { ...MANDOS_SUELTOS, direccion: 'instruccion', memoria: 'escribe' };
    case 'JUMP':
      return { ...MANDOS_SUELTOS, contador: 'salta' };
    case 'JZ':
      return acumulador === 0 ? { ...MANDOS_SUELTOS, contador: 'salta' } : MANDOS_SUELTOS;
    case 'HALT':
    case null:
      return MANDOS_SUELTOS;
  }
}

/** Qué activa la unidad de control en este ciclo. No guarda nada: es un circuito combinacional. */
export function mandosDe({ fase, instruccion, acumulador }: Maquina): Mandos {
  const orden = ordenDe(instruccion);
  switch (fase) {
    case 'buscar':
      return {
        ...MANDOS_SUELTOS,
        direccion: 'contador',
        memoria: 'lee',
        instruccion: true,
        contador: 'sube',
      };
    case 'preparar':
      return LEEN_DATO.has(orden)
        ? { ...MANDOS_SUELTOS, direccion: 'instruccion', memoria: 'lee', dato: true }
        : MANDOS_SUELTOS;
    case 'ejecutar':
      return alEjecutar(orden, acumulador);
    case 'parada':
      return MANDOS_SUELTOS;
  }
}

export const existeLaCelda = (celda: number): boolean =>
  Number.isInteger(celda) && celda >= 0 && celda < CELDAS;

/** Por qué esos mandos no sirven, o `null` si sirven. */
function problemaDe({ direccion, memoria, instruccion, dato, alu, contador }: Mandos): Problema | null {
  if ((instruccion || dato) && memoria !== 'lee') return 'sin-leer';
  if (typeof direccion === 'number' && !existeLaCelda(direccion)) return 'no-hay-celda';
  if (memoria !== null) return direccion === null ? 'sin-direccion' : null;
  return alu === null && contador === null ? 'nada' : null;
}

/** La celda que ve la memoria, o `null` si nadie le da una dirección. */
export function celdaDe({ contador, instruccion }: Maquina, { direccion }: Mandos): number | null {
  if (direccion === 'contador') return contador;
  return direccion === 'instruccion' ? direccionDe(instruccion) : direccion;
}

/** Lo que cambian los mandos en el flanco. Todos los registros copian a la vez lo que había antes. */
function aplicar(maquina: Maquina, mandos: Mandos): Maquina {
  const { memoria, contador, instruccion, acumulador, viajes } = maquina;
  const destino = direccionDe(instruccion);
  const celda = celdaDe(maquina, mandos) ?? destino;
  const leido = memoria[celda] ?? 0;
  const siguiente = { sube: (contador + 1) % CELDAS, salta: destino };
  return {
    ...maquina,
    memoria: mandos.memoria === 'escribe' ? memoria.with(celda, acumulador) : memoria,
    contador: mandos.contador === null ? contador : siguiente[mandos.contador],
    instruccion: mandos.instruccion ? leido : instruccion,
    dato: mandos.dato ? leido : maquina.dato,
    acumulador: mandos.alu === null ? acumulador : calcular(mandos.alu, acumulador, maquina.dato).resultado,
    ciclo: maquina.ciclo + 1,
    viajes: {
      ordenes: viajes.ordenes + (mandos.instruccion ? 1 : 0),
      datos: viajes.datos + (mandos.memoria !== null && !mandos.instruccion ? 1 : 0),
    },
  };
}

const FASE_SIGUIENTE = {
  buscar: 'preparar',
  preparar: 'ejecutar',
  ejecutar: 'buscar',
  parada: 'parada',
} as const;

/**
 * Un ciclo de reloj. Sin `mandos` los elige la unidad de control, y la fase avanza. Con ellos los pone el
 * lector, y la unidad de control se queda esperando en la fase en la que estaba.
 */
export function ciclo(
  maquina: Maquina,
  mandos?: Mandos,
): { readonly maquina: Maquina; readonly problema: Problema | null } {
  if (mandos !== undefined) {
    const problema = problemaDe(mandos);
    return problema === null ? { maquina: aplicar(maquina, mandos), problema } : { maquina, problema };
  }
  if (maquina.fase === 'parada') return { maquina, problema: null };
  const despues = aplicar(maquina, mandosDe(maquina));
  const orden = ordenDe(maquina.instruccion);
  if (maquina.fase === 'ejecutar' && (orden === null || orden === 'HALT'))
    return {
      maquina: { ...despues, fase: 'parada', motivo: orden === null ? 'codigo' : 'orden' },
      problema: null,
    };
  return { maquina: { ...despues, fase: FASE_SIGUIENTE[maquina.fase] }, problema: null };
}
