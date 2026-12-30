/** Los programas de los núcleos tal como los escribe quien lee, y dónde cae cada variable. */
import { enC } from '#dominio/laboratorios/lab02/coherencia/textos.ts';
import {
  BYTES_POR_DATO,
  BYTES_POR_LINEA,
  NUCLEOS_COMO_MUCHO,
} from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import type { Configuracion, Operacion } from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import { literal } from '#dominio/texto/marcado.ts';

/** Con más, los programas no caben encima de su caché en un teléfono. */
export const PASOS_COMO_MUCHO = 6;
export const VALOR_COMO_MUCHO = 99;

const NOMBRES = ['a', 'b', 'c'] as const;

interface Colocacion {
  readonly id: string;
  readonly rotulo: string;
  readonly bytes: readonly [number, number, number];
}

export const COLOCACIONES: readonly Colocacion[] = [
  { id: 'dos-y-una', rotulo: 'a y b juntas', bytes: [0, BYTES_POR_DATO, BYTES_POR_LINEA] },
  { id: 'todas', rotulo: 'Las tres juntas', bytes: [0, BYTES_POR_DATO, 2 * BYTES_POR_DATO] },
  { id: 'ninguna', rotulo: 'Cada una en su línea', bytes: [0, BYTES_POR_LINEA, 2 * BYTES_POR_LINEA] },
];

export function colocacionDe({ variables }: Configuracion): string {
  const suya = COLOCACIONES.find(({ bytes }) => bytes.every((byte, cual) => variables[cual]?.byte === byte));
  return suya?.id ?? '';
}

export function colocar(configuracion: Configuracion, valor: string): Configuracion {
  const elegida = COLOCACIONES.find(({ id }) => id === valor);
  if (elegida === undefined) return configuracion;
  const suyas = NOMBRES.map((nombre, cual) => ({ nombre, byte: elegida.bytes[cual] ?? 0 }));
  // Hay escenas con cuatro variables. La que sobra va a la línea que queda libre, y ningún programa se queda sin ella.
  const libre = Math.max(...elegida.bytes.map((byte) => Math.floor(byte / BYTES_POR_LINEA))) + 1;
  const demas = configuracion.variables
    .slice(suyas.length)
    .map(({ nombre }, cual) => ({ nombre, byte: (libre + cual) * BYTES_POR_LINEA }));
  return { ...configuracion, variables: [...suyas, ...demas] };
}

/** Un paso de un programa, como se escribe y como se lee en el dibujo. */
export const escribirPaso = (configuracion: Configuracion, operacion: Operacion): string =>
  operacion.tipo === 'echar'
    ? `echa ${configuracion.variables[operacion.variable]?.nombre ?? '?'}`
    : enC(configuracion, operacion).replace(';', '');

export const escribirProgramas = (configuracion: Configuracion): string =>
  configuracion.programas
    .map((programa) => programa.map((paso) => escribirPaso(configuracion, paso)).join('; '))
    .join('\n');

/** Por rondas: un paso de cada núcleo y vuelta a empezar, como en las escenas. */
export function porRondas(programas: readonly (readonly Operacion[])[]): readonly number[] {
  const rondas = Math.max(0, ...programas.map(({ length }) => length));
  return Array.from({ length: rondas }, (_, ronda) =>
    programas.flatMap((programa, nucleo) => (ronda < programa.length ? [nucleo] : [])),
  ).flat();
}

function leerOperacion({ variables }: Configuracion, texto: string): Operacion | string {
  const cual = (nombre: string | undefined): number =>
    variables.findIndex((variable) => variable.nombre === nombre);
  const desconocida = (nombre: string | undefined): string =>
    `No hay ninguna variable «${literal(nombre ?? '')}». Están ${variables.map(({ nombre: una }) => una).join(', ')}.`;

  const lee = /^r\s*=\s*(\p{L}+)$/u.exec(texto);
  const suma = /^(\p{L}+)\s*\+\+$/u.exec(texto);
  const echa = /^echa\s+(\p{L}+)$/u.exec(texto);
  for (const [encontrado, tipo] of [
    [lee, 'leer'],
    [suma, 'sumar'],
    [echa, 'echar'],
  ] as const) {
    if (encontrado === null) continue;
    const variable = cual(encontrado[1]);
    return variable === -1 ? desconocida(encontrado[1]) : { tipo, variable };
  }
  const escribe = /^(\p{L}+)\s*=\s*(\d+)$/u.exec(texto);
  if (escribe === null)
    return `No se entiende «${literal(texto)}». Prueba con «a = 7», «r = a», «a++» o «echa a».`;
  const [variable, valor] = [cual(escribe[1]), Number(escribe[2])];
  if (variable === -1) return desconocida(escribe[1]);
  if (valor > VALOR_COMO_MUCHO) return `El número mayor que cabe en el dibujo es ${VALOR_COMO_MUCHO}.`;
  return { tipo: 'escribir', variable, valor };
}

/** Los programas escritos, o qué hay que corregir. Los turnos vuelven a ser por rondas. */
export function leerProgramas(
  configuracion: Configuracion,
  escrito: string,
): Configuracion | { readonly error: string } {
  const renglones = escrito.trim() === '' ? [] : escrito.trimEnd().split('\n');
  if (renglones.length === 0) return { error: 'Hace falta algún núcleo: escribe un renglón.' };
  if (renglones.length > NUCLEOS_COMO_MUCHO) {
    return { error: `Caben ${NUCLEOS_COMO_MUCHO} núcleos, y hay ${renglones.length} renglones.` };
  }
  const programas: Operacion[][] = [];
  for (const [nucleo, renglon] of renglones.entries()) {
    const trozos = renglon
      .split(';')
      .map((trozo) => trozo.trim())
      .filter((trozo) => trozo !== '');
    if (trozos.length > PASOS_COMO_MUCHO) {
      return { error: `El núcleo ${nucleo} tiene ${trozos.length} pasos, y caben ${PASOS_COMO_MUCHO}.` };
    }
    const programa: Operacion[] = [];
    for (const trozo of trozos) {
      const leida = leerOperacion(configuracion, trozo);
      if (typeof leida === 'string') return { error: leida };
      programa.push(leida);
    }
    programas.push(programa);
  }
  if (programas.every(({ length }) => length === 0)) {
    return { error: 'Ningún núcleo hace nada. Escribe algún paso.' };
  }
  return { ...configuracion, programas, turnos: porRondas(programas) };
}
