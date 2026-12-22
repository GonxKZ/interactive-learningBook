import { describe, expect, test } from 'vitest';
import { conMillares } from './millares.ts';

describe('conMillares', () => {
  test.each([
    ['0', '0'],
    ['999', '999'],
    ['4096', '4096'],
    ['16384', '16\u202F384'],
    ['123456', '123\u202F456'],
    ['1234567', '1\u202F234\u202F567'],
  ])('%s se escribe «%s»', (cifras, escrito) => {
    expect(conMillares(cifras)).toBe(escrito);
  });
});
