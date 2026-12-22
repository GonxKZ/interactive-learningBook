import { describe, expect, it } from 'vitest';
import {
  MODELOS,
  PRUEBAS,
  atadosA,
  colocables,
  conBarreras,
  filas,
  haciaLoBuscado,
  permite,
  resultadoDe,
  resultados,
} from './tornasol.ts';
import type { Barrera, IdPrueba, Modelo, Prueba } from './tornasol.ts';

const prueba = (id: IdPrueba): Prueba => PRUEBAS[id];

const COMPLETA: Barrera = 'completa';

describe('qué permite cada modelo', () => {
  it.each<[IdPrueba, readonly Modelo[]]>([
    ['dos-ceros', ['tso', 'debil']],
    ['aviso', ['debil']],
    ['del-futuro', ['debil']],
    ['misma-direccion', []],
    ['cada-uno-la-suya', ['tso', 'debil']],
    ['cuatro', ['debil']],
  ])('el resultado de «%s» cabe en %j', (id, donde) => {
    expect(MODELOS.filter((modelo) => permite(prueba(id), modelo))).toEqual(donde);
  });

  it('en las dos banderas, consistencia secuencial deja tres resultados y TSO, los cuatro', () => {
    const enOrden = (modelo: Modelo) =>
      resultados(prueba('dos-ceros'), modelo)
        .map(({ leido }) => `${String(leido['r1'])}${String(leido['r2'])}`)
        .toSorted();
    expect(enOrden('sc')).toEqual(['01', '10', '11']);
    expect(enOrden('tso')).toEqual(['00', '01', '10', '11']);
  });
});

describe('las filas', () => {
  it('dos hilos de dos accesos se intercalan de seis maneras si se respeta su orden', () => {
    expect(filas(prueba('dos-ceros'), 'sc')).toHaveLength(6);
  });

  it('sin nada que respetar salen las 24 de cuatro accesos', () => {
    expect(filas(prueba('dos-ceros'), 'debil')).toHaveLength(24);
  });

  it('al empezar, consistencia secuencial solo deja poner la primera de cada hilo', () => {
    expect(colocables(prueba('dos-ceros'), 'sc', [])).toEqual(['0.0', '1.0']);
  });

  it('TSO deja que la lectura pase delante de una escritura a otra dirección', () => {
    expect(colocables(prueba('dos-ceros'), 'tso', [])).toEqual(['0.0', '0.1', '1.0', '1.1']);
  });

  it('TSO no deja que se adelanten dos escrituras ni dos lecturas', () => {
    expect(colocables(prueba('aviso'), 'tso', [])).toEqual(['0.0', '1.0']);
  });

  it('una lectura no pasa delante de otra a la misma dirección en ningún modelo', () => {
    expect(colocables(prueba('misma-direccion'), 'debil', [])).toEqual(['0.0', '1.0']);
  });

  it('dice a qué está atado cada acceso', () => {
    expect(atadosA(prueba('dos-ceros'), 'sc', '0.1')).toEqual(['0.0']);
    expect(atadosA(prueba('dos-ceros'), 'tso', '0.1')).toEqual([]);
    expect(atadosA(prueba('cada-uno-la-suya'), 'tso', '0.2')).toEqual(['0.1']);
    expect(atadosA(prueba('dos-ceros'), 'sc', '7.7')).toEqual([]);
  });

  it('lo que ya está puesto no se vuelve a poner', () => {
    expect(colocables(prueba('dos-ceros'), 'sc', ['0.0'])).toEqual(['0.1', '1.0']);
    expect(colocables(prueba('dos-ceros'), 'sc', ['0.0', '0.1', '1.0', '1.1'])).toEqual([]);
  });

  it('rechaza una fila que el modelo no deja formar', () => {
    expect(() => resultadoDe(prueba('dos-ceros'), 'sc', ['0.1'])).toThrow('0.1');
  });
});

