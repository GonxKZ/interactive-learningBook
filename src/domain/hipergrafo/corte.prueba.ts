import { describe, expect, it } from 'vitest';
import type { NumeroDeVolumen } from '../compartido/identificadores.ts';
import { arista, grafo, hito } from './_pruebas/historia.ts';
import { indexarHistoria } from './consultas.ts';
import { cortar } from './corte.ts';
import type { Corte } from './corte.ts';
import type { Hito } from './hipergrafo.ts';

/** Cada hito vive en el volumen que indica la cifra final de su nombre: «ms-1950-a3» → III. */
const porNombre = ({ id }: Hito): NumeroDeVolumen => {
  const cifra = Number(id.at(-1));
  return cifra === 1 || cifra === 2 || cifra === 3 ? cifra : 8;
};

/** «ms-1950-a3 en III·0»: dónde quedó cada hito. */
const donde = (corte: Corte): readonly string[] =>
  corte.ubicaciones.map(({ hito: { id }, estrato, fila }) => `${id} en ${estrato}·${fila}`);
const hilos = (corte: Corte): readonly string[] =>
  corte.hilos.map(
    ({ vinculo: { desde, hacia }, estrato, fila }) => `${desde.id} → ${hacia.id} en ${estrato}·${fila}`,
  );

describe('el corte', () => {
  it('pone cada hito en su estrato y, si nada lo impide, en la fila de abajo', () => {
    const corte = cortar(
      indexarHistoria(grafo([hito('ms-1950-a1', 1950), hito('ms-1960-b2', 1960)], [])),
      porNombre,
      { separacion: 2 },
    );
    expect(donde(corte)).toEqual(['ms-1950-a1 en 1·0', 'ms-1960-b2 en 2·0']);
  });

  it('tiene siempre los ocho estratos, de abajo arriba, y uno vacío conserva una fila', () => {
    const corte = cortar(indexarHistoria(grafo([hito('ms-1950-a1', 1950)], [])), porNombre, {
      separacion: 2,
    });
    expect(corte.estratos).toEqual([
      { volumen: 1, filas: 1 },
      { volumen: 2, filas: 1 },
      { volumen: 3, filas: 1 },
      { volumen: 4, filas: 1 },
      { volumen: 5, filas: 1 },
      { volumen: 6, filas: 1 },
      { volumen: 7, filas: 1 },
      { volumen: 8, filas: 1 },
    ]);
  });

  it('abre una fila nueva cuando dos hitos del estrato están demasiado cerca en el tiempo', () => {
    const corte = cortar(
      indexarHistoria(
        grafo([hito('ms-1950-a1', 1950), hito('ms-1951-b1', 1951), hito('ms-1952-c1', 1952)], []),
      ),
      porNombre,
      { separacion: 2 },
    );
    expect(donde(corte)).toEqual(['ms-1950-a1 en 1·0', 'ms-1951-b1 en 1·1', 'ms-1952-c1 en 1·0']);
    expect(corte.estratos[0]).toEqual({ volumen: 1, filas: 2 });
  });

  it('con una separación de un año, solo los hitos del mismo año necesitan filas distintas', () => {
    const corte = cortar(
      indexarHistoria(
        grafo([hito('ms-1950-a1', 1950), hito('ms-1950-b1', 1950), hito('ms-1951-c1', 1951)], []),
      ),
      porNombre,
      { separacion: 1 },
    );
    expect(donde(corte)).toEqual(['ms-1950-a1 en 1·0', 'ms-1950-b1 en 1·1', 'ms-1951-c1 en 1·0']);
  });

  it('continúa la fila del problema que el hito resuelve y la une con un hilo', () => {
    // a abre la fila 0; b ocupa la 1 porque está demasiado cerca; c resuelve el problema de b y sigue
    // su fila, aunque la de abajo esté libre.
    const corte = cortar(
      indexarHistoria(
        grafo(
          [hito('ms-1950-a1', 1950), hito('ms-1951-b1', 1951), hito('ms-1960-c1', 1960)],
          [arista('e-001', 'ms-1951-b1', 'ms-1960-c1')],
        ),
      ),
      porNombre,
      { separacion: 2 },
    );
    expect(donde(corte)).toEqual(['ms-1950-a1 en 1·0', 'ms-1951-b1 en 1·1', 'ms-1960-c1 en 1·1']);
    expect(hilos(corte)).toEqual(['ms-1951-b1 → ms-1960-c1 en 1·1']);
  });

  it('entre dos problemas que el hito resuelve, sigue el más reciente', () => {
    const corte = cortar(
      indexarHistoria(
        grafo(
          [hito('ms-1950-a1', 1950), hito('ms-1951-b1', 1951), hito('ms-1960-c1', 1960)],
          [arista('e-001', 'ms-1950-a1', 'ms-1960-c1'), arista('e-002', 'ms-1951-b1', 'ms-1960-c1')],
        ),
      ),
      porNombre,
      { separacion: 2 },
    );
    expect(hilos(corte)).toEqual(['ms-1951-b1 → ms-1960-c1 en 1·1']);
  });

  it('si los dos problemas son del mismo año, sigue la fila más baja', () => {
    const corte = cortar(
      indexarHistoria(
        grafo(
          [hito('ms-1950-a1', 1950), hito('ms-1950-b1', 1950), hito('ms-1960-c1', 1960)],
          [arista('e-001', 'ms-1950-b1', 'ms-1960-c1'), arista('e-002', 'ms-1950-a1', 'ms-1960-c1')],
        ),
      ),
      porNombre,
      { separacion: 2 },
    );
    expect(hilos(corte)).toEqual(['ms-1950-a1 → ms-1960-c1 en 1·0']);
  });

  it('no tiende hilo si entre los dos hitos de la fila se ha colado otro', () => {
    // b resuelve el problema de a, pero c ocupa ya el final de la fila de a.
    const corte = cortar(
      indexarHistoria(
        grafo(
          [hito('ms-1950-a1', 1950), hito('ms-1955-c1', 1955), hito('ms-1960-b1', 1960)],
          [arista('e-001', 'ms-1950-a1', 'ms-1960-b1')],
        ),
      ),
      porNombre,
      { separacion: 2 },
    );
    expect(donde(corte)).toEqual(['ms-1950-a1 en 1·0', 'ms-1955-c1 en 1·0', 'ms-1960-b1 en 1·0']);
    expect(hilos(corte)).toEqual([]);
  });

  it('no tiende hilo con la fila de un problema que aún está demasiado cerca', () => {
    const corte = cortar(
      indexarHistoria(
        grafo(
          [hito('ms-1950-a1', 1950), hito('ms-1951-b1', 1951)],
          [arista('e-001', 'ms-1950-a1', 'ms-1951-b1')],
        ),
      ),
      porNombre,
      { separacion: 2 },
    );
    expect(donde(corte)).toEqual(['ms-1950-a1 en 1·0', 'ms-1951-b1 en 1·1']);
    expect(hilos(corte)).toEqual([]);
  });

  it('solo tienden hilo los vínculos de los tipos elegidos y que avanzan en el tiempo', () => {
    const historia = indexarHistoria(
      grafo(
        [hito('ms-1950-a1', 1950), hito('ms-1960-b1', 1960), hito('ms-1970-c1', 1970)],
        [
          arista('e-001', 'ms-1950-a1', 'ms-1960-b1', 'historical_influence'),
          arista('e-002', 'ms-1970-c1', 'ms-1960-b1'),
        ],
      ),
    );
    expect(hilos(cortar(historia, porNombre, { separacion: 2 }))).toEqual([]);
    expect(
      hilos(
        cortar(historia, porNombre, {
          separacion: 2,
          tiposDeHilo: ['problem_to_solution', 'historical_influence'],
        }),
      ),
    ).toEqual(['ms-1950-a1 → ms-1960-b1 en 1·0']);
  });

  it('no tiende hilos entre estratos distintos', () => {
    const corte = cortar(
      indexarHistoria(
        grafo(
          [hito('ms-1950-a1', 1950), hito('ms-1960-b2', 1960)],
          [arista('e-001', 'ms-1950-a1', 'ms-1960-b2')],
        ),
      ),
      porNombre,
      { separacion: 2 },
    );
    expect(hilos(corte)).toEqual([]);
  });

  it('encuentra dónde quedó un hito', () => {
    const corte = cortar(indexarHistoria(grafo([hito('ms-1950-a3', 1950)], [])), porNombre, {
      separacion: 2,
    });
    expect(corte.ubicacion('ms-1950-a3')).toMatchObject({ estrato: 3, fila: 0 });
    expect(corte.ubicacion('ms-2000-nadie')).toBeNull();
  });

  it('se niega a trabajar con una separación que no sea un número positivo', () => {
    const historia = indexarHistoria(grafo([], []));
    expect(() => cortar(historia, porNombre, { separacion: 0 })).toThrow(
      new RangeError('La separación entre hitos de una fila debe ser positiva, y es 0'),
    );
    expect(() => cortar(historia, porNombre, { separacion: Number.NaN })).toThrow(RangeError);
  });
});
