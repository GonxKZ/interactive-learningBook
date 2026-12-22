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
const causa = (desde: Hito, hacia: Hito, tipo: Arista['tipo'] = 'problem_to_solution'): Arista => ({
  id: `e-${desde.anio}${hacia.anio}`,
  tipo,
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
      [{ desde: 0, hasta: 0, tramo: 'sale', vinculos: ['e-19601980'] }],
      [{ desde: 0, hasta: 0, tramo: 'pasa', vinculos: ['e-19601980'] }],
      [{ desde: 0, hasta: 1, tramo: 'llega', vinculos: ['e-19601980'] }],
    ]);
    // Y el efecto dice de dónde sale y por qué.
    expect(filas.map(({ causas }) => causas)).toEqual([
      [],
      [],
      [{ vinculo: 'e-19601980', hito: a, porQue: 'Porque sí', respuesta: null }],
    ]);
  });

  it('solo une causas con efectos: un contraste entre dos hitos no lleva hilo', () => {
    const vinculos = [
      causa(a, b, 'cross_language_contrast'),
      causa(a, c, 'memory_hardware_link'),
      causa(b, c, 'historical_influence'),
    ];
    const { filas } = componerCronologia([a, b, c], historia([a, b, c], vinculos));
    expect(filas.flatMap(({ causas }) => causas.map(({ vinculo }) => vinculo))).toEqual(['e-19701980']);
    expect(filas[0]?.hilos).toEqual([]);
  });

  it('no cuenta como causa ir detrás en una de las listas por temas del grafo', () => {
    // Así es e-170, que va del Mars Pathfinder a un libro de controladores de Linux.
    const porQue = '[Embebidos y tiempo real] Exige disciplina estricta de asignación estática';
    const vinculos = [{ ...causa(a, b), porQue }, causa(b, c)];
    const { filas } = componerCronologia([a, b, c], historia([a, b, c], vinculos));
    expect(filas.map(({ causas }) => causas.length)).toEqual([0, 0, 1]);
    expect(filas[0]?.hilos).toEqual([]);
  });

  it('separa el problema de lo que lo resolvió', () => {
    const vinculo = { ...causa(a, b), porQue: 'Pausas largas -> GC incremental' };
    const { filas } = componerCronologia([a, b], historia([a, b], [vinculo]));
    expect(filas[1]?.causas).toEqual([
      { vinculo: 'e-19601970', hito: a, porQue: 'Pausas largas', respuesta: 'GC incremental' },
    ]);
  });

  it('dos hilos que salen del mismo hito bajan juntos, y el trozo común es de los dos', () => {
    const { filas } = componerCronologia([a, b, c], historia([a, b, c], [causa(a, b), causa(a, c)]));
    expect(filas[0]?.hilos).toEqual([
      { desde: 0, hasta: 0, tramo: 'sale', vinculos: ['e-19601970', 'e-19601980'] },
    ]);
  });

  it('el hilo sale de una marca, aunque el hito se sitúe en un año sin ella', () => {
    const lento = hito('ms-lento', 1964, { invencion: fecha(1960), popularizacion: fecha(1970) });
    const { filas } = componerCronologia([lento, c], historia([lento, c], [causa(lento, c)]));
    expect(filas[0]?.hilos).toEqual([{ desde: 0, hasta: 0, tramo: 'sale', vinculos: ['e-19641980'] }]);
  });

  it('distingue los momentos de una idea y mide el tiempo que hubo entre ellos', () => {
    const lento = hito('ms-lento', 1960, { invencion: fecha(1960), popularizacion: fecha(1995) });
    const [fila] = componerCronologia([lento], historia([lento])).filas;
    expect(fila?.marcas).toEqual([
      { momento: 'invencion', anio: 1960, x: 0, aparte: 0 },
      { momento: 'popularizacion', anio: 1995, x: 1, aparte: 0 },
    ]);
    const sinFechas = componerCronologia([a], historia([a])).filas[0];
    expect(sinFechas?.marcas).toEqual([{ momento: null, anio: 1960, x: 0.5, aparte: 0 }]);
  });

  it('pone los momentos por años, y los del mismo año, uno al lado del otro', () => {
    // C se usó en todas partes antes de tener norma.
    const lenguaje = hito('ms-lenguaje', 1972, {
      invencion: fecha(1971),
      implementacion: fecha(1971),
      norma: fecha(1989),
      popularizacion: fecha(1978),
    });
    const [fila] = componerCronologia([lenguaje], historia([lenguaje])).filas;
    expect(fila?.marcas.map(({ momento, anio, aparte }) => [momento, anio, aparte])).toEqual([
      ['invencion', 1971, -0.5],
      ['implementacion', 1971, 0.5],
      ['popularizacion', 1978, 0],
      ['norma', 1989, 0],
    ]);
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
