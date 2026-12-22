import { expect, it } from 'vitest';
import { enLlano } from './en-llano.ts';

it('quita las marcas y deja lo que se lee', () => {
  expect(enLlano('Una llamada a `printf`, **siempre** con [[bufer|su búfer]]')).toBe(
    'Una llamada a printf, siempre con su búfer',
  );
  expect(enLlano('Sin marcas')).toBe('Sin marcas');
});
