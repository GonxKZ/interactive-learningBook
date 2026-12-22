/** Las láminas y la disección del capítulo: sin cabos sueltos, y dibujadas a escala. */
import { describe, expect, it } from 'vitest';
import diseccion from '#contenido/disecciones/dis-vigilar-la-cabecera.ts';
import mapa from '#contenido/laminas/lam-mapa-de-errores-de-memoria/lamina.ts';
import {
  BANDERAS,
  BORDES,
  FIN,
  INICIAL as MAPA_ENTERO,
  LOSAS,
  POR_BYTE,
  montaje as montajeDelMapa,
} from '#contenido/laminas/lam-mapa-de-errores-de-memoria/montaje.ts';
import direccion from '#contenido/laminas/lam-la-misma-direccion-otro-objeto/lamina.ts';
import {
  BYTES,
  GENERACION,
  INICIAL as CON_LA_OCHO,
  MOMENTOS,
  comparaciones,
  montaje as montajeDeLaDireccion,
  sitioDe,
} from '#contenido/laminas/lam-la-misma-direccion-otro-objeto/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';

const piezasDe = ({ solidos }: Montaje): ReadonlySet<string | undefined> =>
  new Set(solidos.map(({ pieza }) => pieza));
const idsDe = ({ solidos }: Montaje): readonly string[] => solidos.map(({ id }) => id);
const todasLas = ({ piezas }: Lamina): ReadonlySet<string> => new Set(piezas.map(({ id }) => id));

describe('las anatomías del capítulo', () => {
  it.each([
    ['dis-vigilar-la-cabecera', diseccion],
    ['lam-mapa-de-errores-de-memoria', mapa],
    ['lam-la-misma-direccion-otro-objeto', direccion],
  ])('%s no deja cabos sueltos', (_, anatomia) => {
    expect(defectosDeAnatomia(anatomia)).toEqual([]);
  });

  it('las láminas no remiten a ninguna que no exista', () => {
    expect(defectosDeLaminas([mapa, direccion])).toEqual([]);
  });
});

describe('el mapa de los errores', () => {
  const losaDe = (pieza: string) => LOSAS.find((losa) => losa.pieza === pieza);
  /** ¿Cae una bandera sobre la losa de esa pieza? */
  const cae = (bandera: string, pieza: string): boolean => {
    const una = BANDERAS.find((otra) => otra.pieza === bandera);
    const losa = losaDe(pieza);
    if (una === undefined || losa === undefined) throw new Error(`falta ${bandera} o ${pieza}`);
    return (
      una.byte >= losa.desde &&
      una.byte < losa.desde + losa.bytes &&
      una.momento >= losa.nace &&
      una.momento < (losa.muere ?? FIN)
    );
  };

  it('acabado, tiene todas las piezas y ninguna repetida', () => {
    const entero = montajeDelMapa(MAPA_ENTERO);
    expect(piezasDe(entero)).toEqual(todasLas(mapa));
    expect(new Set(idsDe(entero)).size).toBe(entero.solidos.length);
  });

  it('al empezar solo están las reglas y el primer bloque', () => {
    expect([...piezasDe(montajeDelMapa({ ahora: 0.5 }))].sort()).toEqual([
      'direcciones',
      'perdido',
      'tiempo',
    ]);
  });

  it('los bloques nuevos nacen de menor a mayor dirección, como los corta glibc', () => {
    const nuevos = ['perdido', 'objeto', 'vecino'].map((pieza) => losaDe(pieza));
    const nacen = nuevos.map((losa) => losa?.nace ?? NaN);
    expect(nuevos.map((losa) => losa?.desde ?? NaN)).toEqual([-32, 0, 32]);
    expect(nacen).toEqual([...nacen].sort((uno, otro) => uno - otro));
    expect(new Set(nacen).size).toBe(3);
  });

  it('en el hueco del objeto nunca hay dos losas a la vez ni un rato sin ninguna', () => {
    const tramos = LOSAS.filter(({ desde }) => desde === 0).map(({ nace, muere }) => [nace, muere ?? FIN]);
    expect(tramos).toEqual([
      [1, 10],
      [10, 15],
      [15, 20],
      [20, FIN],
    ]);
  });

  it('nada de lo dibujado se retira al avanzar el tiempo', () => {
    let antes: readonly string[] = [];
    for (let ahora = 0; ahora <= FIN; ahora += 0.5) {
      const ids = idsDe(montajeDelMapa({ ahora }));
      expect(ids).toEqual(expect.arrayContaining([...antes]));
      antes = ids;
    }
  });

  it('el ancho de una losa son sus bytes', () => {
    for (const { solidos } of [montajeDelMapa(MAPA_ENTERO)]) {
      for (const { pieza, nace, bytes } of LOSAS) {
        const losa = solidos.find(({ id }) => id === `losa-${pieza}-${String(nace)}`);
        expect(losa?.forma === 'caja' ? losa.mide[0] : null).toBeCloseTo(bytes * POR_BYTE - 0.1);
      }
    }
  });

  it('cada error cae donde dice su ficha', () => {
    expect(cae('bueno', 'objeto')).toBe(true);
    expect(cae('tipo-equivocado', 'objeto')).toBe(true);
    expect(cae('escritura-fuera', 'cabecera')).toBe(true);
    expect(cae('lectura-fuera', 'vecino')).toBe(true);
    expect(cae('uso-pronto', 'libre')).toBe(true);
    // Los 16 primeros bytes los usa glibc. Los datos de antes solo quedan detrás.
    expect(BANDERAS.find(({ pieza }) => pieza === 'uso-pronto')?.byte).toBeGreaterThanOrEqual(16);
    expect(cae('uso-tarde', 'otro-dueno')).toBe(true);
  });

  it('el segundo free cae cuando el bloque ya es de otro', () => {
    const segundo = BORDES.find(({ pieza }) => pieza === 'segundo-final')?.momento ?? NaN;
    const otro = losaDe('otro-dueno');
    expect(segundo).toBeGreaterThan(otro?.nace ?? NaN);
    expect(segundo).toBe(otro?.muere);
  });
});

