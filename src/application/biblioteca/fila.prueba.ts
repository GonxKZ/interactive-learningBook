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

  it('marca como de pago lo que el catálogo clasifica como comercial, diga lo que diga su acceso', () => {
    const { opciones, miembros } = SEIS_OBRAS;
    const conComercial = indexar({
      ...SEIS_OBRAS,
      opciones: { ...opciones, tipo: [...opciones.tipo, { clave: 'comercial', etiqueta: 'De pago' }] },
      miembros: { ...miembros, tipo: [[0, 4], [1, 2], [], [3], [5]] },
    });
    expect(filaDe(conComercial, 5)).toMatchObject({ tipo: 'De pago', dePago: true });
  });

  it('una posición que no existe no da fila', () => {
    expect(filaDe(indice, 6)).toBeNull();
    expect(filaDe(indice, -1)).toBeNull();
  });

  it.each(['ids', 'titulos', 'autores', 'anios', 'aniosOriginales'] as const)(
    'si a «%s» le falta una obra, esa obra no da una fila con huecos',
    (lista) => {
      const { obras } = SEIS_OBRAS;
      const cortado = { ...SEIS_OBRAS, obras: { ...obras, [lista]: obras[lista].slice(0, 5) } };
      const suyo = { ...indice, catalogo: cortado };
      expect(filaDe(suyo, 4)).not.toBeNull();
      expect(filaDe(suyo, 5)).toBeNull();
    },
  );

  it.each(['tipo', 'acceso', 'carpeta'] as const)('una obra sin %s tampoco da fila', (faceta) => {
    const suyo = { ...indice, suOpcion: { ...indice.suOpcion, [faceta]: Int16Array.of(0, -1) } };
    expect(filaDe(suyo, 0)).not.toBeNull();
    expect(filaDe(suyo, 1)).toBeNull();
    expect(filaDe(suyo, 2)).toBeNull();
  });
});
