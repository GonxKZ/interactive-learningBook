import { describe, expect, it } from 'vitest';
import { arista, grafo, hito, HISTORIA } from './_pruebas/historia.ts';
import {
  antecedentesDe,
  ascendencia,
  caminoMasCorto,
  ciclos,
  componentesConCiclo,
  consecuentesDe,
  descendencia,
  hitosSinVinculos,
  indexarHistoria,
  islas,
  vinculosHaciaAtras,
} from './consultas.ts';
import type { IdHito } from '../compartido/identificadores.ts';
import type { Camino, Vinculo } from './consultas.ts';

const historia = indexarHistoria(HISTORIA);

/** «ms-1950-a → ms-1960-b (e-001)», para comparar vínculos sin arrastrar objetos enteros. */
const flecha = ({ desde, hacia, arista: { id } }: Vinculo): string => `${desde.id} → ${hacia.id} (${id})`;
const ids = (hitos: readonly { readonly id: string }[]): readonly string[] => hitos.map(({ id }) => id);
const recorrido = (camino: Camino | null): readonly string[] | null =>
  camino === null
    ? null
    : camino.pasos.map(({ vinculo, aFavor }) => `${flecha(vinculo)}${aFavor ? '' : ' a contrapelo'}`);

describe('la historia indexada', () => {
  it('ordena los hitos por año y, dentro del mismo año, por nombre', () => {
    expect(ids(historia.hitos)).toEqual([
      'ms-1950-a',
      'ms-1955-d',
      'ms-1960-b',
      'ms-1965-e',
      'ms-1970-c',
      'ms-1980-f',
      'ms-1990-g',
      'ms-1990-h',
    ]);
  });

  it('encuentra un hito por su nombre y devuelve null si no existe', () => {
    expect(historia.hito('ms-1960-b')?.anio).toBe(1960);
    expect(historia.hito('ms-2000-nadie')).toBeNull();
  });

  it('sabe en qué lugar de la cronología está cada hito', () => {
    expect(historia.posicion('ms-1950-a')).toBe(0);
    expect(historia.posicion('ms-1965-e')).toBe(3);
    expect(historia.posicion('ms-2000-nadie')).toBe(-1);
  });

  it('deja fuera los vínculos entre carpetas, que no unen hitos', () => {
    expect(historia.vinculos.map(flecha)).toEqual([
      'ms-1950-a → ms-1960-b (e-001)',
      'ms-1960-b → ms-1970-c (e-002)',
      'ms-1955-d → ms-1970-c (e-003)',
      'ms-1970-c → ms-1965-e (e-004)',
      'ms-1990-g → ms-1990-h (e-005)',
      'ms-1990-h → ms-1990-g (e-006)',
    ]);
  });

  it('ve cada vínculo desde sus dos extremos, con el otro extremo en orden cronológico', () => {
    expect(historia.llegan('ms-1970-c').map(flecha)).toEqual([
      'ms-1955-d → ms-1970-c (e-003)',
      'ms-1960-b → ms-1970-c (e-002)',
    ]);
    expect(historia.salen('ms-1970-c').map(flecha)).toEqual(['ms-1970-c → ms-1965-e (e-004)']);
    expect(historia.salen('ms-1980-f')).toEqual([]);
    expect(historia.llegan('ms-2000-nadie')).toEqual([]);
  });

  it('a igual año del otro extremo, ordena por su nombre y después por la arista', () => {
    const empate = indexarHistoria(
      grafo(
        [hito('ms-1900-x', 1900), hito('ms-1910-b', 1910), hito('ms-1910-a', 1910)],
        [
          arista('e-003', 'ms-1900-x', 'ms-1910-b'),
          arista('e-002', 'ms-1900-x', 'ms-1910-a', 'historical_influence'),
          arista('e-001', 'ms-1900-x', 'ms-1910-a'),
        ],
      ),
    );
    expect(empate.salen('ms-1900-x').map(flecha)).toEqual([
      'ms-1900-x → ms-1910-a (e-001)',
      'ms-1900-x → ms-1910-a (e-002)',
      'ms-1900-x → ms-1910-b (e-003)',
    ]);
  });

  it('se niega a indexar un vínculo con un hito que no existe, y dice cuál', () => {
    const roto = grafo([hito('ms-1900-x', 1900)], [arista('e-009', 'ms-1900-x', 'ms-1999-fantasma')]);
    expect(() => indexarHistoria(roto)).toThrow(
      new RangeError(
        'La arista e-009 une ms-1900-x con ms-1999-fantasma, y ms-1999-fantasma no es un hito del grafo',
      ),
    );
    const alReves = grafo([hito('ms-1900-x', 1900)], [arista('e-010', 'ms-1999-fantasma', 'ms-1900-x')]);
    expect(() => indexarHistoria(alReves)).toThrow(
      new RangeError(
        'La arista e-010 une ms-1999-fantasma con ms-1900-x, y ms-1999-fantasma no es un hito del grafo',
      ),
    );
  });

  it('se niega a indexar dos hitos con el mismo nombre', () => {
    const doble = grafo([hito('ms-1900-x', 1900), hito('ms-1900-x', 1901)], []);
    expect(() => indexarHistoria(doble)).toThrow(new RangeError('El hito ms-1900-x está repetido'));
  });

  it('se niega a indexar dos aristas con el mismo nombre, aunque unan carpetas', () => {
    const doble = grafo(
      [hito('ms-1900-x', 1900), hito('ms-1910-y', 1910)],
      [arista('e-001', 'ms-1900-x', 'ms-1910-y'), arista('e-001', 'ms-1910-y', 'ms-1900-x')],
    );
    expect(() => indexarHistoria(doble)).toThrow(new RangeError('La arista e-001 está repetida'));
    const carpetas = grafo(
      [],
      [
        arista('e-002', '01_fundamentos_calculo_y_maquina', '02_cpu_caches_y_transferencia'),
        arista('e-002', '02_cpu_caches_y_transferencia', '01_fundamentos_calculo_y_maquina'),
      ],
    );
    expect(() => indexarHistoria(carpetas)).toThrow(new RangeError('La arista e-002 está repetida'));
  });

  it('ignora las aristas que mezclan un hito con una carpeta', () => {
    const mixta = grafo(
      [hito('ms-1900-x', 1900)],
      [arista('e-011', 'ms-1900-x', '01_fundamentos_calculo_y_maquina')],
    );
    expect(indexarHistoria(mixta).vinculos).toEqual([]);
  });
});

