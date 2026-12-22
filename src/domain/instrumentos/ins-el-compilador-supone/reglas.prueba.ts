import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EN_C, TIPOS } from '../ins-tipo-efectivo/tipos.ts';
import type { Tipo } from '../ins-tipo-efectivo/tipos.ts';
import { compilar } from './reglas.ts';
import type { Forma, Opcion } from './reglas.ts';

/**
 * Lo que devolvió `f` de verdad al compilarla con GCC 15.2 y con Clang 21 y ejecutarla. La salida guardada
 * del ejemplo tiene una fila por compilador, forma de escribir y tipo, con una columna por opción.
 */
const RESULTADOS = new URL(
  '../../../../ejemplos/tipo-efectivo-y-aliasing/parejas/resultados.json',
  import.meta.url,
);
const OPCIONES: readonly Opcion[] = ['sin-optimizar', 'o2', 'o2-sin-regla'];
/** El programa pone nombre a tres tipos con `typedef`. Los demás salen en la evidencia como se escriben en C. */
const CON_NOMBRE: readonly Tipo[] = ['puntero', 'caja', 'ajena'];

const tipoLlamado = (nombre: string): Tipo | undefined =>
  TIPOS.find((tipo) => nombre === (CON_NOMBRE.includes(tipo) ? tipo : EN_C[tipo]));

function leerFilas(): readonly {
  compilador: string;
  forma: Forma;
  tipo: Tipo;
  devuelve: readonly string[];
}[] {
  const guardado: unknown = JSON.parse(readFileSync(RESULTADOS, 'utf8'));
  const salida = /"salida":"((?:[^"\\]|\\.)*)"/u.exec(JSON.stringify(guardado))?.[1] ?? '';
  return salida
    .split('\\n')
    .filter((linea) => linea !== '')
    .map((linea) => {
      const [compilador = '', forma, nombre = '', ...devuelve] = linea.split('|');
      const tipo = tipoLlamado(nombre);
      if (tipo === undefined) throw new Error(`La evidencia trae un tipo desconocido: «${nombre}»`);
      return { compilador, forma: forma === '-DCOPIA' ? 'copiar' : 'asignar', tipo, devuelve };
    });
}

describe('el razonamiento coincide con los compiladores de verdad', () => {
  const filas = leerFilas();

  it('la evidencia cubre los catorce tipos, las dos formas y los dos compiladores', () => {
    expect(filas).toHaveLength(2 * 2 * TIPOS.length);
    expect(new Set(filas.map(({ tipo }) => tipo))).toEqual(new Set(TIPOS));
  });

  it.each(filas)('$compilador, $forma como $tipo', ({ tipo, forma, devuelve }) => {
    expect(OPCIONES.map((opcion) => String(compilar({ tipo, forma, opcion }).devuelve))).toEqual(devuelve);
  });
});

describe('qué sabe el compilador al llegar a la lectura', () => {
  it('sin optimizar no recuerda nada y lee', () => {
    const { decision, lee } = compilar({ tipo: 'float', forma: 'asignar', opcion: 'sin-optimizar' });
    expect(decision).toBe('no-recuerda');
    expect(lee).toBe(true);
  });

  it('con un float da por buena la regla y se ahorra la lectura', () => {
    const { decision, lee, devuelve } = compilar({ tipo: 'float', forma: 'asignar', opcion: 'o2' });
    expect(decision).toBe('no-pueden-coincidir');
    expect(lee).toBe(false);
    expect(devuelve).toBe(1);
  });

  it('con un unsigned teme que coincidan y lee', () => {
    expect(compilar({ tipo: 'unsigned', forma: 'asignar', opcion: 'o2' }).decision).toBe('pueden-coincidir');
  });

  it('memcpy escribe bytes, así que puede tocar cualquier objeto', () => {
    expect(compilar({ tipo: 'float', forma: 'copiar', opcion: 'o2' }).decision).toBe('copia-bytes');
  });

  it('-fno-strict-aliasing le quita la regla', () => {
    expect(compilar({ tipo: 'float', forma: 'asignar', opcion: 'o2-sin-regla' }).decision).toBe('sin-regla');
  });
});