describe('la misma dirección con otro objeto', () => {
  it('con la 8 viva y con generación están todas las piezas, y ninguna repetida', () => {
    const entero = montajeDeLaDireccion(CON_LA_OCHO);
    expect(piezasDe(entero)).toEqual(todasLas(direccion));
    expect(new Set(idsDe(entero)).size).toBe(entero.solidos.length);
  });

  it('en el hueco nunca hay dos partículas a la vez', () => {
    const dentro = MOMENTOS.map(
      (momento) =>
        (['siete', 'ocho'] as const).filter((pieza) => (sitioDe(pieza, momento)?.[1] ?? Infinity) < 1).length,
    );
    expect(dentro).toEqual([1, 0, 1]);
  });

  it('la 8 ocupa el sitio exacto de la 7', () => {
    expect(sitioDe('ocho', 'vive-la-8')).toEqual(sitioDe('siete', 'vive-la-7'));
  });

  it('las direcciones casan siempre y las generaciones, solo con la 7', () => {
    const casan = (momento: (typeof MOMENTOS)[number], conGeneracion: boolean): readonly boolean[] =>
      comparaciones({ momento, conGeneracion }).map(({ casan: si }) => si);
    expect(casan('vive-la-7', true)).toEqual([true, true]);
    expect(casan('libre', true)).toEqual([]);
    expect(casan('vive-la-8', true)).toEqual([true, false]);
    expect(casan('vive-la-8', false)).toEqual([true]);
  });

  it('la generación está en los bytes 4 a 7 de su partícula', () => {
    const { solidos } = montajeDeLaDireccion(CON_LA_OCHO);
    const [ocho, generacion] = ['ocho', 'generacion-ocho'].map((buscado) =>
      solidos.find(({ id }) => id === buscado),
    );
    if (ocho?.forma !== 'caja' || generacion?.forma !== 'cilindro') throw new Error('faltan sólidos');
    const primerByte = ocho.en[0] - BYTES / 2;
    expect(generacion.en[0] - generacion.mide[0] / 2 - primerByte).toBe(GENERACION.desde);
    expect(generacion.mide[0]).toBe(GENERACION.bytes);
  });

  it('una partícula cabe en su hueco, que mide 24 bytes', () => {
    const { solidos } = montajeDeLaDireccion(CON_LA_OCHO);
    const [hueco, ocho] = ['hueco', 'ocho'].map((buscado) => solidos.find(({ id }) => id === buscado));
    if (hueco?.forma !== 'vaso' || ocho?.forma !== 'caja') throw new Error('faltan sólidos');
    expect(hueco.mide[0]).toBe(BYTES + 1);
    expect(ocho.mide[0]).toBeLessThan(hueco.mide[0] - 2 * hueco.pared);
    expect(ocho.mide[2]).toBeLessThan(hueco.mide[2] - 2 * hueco.pared);
  });
});