describe('antecedentes y consecuentes', () => {
  it('son los vínculos que llegan y los que salen', () => {
    expect(antecedentesDe(historia, 'ms-1970-c').map(flecha)).toEqual([
      'ms-1955-d → ms-1970-c (e-003)',
      'ms-1960-b → ms-1970-c (e-002)',
    ]);
    expect(consecuentesDe(historia, 'ms-1960-b').map(flecha)).toEqual(['ms-1960-b → ms-1970-c (e-002)']);
  });

  it('se pueden limitar a unos tipos de vínculo', () => {
    const soloInfluencias = { tipos: ['historical_influence'] } as const;
    expect(antecedentesDe(historia, 'ms-1970-c', soloInfluencias).map(flecha)).toEqual([
      'ms-1955-d → ms-1970-c (e-003)',
    ]);
    expect(consecuentesDe(historia, 'ms-1970-c', soloInfluencias)).toEqual([]);
  });

  it('la ascendencia llega hasta el principio, de lo más cercano a lo más lejano', () => {
    expect(
      ascendencia(historia, 'ms-1965-e').map(({ hito: { id }, distancia }) => `${id} a ${distancia}`),
    ).toEqual(['ms-1970-c a 1', 'ms-1955-d a 2', 'ms-1960-b a 2', 'ms-1950-a a 3']);
  });

  it('a la misma distancia, los parientes salen por año aunque se encuentren en otro orden', () => {
    const cruzada = indexarHistoria(
      grafo(
        [
          hito('ms-2000-z', 2000),
          hito('ms-1970-x', 1970),
          hito('ms-1980-y', 1980),
          hito('ms-1960-p', 1960),
          hito('ms-1950-q', 1950),
        ],
        [
          arista('e-001', 'ms-1970-x', 'ms-2000-z'),
          arista('e-002', 'ms-1980-y', 'ms-2000-z'),
          arista('e-003', 'ms-1960-p', 'ms-1970-x'),
          arista('e-004', 'ms-1950-q', 'ms-1980-y'),
        ],
      ),
    );
    expect(
      ascendencia(cruzada, 'ms-2000-z').map(({ hito: { id }, distancia }) => `${id} a ${distancia}`),
    ).toEqual(['ms-1970-x a 1', 'ms-1980-y a 1', 'ms-1950-q a 2', 'ms-1960-p a 2']);
  });

  it('la descendencia sigue hacia delante y no repite a nadie aunque haya un ciclo', () => {
    expect(descendencia(historia, 'ms-1950-a').map(({ hito: { id } }) => id)).toEqual([
      'ms-1960-b',
      'ms-1970-c',
      'ms-1965-e',
    ]);
    expect(descendencia(historia, 'ms-1990-g').map(({ hito: { id } }) => id)).toEqual(['ms-1990-h']);
  });

  it('con un tipo que no aparece, nadie desciende de nadie', () => {
    expect(descendencia(historia, 'ms-1950-a', { tipos: ['top_down_lowering'] })).toEqual([]);
  });

  it('de un hito que no existe no hay nada que contar', () => {
    expect(antecedentesDe(historia, 'ms-2000-nadie')).toEqual([]);
    expect(consecuentesDe(historia, 'ms-2000-nadie')).toEqual([]);
    expect(ascendencia(historia, 'ms-2000-nadie')).toEqual([]);
    expect(descendencia(historia, 'ms-2000-nadie')).toEqual([]);
  });
});

