import { describe, expect, it } from 'vitest';
import { crear, destruir, lasVivas, SIN_ENTIDADES, siguienteGeneracion, vivaEn } from './entidades.ts';
import type { Entidades } from './entidades.ts';

const conVarias = (cuantas: number): Entidades =>
  Array.from({ length: cuantas }).reduce<Entidades>((actual) => crear(actual).entidades, SIN_ENTIDADES);

describe('crear', () => {
  it('da índices nuevos mientras no haya ninguno libre', () => {
    const tres = conVarias(3);
    expect(lasVivas(tres)).toEqual([
      { indice: 0, generacion: 0, nacida: 0 },
      { indice: 1, generacion: 0, nacida: 1 },
      { indice: 2, generacion: 0, nacida: 2 },
    ]);
    expect(crear(tres)).toMatchObject({ entidad: { indice: 3 }, reciclada: false });
  });
});

describe('destruir', () => {
  it('el último índice que se suelta es el primero que se vuelve a dar, con otra generación', () => {
    const dos = destruir(destruir(conVarias(4), 1, 12), 3, 12);
    expect(lasVivas(dos).map(({ indice }) => indice)).toEqual([0, 2]);
    const primera = crear(dos);
    expect(primera).toMatchObject({
      entidad: { indice: 3, generacion: 1, nacida: 4 },
      reciclada: true,
    });
    const segunda = crear(primera.entidades);
    expect(segunda.entidad).toEqual({ indice: 1, generacion: 1, nacida: 5 });
    expect(crear(segunda.entidades).entidad.indice).toBe(4);
  });

  it('la última viva pasa a su sitio en la lista', () => {
    expect(destruir(conVarias(3), 0, 12).lista.map(({ indice }) => indice)).toEqual([2, 1, 0]);
  });

  it('a quien no está viva no le hace nada', () => {
    const tres = conVarias(3);
    expect(destruir(tres, 7, 12)).toBe(tres);
    const dos = destruir(tres, 1, 12);
    expect(destruir(dos, 1, 12)).toBe(dos);
    expect(destruir(SIN_ENTIDADES, 0, 12)).toBe(SIN_ENTIDADES);
  });
});

describe('buscar', () => {
  it('solo encuentra a las vivas', () => {
    const dos = destruir(conVarias(3), 2, 12);
    expect(vivaEn(dos, 1)?.nacida).toBe(1);
    expect(vivaEn(dos, 2)).toBeUndefined();
  });
});

describe('la generación', () => {
  it.each([
    [0, 0, 0],
    // Con dos bits hay cuatro números, y el 3 significa «nadie».
    [0, 2, 1],
    [1, 2, 2],
    [2, 2, 0],
    [4093, 12, 4094],
    [4094, 12, 0],
  ])('después de la %d, con %d bits, va la %d', (generacion, bits, siguiente) => {
    expect(siguienteGeneracion(generacion, bits)).toBe(siguiente);
  });
});
