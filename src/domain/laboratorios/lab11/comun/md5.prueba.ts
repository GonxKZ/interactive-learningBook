import { describe, expect, it } from 'vitest';
import { md5, md5EnHexadecimal } from './md5.ts';

describe('md5', () => {
  // Los siete casos del apéndice A.5 del RFC 1321.
  it.each([
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', 'd174ab98d277d9f5a5611c2c9f419d9f'],
    [
      '12345678901234567890123456789012345678901234567890123456789012345678901234567890',
      '57edf4a22be3c955ac49da2e2107b67a',
    ],
  ])('da el resumen del RFC para «%s»', (texto, resumen) => {
    expect(md5EnHexadecimal(texto)).toBe(resumen);
  });

  it('da cuatro palabras sin signo, y la primera son los cuatro primeros bytes al revés', () => {
    expect(md5('')).toEqual([0xd98c1dd4, 0x04b2008f, 0x980980e9, 0x7e42f8ec]);
  });
});
