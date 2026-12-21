import { describe, expect, it } from 'vitest';
import type { IdCarpeta } from '#dominio/compartido/identificadores.ts';
import { capitulo } from '#dominio/curriculo/_pruebas/plan.ts';
import type { PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { arista, grafo, hito } from '#dominio/hipergrafo/_pruebas/historia.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import { erasDe, estratoDeHito, ordenDeRotulos, prepararCorte, rotularCorte } from './corte.ts';

const SILICIO: IdCarpeta = '01_fundamentos_calculo_y_maquina';
const CACHES: IdCarpeta = '02_cpu_caches_y_transferencia';
const SISTEMA: IdCarpeta = '03_sistema_operativo_y_memoria_virtual';
const ORIGEN: IdCarpeta = '00_fuentes_origen';

const volumen = (
  numero: PlanDeVolumen['numero'],
  nombre: string,
  carpetas: readonly IdCarpeta[],
  capitulos: readonly PlanDeCapitulo[] = [],
): PlanDeVolumen => ({ numero, nombre, titulo: `El volumen de ${nombre}`, resumen: '', carpetas, capitulos });

/** Un hito de una era concreta, en unas carpetas concretas. */
const enEra = (
  id: Hito['id'],
  anio: number,
  era: string,
  carpetas: readonly IdCarpeta[] = [SILICIO],
): Hito => ({
  ...hito(id, anio, 'hilo', carpetas),
  era,
});

describe('el estrato de un hito', () => {
  const plan = [
    volumen(1, 'Silicio', [SILICIO, CACHES]),
    volumen(2, 'Sistema', [SISTEMA], [capitulo('memoria-virtual', { hitos: ['ms-1962-atlas'] })]),
  ];
  const estratoDe = estratoDeHito(plan);

  it('es el volumen del capítulo que lo cuenta, aunque sus carpetas digan otra cosa', () => {
    expect(estratoDe(hito('ms-1962-atlas', 1962, 'hilo', [SILICIO]))).toBe(2);
  });

  it('sin capítulo, es el volumen de su primera carpeta que tenga volumen', () => {
    expect(estratoDe(hito('ms-1945-edvac', 1945, 'hilo', [ORIGEN, CACHES, SISTEMA]))).toBe(1);
    expect(estratoDe(hito('ms-1970-unix', 1970, 'hilo', [SISTEMA, SILICIO]))).toBe(2);
  });

  it('si dos volúmenes dicen tener la misma carpeta, la carpeta es del primero', () => {
    const doble = estratoDeHito([volumen(1, 'Silicio', [CACHES]), volumen(2, 'Sistema', [SISTEMA, CACHES])]);
    expect(doble(hito('ms-1980-cache', 1980, 'hilo', [CACHES]))).toBe(1);
  });

  it('se niega a elegir entre dos capítulos que cuentan el mismo hito', () => {
    const repetido = [
      ...plan,
      volumen(3, 'Lenguajes', [], [capitulo('paginacion', { hitos: ['ms-1962-atlas'] })]),
    ];
    expect(() => estratoDeHito(repetido)).toThrow(
      new RangeError('El hito ms-1962-atlas lo cuentan dos capítulos: memoria-virtual y paginacion'),
    );
  });

  it('se niega a adivinar si ni el plan ni las carpetas lo sitúan', () => {
    expect(() => estratoDe(hito('ms-2026-suelto', 2026, 'hilo', [ORIGEN]))).toThrow(
      new RangeError(
        'El hito ms-2026-suelto no lo cuenta ningún capítulo y ninguna de sus carpetas es de un volumen',
      ),
    );
  });
});

describe('las eras', () => {
  it('salen del texto de cada hito, ordenadas y sin repetir', () => {
    const { eras, avisos } = erasDe([
      enEra('ms-1990-b', 1990, '1980-1999: Sistemas modernos'),
      enEra('ms-1940-a', 1940, '1936-1979: Cimientos'),
      enEra('ms-1985-c', 1985, '1980-1999: Sistemas modernos'),
    ]);
    expect(eras).toEqual([
      { desde: 1936, hasta: 1979, nombre: 'Cimientos' },
      { desde: 1980, hasta: 1999, nombre: 'Sistemas modernos' },
    ]);
    expect(avisos).toEqual([]);
  });

  it('avisa de un hito cuyo año queda fuera de su era, antes o después, y acepta los extremos', () => {
    const { avisos: antes } = erasDe([enEra('ms-2014-consenso', 2014, '2015-2026: Rust y GPU')]);
    expect(antes).toEqual(['El hito ms-2014-consenso es de 2014 y su era va de 2015 a 2026']);
    const { avisos: despues } = erasDe([enEra('ms-1957-fortran', 1957, '1936-1956: Cimientos')]);
    expect(despues).toEqual(['El hito ms-1957-fortran es de 1957 y su era va de 1936 a 1956']);
    const { eras: deUnAnio, avisos: sinAvisos } = erasDe([
      enEra('ms-1936-a', 1936, '1936-1956: Cimientos'),
      enEra('ms-1956-b', 1956, '1936-1956: Cimientos'),
      enEra('ms-1960-c', 1960, '1960-1960: Un año'),
    ]);
    expect(sinAvisos).toEqual([]);
    expect(deUnAnio).toHaveLength(2);
  });

  it('se niegan a leer una era mal escrita', () => {
    expect(() => erasDe([enEra('ms-1940-a', 1940, 'Cimientos teóricos')])).toThrow(
      new RangeError('La era «Cimientos teóricos» de ms-1940-a no tiene la forma «1936-1956: Nombre»'),
    );
    expect(() => erasDe([enEra('ms-1940-a', 1940, 'Era 1936-1956: Cimientos')])).toThrow(
      new RangeError('La era «Era 1936-1956: Cimientos» de ms-1940-a no tiene la forma «1936-1956: Nombre»'),
    );
    expect(() => erasDe([enEra('ms-1940-a', 1940, '1936-1956: Cimientos\notra línea')])).toThrow(
      new RangeError(
        'La era «1936-1956: Cimientos\notra línea» de ms-1940-a no tiene la forma «1936-1956: Nombre»',
      ),
    );
    expect(() => erasDe([enEra('ms-1940-a', 1940, '1956-1936: Al revés')])).toThrow(
      new RangeError('La era «1956-1936: Al revés» de ms-1940-a acaba antes de empezar'),
    );
  });

  it('se niegan a aceptar dos eras que se pisan, aunque solo compartan el año límite', () => {
    expect(() =>
      erasDe([enEra('ms-1940-a', 1940, '1936-1960: Una'), enEra('ms-1958-b', 1958, '1955-1970: Otra')]),
    ).toThrow(new RangeError('Las eras «Una» (1936-1960) y «Otra» (1955-1970) se pisan'));
    expect(() =>
      erasDe([enEra('ms-1940-a', 1940, '1936-1960: Una'), enEra('ms-1965-b', 1965, '1960-1970: Otra')]),
    ).toThrow(new RangeError('Las eras «Una» (1936-1960) y «Otra» (1960-1970) se pisan'));
  });
});

describe('la vista del corte', () => {
  const hipergrafo = grafo(
    [
      enEra('ms-1945-edvac', 1945, '1936-1956: Cimientos', [CACHES]),
      enEra('ms-1950-b', 1950, '1936-1956: Cimientos', [SILICIO]),
      enEra('ms-1962-atlas', 1962, '1957-1979: Fundacionales', [SISTEMA]),
    ],
    [
      arista('e-001', 'ms-1945-edvac', 'ms-1950-b'),
      arista('e-002', 'ms-1950-b', 'ms-1962-atlas', 'historical_influence'),
    ],
  );
  const plan = [
    volumen(1, 'Silicio', [SILICIO, CACHES]),
    volumen(2, 'Sistema', [SISTEMA], [capitulo('memoria-virtual', { hitos: ['ms-1962-atlas'] })]),
  ];
  const vista = prepararCorte({ hipergrafo, plan }, { separacion: 2 });

  it('abarca del primer al último año de la historia', () => {
    expect(vista.anios).toEqual({ desde: 1945, hasta: 1962 });
  });

  it('nombra los estratos con el plan y deja los que faltan con su número', () => {
    expect(vista.estratos.slice(0, 3)).toEqual([
      { volumen: 1, nombre: 'Silicio', titulo: 'El volumen de Silicio', filas: 1 },
      { volumen: 2, nombre: 'Sistema', titulo: 'El volumen de Sistema', filas: 1 },
      { volumen: 3, nombre: 'Volumen III', titulo: 'Volumen III', filas: 1 },
    ]);
    expect(vista.estratos.map(({ nombre }) => nombre).slice(3)).toEqual([
      'Volumen IV',
      'Volumen V',
      'Volumen VI',
      'Volumen VII',
      'Volumen VIII',
    ]);
    const soloTercero = prepararCorte(
      {
        hipergrafo: grafo([enEra('ms-1950-x', 1950, '1936-1956: Cimientos', [SILICIO])], []),
        plan: [volumen(3, 'Lenguajes', [SILICIO])],
      },
      { separacion: 1 },
    );
    expect(soloTercero.estratos.slice(0, 3).map(({ nombre }) => nombre)).toEqual([
      'Volumen I',
      'Volumen II',
      'Lenguajes',
    ]);
  });

  it('coloca cada hito con su capítulo y su número de vínculos', () => {
    expect(vista.hitos).toEqual([
      {
        id: 'ms-1945-edvac',
        anio: 1945,
        titulo: 'Título de ms-1945-edvac',
        estrato: 1,
        fila: 0,
        capitulo: null,
        grado: 1,
      },
      {
        id: 'ms-1950-b',
        anio: 1950,
        titulo: 'Título de ms-1950-b',
        estrato: 1,
        fila: 0,
        capitulo: null,
        grado: 2,
      },
      {
        id: 'ms-1962-atlas',
        anio: 1962,
        titulo: 'Título de ms-1962-atlas',
        estrato: 2,
        fila: 0,
        capitulo: 'memoria-virtual',
        grado: 1,
      },
    ]);
  });

  it('tiende los hilos de problema a solución dentro de cada estrato', () => {
    expect(vista.hilos).toEqual([
      { arista: 'e-001', desde: 'ms-1945-edvac', hacia: 'ms-1950-b', estrato: 1, fila: 0 },
    ]);
  });

  it('lleva las eras de la historia', () => {
    expect(vista.eras.map(({ nombre }) => nombre)).toEqual(['Cimientos', 'Fundacionales']);
  });

  it('sin hitos no hay años que abarcar', () => {
    expect(() => prepararCorte({ hipergrafo: grafo([], []), plan }, { separacion: 2 })).toThrow(
      new RangeError('No hay hitos con los que hacer el corte'),
    );
  });
});

describe('el orden de los rótulos', () => {
  const hipergrafo = grafo(
    [
      enEra('ms-1945-a', 1945, '1936-1956: Cimientos'),
      enEra('ms-1950-b', 1950, '1936-1956: Cimientos'),
      enEra('ms-1955-c', 1955, '1936-1956: Cimientos'),
      enEra('ms-1956-d', 1956, '1936-1956: Cimientos'),
    ],
    [arista('e-001', 'ms-1950-b', 'ms-1955-c'), arista('e-002', 'ms-1955-c', 'ms-1956-d')],
  );
  const vista = prepararCorte({ hipergrafo, plan: [volumen(1, 'Silicio', [SILICIO])] }, { separacion: 1 });

  it('pone primero los destacados, después los más unidos y, a igualdad, los más antiguos', () => {
    expect(ordenDeRotulos(vista, new Set(['ms-1956-d']))).toEqual([
      'ms-1956-d',
      'ms-1955-c',
      'ms-1950-b',
      'ms-1945-a',
    ]);
    expect(ordenDeRotulos(vista, new Set())).toEqual(['ms-1955-c', 'ms-1950-b', 'ms-1956-d', 'ms-1945-a']);
  });
});

describe('los rótulos del corte', () => {
  const hipergrafo = grafo(
    [enEra('ms-1945-a', 1945, '1936-1956: Cimientos'), enEra('ms-1947-b', 1947, '1936-1956: Cimientos')],
    [],
  );
  const vista = prepararCorte({ hipergrafo, plan: [volumen(1, 'Silicio', [SILICIO])] }, { separacion: 1 });
  const medidas = { separacion: 1, holgura: 0, margenIzquierdo: 0, margenDerecho: 100, radioDeMarca: null };

  it('dan a cada hito el acercamiento desde el que se ve su rótulo, sin pisarse en la misma fila', () => {
    const anchos = new Map([
      ['ms-1945-a', 9],
      ['ms-1947-b', 9],
    ]);
    const rotulos = rotularCorte(vista, anchos, ['ms-1945-a', 'ms-1947-b'], medidas);
    // a ocupa [1, 10] desde 1945; b empieza en 2k + 1: no choca cuando 2k + 1 ≥ 10.
    expect(rotulos.get('ms-1945-a')).toEqual({ id: 'ms-1945-a', lado: 'derecha', desde: 0 });
    expect(rotulos.get('ms-1947-b')).toEqual({ id: 'ms-1947-b', lado: 'derecha', desde: 4.5 });
  });

  it('con las marcas como obstáculo, un rótulo no pasa por encima de la marca vecina', () => {
    const anchos = new Map([
      ['ms-1945-a', 9],
      ['ms-1947-b', 1],
    ]);
    const conMarcas = { ...medidas, separacion: 2, radioDeMarca: 1 };
    const rotulos = rotularCorte(vista, anchos, ['ms-1947-b', 'ms-1945-a'], conMarcas);
    // a ocupa [2, 11] desde 1945 y la marca de b ocupa [2k − 1, 2k + 1]: se libran cuando 2k − 1 ≥ 11.
    expect(rotulos.get('ms-1945-a')).toEqual({ id: 'ms-1945-a', lado: 'derecha', desde: 6 });
  });

  it('se niegan a tapar un rótulo con su propia marca', () => {
    const anchos = new Map([
      ['ms-1945-a', 9],
      ['ms-1947-b', 9],
    ]);
    expect(() =>
      rotularCorte(vista, anchos, ['ms-1945-a'], {
        ...medidas,
        separacion: 1.5,
        holgura: 0.5,
        radioDeMarca: 1.25,
      }),
    ).toThrow(
      new RangeError(
        'El rótulo empieza a 1.5 del centro de su marca y necesita al menos 1.75: el radio más la holgura',
      ),
    );
    // Justo en el límite sí vale: a ocupa [1.75, 10.75] y solo le estorba la marca de b, [2k − 1.25, 2k + 1.25],
    // que con 0.5 de holgura deja de molestar cuando 2k − 1.25 ≥ 11.25.
    expect(
      rotularCorte(vista, anchos, ['ms-1945-a'], {
        ...medidas,
        separacion: 1.75,
        holgura: 0.5,
        radioDeMarca: 1.25,
      }).get('ms-1945-a'),
    ).toEqual({ id: 'ms-1945-a', lado: 'derecha', desde: 6.25 });
  });

  it('se niegan a colocar dos veces el mismo rótulo', () => {
    const anchos = new Map([['ms-1945-a', 9]]);
    expect(() => rotularCorte(vista, anchos, ['ms-1945-a', 'ms-1945-a'], medidas)).toThrow(
      new RangeError('ms-1945-a aparece dos veces en el orden de los rótulos'),
    );
  });

  it('se niegan a rotular un hito del que no saben cuánto mide su rótulo', () => {
    expect(() =>
      rotularCorte(vista, new Map([['ms-1945-a', 9]]), ['ms-1945-a', 'ms-1947-b'], medidas),
    ).toThrow(new RangeError('Falta el ancho del rótulo de ms-1947-b'));
    expect(() => rotularCorte(vista, new Map([['ms-1945-a', 9]]), ['ms-2000-nadie'], medidas)).toThrow(
      new RangeError('ms-2000-nadie no es un hito del corte'),
    );
  });

  it('no hacen chocar rótulos de distintos estratos ni de distintas filas', () => {
    const doble = prepararCorte(
      {
        hipergrafo: grafo(
          [
            enEra('ms-1945-a', 1945, '1936-1956: Cimientos', [SILICIO]),
            enEra('ms-1945-b', 1945, '1936-1956: Cimientos', [SILICIO]),
            enEra('ms-1945-c', 1945, '1936-1956: Cimientos', [SISTEMA]),
          ],
          [],
        ),
        plan: [volumen(1, 'Silicio', [SILICIO]), volumen(2, 'Sistema', [SISTEMA])],
      },
      { separacion: 1 },
    );
    const anchos = new Map([
      ['ms-1945-a', 20],
      ['ms-1945-b', 20],
      ['ms-1945-c', 20],
    ]);
    const rotulos = rotularCorte(doble, anchos, ['ms-1945-a', 'ms-1945-b', 'ms-1945-c'], medidas);
    expect(rotulos.get('ms-1945-a')).toEqual({ id: 'ms-1945-a', lado: 'derecha', desde: 0 });
    expect(rotulos.get('ms-1945-b')).toEqual({ id: 'ms-1945-b', lado: 'derecha', desde: 0 });
    expect(rotulos.get('ms-1945-c')).toEqual({ id: 'ms-1945-c', lado: 'derecha', desde: 0 });
  });

  it('sitúan a la izquierda el rótulo que se sale por la derecha, respetando su marca y el margen izquierdo', () => {
    const anchos = new Map([
      ['ms-1945-a', 5],
      ['ms-1947-b', 5],
    ]);
    // Sin margen derecho, b no cabe a la derecha de 1947; a la izquierda ocupa [2k − 7, 2k − 2].
    // Con marca de radio 1 y holgura 0.5, su borde derecho (2k − 2) no toca su propia marca (2k − 1),
    // y el izquierdo (2k − 7) supera el margen izquierdo (−10) ya desde k = 0, pero espera a librar la marca de a (+1 + 0.5): 2k − 7 ≥ 1.5 -> k ≥ 4.25.
    const rotulos = rotularCorte(vista, anchos, ['ms-1947-b'], {
      separacion: 2,
      holgura: 0.5,
      margenIzquierdo: 10,
      margenDerecho: 0,
      radioDeMarca: 1,
    });
    expect(rotulos.get('ms-1947-b')).toEqual({ id: 'ms-1947-b', lado: 'izquierda', desde: 4.25 });

    // El primer hito también cabe a la izquierda desde k = 0 si el margen izquierdo alcanza su borde (−7 ≥ −10).
    const primeroAIzquierda = rotularCorte(vista, anchos, ['ms-1945-a'], {
      separacion: 2,
      holgura: 0.5,
      margenIzquierdo: 10,
      margenDerecho: 0,
      radioDeMarca: 1,
    });
    expect(primeroAIzquierda.get('ms-1945-a')).toEqual({ id: 'ms-1945-a', lado: 'izquierda', desde: 0 });
  });
});
