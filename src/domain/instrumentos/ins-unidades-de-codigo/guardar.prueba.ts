import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cortar, guardar, LENGUAJES, puntosDe, sePara } from './guardar.ts';
import type { Lenguaje } from './guardar.ts';

const ejemplos = new URL('../../../../ejemplos/cadenas-en-java/', import.meta.url);
/** Lo que se escribió de verdad en un paso de un ejemplo del capítulo. */
function salida(ejemplo: string, paso: string): string {
  const grabado: unknown = JSON.parse(readFileSync(new URL(`${ejemplo}/resultados.json`, ejemplos), 'utf8'));
  if (typeof grabado === 'object' && grabado !== null && 'pasos' in grabado && Array.isArray(grabado.pasos)) {
    const pasos: readonly unknown[] = grabado.pasos;
    for (const uno of pasos) {
      if (typeof uno !== 'object' || uno === null || !('id' in uno) || !('salida' in uno)) continue;
      if (uno.id === paso && typeof uno.salida === 'string') return uno.salida;
    }
  }
  throw new Error(`El ejemplo ${ejemplo} no tiene el paso ${paso}`);
}

const hex = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ');
const bytesDe = (lenguaje: Lenguaje, texto: string): string =>
  guardar(lenguaje, puntosDe(texto))
    .letras.map(({ unidades }) => unidades.map(hex).join(' '))
    .join(' ');
const longitudes = (texto: string): readonly number[] =>
  LENGUAJES.map((lenguaje) => guardar(lenguaje, puntosDe(texto)).longitud);

describe('lo que guarda cada lenguaje es lo que se midió en el capítulo', () => {
  it('los bytes y la longitud de cuatro textos en Java', () => {
    const lineas = salida('por-dentro', 'dentro').trim().split('\n');
    expect(lineas).toHaveLength(4);
    for (const linea of lineas) {
      const [, texto = '', longitud, coder, bytes] =
        /^(\S+)\s+length (\d+), coder (\d), bytes: (.+)$/u.exec(linea) ?? [];
      const guardado = guardar('java', puntosDe(texto));
      expect([guardado.longitud, guardado.ancho - 1], texto).toEqual([Number(longitud), Number(coder)]);
      expect(bytesDe('java', texto), texto).toBe(bytes);
    }
  });

  it('lo que contesta cada uno cuando se le pide la longitud', () => {
    const medidas = [...salida('tres', 'mide').matchAll(/ (\d+)$/gmu)].map(([, cuanto]) => Number(cuanto));
    expect(longitudes('año 𝄞')).toEqual(medidas);
  });

  it.each(LENGUAJES)('lo que ocupan cuatro textos de mil caracteres en %s', (lenguaje) => {
    const lineas = salida('tres', lenguaje).trim().split('\n');
    const textos = ['a'.repeat(1000), 'ñ'.repeat(1000), '€'.repeat(1000), `${'a'.repeat(999)}𝄞`];
    expect(lineas).toHaveLength(textos.length);
    for (const [lugar, texto] of textos.entries()) {
      const [, longitud, total] = / (\d+)\s+(\d+) bytes$/u.exec(lineas[lugar] ?? '') ?? [];
      const guardado = guardar(lenguaje, puntosDe(texto));
      expect([guardado.longitud, guardado.total]).toEqual([Number(longitud), Number(total)]);
    }
  });

  it('el texto vacío y los de un carácter en Python, según `sys.getsizeof`', () => {
    const totales = ['', 'a', 'aaaa', 'ñ', '€', '😀'].map(
      (texto) => guardar('python', puntosDe(texto)).total,
    );
    expect(totales).toEqual([41, 42, 45, 61, 60, 64]);
  });
});

describe('dónde empieza cada letra', () => {
  it.each([
    ['java', [0, 1, 2, 3, 4, 5, 6, 7, 8]],
    ['python', [0, 1, 2, 3, 4, 5, 6, 7, 8]],
    ['rust', [0, 1, 2, 4, 5, 6, 7, 10, 11]],
  ] as const)('en %s', (lenguaje, posiciones) => {
    expect(guardar(lenguaje, puntosDe('niño 5€ 𝄞')).letras.map(({ posicion }) => posicion)).toEqual(
      posiciones,
    );
  });
});

describe('cortar', () => {
  const corte = (lenguaje: Lenguaje, texto: string, hasta: number): readonly [number, number | null] => {
    const { enteras, partida } = cortar(guardar(lenguaje, puntosDe(texto)), hasta);
    return [enteras, partida];
  };

  it('el título del auditorio por el once: Java parte la clave y Python no', () => {
    expect(corte('java', 'Solfeo en 𝄞', 11)).toEqual([10, 10]);
    expect(corte('python', 'Solfeo en 𝄞', 11)).toEqual([11, null]);
  });

  it('`año` por el dos en Rust cae dentro de la eñe, como dice su error', () => {
    expect(corte('rust', 'año', 2)).toEqual([1, 1]);
    expect(corte('rust', 'año', 3)).toEqual([2, null]);
  });

  it('si se piden más de las que hay no se parte ninguna, y solo Python sigue adelante', () => {
    const puntos = puntosDe('año');
    for (const lenguaje of LENGUAJES) {
      const guardado = guardar(lenguaje, puntos);
      expect(cortar(guardado, 20)).toEqual({ enteras: 3, partida: null, deMas: true });
      expect(cortar(guardado, guardado.longitud).deMas).toBe(false);
      expect(sePara(lenguaje, cortar(guardado, 20))).toBe(lenguaje !== 'python');
      expect(sePara(lenguaje, cortar(guardado, guardado.longitud))).toBe(false);
    }
  });

  it('media letra para a Rust, y a Java no', () => {
    const clave = puntosDe('𝄞');
    expect(sePara('java', cortar(guardar('java', clave), 1))).toBe(false);
    expect(sePara('rust', cortar(guardar('rust', clave), 1))).toBe(true);
  });
});