describe('lo que lee cada lectura', () => {
  it('lee la última escritura que va delante en la fila', () => {
    expect(resultadoDe(prueba('dos-ceros'), 'sc', ['0.0', '0.1', '1.0', '1.1'])).toEqual({ r1: 0, r2: 1 });
  });

  it('dos lecturas adelantadas a las dos escrituras leen dos ceros', () => {
    expect(resultadoDe(prueba('dos-ceros'), 'tso', ['0.1', '1.1', '0.0', '1.0'])).toEqual({ r1: 0, r2: 0 });
  });

  it('un núcleo lee su propia escritura aunque en la fila vaya detrás', () => {
    const fila = ['0.1', '0.2', '1.1', '1.2', '0.0', '1.0'];
    expect(resultadoDe(prueba('cada-uno-la-suya'), 'tso', fila)).toEqual({ r1: 1, r2: 0, r3: 1, r4: 0 });
  });

  it('de una fila a medias dice solo lo que ya se ha leído', () => {
    expect(resultadoDe(prueba('dos-ceros'), 'tso', ['0.1'])).toEqual({ r1: 0 });
  });
});

describe('el camino hasta el resultado que se busca', () => {
  it('sigue la fila que hay hasta completarla', () => {
    const una = prueba('dos-ceros');
    const camino = haciaLoBuscado(una, 'tso', ['1.1']);
    expect(camino?.[0]).toBe('1.1');
    expect(resultadoDe(una, 'tso', camino ?? [])).toEqual(una.busca);
  });

  it('no existe si el modelo lo prohíbe, ni cuando ya se ha leído otra cosa', () => {
    expect(haciaLoBuscado(prueba('dos-ceros'), 'sc', [])).toBeNull();
    expect(haciaLoBuscado(prueba('dos-ceros'), 'tso', ['0.0', '1.1'])).toBeNull();
  });
});

describe('las barreras', () => {
  it('con una completa en cada hilo no salen los dos ceros en ningún modelo', () => {
    const atada = conBarreras(prueba('dos-ceros'), [COMPLETA, COMPLETA]);
    expect(MODELOS.filter((modelo) => permite(atada, modelo))).toEqual([]);
  });

  it('con una en un solo hilo siguen saliendo', () => {
    expect(permite(conBarreras(prueba('dos-ceros'), [COMPLETA, null]), 'tso')).toBe(true);
    expect(permite(conBarreras(prueba('dos-ceros'), [null, COMPLETA]), 'tso')).toBe(true);
  });

  it('las que solo atan escrituras o solo atan lecturas no sirven para las dos banderas', () => {
    for (const barrera of ['escrituras', 'lecturas'] as const)
      expect(permite(conBarreras(prueba('dos-ceros'), [barrera, barrera]), 'tso')).toBe(true);
  });

  it('el aviso necesita una en quien escribe y otra en quien lee', () => {
    const con = (escribe: Barrera | null, lee: Barrera | null) =>
      permite(conBarreras(prueba('aviso'), [escribe, lee]), 'debil');
    expect(con('escrituras', null)).toBe(true);
    expect(con(null, 'lecturas')).toBe(true);
    expect(con('lecturas', 'escrituras')).toBe(true);
    expect(con('escrituras', 'lecturas')).toBe(false);
  });

  it('en la de los valores del futuro basta con atar cada lectura a la escritura que la sigue', () => {
    expect(permite(conBarreras(prueba('del-futuro'), ['lecturas', 'lecturas']), 'debil')).toBe(false);
    expect(permite(conBarreras(prueba('del-futuro'), ['escrituras', 'escrituras']), 'debil')).toBe(true);
  });

  it('los cuatro se ponen de acuerdo si cada uno de los que miran ata sus dos lecturas', () => {
    const atada = conBarreras(prueba('cuatro'), [null, null, 'lecturas', 'lecturas']);
    expect(permite(atada, 'debil')).toBe(false);
  });

  it('no cambia los hilos que solo tienen un acceso', () => {
    const [primero] = conBarreras(prueba('cuatro'), [COMPLETA]).hilos;
    expect(primero).toEqual(prueba('cuatro').hilos[0]);
  });
});
