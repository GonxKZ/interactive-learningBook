import { describe, expect, it } from 'vitest';
import { separarNombres } from './nombres.ts';

/** El texto, con los nombres que no se parten entre corchetes. */
const conCorchetes = (texto: string): string =>
  separarNombres(texto)
    .map(({ texto: suyo, deUnaPieza }) => (deUnaPieza ? `[${suyo}]` : suyo))
    .join('');

describe('los nombres con guion', () => {
  it.each([
    'x86-64',
    'UTF-8',
    'RV64-I',
    'Cortex-M4',
    'Cortex-M',
    'DDR4-3200',
    'ISO-8859-1',
    '-O2',
    'C++-17',
    'RISC-V',
    'B+-Tree',
    'palabra-RAM',
    'NP-completo',
    'i7-2600K',
    'n-1',
    'n-i',
    '5.60519e-45',
    'árbol-B',
    '--frozen-lockfile',
  ])('«%s» es de una pieza', (nombre) => {
    expect(conCorchetes(nombre)).toBe(`[${nombre}]`);
    expect(conCorchetes(`Con ${nombre}, y (${nombre}).`)).toBe(`Con [${nombre}], y ([${nombre}]).`);
  });

  it.each([
    'Es un curso teórico-práctico.',
    'Lo escribió Kroah-Hartman.',
    'Está en https://example.org/x86-64/uno-2 y en www.example.org/UTF-8.',
    'Está en /usr/lib/x86-64/libc.',
    'Escribe a alguien-2@example.org.',
    'Un guion - suelto - y otro-',
    'Vale 5 y vale x86.',
    'un-nombre-tan-largo-que-no-cabe-1',
    '',
  ])('«%s» se queda como está', (texto) => {
    expect(conCorchetes(texto)).toBe(texto);
  });

  it('separa cada uno de lo que lo rodea', () => {
    expect(separarNombres('De x86-64/RISC-V a UTF-8')).toEqual([
      { texto: 'De ', deUnaPieza: false },
      { texto: 'x86-64', deUnaPieza: true },
      { texto: '/', deUnaPieza: false },
      { texto: 'RISC-V', deUnaPieza: true },
      { texto: ' a ', deUnaPieza: false },
      { texto: 'UTF-8', deUnaPieza: true },
    ]);
  });

  it('el más largo que no se parte tiene 24 letras', () => {
    const justo = `x-${'a'.repeat(22)}`;
    expect(conCorchetes(justo)).toBe(`[${justo}]`);
    expect(conCorchetes(`${justo}a`)).toBe(`${justo}a`);
  });
});
