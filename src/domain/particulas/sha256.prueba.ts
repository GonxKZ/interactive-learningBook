import { describe, expect, it } from 'vitest';
import { sha256, sha256Ascii } from './sha256.ts';

const ascii = (texto: string): Uint8Array => Uint8Array.from(texto, (letra) => letra.charCodeAt(0));

describe('SHA-256', () => {
  // Los resúmenes esperados los da `sha256sum` de GNU coreutils para los mismos bytes.
  it.each([
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    ],
  ])('el resumen de «%s» es el de sha256sum', (texto, esperado) => {
    expect(sha256(ascii(texto))).toBe(esperado);
  });

  it('un millón de letras a, que ocupan muchos bloques, da el resumen de sha256sum', () => {
    expect(sha256(new Uint8Array(1_000_000).fill(0x61))).toBe(
      'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0',
    );
  });

  it('no modifica los bytes que recibe', () => {
    const bytes = ascii('abc');
    sha256(bytes);
    expect([...bytes]).toEqual([0x61, 0x62, 0x63]);
  });

  it('resume texto ASCII exactamente igual que sobre sus bytes', () => {
    expect(sha256Ascii('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Ascii('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });
});