describe('el camino más corto entre dos hitos', () => {
  it('siguiendo las flechas, cuenta la cadena de causas', () => {
    expect(recorrido(caminoMasCorto(historia, 'ms-1950-a', 'ms-1965-e'))).toEqual([
      'ms-1950-a → ms-1960-b (e-001)',
      'ms-1960-b → ms-1970-c (e-002)',
      'ms-1970-c → ms-1965-e (e-004)',
    ]);
  });

  it('siguiendo las flechas no se puede volver atrás', () => {
    expect(caminoMasCorto(historia, 'ms-1965-e', 'ms-1950-a')).toBeNull();
  });

  it('sin importar el sentido, dice qué tramos se recorren a contrapelo', () => {
    expect(recorrido(caminoMasCorto(historia, 'ms-1950-a', 'ms-1955-d', { sentido: 'cualquiera' }))).toEqual([
      'ms-1950-a → ms-1960-b (e-001)',
      'ms-1960-b → ms-1970-c (e-002)',
      'ms-1955-d → ms-1970-c (e-003) a contrapelo',
    ]);
  });

  it('de un hito a sí mismo no hay que andar nada', () => {
    const quieto = caminoMasCorto(historia, 'ms-1960-b', 'ms-1960-b');
    expect(quieto?.pasos).toEqual([]);
    expect(quieto?.desde.id).toBe('ms-1960-b');
    expect(quieto?.hacia.id).toBe('ms-1960-b');
  });

  it('entre islas distintas no hay camino', () => {
    expect(caminoMasCorto(historia, 'ms-1950-a', 'ms-1980-f', { sentido: 'cualquiera' })).toBeNull();
    expect(caminoMasCorto(historia, 'ms-1950-a', 'ms-2000-nadie')).toBeNull();
    expect(caminoMasCorto(historia, 'ms-2000-nadie', 'ms-1950-a')).toBeNull();
  });

  it('a igual número de pasos, prefiere el camino que sigue las flechas', () => {
    expect(recorrido(caminoMasCorto(historia, 'ms-1990-g', 'ms-1990-h', { sentido: 'cualquiera' }))).toEqual([
      'ms-1990-g → ms-1990-h (e-005)',
    ]);
    expect(recorrido(caminoMasCorto(historia, 'ms-1990-h', 'ms-1990-g', { sentido: 'cualquiera' }))).toEqual([
      'ms-1990-h → ms-1990-g (e-006)',
    ]);
  });

  it('entre caminos igual de buenos elige siempre el mismo: el que da antes con la arista de menor nombre', () => {
    const rombo = indexarHistoria(
      grafo(
        [hito('ms-1900-a', 1900), hito('ms-1910-b', 1910), hito('ms-1910-c', 1910), hito('ms-1920-d', 1920)],
        [
          arista('e-003', 'ms-1900-a', 'ms-1910-b'),
          arista('e-002', 'ms-1910-b', 'ms-1920-d'),
          arista('e-001', 'ms-1900-a', 'ms-1910-c'),
          arista('e-004', 'ms-1910-c', 'ms-1920-d'),
        ],
      ),
    );
    expect(recorrido(caminoMasCorto(rombo, 'ms-1900-a', 'ms-1920-d'))).toEqual([
      'ms-1900-a → ms-1910-c (e-001)',
      'ms-1910-c → ms-1920-d (e-004)',
    ]);
    expect(recorrido(caminoMasCorto(rombo, 'ms-1920-d', 'ms-1900-a', { sentido: 'cualquiera' }))).toEqual([
      'ms-1910-b → ms-1920-d (e-002) a contrapelo',
      'ms-1900-a → ms-1910-b (e-003) a contrapelo',
    ]);
  });

  it('a igual número de pasos, prefiere ir a favor aunque sus aristas tengan nombres mayores', () => {
    const dos = indexarHistoria(
      grafo(
        [hito('ms-1900-a', 1900), hito('ms-1890-c', 1890), hito('ms-1910-b', 1910), hito('ms-1920-d', 1920)],
        [
          arista('e-009', 'ms-1900-a', 'ms-1910-b'),
          arista('e-008', 'ms-1910-b', 'ms-1920-d'),
          arista('e-001', 'ms-1890-c', 'ms-1900-a'),
          arista('e-002', 'ms-1890-c', 'ms-1920-d'),
        ],
      ),
    );
    expect(recorrido(caminoMasCorto(dos, 'ms-1900-a', 'ms-1920-d', { sentido: 'cualquiera' }))).toEqual([
      'ms-1900-a → ms-1910-b (e-009)',
      'ms-1910-b → ms-1920-d (e-008)',
    ]);
  });

  it('se puede limitar a unos tipos de vínculo', () => {
    expect(caminoMasCorto(historia, 'ms-1950-a', 'ms-1965-e', { tipos: ['problem_to_solution'] })).toBeNull();
  });
});

