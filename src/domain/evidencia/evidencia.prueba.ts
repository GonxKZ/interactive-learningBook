import { describe, expect, it } from 'vitest';
import { cumple } from './evidencia.ts';
import type { Expectativa, ResultadoDePaso } from './evidencia.ts';

const paso = (cambios: Partial<ResultadoDePaso> = {}): ResultadoDePaso => ({
  id: 'p',
  orden: './p',
  codigoDeSalida: 0,
  senal: null,
  salida: '',
  errores: '',
  ...cambios,
});
const bien = paso({ salida: 'hola\n2 2\n' });
const conAviso = paso({ errores: "warning: 'x' is used uninitialized" });
const fallo = paso({ codigoDeSalida: 1, errores: 'error: expected ;' });
const muerto = paso({ codigoDeSalida: null, senal: 'SIGSEGV' });

describe('¿ha ocurrido lo que el autor esperaba?', () => {
  const casos: readonly (readonly [
    string,
    Expectativa,
    readonly ResultadoDePaso[],
    readonly ResultadoDePaso[],
  ])[] = [
    ['éxito sin más', { clase: 'exito' }, [bien, conAviso], [fallo, muerto]],
    ['éxito con un texto', { clase: 'exito', salida: { contiene: '2 2' } }, [bien], [paso(), fallo]],
    [
      'éxito con un patrón, línea a línea',
      { clase: 'exito', salida: { patron: String.raw`^\d \d$` } },
      [bien],
      [paso({ salida: 'son 2 2 en total' }), paso({ codigoDeSalida: 1, salida: '2 2' })],
    ],
    [
      'un aviso',
      { clase: 'avisa', diagnostico: 'uninitialized' },
      [conAviso, paso({ salida: 'note: uninitialized' })],
      [bien, paso({ codigoDeSalida: 1, errores: 'uninitialized' })],
    ],
    [
      'no compila',
      { clase: 'no-compila', diagnostico: 'expected ;' },
      [fallo, paso({ codigoDeSalida: 1, salida: 'expected ;' })],
      [
        paso({ errores: 'expected ;' }),
        paso({ codigoDeSalida: 1, errores: 'otra cosa' }),
        paso({ codigoDeSalida: null, senal: 'SIGSEGV', errores: 'expected ;' }),
      ],
    ],
    [
      'no enlaza',
      { clase: 'no-enlaza', diagnostico: 'undefined reference' },
      [paso({ codigoDeSalida: 1, errores: 'undefined reference to `f`' })],
      [paso({ errores: 'undefined reference' }), fallo],
    ],
    ['un código de salida', { clase: 'termina-con', codigo: 1 }, [fallo], [bien, muerto]],
    [
      'un código y una salida',
      { clase: 'termina-con', codigo: 3, salida: { contiene: 'tres' } },
      [paso({ codigoDeSalida: 3, salida: 'tres' })],
      [paso({ codigoDeSalida: 3 }), paso({ salida: 'tres' })],
    ],
    [
      'una señal',
      { clase: 'muere-por', senal: 'SIGSEGV' },
      [muerto],
      [bien, paso({ codigoDeSalida: null, senal: 'SIGABRT' })],
    ],
    [
      'una herramienta, aunque el programa siga adelante',
      { clase: 'detectado-por', herramienta: 'valgrind', aviso: 'Invalid read' },
      [paso({ errores: '== Invalid read of size 4' }), paso({ codigoDeSalida: 1, errores: 'Invalid read' })],
      [bien, fallo],
    ],
  ];

  it.each(casos)('%s', (_, expectativa, conformes, disconformes) => {
    for (const resultado of conformes) expect(cumple(expectativa, resultado)).toBe(true);
    for (const resultado of disconformes) expect(cumple(expectativa, resultado)).toBe(false);
  });
});
