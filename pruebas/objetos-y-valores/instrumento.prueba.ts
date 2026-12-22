/** El instrumento dice de cada byte lo mismo que los programas del capítulo, ejecutados en C. */
import { describe, expect, it } from 'vitest';
import {
  disponer,
  escribir,
  igualesSegunElTipo,
  leer,
  TIPOS,
} from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import type { IdTipo } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import { salidaDe } from './_salidas.ts';

const enHexadecimal = (tipo: IdTipo, sitio: readonly number[]): string =>
  sitio
    .slice(0, TIPOS[tipo].mide)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join(' ');

describe('lo que calcula el instrumento y lo que imprime C', () => {
  it('los bytes de 0.0, −0.0 y 1', () => {
    const salida = salidaDe('bytes', 'ejecutar');
    expect(salida).toContain(`0.0   ${enHexadecimal('double', escribir('double', [0]))}`);
    expect(salida).toContain(`-0.0  ${enHexadecimal('double', escribir('double', [-0]))}`);
    expect(salida).toContain(`1     ${enHexadecimal('int', escribir('int', [1]))}`);
  });

  it('dos partículas iguales con distinto relleno', () => {
    const salida = salidaDe('relleno', 'ejecutar');
    const b = escribir('particula', [0x72, 7]).map((byte, lugar) => (lugar > 0 && lugar < 4 ? 0xaa : byte));
    expect(salida).toContain(`b: ${enHexadecimal('particula', b)}`);
    expect(salida).toContain('mismos miembros: 1');
    expect(igualesSegunElTipo('particula', escribir('particula', [0x72, 7]), b)).toBe(true);
  });

  it('las letras de «caja» leídas con otros tipos', () => {
    const salida = salidaDe('cuatro-bytes', 'ejecutar');
    const caja = [...new TextEncoder().encode('caja'), 0, 0, 0, 0];
    expect(salida).toContain(`como int:       ${String(leer('int', caja)[0])}`);
    expect(salida).toContain(`como float:     ${leer('float', caja)[0]?.toPrecision(6) ?? ''}`);
  });

  it('dónde cae cada miembro de la ficha del ejercicio', () => {
    const { mide, miembros } = disponer([
      { nombre: 'a', escalar: 'char' },
      { nombre: 'b', escalar: 'double' },
      { nombre: 'c', escalar: 'char' },
    ]);
    const colocados = miembros.map(({ nombre, empieza }) => `${nombre} en ${String(empieza)}`).join(', ');
    expect(salidaDe('huecos', 'ejecutar')).toBe(`${colocados}\nsizeof: ${String(mide)}\n`);
  });

  it('el float que va detrás de otro tiene un bit más', () => {
    const detras = (valor: number): number | null | undefined => {
      const [primero = 0, segundo = 0, ...resto] = escribir('float', [valor]);
      const siguiente = primero === 255 ? [0, segundo + 1, ...resto] : [primero + 1, segundo, ...resto];
      return leer('float', siguiente)[0];
    };
    const salida = salidaDe('siguiente', 'ejecutar');
    expect(salida).toContain(`detrás de 1 va ${detras(1)?.toPrecision(9) ?? ''}`);
    expect(salida).toContain(`detrás de 16777216 va ${String(detras(16_777_216))}`);
  });
});
