import { describe, expect, it } from 'vitest';
import type { IdPolitica } from './analizador.ts';
import { avisa, evaluar, IDS_DE_POLITICA } from './analizador.ts';
import { BATERIA } from './bateria.ts';
import { entradaQueFalla, escribirFuncion } from './funcion.ts';

const buscar = (id: string) => {
  const funcion = BATERIA.find((una) => una.id === id);
  if (funcion === undefined) throw new Error(`falta ${id}`);
  return funcion;
};
const cuentas = (politica: IdPolitica) => {
  const { falsosPositivos, falsosNegativos, aciertos } = evaluar(politica, BATERIA);
  return { fp: falsosPositivos.length, fn: falsosNegativos.length, aciertos };
};

describe('la batería', () => {
  it('son doce funciones con nombres distintos, y fallan la mitad', () => {
    expect(BATERIA).toHaveLength(12);
    expect(new Set(BATERIA.map(({ id }) => id)).size).toBe(12);
    expect(BATERIA.filter((funcion) => entradaQueFalla(funcion) !== null)).toHaveLength(6);
  });

  it('abrigo es la del capítulo, línea a línea, y está bien', () => {
    expect(entradaQueFalla(buscar('abrigo'))).toBeNull();
    expect(escribirFuncion(buscar('abrigo'))).toBe(
      [
        'int abrigo(int grados) {',
        '    int capas;',
        '    if (grados < 15) {',
        '        capas = 2;',
        '    }',
        '    if (grados < 15) {',
        '        return capas;',
        '    }',
        '    return 0;',
        '}',
      ].join('\n'),
    );
  });

  it('de las que fallan se sabe con qué entrada', () => {
    expect(entradaQueFalla(buscar('descuento'))).toEqual({ edad: 18 });
  });
});

describe('cada manera de decidir', () => {
  it('avisar siempre no deja pasar ninguna y se queja de las seis buenas', () => {
    expect(cuentas('avisa-siempre')).toEqual({ fp: 6, fn: 0, aciertos: 6 });
  });

  it('callar siempre hace lo contrario', () => {
    expect(cuentas('calla-siempre')).toEqual({ fp: 0, fn: 6, aciertos: 6 });
  });

  it('contar todos los caminos no deja pasar ninguna y se queja de abrigo', () => {
    expect(cuentas('todos-los-caminos').fn).toBe(0);
    expect(avisa('todos-los-caminos', buscar('abrigo'))).toBe(true);
  });

  it('comparar las condiciones deja en paz a abrigo, y no a la que pregunta con otra función', () => {
    expect(avisa('compara-condiciones', buscar('abrigo'))).toBe(false);
    expect(avisa('compara-condiciones', buscar('abrigo-con-funcion'))).toBe(true);
    expect(cuentas('compara-condiciones').fn).toBe(0);
  });

  it('avisar solo con seguridad no se queja de ninguna buena y deja pasar algunas malas', () => {
    expect(cuentas('solo-seguro').fp).toBe(0);
    expect(cuentas('solo-seguro').fn).toBeGreaterThan(0);
  });

  it('ejecutar una prueba no se equivoca nunca al avisar', () => {
    expect(cuentas('una-ejecucion').fp).toBe(0);
    expect(cuentas('una-ejecucion').fn).toBeGreaterThan(0);
  });

  it('la que lleva las respuestas apuntadas acierta las doce', () => {
    expect(cuentas('respuestas-apuntadas')).toEqual({ fp: 0, fn: 0, aciertos: 12 });
  });

  it('salvo ella, ninguna llega a cero y cero', () => {
    for (const politica of IDS_DE_POLITICA) {
      if (politica === 'respuestas-apuntadas') continue;
      const { fp, fn } = cuentas(politica);
      expect(fp + fn, politica).toBeGreaterThan(0);
    }
  });
});
