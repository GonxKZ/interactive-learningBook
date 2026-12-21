import { describe, expect, it } from 'vitest';
import { OBRAS } from '../../../../pruebas/editorial/obras.ts';
import { citaDe, enumerar } from './citar.ts';

const obra = (id: string) => {
  const encontrada = OBRAS.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(id);
  return encontrada;
};

describe('enumerar en español', () => {
  it('une con comas y una «y» final', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['Ritchie'])).toBe('Ritchie');
    expect(enumerar(['Kernighan', 'Ritchie'])).toBe('Kernighan y Ritchie');
    expect(enumerar(['Matsakis', 'Faria', 'Turner'])).toBe('Matsakis, Faria y Turner');
  });

  it('cambia la «y» por «e» ante el sonido i', () => {
    expect(enumerar(['Thomas Köppe', 'ISO/IEC JTC1/SC22/WG21'])).toBe(
      'Thomas Köppe e ISO/IEC JTC1/SC22/WG21',
    );
    expect(enumerar(['Ana', 'Hilda'])).toBe('Ana e Hilda');
    expect(enumerar(['Ana', 'Hierro'])).toBe('Ana y Hierro');
  });
});

describe('la cita para copiar', () => {
  it('autores, año, título y dirección, con el lugar en medio si se conoce', () => {
    const cita = citaDe(obra('05-1993-ritchie-hopl2-development-of-c-language-pdf'));
    expect(cita).toEqual({
      antes: 'Dennis M. Ritchie (1993). The Development of the C Language (PDF)',
      despues: '. https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.pdf',
    });
  });

  it('una obra reeditada dice el año de la edición y el de la primera', () => {
    expect(citaDe(obra('com-1988-kernighan-ritchie-c-2ed')).antes).toBe(
      'Brian W. Kernighan y Dennis M. Ritchie (1988; primera edición, 1978). The C Programming Language (2nd Edition, ANSI C)',
    );
  });
});
