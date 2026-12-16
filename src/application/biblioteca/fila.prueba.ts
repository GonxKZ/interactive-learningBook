import { describe, expect, it } from 'vitest';
import { SEIS_OBRAS } from './_pruebas/catalogos.ts';
import { autoresBreves, filaDe } from './fila.ts';
import { indexar } from './indice.ts';

describe('los autores de una fila', () => {
  it('nombra hasta tres y cuenta el resto', () => {
    expect(autoresBreves([])).toBe('');
    expect(autoresBreves(['Leslie Lamport'])).toBe('Leslie Lamport');
    expect(autoresBreves(['Ada', 'Bea'])).toBe('Ada y Bea');
    expect(autoresBreves(['Ada', 'Bea', 'Cai'])).toBe('Ada, Bea y Cai');
    expect(autoresBreves(['Ada', 'Bea', 'Cai', 'Dan'])).toBe('Ada, Bea, Cai y 1 más');
    expect(autoresBreves(Array.from({ length: 15 }, (_, k) => `Autor ${k + 1}`))).toBe(
      'Autor 1, Autor 2, Autor 3 y 12 más',
    );
  });
});

describe('lo que enseña cada fila de la lista', () => {
  const indice = indexar(SEIS_OBRAS);

  it('título, autores, año, tipo y la carpeta del original', () => {
    expect(filaDe(indice, 1)).toEqual({
      posicion: 1,
      id: 'lamport-1978',
      titulo: 'Time, Clocks, and the Ordering of Events',
      autores: 'Leslie Lamport',
      anio: 1978,
      edicion: null,
      tipo: 'Artículo',
      carpeta: 'Fundamentos',
      dePago: false,
    });
  });

  it('dice el año de la edición guardada cuando no es el de la primera', () => {
    expect(filaDe(indice, 3)).toMatchObject({ anio: 2020, edicion: 2024, carpeta: 'Concurrencia' });
  });

  it('marca como de pago una referencia comercial aunque su tipo sea libro', () => {
    expect(filaDe(indice, 4)).toMatchObject({ tipo: 'Libro', dePago: true });
    expect(filaDe(indice, 0)).toMatchObject({ dePago: false });
  });

  it('una posición que no existe no da fila', () => {
    expect(filaDe(indice, 6)).toBeNull();
    expect(filaDe(indice, -1)).toBeNull();
  });
});