describe('lo que no encaja en una historia lineal', () => {
  it('encuentra los ciclos, cada uno contado desde su hito más antiguo', () => {
    expect(ciclos(historia).map((ciclo) => ciclo.map(flecha))).toEqual([
      ['ms-1990-g → ms-1990-h (e-005)', 'ms-1990-h → ms-1990-g (e-006)'],
    ]);
  });

  it('sin los contrastes entre lenguajes, la historia no tiene ciclos', () => {
    expect(ciclos(historia, { tipos: ['problem_to_solution', 'historical_influence'] })).toEqual([]);
  });

  it('un hito que se señala a sí mismo es un ciclo de un paso', () => {
    const bucle = indexarHistoria(
      grafo([hito('ms-1900-x', 1900)], [arista('e-001', 'ms-1900-x', 'ms-1900-x')]),
    );
    expect(ciclos(bucle).map((ciclo) => ciclo.map(flecha))).toEqual([['ms-1900-x → ms-1900-x (e-001)']]);
    expect(componentesConCiclo(bucle).map(ids)).toEqual([['ms-1900-x']]);
  });

  it('deja de contar ciclos al llegar al máximo pedido', () => {
    const triangulo = indexarHistoria(
      grafo(
        [hito('ms-1900-a', 1900), hito('ms-1901-b', 1901), hito('ms-1902-c', 1902)],
        [
          arista('e-001', 'ms-1900-a', 'ms-1901-b'),
          arista('e-002', 'ms-1901-b', 'ms-1900-a'),
          arista('e-003', 'ms-1901-b', 'ms-1902-c'),
          arista('e-004', 'ms-1902-c', 'ms-1901-b'),
          arista('e-005', 'ms-1902-c', 'ms-1900-a'),
        ],
      ),
    );
    expect(ciclos(triangulo)).toHaveLength(3);
    expect(ciclos(triangulo, { maximo: 2 })).toHaveLength(2);
    expect(ciclos(triangulo, { maximo: 1 })).toHaveLength(1);
    expect(ciclos(triangulo, { maximo: 0 })).toEqual([]);
  });

  it('vuelve a probar un hito descartado cuando se abre un camino nuevo a través de él', () => {
    // Desde a, el primer intento llega a c por b y lo descarta porque b ya está en el camino. Al
    // cerrarse el ciclo a → b → a, c debe quedar libre otra vez para encontrar a → c → b → a.
    const enredo = indexarHistoria(
      grafo(
        [hito('ms-1900-a', 1900), hito('ms-1910-b', 1910), hito('ms-1920-c', 1920)],
        [
          arista('e-001', 'ms-1910-b', 'ms-1920-c'),
          arista('e-002', 'ms-1920-c', 'ms-1910-b'),
          arista('e-003', 'ms-1900-a', 'ms-1920-c'),
          arista('e-004', 'ms-1910-b', 'ms-1900-a'),
          arista('e-005', 'ms-1900-a', 'ms-1910-b'),
        ],
      ),
    );
    expect(ciclos(enredo).map((ciclo) => ciclo.map(({ arista: { id } }) => id))).toEqual([
      ['e-005', 'e-004'],
      ['e-003', 'e-002', 'e-004'],
      ['e-001', 'e-002'],
    ]);
  });

  it('no se pierde en los callejones: una cadena de cuarenta rombos sin ciclos se recorre al instante', () => {
    // Hay 2^40 caminos distintos de un extremo a otro. Sin bloquear los callejones ya vistos, la
    // búsqueda no acabaría nunca.
    let anterior: IdHito = 'ms-1000-r0';
    const hitos = [hito(anterior, 1000)];
    const aristas = [];
    for (let i = 1; i <= 40; i += 1) {
      const arriba: IdHito = `ms-${1000 + i}-r${i}a`;
      const abajo: IdHito = `ms-${1000 + i}-r${i}b`;
      const nudo: IdHito = `ms-${1000 + i}-r${i}c`;
      hitos.push(hito(arriba, 1000 + i), hito(abajo, 1000 + i), hito(nudo, 1000 + i));
      aristas.push(
        arista(`e-${i}a`, anterior, arriba),
        arista(`e-${i}b`, anterior, abajo),
        arista(`e-${i}c`, arriba, nudo),
        arista(`e-${i}d`, abajo, nudo),
      );
      anterior = nudo;
    }
    expect(ciclos(indexarHistoria(grafo(hitos, aristas)))).toEqual([]);
  });

  it('ordena los grupos por su primer hito aunque se entrelacen en el tiempo', () => {
    const entrelazados = indexarHistoria(
      grafo(
        [hito('ms-1900-a', 1900), hito('ms-1910-b', 1910), hito('ms-1920-c', 1920), hito('ms-1950-d', 1950)],
        [
          arista('e-001', 'ms-1910-b', 'ms-1920-c'),
          arista('e-002', 'ms-1920-c', 'ms-1910-b'),
          arista('e-003', 'ms-1950-d', 'ms-1900-a'),
          arista('e-004', 'ms-1900-a', 'ms-1950-d'),
        ],
      ),
    );
    expect(componentesConCiclo(entrelazados).map(ids)).toEqual([
      ['ms-1900-a', 'ms-1950-d'],
      ['ms-1910-b', 'ms-1920-c'],
    ]);
  });

  it('un hito que se señala con un tipo descartado no forma grupo', () => {
    const bucle = indexarHistoria(
      grafo([hito('ms-1900-x', 1900)], [arista('e-001', 'ms-1900-x', 'ms-1900-x', 'historical_influence')]),
    );
    expect(componentesConCiclo(bucle, { tipos: ['problem_to_solution'] })).toEqual([]);
    expect(componentesConCiclo(bucle).map(ids)).toEqual([['ms-1900-x']]);
  });

  it('agrupa los hitos que se alcanzan unos a otros', () => {
    expect(componentesConCiclo(historia).map(ids)).toEqual([['ms-1990-g', 'ms-1990-h']]);
  });

  it('señala los hitos sin ningún vínculo', () => {
    expect(ids(hitosSinVinculos(historia))).toEqual(['ms-1980-f']);
  });

  it('separa las islas, de la más grande a la más pequeña', () => {
    expect(islas(historia).map(ids)).toEqual([
      ['ms-1950-a', 'ms-1955-d', 'ms-1960-b', 'ms-1965-e', 'ms-1970-c'],
      ['ms-1990-g', 'ms-1990-h'],
      ['ms-1980-f'],
    ]);
  });

  it('a igual tamaño, va antes la isla que empieza antes', () => {
    const dos = indexarHistoria(
      grafo(
        [hito('ms-1990-c', 1990), hito('ms-1991-d', 1991), hito('ms-1900-a', 1900), hito('ms-1901-b', 1901)],
        [arista('e-001', 'ms-1990-c', 'ms-1991-d'), arista('e-002', 'ms-1900-a', 'ms-1901-b')],
      ),
    );
    expect(islas(dos).map(ids)).toEqual([
      ['ms-1900-a', 'ms-1901-b'],
      ['ms-1990-c', 'ms-1991-d'],
    ]);
  });

  it('encuentra los vínculos que van hacia atrás en el tiempo', () => {
    expect(vinculosHaciaAtras(historia).map(flecha)).toEqual(['ms-1970-c → ms-1965-e (e-004)']);
  });
});
