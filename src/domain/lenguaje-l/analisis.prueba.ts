import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { analizarMarcado } from '../texto/marcado.ts';
import { fraseDe } from './_pruebas/frases.ts';
import { analizar } from './analisis.ts';
import { ETAPAS, aplicarArreglo, escribirError } from './errores.ts';
import * as programas from './programas.ts';

describe('los programas del libro', () => {
  it.each(Object.entries(programas))('%s no tiene errores', (_, fuente) => {
    const { comprobado, errores, nombres, tipos, texto } = analizar(fuente);
    expect(errores).toEqual([]);
    expect(comprobado).toMatchObject({ texto, nombres, tipos });
  });
});

describe('las etapas', () => {
  it('no se buscan nombres ni tipos si el programa está mal escrito', () => {
    const { nombres, tipos, comprobado, errores } = analizar('sea a = b\nsea c = 1;');
    expect([nombres, tipos, comprobado]).toEqual([null, null, null]);
    expect(errores.map(({ etapa }) => etapa)).toEqual(['sintaxis']);
    expect(analizar('sea a = 01 + b;').nombres).toBeNull();
  });

  it('un error de léxico no arrastra errores de sintaxis de su misma línea', () => {
    expect(analizar('sea a = 1 @ 2;').errores.map(({ codigo }) => codigo)).toEqual(['caracter-desconocido']);
    expect(analizar('sea a = 1 @ 2;\nsea b = ;').errores.map(({ codigo }) => codigo)).toEqual([
      'caracter-desconocido',
      'falta-expresion',
    ]);
  });

  it('los errores de nombres y de tipos salen juntos y en el orden del texto', () => {
    const { errores } = analizar('sea a = 1 + "a";\nsea b = c;\nsea d: Texto = 1;');
    expect(errores.map(({ etapa, tramo }) => [etapa, tramo.inicio.linea])).toEqual([
      ['tipos', 1],
      ['nombres', 2],
      ['tipos', 3],
    ]);
  });
});

/** Trozos de programas buenos, mezclados con otros que no lo son. */
const revuelto = fc
  .array(
    fc.oneof(
      { weight: 3, arbitrary: fraseDe('sentencia').map((lexemas) => lexemas.join(' ')) },
      { weight: 2, arbitrary: fraseDe('declaracion').map((lexemas) => lexemas.join(' ')) },
      fc.constantFrom(
        'fn f(a: Ent) {',
        '}',
        'sea a = 1;',
        'var x = 2.0;',
        'while a {',
        'a++;',
        'if x = 1 {}',
        '"',
      ),
      fc.string({ unit: 'grapheme', maxLength: 12 }),
    ),
    { maxLength: 8 },
  )
  .map((trozos) => trozos.join('\n'));

describe('cualquier texto', () => {
  test.prop([revuelto], { numRuns: 500 })(
    'acaba en un programa comprobado o en errores bien explicados',
    (fuente) => {
      const { texto, errores, comprobado } = analizar(fuente);
      expect(comprobado === null).toBe(errores.length > 0);
      for (const error of errores) {
        expect(ETAPAS).toContain(error.etapa);
        expect(error.tramo.fin.indice).toBeLessThanOrEqual(texto.length);
        expect(escribirError(texto, error)).not.toMatch(/undefined|NaN|\[object/u);
        for (const frase of [error.mensaje, error.motivo, error.sugerencia, error.arreglo?.rotulo ?? '']) {
          expect(analizarMarcado(frase).errores).toEqual([]);
        }
        if (error.arreglo !== null) expect(aplicarArreglo(texto, error.arreglo)).not.toBe(texto);
      }
    },
  );

  test.prop([revuelto], { numRuns: 200 })('da siempre lo mismo', (fuente) => {
    expect(analizar(fuente).errores).toEqual(analizar(fuente).errores);
  });
});
