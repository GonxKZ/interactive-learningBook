import { describe, expect, it } from 'vitest';
import { tintaDe } from './tinta.ts';

/** Lo que mide cada texto con las fuentes del libro, en partes del tamaño de la letra, sacado de sus tablas. */
const MEDIDOS = [
  ['Hola, mundo', 5.274, 5.5],
  ['16 bytes', 3.481, 4],
  ['Descodificador de filas', 9.489, 11.5],
  ['una línea, 64 bytes', 7.68, 9.5],
  ['0,75 V', 2.6, 3],
  ['Accept: */*', 4.503, 5.5],
  ['5', 0.524, 0.5],
  ['WMMW', 3.292, 2],
  ['página', 2.829, 3],
] as const;
/** La letra mide 0,86 veces el alto del renglón, que es el `cuerpo`. */
const PARTE = 0.86;

describe('lo que ocupa la tinta de un letrero', () => {
  it.each(MEDIDOS)('«%s» no se queda corto ni se pasa de largo', (texto, deInterfaz, deCodigo) => {
    const { ancho } = tintaDe(texto, 'interfaz');
    expect(ancho).toBeGreaterThanOrEqual(deInterfaz * PARTE);
    expect(ancho).toBeLessThan(deInterfaz * PARTE * 1.16);
    expect(tintaDe(texto, 'codigo').ancho).toBeCloseTo(deCodigo * PARTE, 9);
  });

  it('de lo que no se sabe se piensa lo más', () => {
    expect(tintaDe('→', 'codigo').ancho).toBeCloseTo(PARTE, 9);
    expect(tintaDe('∞', 'interfaz').ancho).toBeCloseTo(PARTE, 9);
    expect(tintaDe('😀', 'interfaz').ancho).toBeCloseTo(PARTE, 9);
  });

  it('por debajo de la línea solo hay tinta si alguna letra baja', () => {
    const sinRabo = tintaDe('0100', 'codigo');
    const conRabo = tintaDe('pág', 'codigo');
    expect(sinRabo.baja).toBeCloseTo(0.303, 2);
    expect(conRabo.baja).toBeCloseTo(0.48, 2);
    for (const texto of ['(x)', 'a, b', 'Ç', '¿', 'y'])
      expect(tintaDe(texto, 'interfaz').baja).toBe(conRabo.baja);
  });

  it('y por arriba, más si hay una mayúscula con tilde o un paréntesis', () => {
    const normal = tintaDe('línea 64', 'interfaz');
    const alta = tintaDe('Índice', 'interfaz');
    expect(normal.sube).toBeCloseTo(0.355, 2);
    expect(alta.sube).toBeCloseTo(0.553, 2);
    expect(tintaDe('f(x)', 'codigo').sube).toBeGreaterThan(normal.sube);
  });
});
