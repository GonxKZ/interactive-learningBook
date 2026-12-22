import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { faltasDeTexto } from './texto.ts';

const codigo = fc.string({ minLength: 1 }).filter((texto) => !/[`\\]/u.test(texto));

test.prop([codigo])('lo que va dentro del código nunca es una falta', (dentro) => {
  expect(faltasDeTexto(`El hilo ejecuta \`${dentro}\` y sigue.`, 'frase')).toEqual([]);
});

test.prop([fc.string({ unit: 'grapheme' })])(
  'cualquier texto se puede revisar sin que falle nada',
  (texto) => {
    for (const forma of ['frase', 'rotulo', 'pregunta', 'nombre', 'valor'] as const) {
      for (const falta of faltasDeTexto(texto, forma)) expect(falta).not.toBe('');
    }
  },
);
