import { expect, it } from 'vitest';
import { numeroEscrito } from './numeros.ts';

it('los números de cinco cifras o más se separan de tres en tres', () => {
  const escritos = [0, 999, 9999, 10_000, 123_456, 1_000_000, -9999, -25_000].map(numeroEscrito);
  expect(escritos).toEqual([
    ...['0', '999', '9999', '10\u202F000', '123\u202F456', '1\u202F000\u202F000', '-9999', '-25\u202F000'],
  ]);
});
