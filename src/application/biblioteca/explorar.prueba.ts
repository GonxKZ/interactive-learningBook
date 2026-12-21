import { describe, expect, it } from 'vitest';
import { SEIS_OBRAS } from './_pruebas/catalogos.ts';
import { explorar } from './explorar.ts';
import { FILTRO_INICIAL, SIN_SELECCION } from './filtro.ts';
import type { Filtro, Selecciones } from './filtro.ts';
import { indexar } from './indice.ts';

const indice = indexar(SEIS_OBRAS);
const con = (cambios: Partial<Filtro>): Filtro => ({ ...FILTRO_INICIAL, ...cambios });
const eligiendo = (selecciones: Partial<Selecciones>): Filtro =>
  con({ selecciones: { ...SIN_SELECCION, ...selecciones } });
const obras = (filtro: Filtro) => [...explorar(indice, filtro).obras];

describe('explorar el catálogo', () => {
  it('sin filtro salen todas, de la más antigua a la más reciente', () => {
    const resultado = explorar(indice, FILTRO_INICIAL);
    expect([...resultado.obras]).toEqual([0, 1, 2, 4, 5, 3]);
    expect(resultado.sinCadaCondicion).toEqual([]);
  });

  it('dentro de una faceta basta una opción; entre facetas hacen falta todas', () => {
    expect(obras(eligiendo({ tipo: ['libro', 'articulo'] }))).toEqual([0, 1, 2, 4]);
    expect(obras(eligiendo({ tipo: ['libro', 'articulo'], carpeta: ['12'] }))).toEqual([1, 2]);
    expect(obras(eligiendo({ tema: ['causal', 'concurrencia'], nivel: ['introductorio'] }))).toEqual([0]);
  });

  it('busca en título, autores y años sin mirar tildes ni mayúsculas', () => {
    expect(obras(con({ texto: 'LAMPORT' }))).toEqual([1]);
    expect(obras(con({ texto: 'napierala ámbito' }))).toEqual([3]);
    expect(obras(con({ texto: 'clocks time' }))).toEqual([1]);
    expect(obras(con({ texto: '2024' }))).toEqual([3]);
    expect(obras(con({ texto: 'zzz' }))).toEqual([]);
    expect(obras(con({ texto: '   ' }))).toEqual([0, 1, 2, 4, 5, 3]);
  });

  it('filtra por años de primera publicación, con los dos extremos dentro', () => {
    expect(obras(con({ anios: { desde: 1978, hasta: 1994 } }))).toEqual([1, 2, 4]);
    expect(obras(con({ anios: { desde: 2021, hasta: 2024 } }))).toEqual([]);
  });

  it('ignora lo que el catálogo no conoce', () => {
    expect(obras(eligiendo({ tipo: ['novela'] }))).toEqual([0, 1, 2, 4, 5, 3]);
  });

  it('ordena por año, al revés, por título o por lectura', () => {
    expect(obras(con({ orden: 'anio-desc' }))).toEqual([3, 5, 4, 2, 1, 0]);
    expect(obras(con({ orden: 'titulo' }))).toEqual([3, 5, 4, 0, 1, 2]);
    expect(obras(con({ orden: 'lectura' }))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('con rutas elegidas, la lectura sigue cada ruta en su orden, sin repetir', () => {
    expect(obras({ ...eligiendo({ ruta: ['2'] }), orden: 'lectura' })).toEqual([5, 3, 0]);
    expect(obras({ ...eligiendo({ ruta: ['2', '1'] }), orden: 'lectura' })).toEqual([1, 0, 5, 3]);
    expect(obras({ ...eligiendo({ ruta: ['2'], nivel: ['introductorio'] }), orden: 'lectura' })).toEqual([
      3, 0,
    ]);
    expect(obras(eligiendo({ ruta: ['2', '1'] }))).toEqual([0, 1, 5, 3]);
  });

  it('una obra que está en dos rutas sale una vez, en la primera, sin quitarle el sitio a ninguna', () => {
    const compartida = indexar({
      ...SEIS_OBRAS,
      miembros: {
        ...SEIS_OBRAS.miembros,
        ruta: [
          [0, 1],
          [0, 3, 5],
        ],
      },
    });
    const filtro: Filtro = { ...eligiendo({ ruta: ['1', '2'] }), orden: 'lectura' };
    expect([...explorar(compartida, filtro).obras]).toEqual([0, 1, 3, 5]);
  });

  it('dice cuántas obras quedarían al marcar cada opción', () => {
    const { recuentos } = explorar(indice, eligiendo({ tipo: ['articulo'] }));
    expect(recuentos.tipo).toEqual([
      { con: 2, quedarian: 4, elegida: false },
      { con: 2, quedarian: 6, elegida: true },
      { con: 1, quedarian: 3, elegida: false },
      { con: 1, quedarian: 3, elegida: false },
    ]);
    expect(recuentos.carpeta).toEqual([
      { con: 1, quedarian: 1, elegida: false },
      { con: 2, quedarian: 2, elegida: false },
      { con: 0, quedarian: 0, elegida: false },
      { con: 0, quedarian: 0, elegida: false },
    ]);
  });

  it('al desmarcar una de dos opciones quedan las de la otra', () => {
    const { recuentos } = explorar(indice, eligiendo({ tipo: ['libro', 'articulo'] }));
    expect(recuentos.tipo.map(({ quedarian }) => quedarian)).toEqual([2, 2, 5, 5]);
  });

  it('las demás facetas cuentan dentro de lo que ya está filtrado', () => {
    const { recuentos } = explorar(indice, eligiendo({ carpeta: ['16'] }));
    expect(recuentos.tipo.map(({ con }) => con)).toEqual([1, 0, 0, 0]);
    expect(recuentos.acceso).toEqual([
      { con: 0, quedarian: 0, elegida: false },
      { con: 1, quedarian: 1, elegida: false },
    ]);
  });

  it('reparte por años lo que cumple todo menos los años, para dibujar la gráfica', () => {
    const { porAnio } = explorar(indice, con({ texto: 'design', anios: { desde: 1936, hasta: 1950 } }));
    expect(porAnio).toHaveLength(2020 - 1936 + 1);
    expect(porAnio[1994 - 1936]).toBe(1);
    expect(porAnio.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it('un año fuera del intervalo del catálogo no se dibuja ni rompe la gráfica', () => {
    const raro = indexar({
      ...SEIS_OBRAS,
      obras: { ...SEIS_OBRAS.obras, aniosOriginales: [1900, 1978, 1991, 2020, 1994, 2100] },
    });
    const { porAnio, obras: todas } = explorar(raro, FILTRO_INICIAL);
    expect(porAnio).toHaveLength(2020 - 1936 + 1);
    expect(porAnio.reduce((a, b) => a + b, 0)).toBe(4);
    expect(todas).toHaveLength(6);
  });

  it('cuando no queda nada, dice cuántas quedarían quitando cada condición', () => {
    const resultado = explorar(indice, {
      ...eligiendo({ tipo: ['libro'] }),
      texto: 'design',
      anios: { desde: 1936, hasta: 1950 },
    });
    expect([...resultado.obras]).toEqual([]);
    expect(resultado.sinCadaCondicion).toEqual([
      { condicion: { tipo: 'texto' }, quedarian: 1 },
      { condicion: { tipo: 'faceta', faceta: 'tipo' }, quedarian: 0 },
      { condicion: { tipo: 'anios' }, quedarian: 1 },
    ]);
  });
});
