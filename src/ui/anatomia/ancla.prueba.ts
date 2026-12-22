import fc from 'fast-check';
import { expect, it } from 'vitest';
import { anclaDe } from './ancla.ts';

it('dice a qué pieza lleva la dirección', () => {
  expect(anclaDe('#cola-de-cargas')).toBe('cola-de-cargas');
  expect(anclaDe('#n%C3%BAcleo%2Falu')).toBe('núcleo/alu');
  expect(anclaDe('#')).toBe('');
  expect(anclaDe('')).toBe('');
});

it('una dirección mal escrita no detiene la página', () => {
  expect(anclaDe('#100%')).toBe('100%');
  fc.assert(
    fc.property(fc.string(), (texto) => {
      expect(anclaDe(`#${encodeURIComponent(texto)}`)).toBe(texto);
      expect(() => anclaDe(`#${texto}`)).not.toThrow();
    }),
  );
});
