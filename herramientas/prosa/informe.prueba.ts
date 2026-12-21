import type { Hallazgo } from '#dominio/prosa/documento.ts';
import { describe, expect, it } from 'vitest';
import { aJson, aTexto, lineaYColumna, type Revisado } from './informe.ts';

describe('línea y columna', () => {
  it('cuenta desde uno, y la columna vuelve a uno tras cada salto de línea', () => {
    const fuente = 'ab\ncd\n\nef';
    expect(lineaYColumna(fuente, 0)).toEqual({ linea: 1, columna: 1 });
    expect(lineaYColumna(fuente, 1)).toEqual({ linea: 1, columna: 2 });
    expect(lineaYColumna(fuente, 3)).toEqual({ linea: 2, columna: 1 });
    expect(lineaYColumna(fuente, 7)).toEqual({ linea: 4, columna: 1 });
  });
});

const hallazgo = (
  regla: string,
  gravedad: 'error' | 'aviso',
  inicio: number,
  fin: number,
  mensaje: string,
): Hallazgo => ({
  regla,
  gravedad,
  inicio,
  fin,
  fragmento: 'x'.repeat(fin - inicio),
  mensaje,
});

const revisados: Revisado[] = [
  {
    ruta: 'contenido/v2/uno.mdx',
    fuente: 'Primera línea.\nOtra con algo.',
    hallazgos: [
      hallazgo('resumen', 'error', 15, 19, '«Otra» resume lo dicho.'),
      hallazgo('triada', 'aviso', 20, 24, 'Tres cualidades.'),
    ],
  },
  { ruta: 'contenido/v2/dos.mdx', fuente: 'Nada.', hallazgos: [] },
];

const arreglos = new Map([
  ['resumen', 'Bórralo.'],
  ['triada', 'Quédate con una.'],
]);

describe('informe para leer', () => {
  it('da cada hallazgo con su sitio, el resumen de la cuenta y cómo se arregla cada regla', () => {
    expect(aTexto(revisados, arreglos)).toBe(
      [
        'contenido/v2/uno.mdx:2:1  error  resumen',
        '    «xxxx»',
        '    «Otra» resume lo dicho.',
        '',
        'contenido/v2/uno.mdx:2:6  aviso  triada',
        '    «xxxx»',
        '    Tres cualidades.',
        '',
        '1 error y 1 aviso en 1 de 2 archivos.',
        '',
        'Cómo se arregla:',
        '  resumen: Bórralo.',
        '  triada: Quédate con una.',
        '',
      ].join('\n'),
    );
  });

  it('acorta los fragmentos largos y dice cuándo no hay nada', () => {
    const largo: Revisado = {
      ruta: 'a.md',
      fuente: 'y'.repeat(200),
      hallazgos: [{ ...hallazgo('triada', 'aviso', 0, 200, 'Largo.'), fragmento: 'y'.repeat(200) }],
    };
    expect(aTexto([largo], arreglos).split('\n')[1]).toBe(`    «${'y'.repeat(100)}…»`);
    expect(aTexto([{ ruta: 'a.md', fuente: '', hallazgos: [] }], arreglos)).toBe(
      'Ningún error ni aviso en 1 archivo.\n',
    );
  });

  it('cuenta en plural', () => {
    const muchos: Revisado = {
      ruta: 'a.md',
      fuente: 'abcdef',
      hallazgos: [
        hallazgo('resumen', 'error', 0, 1, 'a'),
        hallazgo('resumen', 'error', 1, 2, 'b'),
        hallazgo('triada', 'aviso', 2, 3, 'c'),
        hallazgo('triada', 'aviso', 3, 4, 'd'),
      ],
    };
    expect(aTexto([muchos], arreglos)).toContain('2 errores y 2 avisos en 1 de 1 archivo.');
  });
});

describe('informe en JSON', () => {
  it('da cada hallazgo con su ruta, su sitio de principio a fin y el arreglo de la regla', () => {
    expect(JSON.parse(aJson(revisados, arreglos))).toEqual({
      archivos: 2,
      errores: 1,
      avisos: 1,
      hallazgos: [
        {
          ruta: 'contenido/v2/uno.mdx',
          linea: 2,
          columna: 1,
          lineaFinal: 2,
          columnaFinal: 5,
          regla: 'resumen',
          gravedad: 'error',
          fragmento: 'xxxx',
          mensaje: '«Otra» resume lo dicho.',
          arreglo: 'Bórralo.',
        },
        {
          ruta: 'contenido/v2/uno.mdx',
          linea: 2,
          columna: 6,
          lineaFinal: 2,
          columnaFinal: 10,
          regla: 'triada',
          gravedad: 'aviso',
          fragmento: 'xxxx',
          mensaje: 'Tres cualidades.',
          arreglo: 'Quédate con una.',
        },
      ],
    });
  });
});
