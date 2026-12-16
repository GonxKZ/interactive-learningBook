import { describe, expect, it } from 'vitest';
import { capitulo, volumen } from './_pruebas/plan.ts';
import { capitulosDe, numerar } from './capitulo.ts';

describe('plan de un capítulo', () => {
  it('lo que no se declara queda vacío, y lo declarado se respeta', () => {
    const { laminas, hitos, ...resto } = capitulo('tlb', { hitos: ['ms-1'] });
    expect([laminas, hitos]).toEqual([['lam-tlb'], ['ms-1']]);
    const { dialogaCon, seccionesOrigen, mitos, laboratorios, instrumentos, rayosx, lecturas } = resto;
    expect([dialogaCon, seccionesOrigen, mitos, laboratorios, instrumentos, rayosx, lecturas].flat()).toEqual(
      [],
    );
    expect([resto.hilos, resto.hiperaristas].flat()).toEqual([]);
  });
});

describe('numeración', () => {
  const [tlb, cache, gpu] = [capitulo('tlb'), capitulo('cache'), capitulo('gpu')] as const;

  it('el número es el lugar dentro del volumen', () => {
    const numeros = numerar([volumen(2, tlb, cache), volumen(8, gpu)]);
    expect([...numeros]).toEqual([
      ['tlb', { volumen: 2, numero: 1, etiqueta: '2·1' }],
      ['cache', { volumen: 2, numero: 2, etiqueta: '2·2' }],
      ['gpu', { volumen: 8, numero: 1, etiqueta: '8·1' }],
    ]);
  });

  it('insertar un capítulo cambia números, nunca nombres', () => {
    const plan = [volumen(2, capitulo('paginas'), tlb, cache)];
    expect(numerar(plan).get('tlb')?.etiqueta).toBe('2·2');
    expect(capitulosDe(plan)).toContain(tlb);
  });
});
