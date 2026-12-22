import { describe, expect, it } from 'vitest';
import { CARRERA, darPaso, ESPERA, iniciarEjecucion, type Paso } from './ejecucion.ts';
import {
  claveDeEjecucion,
  compararFinales,
  explorar,
  loQueImpide,
  MAXIMO_DE_GRAFOS,
  pasoHacia,
} from './exploracion.ts';
import type { Ejecucion } from './grafo.ts';
import { REGLAS } from './ordenes.ts';
import type { Instruccion, Programa } from './programa.ts';
import {
  bandera,
  contador,
  cruzados,
  dosMiradas,
  EN_FILA,
  RELAJADO,
  SINCRONIZADO,
  sumarSinAtomicos,
} from './programas.ts';

const LOS_DOS_CEROS = 'r1 = 0, r2 = 0';

function dar(programa: Programa, ...pasos: readonly Paso[]): Ejecucion {
  return pasos.reduce((ejecucion, paso) => {
    const dado = darPaso(programa, 'cpp', ejecucion, paso);
    if (dado === null) throw new Error(`no se puede dar el paso ${JSON.stringify(paso)}`);
    return dado.ejecucion;
  }, iniciarEjecucion(programa));
}

describe('la tabla de finales', () => {
  const programa = cruzados(SINCRONIZADO);
  const tabla = explorar(programa, 'cpp');

  it('cuenta una vez los grafos a los que se llega por varios caminos', () => {
    expect(tabla?.grafos).toBe(14);
    expect(explorar(dosMiradas, 'cpp')?.grafos).toBe(19);
  });

  it('dice a cuántos pasos está cada final y en cuántos hay que mirar atrás', () => {
    const alcance = tabla?.desde(iniciarEjecucion(programa));
    expect(alcance?.get(LOS_DOS_CEROS)).toEqual({ pasos: 4, atrasos: 1 });
    expect(alcance?.get('r1 = 0, r2 = 1')).toEqual({ pasos: 4, atrasos: 0 });
    expect(alcance?.get('r1 = 9')).toBeUndefined();
  });

  it('olvida los finales a los que ya no se llega', () => {
    const leido = dar(
      programa,
      { hilo: 2, con: 'variable-y/inicial' },
      { hilo: 1, con: 'variable-x/inicial' },
      { hilo: 1, con: 'hilo-2/linea-1' },
    );
    expect([...(tabla?.desde(leido)?.keys() ?? [])].sort(compararFinales)).toEqual([
      'r1 = 1, r2 = 0',
      'r1 = 1, r2 = 1',
    ]);
  });

  it('no sabe nada de una historia de otro programa', () => {
    expect(tabla?.desde(dar(dosMiradas, { hilo: 1, con: 'variable-x/inicial' }))).toBeNull();
  });

  it('es la misma para dos programas iguales y otra para otra regla', () => {
    expect(explorar(cruzados(SINCRONIZADO), 'cpp')).toBe(tabla);
    expect(explorar(programa, 'armv8')?.finales).not.toContain(LOS_DOS_CEROS);
  });

  it('un bucle que no llega a salir también es un final, además de los que salen leyendo algo viejo', () => {
    const guardar = (valor: number): Instruccion => ({
      tipo: 'guardar',
      variable: 'x',
      valor,
      orden: 'relaxed',
    });
    const conBucle = (bucle: Instruccion, ...valores: readonly number[]): Programa => ({
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [valores.map(guardar), [bucle]],
      observar: ['x'],
    });
    const esperar: Instruccion = { tipo: 'esperar', variable: 'x', valor: 1, orden: 'relaxed' };
    const girar: Instruccion = { tipo: 'girar', variable: 'x', orden: 'relaxed' };
    for (const regla of REGLAS) {
      const finales = (programa: Programa) => explorar(programa, regla)?.finales;
      expect(finales(conBucle(esperar, 1, 2)), regla).toEqual([ESPERA, 'x = 2']);
      // Si lo último lo deja salir, acaba saliendo.
      expect(finales(conBucle(esperar, 2, 1)), regla).toEqual(['x = 1']);
      expect(finales(conBucle(girar, 2, 1)), regla).toContain(ESPERA);
      expect(finales(conBucle(girar, 1, 2)), regla).not.toContain(ESPERA);
    }
  });

  it('se rinde si hay demasiados grafos', () => {
    const lecturas = Array.from(
      { length: 11 },
      () => ({ tipo: 'cargar', variable: 'x', registro: 'r', orden: 'relaxed' }) as const,
    );
    // Doce estados por hilo: 12 ** 4 = 20 736 grafos, justo por encima del máximo.
    const hilos = (cuantos: number): Programa => ({
      variables: [{ nombre: 'x', atomica: true }],
      hilos: Array.from({ length: cuantos }, () => lecturas),
    });
    expect(12 ** 4).toBeGreaterThan(MAXIMO_DE_GRAFOS);
    expect(explorar(hilos(4), 'cpp')).toBeNull();
    expect(explorar(hilos(3), 'cpp')?.grafos).toBe(12 ** 3);
  });

  it('encuentra la suma que más se pierde', () => {
    expect(explorar(contador(3, false), 'cpp')?.finales).toEqual([
      'n = 2',
      'n = 3',
      'n = 4',
      'n = 5',
      'n = 6',
    ]);
    expect(explorar(contador(3, true), 'cpp')?.finales).toEqual(['n = 6']);
  });
});

