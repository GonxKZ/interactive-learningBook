import { expect, it } from 'vitest';
import { titularHtml } from './titular.ts';

it('aparta lo que va junto y escapa el resto', () => {
  expect(titularHtml('Un Cortex-M4 & <2 ns>')).toBe(
    'Un <span class="entero">Cortex-M4</span> &amp; <span class="entero">&lt;2 ns&gt;</span>',
  );
  expect(titularHtml('Qué es un proceso')).toBe('Qué es un proceso');
});
