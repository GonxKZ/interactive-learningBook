import { describe, expect, it } from 'vitest';
import { cifra, cuantasObras, nombreDeRuta } from './nombres.ts';

describe('cifras y recuentos para leer', () => {
  it('separa los miles con un punto también en las de cuatro cifras', () => {
    expect(cifra(0)).toBe('0');
    expect(cifra(999)).toBe('999');
    expect(cifra(1753)).toBe('1.753');
    expect(cifra(1234567)).toBe('1.234.567');
  });

  it('dice cuántas obras hay, en singular, en plural o ninguna', () => {
    expect(cuantasObras(0)).toBe('Ninguna obra');
    expect(cuantasObras(1)).toBe('1 obra');
    expect(cuantasObras(1753)).toBe('1.753 obras');
  });
});

describe('nombre de una ruta', () => {
  it('quita el «Ruta N» del principio, con raya, guion o dos puntos', () => {
    expect(nombreDeRuta('Ruta 5 — Concurrencia de verdad')).toBe('Concurrencia de verdad');
    expect(nombreDeRuta('Ruta 10: Del silicio a la GPU')).toBe('Del silicio a la GPU');
    expect(nombreDeRuta('Ruta 2 - Hacia abajo')).toBe('Hacia abajo');
    expect(nombreDeRuta('Una ruta sin número')).toBe('Una ruta sin número');
  });
});
