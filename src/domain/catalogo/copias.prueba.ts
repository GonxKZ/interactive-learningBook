import { describe, expect, it } from 'vitest';
import { ABIERTO, COPIA, DATOS, NORMA, SHA_B } from '../hipergrafo/_pruebas/datos.ts';
import { originalesDeLasCopias } from './copias.ts';

describe('la original de cada copia', () => {
  it('es la ficha original que comparte su archivo', () => {
    expect(originalesDeLasCopias(DATOS.obras)).toEqual(new Map([['libro-abierto-copia', 'libro-abierto']]));
  });

  it('no existe si ninguna de las fichas del archivo es la original', () => {
    const huerfana = { ...ABIERTO, is_canonical_sha_copy: false };
    expect(originalesDeLasCopias([huerfana, COPIA, NORMA]).size).toBe(0);
  });

  it('no se elige si hay dos candidatas', () => {
    const otra = { ...NORMA, sha256: SHA_B, shared_sha256_ids: ['libro-abierto', 'libro-abierto-copia'] };
    const copia = { ...COPIA, shared_sha256_ids: ['libro-abierto', 'norma-c'] };
    expect(originalesDeLasCopias([ABIERTO, copia, otra]).size).toBe(0);
  });

  it('ignora a las compañeras que no existen', () => {
    const copia = { ...COPIA, shared_sha256_ids: ['no-existe', 'libro-abierto'] };
    expect(originalesDeLasCopias([ABIERTO, copia])).toEqual(
      new Map([['libro-abierto-copia', 'libro-abierto']]),
    );
  });
});
