import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { sentenciasDe } from './sentencias.ts';
import { textoDeTramo } from './trozo.ts';

/** Trozos de los que hay en un kernel, bien y mal puestos. */
const codigos = fc
  .array(
    fc.constantFrom(
      ...['int i = 0;', 'if (a > b)', 'for (int k = 0; k < n; k++)', '{', '}', '(', ')', ';', 'else', 'do'],
      ...[
        'f(i)',
        '[&](int k) { return k; }',
        '"}"',
        "'{'",
        '// nada {',
        '/* ñ */',
        '__global__ void f(int x) {',
      ],
      ...[' ', '  ', '\t', '\n', '\n', '\n'],
    ),
    { maxLength: 40 },
  )
  .map((trozos) => trozos.join(' '));
const punto = fc.record({ linea: fc.nat(25), columna: fc.nat(60) });

test.prop([codigos, punto, fc.array(punto, { maxLength: 3 })])(
  'un punto cualquiera da un trozo de código de verdad, o nada',
  (codigo, donde, otros) => {
    const tramo = sentenciasDe(codigo).delPunto(donde, otros);
    if (tramo === null) return;
    const texto = textoDeTramo(codigo, tramo);
    expect(texto).not.toBe('');
    expect(texto).toBe(texto.trim());
    expect(tramo.linea).toBe(donde.linea);
    expect(tramo.lineaFinal).toBeGreaterThanOrEqual(tramo.linea);
    expect(tramo.lineaFinal).toBeLessThanOrEqual(codigo.split('\n').length);
  },
);

test.prop([codigos, punto, punto])('con otro punto más allá, el trozo no crece', (codigo, donde, otro) => {
  const { delPunto } = sentenciasDe(codigo);
  const [solo, conOtro] = [delPunto(donde), delPunto(donde, [otro])];
  if (solo === null) expect(conOtro).toBeNull();
  if (solo === null || conOtro === null) return;
  expect(textoDeTramo(codigo, solo).startsWith(textoDeTramo(codigo, conOtro))).toBe(true);
});
