import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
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

  it.each<readonly [fuente: string, errores: readonly string[]]>([
    ['sea a = 1 @ 2;', ['1:11 caracter-desconocido']],
    ['sea a = 1 @ 2;\nsea b = ;', ['1:11 caracter-desconocido', '2:9 falta-expresion']],
    // El rebote puede estar en otra línea, y en la misma puede haber un error que no tenga que ver.
    ['fn f() {\n  sea a = @\n  sea b = 1;\n}', ['2:11 caracter-desconocido']],
    ['sea a = 1 @; sea b = ;', ['1:11 caracter-desconocido', '1:22 falta-expresion']],
    ['fn f(t: Texto) {\n  si t == "a {\n    f(t);\n  }\n}', ['2:11 texto-sin-cerrar']],
    ['sea a = @;', ['1:9 caracter-desconocido']],
    ['@ = 1;', ['1:1 caracter-desconocido']],
    ['sea a = [1, 2];', ['1:9 corchete']],
    // Lo que se entiende no deja ningún hueco, así que lo de al lado es cierto.
    ['sea a = 1 && ;', ['1:11 simbolo-de-otro-lenguaje', '1:14 falta-expresion']],
    ['sea a = 1 // uno\nsea b = 2;', ['1:10 falta-punto-y-coma', '1:11 comentario-de-c']],
    // Y uno que señala un trozo largo habla de lo que está escrito.
    ['escribe("a"); @ escribe("b");', ['1:1 fuera-de-funcion', '1:15 caracter-desconocido']],
  ])('un error de léxico no arrastra los de sintaxis que rebotan en él: `%s`', (fuente, esperados) => {
    const escritos = analizar(fuente).errores.map(
      ({ codigo, tramo: { inicio } }) => `${inicio.linea}:${inicio.columna} ${codigo}`,
    );
    expect(escritos).toEqual(esperados);
  });

  it.each<readonly [fuente: string, codigos: readonly string[]]>([
    ['fn doble(n: Ent) { devuelve 2 * n; }\nsea a = doble(1);\nsea b = doble(2) + 1;', ['devuelve-de-mas']],
    ['fn f(a: Bool) { si a { devuelve 1; } devuelve 2; }', ['devuelve-de-mas']],
    ['fn principal() -> Ent { }', ['firma-de-principal']],
    ['fn principal() -> Ent { devuelve; }', ['firma-de-principal']],
    ['fn principal() { devuelve 1; }', ['devuelve-de-mas']],
    ['sea a = 1;\nfn f() { a = "x"; }', ['no-cambia']],
    ['fn f() { sea a = 1; a = "x"; }', ['no-cambia']],
    ['fn f() { var a = 1; a = "x"; }', ['no-coincide']],
    ['fn f() { s = 0; s = s + 1; escribe(texto(s)); }', ['sin-declarar']],
    ['fn f() { s; }\nfn g() { s; t; }', ['sin-declarar', 'sin-declarar', 'sin-declarar']],
    ['fn f() { i; para i en 0..1 {} i; i; }', ['sin-declarar', 'fuera-de-su-bloque']],
  ])('una causa da un solo error: `%s`', (fuente, codigos) => {
    expect(analizar(fuente).errores.map(({ codigo }) => codigo)).toEqual(codigos);
  });

  it('un nombre de otra función no se confunde con uno de un bloque cerrado', () => {
    const [error] = analizar('fn a() { sea print = 1; }\nfn b() { print("a"); }').errores;
    expect(error).toMatchObject({
      codigo: 'nombre-de-otro-lenguaje',
      arreglo: { rotulo: 'Escribir `escribe`' },
    });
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
  test.prop([revuelto], { numRuns: casos(500) })(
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

  test.prop([revuelto], { numRuns: casos(200) })('da siempre lo mismo', (fuente) => {
    expect(analizar(fuente).errores).toEqual(analizar(fuente).errores);
  });
});
