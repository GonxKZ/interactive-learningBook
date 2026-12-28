import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { FUNCIONES } from './estado.ts';
import type { Funcion } from './estado.ts';
import { examinar } from './piezas.ts';
import { enSuLugar, loQuePasa, quienPone } from './reglas.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/semantica-de-valor/ciento-veintiocho/resultados.json', 'utf8')));

const DICE = { nace: 'si', copia: 'copia', mueve: 'mueve', muere: '', 'no-compila': '-' } as const;

describe('las ciento veintiocho combinaciones', () => {
  it.each(['gcc', 'clang'])('dan lo mismo que con %s', (paso) => {
    const renglones =
      pasos
        .find(({ id }) => id === paso)
        ?.salida.trimEnd()
        .split('\n') ?? [];
    expect(renglones).toHaveLength(128);
    for (const renglon of renglones) {
      const [numeros = ''] = renglon.split(' ');
      const declaradas = FUNCIONES.filter((_, i) => numeros.charAt(i) === '1');
      const segunLasReglas = (['defecto', 'copia', 'asigna-copia', 'mueve', 'asigna-mueve'] as const).map(
        (funcion) => DICE[loQuePasa(funcion, declaradas)],
      );
      expect([numeros, ...segunLasReglas].join(' ')).toBe(renglon);
    }
  });
});

describe('quién la pone', () => {
  const con = (...declaradas: readonly Funcion[]) =>
    (['copia', 'asigna-copia', 'mueve', 'asigna-mueve'] as const).map((funcion) =>
      quienPone(funcion, declaradas),
    );

  it('sin declarar nada, el compilador', () => {
    expect(new Set(con())).toEqual(new Set(['compilador']));
  });

  it('con un destructor faltan los movimientos, y se usan las copias', () => {
    expect(con('destructor')).toEqual(['compilador', 'compilador', 'no-esta', 'no-esta']);
    expect(enSuLugar('asigna-mueve', ['destructor'])).toBe('asigna-copia');
  });

  it('con un movimiento, las copias quedan eliminadas', () => {
    expect(con('mueve')).toEqual(['eliminada', 'eliminada', 'tu', 'no-esta']);
  });

  it('una copia eliminada no falta, y un movimiento sí', () => {
    const dice = (funcion: string) => examinar({ declaradas: ['mueve'], miradas: 6 }, funcion)?.explicacion;
    expect(dice('funcion-copia')).toBe(
      'Está declarada y no se puede usar, porque se ha declarado el constructor de movimiento.',
    );
    expect(dice('funcion-asigna-mueve')).toBe('Falta, porque se ha declarado el constructor de movimiento.');
  });

  it('con las cinco, no pone ninguna', () => {
    expect(new Set(con('destructor', 'copia', 'asigna-copia', 'mueve', 'asigna-mueve'))).toEqual(
      new Set(['tu']),
    );
  });
});
