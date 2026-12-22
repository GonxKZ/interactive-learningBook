import { describe, expect, it } from 'vitest';
import { crearLibroDePrueba, HITOS } from '../../../pruebas/editorial/libro.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import type { Arista, Hipergrafo, Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import { abrirAlcance } from './alcance.ts';
import { componerCronologia, escalaDeAnios, prepararCronologia } from './cronologias.ts';

const [modelo] = HITOS;
if (modelo === undefined) throw new Error('El libro de prueba tiene hitos');
const hito = (id: `ms-${string}`, anio: number, fechas: Hito['fechas'] = {}): Hito => ({
  ...modelo,
  id,
  anio,
  titulo: id,
  fechas,
});
const fecha = (anio: number) => ({ anio, que: 'Algo', cita: { recurso: 'obra', lugar: '§1' } });
const causa = (desde: Hito, hacia: Hito): Arista => ({
  id: `e-${desde.anio}${hacia.anio}`,
  tipo: 'problem_to_solution',
  desde: desde.id,
  hacia: hacia.id,
  porQue: 'Porque sí',
});
const historia = (hitos: readonly Hito[], aristas: readonly Arista[] = []) => {
  const grafo: Hipergrafo = { hitos, aristas, hiperaristas: [], rutas: [], carpetas: [] };
  return indexarHistoria(grafo);
};

describe('la escala de una cronología', () => {
  it('va del primer año al último y escribe unos pocos años redondos', () => {
    expect(escalaDeAnios(1962, 1994)).toEqual({ desde: 1962, hasta: 1994, redondos: [1970, 1980, 1990] });
    expect(escalaDeAnios(1960, 2020).redondos).toEqual([1960, 1980, 2000, 2020]);
    expect(escalaDeAnios(1989, 1993).redondos).toEqual([1989, 1990, 1991, 1992, 1993]);
  });

  it('nunca deja la escala sin años, ni con tantos que se pisen', () => {
    for (let tramo = 1; tramo < 220; tramo++) {
      const { redondos } = escalaDeAnios(1813, 1813 + tramo);
      expect(redondos.length, `${tramo} años`).toBeGreaterThan(0);
      expect(redondos.length, `${tramo} años`).toBeLessThanOrEqual(5);
    }
  });

  it('un solo año deja sitio a los dos lados', () => {
    expect(escalaDeAnios(1960, 1960)).toEqual({ desde: 1959, hasta: 1961, redondos: [1959, 1960, 1961] });
  });
});

describe('componer una cronología', () => {
  const [a, b, c, d] = [hito('ms-a', 1960), hito('ms-b', 1970), hito('ms-c', 1980), hito('ms-d', 1985)];

  it('ordena los hitos por año y los pone a escala', () => {
    const { filas, desde, hasta, anios } = componerCronologia([c, a], historia([a, b, c, d]));
    expect([desde, hasta]).toEqual([1960, 1980]);
    expect(filas.map(({ hito: { id }, marcas }) => [id, marcas[0]?.x])).toEqual([
      ['ms-a', 0],
      ['ms-c', 1],
    ]);
    expect(anios).toEqual([
      { anio: 1960, x: 0 },
      { anio: 1965, x: 0.25 },
      { anio: 1970, x: 0.5 },
      { anio: 1975, x: 0.75 },
      { anio: 1980, x: 1 },
    ]);
  });

  it('el hilo de una causa baja recto por las filas de en medio y se tuerce en la suya', () => {
    const grafo = historia([a, b, c], [causa(a, c)]);
    const { filas } = componerCronologia([a, b, c], grafo);
    expect(filas.map(({ hilos }) => hilos)).toEqual([
      [{ desde: 0, hasta: 0, tramo: 'sale' }],
      [{ desde: 0, hasta: 0, tramo: 'pasa' }],
      [{ desde: 0, hasta: 1, tramo: 'llega' }],
    ]);
  });

  it('el hilo sale de una marca, aunque el hito se sitúe en un año sin ella', () => {
    const lento = hito('ms-lento', 1964, { invencion: fecha(1960), popularizacion: fecha(1970) });
    const { filas } = componerCronologia([lento, c], historia([lento, c], [causa(lento, c)]));
    expect(filas[0]?.hilos).toEqual([{ desde: 0, hasta: 0, tramo: 'sale' }]);
  });

  it('distingue los momentos de una idea y mide el tiempo que hubo entre ellos', () => {
    const lento = hito('ms-lento', 1960, { invencion: fecha(1960), popularizacion: fecha(1995) });
    const [fila] = componerCronologia([lento], historia([lento])).filas;
    expect(fila?.marcas).toEqual([
      { momento: 'invencion', anio: 1960, x: 0 },
      { momento: 'popularizacion', anio: 1995, x: 1 },
    ]);
    const sinFechas = componerCronologia([a], historia([a])).filas[0];
    expect(sinFechas?.marcas).toEqual([{ momento: null, anio: 1960, x: 0.5 }]);
  });

  it('dice qué más pasó en esos años, sin repetir lo que ya se ve', () => {
    const [b2, fuera] = [hito('ms-b2', 1970), hito('ms-fuera', 1999)];
    const { otros } = componerCronologia([a, d], historia([a, b, b2, c, d, fuera]));
    expect(otros).toEqual([
      { anio: 1970, x: 0.4, hitos: [b, b2] },
      { anio: 1980, x: 0.8, hitos: [c] },
    ]);
  });
});

describe('lo que se comprueba de una cronología', () => {
  const abrir = () =>
    abrirAlcance({}, '/libro/ambito-y-vida/', { libro: crearLibroDePrueba(), capitulo: 'ambito-y-vida' });
  const problemas = (ids: readonly string[]) => {
    const alcance = abrir();
    prepararCronologia(alcance, ids);
    return alcance.informe()?.split('\n').slice(2) ?? [];
  };

  it('unos hitos que existen no dan ningún aviso', () => {
    const alcance = abrir();
    const preparada = prepararCronologia(
      alcance,
      HITOS.map(({ id }) => id),
    );
    expect(preparada?.filas.length).toBe(HITOS.length);
    expect(alcance.informe()).toBeNull();
  });

  it('un hito que no existe se señala con el más parecido, y uno repetido, también', () => {
    expect(problemas([modelo.id, `${modelo.id}x`])).toEqual([
      expect.stringContaining(`<Cronologia hitos="${modelo.id}x">: no hay ningún hito «${modelo.id}x».`),
    ]);
    expect(problemas([modelo.id, modelo.id])).toEqual([
      `<Cronologia hitos="${modelo.id}">: ese hito está dos veces. Se esperaba una sola vez.`,
    ]);
  });

  it('sin hitos no hay nada que contar', () => {
    expect(problemas([])).toEqual([
      '<Cronologia hitos="">: no tiene ningún hito. Se esperaban dos o más, como «ms-1960-algol60-bnf-blocks».',
    ]);
  });
});
