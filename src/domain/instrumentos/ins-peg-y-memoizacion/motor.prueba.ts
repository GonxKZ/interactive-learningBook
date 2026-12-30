import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { leer } from './lectura.ts';
import { lecturaDe, motor, ver } from './motor.ts';
import type { Estado } from './motor.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/analisis-sintactico/de-l/resultados.json', 'utf8')));
/** Los renglones de la tabla del capítulo: paréntesis, sin memoria y con ella. */
const TABLA = (pasos.find(({ id }) => id === 'cuantas')?.salida ?? '')
  .trimEnd()
  .split('\n')
  .slice(1)
  .map((renglon) => renglon.trim().split(/\s+/u).map(Number));

describe('leer', () => {
  it.each(TABLA.flatMap((fila) => (fila.length === 3 && (fila[1] ?? 0) < 20_000 ? [fila] : [])))(
    'con %i paréntesis hace las llamadas de la tabla del capítulo: %i y %i',
    (parentesis = 0, sin, con) => {
      const texto = `${'('.repeat(parentesis)}1${')'.repeat(parentesis)}`;
      expect(leer(texto, false).llamadas).toBe(sin);
      expect(leer(texto, true)).toMatchObject({ llamadas: con, fin: texto.length });
    },
  );

  it.each([
    ['1+2<3', 5],
    ['(1or2)and3', 10],
    ['1<', 1],
    ['(1', null],
    ['', null],
  ])('de «%s» llega hasta la letra %s', (texto, fin) => {
    expect(leer(texto, true).fin).toBe(fin);
    expect(leer(texto, false).fin).toBe(fin);
  });

  it('dice quién tira lo leído, y qué le faltaba', () => {
    const tirados = leer('1', false).vueltas.flatMap(({ regla, seTira }) =>
      seTira === null ? [] : [`${regla} · ${seTira.quien} sin ${seTira.falta}`],
    );
    expect(tirados.slice(0, 3)).toEqual([
      'suma · comparacion sin <',
      'comparacion · conjuncion sin and',
      'suma · comparacion sin <',
    ]);
  });
});

describe('el motor', () => {
  const al = (texto: string, conApuntes: boolean, hechas: number): Estado => ({ texto, conApuntes, hechas });

  it('acabar llega hasta que la de más adentro deja de esperar', () => {
    const { estado } = motor.reducir(al('(1)', false, 1), 'acabar');
    expect(ver(al('(1)', false, 1)).esperan.at(-1)).toEqual({ regla: 'suma', letra: 1 });
    expect(ver(estado).ultima).toMatchObject({ regla: 'suma', letra: 1 });
  });

  it('al final, cada casilla dice las veces que se ha hecho', () => {
    const hechas = (conApuntes: boolean): readonly number[] => {
      const { vueltas } = lecturaDe({ texto: '(1)', conApuntes });
      return ver(al('(1)', conApuntes, vueltas.length)).casillas.map(({ hecha }) => hecha);
    };
    expect(hechas(false)).toEqual([1, 8, 2, 16, 4, 32, 8, 64, 8, 64]);
    expect(hechas(true)).toEqual(Array.from({ length: 10 }, () => 1));
  });
});
