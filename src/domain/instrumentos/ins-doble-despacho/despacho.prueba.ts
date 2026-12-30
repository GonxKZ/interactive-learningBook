import { describe, expect, it } from 'vitest';
import {
  casilla,
  clasesDe,
  CUENTA,
  dondeAcaba,
  escrito,
  hayQueAbrir,
  MANERAS,
  operacionesDe,
  valeEl,
} from './despacho.ts';
import type { Ampliada } from './despacho.ts';

const NADA: Ampliada = { conNegada: false, conCuenta: false };
const OTRA_OPERACION: Ampliada = { ...NADA, conCuenta: true };
const OTRA_CLASE: Ampliada = { ...NADA, conNegada: true };

describe('la cuenta', () => {
  it('es la del capítulo y vale lo mismo', () => {
    expect(escrito(CUENTA.length)).toBe('((1 + x) * (3 - 4))');
    expect(valeEl(0)).toBe(-3);
    expect([0, 1, 4].map(dondeAcaba)).toEqual([6, 3, 6]);
  });

  it('se va escribiendo según se llega a cada nodo', () => {
    expect(CUENTA.map((_, i) => escrito(i + 1))).toEqual([
      '(',
      '((',
      '((1 + ',
      '((1 + x) * ',
      '((1 + x) * (',
      '((1 + x) * (3 - ',
      '((1 + x) * (3 - 4))',
    ]);
  });
});

describe('qué hay que tocar para añadir algo', () => {
  // La tabla «Qué hay que tocar para añadir algo» del capítulo.
  it('una operación nueva', () => {
    expect(hayQueAbrir('en-cada-clase', OTRA_OPERACION)).toEqual(['numero', 'variable', 'binaria']);
    expect(hayQueAbrir('visitante', OTRA_OPERACION)).toEqual([]);
    expect(hayQueAbrir('variante', OTRA_OPERACION)).toEqual([]);
  });

  it('una clase de nodo nueva', () => {
    expect(hayQueAbrir('en-cada-clase', OTRA_CLASE)).toEqual([]);
    expect(hayQueAbrir('visitante', OTRA_CLASE)).toEqual(['evalua', 'escribe']);
    expect(hayQueAbrir('variante', OTRA_CLASE)).toEqual(['evalua', 'escribe']);
  });

  it('si no se añade nada, está todo escrito', () => {
    for (const manera of MANERAS) {
      expect(hayQueAbrir(manera, NADA)).toEqual([]);
      const estan = clasesDe(NADA).flatMap((clase) =>
        operacionesDe(NADA).map((operacion) => casilla(manera, NADA, clase, operacion)),
      );
      expect(estan).toEqual(Array.from({ length: 6 }, () => 'escrita'));
      expect(casilla(manera, NADA, 'negada', 'evalua')).toBeNull();
      expect(casilla(manera, NADA, 'numero', 'cuenta')).toBeNull();
    }
  });

  it('con las dos cosas a la vez, la esquina va siempre en el archivo nuevo', () => {
    for (const manera of MANERAS)
      expect(casilla(manera, { conNegada: true, conCuenta: true }, 'negada', 'cuenta')).toBe('nueva');
  });
});