describe('el paso hacia un final', () => {
  const programa = cruzados(SINCRONIZADO);

  it('acerca un paso y no lee nada atrasado si se puede evitar', () => {
    const escrito = dar(programa, { hilo: 1, con: 'variable-x/inicial' });
    expect(pasoHacia(programa, 'cpp', escrito, LOS_DOS_CEROS)?.paso).toEqual({
      hilo: 1,
      con: 'variable-y/inicial',
    });
  });

  it('no hay ninguno si ya se ha llegado o si no se puede llegar', () => {
    const vacio = iniciarEjecucion(programa);
    expect(pasoHacia(programa, 'cpp', vacio, 'r1 = 7')).toBeNull();
    const acabado = dar(
      programa,
      { hilo: 1, con: 'variable-x/inicial' },
      { hilo: 1, con: 'variable-y/inicial' },
      { hilo: 2, con: 'variable-y/inicial' },
      { hilo: 2, con: 'variable-x/inicial' },
    );
    expect(pasoHacia(programa, 'cpp', acabado, LOS_DOS_CEROS)).toBeNull();
  });
});

describe('la clave de una ejecución', () => {
  it('es la misma si se llega al mismo grafo en otro orden', () => {
    const programa = cruzados(SINCRONIZADO);
    const [a, b] = [
      { hilo: 1, con: 'variable-x/inicial' },
      { hilo: 2, con: 'variable-y/inicial' },
    ];
    expect(claveDeEjecucion(dar(programa, a, b))).toBe(claveDeEjecucion(dar(programa, b, a)));
    expect(claveDeEjecucion(dar(programa, a))).not.toBe(claveDeEjecucion(dar(programa, b)));
  });

  it('distingue de dónde se lee, si se ha saltado una línea y si hay una carrera', () => {
    const programa = bandera(SINCRONIZADO);
    const saltada = dar(programa, { hilo: 2, con: 'variable-listo/inicial' });
    expect(claveDeEjecucion(saltada)).toBe(
      '0|2 1<variable-listo/inicial|variable-datos/inicial|variable-listo/inicial|',
    );
    const suma = sumarSinAtomicos(false);
    const chocada = dar(
      suma,
      { hilo: 1, con: 'variable-n/inicial' },
      { hilo: 1, con: 'variable-n/inicial' },
      { hilo: 2, con: null },
    );
    expect(claveDeEjecucion(chocada)).toMatch(/\|carrera$/u);
  });
});

it('los finales se ordenan como números, no como letras', () => {
  expect(['n = 10', 'n = 2', 'n = 1'].sort(compararFinales)).toEqual(['n = 1', 'n = 2', 'n = 10']);
});

describe('lo que impide un final', () => {
  it('es el primer paso de su camino que los órdenes no dejan dar', () => {
    expect(loQueImpide(cruzados(EN_FILA), 'cpp', LOS_DOS_CEROS)).toMatchObject({
      hilo: 2,
      linea: 2,
      con: 'variable-x/inicial',
      valor: 0,
      motivo: { clase: 'ciclo' },
    });
    expect(loQueImpide(cruzados(RELAJADO, 'seq_cst'), 'cpp', LOS_DOS_CEROS)).toMatchObject({
      motivo: { clase: 'ciclo' },
    });
    expect(loQueImpide(cruzados(RELAJADO), 'sc', LOS_DOS_CEROS)).toMatchObject({
      motivo: { clase: 'no-es-la-ultima' },
    });
  });

  it('en una carrera, lo que ha ordenado los dos accesos', () => {
    expect(loQueImpide(bandera(SINCRONIZADO), 'cpp', CARRERA)).toEqual({
      hilo: 2,
      linea: 2,
      con: null,
      valor: null,
      motivo: {
        clase: 'ya-ordenada',
        por: 'hilo-1/linea-1',
        aviso: { de: 'hilo-1/linea-2', en: 'hilo-2/linea-1' },
      },
    });
  });

  it('no hay nada si el final puede salir, o si no sale ni con todo en relaxed', () => {
    expect(loQueImpide(cruzados(SINCRONIZADO), 'cpp', LOS_DOS_CEROS)).toBeNull();
    expect(loQueImpide(dosMiradas, 'cpp', 'r1 = 2, r2 = 1')).toBeNull();
  });
});
