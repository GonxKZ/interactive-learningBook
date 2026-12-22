import { describe, expect, it } from 'vitest';
import { nombrado } from './_pruebas/libro-pequeno.ts';
import { escribirIndice, leerIndice } from './formato.ts';
import { REGLA, idDelTitulo } from './indice.ts';

describe('el identificador que sale de un título', () => {
  it('como el que pone Astro a un titular: con tildes y un guion por espacio', () => {
    expect(idDelTitulo(REGLA.comoTitular, '¿Qué es, y para qué?')).toBe('qué-es-y-para-qué');
    expect(idDelTitulo(REGLA.comoTitular, 'A  dos_espacios-y')).toBe('a--dos_espacios-y');
  });

  it('como el que se escribe a mano: sin tildes ni signos, ni guiones de más', () => {
    expect(idDelTitulo(REGLA.aMano, '¿Qué es, y -- para qué?')).toBe('que-es-y-para-que');
    expect(idDelTitulo(REGLA.aMano, '(C++) 11')).toBe('c-11');
  });

  it('o con sus primeras palabras, o ninguno', () => {
    expect(idDelTitulo(REGLA.aparte + 2, '«La tabla» de páginas')).toBe('la-tabla');
    expect(idDelTitulo(REGLA.aparte, 'La tabla')).toBeNull();
  });
});

describe('leer una entrada', () => {
  const indice = leerIndice(
    escribirIndice([
      nombrado('capitulo:tlb', 'La TLB', { alias: ['2·8'], contexto: 'Capítulo 2·8' }),
      nombrado('seccion:tlb#dentro', 'Dentro', { contexto: '2·8 La TLB' }),
      nombrado('recurso:x', 'Atlas', { datos: ['Kilburn', '1962', '1961'], contexto: 'Kilburn, 1962' }),
    ]),
  );

  it('su identificador y su contexto se vuelven a armar con los de lo que la contiene', () => {
    expect(indice.elemento(1)).toBe('seccion:tlb#dentro');
    expect([0, 1, 2].map((posicion) => indice.contexto(posicion))).toEqual([
      'Capítulo 2·8',
      '2·8 La TLB',
      'Kilburn, 1962',
    ]);
  });

  it('una que no existe es un error que dice cuál', () => {
    expect(() => indice.elemento(3)).toThrow('ninguna entrada 3');
    expect(() => indice.contexto(-1)).toThrow('ninguna entrada -1');
  });
});
