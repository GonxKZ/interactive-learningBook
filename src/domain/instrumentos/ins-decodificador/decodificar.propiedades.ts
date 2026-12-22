import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { decodificar } from './decodificar.ts';
import type { Isa } from './tipos.ts';

const isa = fc.constantFrom<Isa>('x86-64', 'aarch64', 'riscv64');
const bytes = fc.array(fc.integer({ min: 0, max: 255 }), { maxLength: 20 });
const direccion = fc.bigInt({ min: 0n, max: 0xffff_ffff_ffffn });

describe('decodificar cualquier cosa', () => {
  test.prop([isa, bytes, direccion])('siempre contesta, y lo mismo dos veces', (cual, lista, donde) => {
    const lectura = decodificar(cual, lista, donde);
    expect(decodificar(cual, lista, donde)).toEqual(lectura);
    if (lectura.tipo === 'instruccion') {
      expect(lectura.largo).toBeLessThanOrEqual(lista.length);
      expect(lectura.hace).toMatch(/^\p{Lu}.*\.$/su);
      expect(`${lectura.texto}${lectura.hace}`).not.toMatch(/undefined|NaN|object|\?/u);
    } else {
      expect(lectura.motivo).toMatch(/^\p{Lu}.*\.$/su);
    }
  });

  test.prop([isa, bytes])('los campos cubren cada bit una sola vez', (cual, lista) => {
    const lectura = decodificar(cual, lista, 0n);
    if (lectura.tipo !== 'instruccion') return;
    const posiciones = lectura.campos.flatMap(({ tramos }) =>
      tramos.flatMap(({ alto, bajo }) => Array.from({ length: alto - bajo + 1 }, (_, lugar) => alto - lugar)),
    );
    expect(posiciones.toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: 8 * lectura.largo }, (_, lugar) => lugar),
    );
    // Y cada campo enseña los bits que de verdad hay en esas posiciones.
    const bits = lectura.campos.map((campo) => campo.bits).join('');
    expect(bits).toBe(posiciones.map((p) => String(((lista[p >> 3] ?? 0) >> (p & 7)) & 1)).join(''));
    expect(new Set(lectura.campos.map(({ id }) => id)).size).toBe(lectura.campos.length);
  });

  test.prop([isa, bytes, bytes])('lo que viene detrás no cambia la lectura', (cual, lista, detras) => {
    const lectura = decodificar(cual, lista, 0n);
    if (lectura.tipo === 'incompleta') return;
    expect(decodificar(cual, [...lista, ...detras], 0n)).toEqual(lectura);
  });

  test.prop([isa, bytes])('la longitud sale de los primeros bytes', (cual, lista) => {
    const lectura = decodificar(cual, lista, 0n);
    if (lectura.tipo !== 'instruccion') return;
    const largos = { 'x86-64': 15, aarch64: 4, riscv64: 4 };
    expect(lectura.largo).toBeGreaterThan(0);
    expect(lectura.largo).toBeLessThanOrEqual(largos[cual]);
    expect(decodificar(cual, lista.slice(0, lectura.largo - 1), 0n).tipo).toBe('incompleta');
  });
});
