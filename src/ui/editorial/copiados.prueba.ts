import { describe, expect, it } from 'vitest';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import { conSusMarcas, sinMarcas } from './copiados.ts';

describe('un texto copiado de una obra', () => {
  it('conserva las marcas del libro', () => {
    expect(conSusMarcas('§3.9, `-Wall`')).toBe('§3.9, `-Wall`');
    expect(sinMarcas('§1.2, *takeaway* 3')).toBe('§1.2, takeaway 3');
  });

  it.each([
    'p. 17, [K65]',
    'dirty_*',
    'What does #![no_std] mean?',
    '§4.3, que las escribe S* y R*',
    'a ` b',
  ])('deja como está lo que es de la obra: %s', (texto) => {
    expect(analizarMarcado(conSusMarcas(texto))).toEqual({
      errores: [],
      fragmentos: [{ clase: 'texto', texto }],
    });
    expect(sinMarcas(texto)).toBe(texto);
  });
});
