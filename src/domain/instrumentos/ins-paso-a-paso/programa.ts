import { frase } from '../ins-decodificador/frases.ts';
import { contarX86 } from '../ins-decodificador/x86-escribir.ts';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import { leerX86 } from '../ins-decodificador/x86-leer.ts';
import type { InstruccionX86, Operacion, Operando } from '../ins-decodificador/x86-tipos.ts';
import { ensamblar } from './ensamblar.ts';
import type { ErrorDeLinea, Etiqueta, LineaEnsamblada } from './ensamblar.ts';
import type { Zona } from './maquina.ts';
import { comoDireccion } from './numeros.ts';

/** Un programa ya ensamblado, listo para ponerlo en la memoria de la máquina. */
export interface Linea extends LineaEnsamblada {
  /** Qué es, en una frase. */
  readonly explicacion: string;
}
export interface Programa {
  readonly lineas: readonly Linea[];
  readonly etiquetas: readonly Etiqueta[];
  readonly errores: readonly ErrorDeLinea[];
}

/** Donde Linux suele poner el código de un programa que no se puede mover. */
export const BASE_DEL_CODIGO = 0x401000;

const instruccionDe = ({ bytes, direccion }: LineaEnsamblada): InstruccionX86 | null =>
  leerX86(bytes, BigInt(direccion)).instruccion;

function explicar(linea: LineaEnsamblada): string {
  const instruccion = linea.esInstruccion ? instruccionDe(linea) : null;
  return instruccion === null
    ? 'Son datos que acompañan al programa.'
    : frase(contarX86(instruccion, BigInt(linea.direccion + linea.bytes.length)));
}

export function prepararPrograma(texto: string): Programa {
  const ensamblado = ensamblar(texto, BASE_DEL_CODIGO);
  return ensamblado.tipo === 'listo'
    ? {
        lineas: ensamblado.lineas.map((linea) => ({ ...linea, explicacion: explicar(linea) })),
        etiquetas: ensamblado.etiquetas,
        errores: [],
      }
    : { lineas: [], etiquetas: [], errores: ensamblado.errores };
}

export const zonaDeCodigo = ({ lineas }: Programa): Zona => ({
  id: 'programa',
  nombre: 'El programa',
  base: BASE_DEL_CODIGO,
  bytes: lineas.flatMap(({ bytes }) => bytes),
  escribir: false,
  ejecutar: true,
});

export const lineaEn = ({ lineas }: Programa, direccion: bigint): Linea | null =>
  lineas.find((linea) => BigInt(linea.direccion) === direccion && linea.esInstruccion) ?? null;

export const idDeLinea = ({ numero }: LineaEnsamblada): string => `linea-${numero}`;

/** La etiqueta de una dirección, o la dirección si no tiene ninguna. */
export const comoSeLlama = ({ etiquetas }: Programa, direccion: bigint): string => {
  const etiqueta = etiquetas.find((una) => BigInt(una.direccion) === direccion);
  return etiqueta === undefined ? comoDireccion(direccion) : `\`${etiqueta.nombre}\``;
};

/** Cada etiqueta ocupa su propio renglón, delante de la instrucción a la que da nombre. */
export type Renglon =
  { readonly tipo: 'etiqueta'; readonly nombre: string } | { readonly tipo: 'linea'; readonly linea: Linea };

export const renglonesDe = ({ lineas, etiquetas }: Programa): readonly Renglon[] =>
  lineas.flatMap((linea): readonly Renglon[] => [
    ...etiquetas
      .filter(({ direccion }) => direccion === linea.direccion)
      .map(({ nombre }) => ({ tipo: 'etiqueta' as const, nombre })),
    { tipo: 'linea', linea },
  ]);

export interface Funcion {
  readonly nombre: string;
  readonly lineas: readonly Linea[];
}

/** El programa repartido en funciones. Si algún salto va a una etiqueta, está dentro de una y no empieza otra. */
export function funcionesDe({ lineas, etiquetas }: Programa): readonly Funcion[] {
  const saltos = new Set(
    lineas.flatMap((linea) => {
      const instruccion = linea.esInstruccion ? instruccionDe(linea) : null;
      const [destino] = instruccion?.operandos ?? [];
      return instruccion?.operacion !== 'call' && destino?.tipo === 'destino'
        ? [Number(destino.direccion)]
        : [];
    }),
  );
  const principios = etiquetas.filter(({ direccion }) => !saltos.has(direccion));
  return principios.map(({ nombre, direccion }, cual) => {
    const hasta = principios[cual + 1]?.direccion ?? Infinity;
    return {
      nombre,
      lineas: lineas.filter((linea) => linea.direccion >= direccion && linea.direccion < hasta),
    };
  });
}

/** Los que usan algunas instrucciones sin nombrarlos. */
const A_ESCONDIDAS: Partial<Record<Operacion, readonly number[]>> = {
  push: [4],
  pop: [4],
  call: [4],
  leave: [4, 5],
  mul: [0, 2],
  div: [0, 2],
  idiv: [0, 2],
  extender: [0],
  'extender-en-dos': [0, 2],
  syscall: [0, 1, 2, 6, 7, 11],
};

const registrosDe = (operando: Operando): readonly number[] => {
  if (operando.tipo === 'registro') return [operando.segundoByte ? operando.numero - 4 : operando.numero];
  if (operando.tipo !== 'memoria') return [];
  return [operando.base, operando.indice].filter((numero) => numero !== null);
};

/**
 * Los registros que aparecen en el programa, por el orden de la codificación. `ret` también cambia rsp, pero está en
 * todas las funciones, y en las que no usan la pila sobraría un registro que no se mira nunca.
 */
export function registrosEnJuego({ lineas }: Programa, ademas: readonly string[]): readonly number[] {
  const vistos = lineas
    .filter(({ esInstruccion }) => esInstruccion)
    .flatMap((linea) => {
      const instruccion = instruccionDe(linea);
      if (instruccion === null) return [];
      const { operacion, operandos } = instruccion;
      const deDos = operacion === 'imul' && operandos.length === 1 ? [0, 2] : [];
      return [...(A_ESCONDIDAS[operacion] ?? deDos), ...operandos.flatMap(registrosDe)];
    });
  return Array.from({ length: 16 }, (_, numero) => numero).filter(
    (numero) => vistos.includes(numero) || ademas.includes(registro64(numero)),
  );
}
