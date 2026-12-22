/** Las cuatro tablas contra un `Set`, con miles de operaciones al azar, y sus invariantes después de cada una. */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import {
  CONTROL_LAPIDA,
  CONTROL_VACIA,
  LAPIDA,
  VACIA,
  claveEn,
  clavesDe,
  direccionDeCasilla,
  distancia,
  etiquetaDe,
  iniciarTabla,
  maximoDe,
  mirar,
  nodosDe,
  normalizar,
  sitioDe,
} from './modelo.ts';
import type { Borrado, EstadoDeTabla, Estrategia, Operacion } from './modelo.ts';
import { rango } from '../comun/numeros.ts';
import { aplicarPlan, dondeSeEncuentra, motivoParaNoHacer, planear } from './planes.ts';

const enOrden = (claves: Iterable<number>): readonly number[] => [...claves].sort((una, otra) => una - otra);

/** Lo que tiene que cumplirse en cualquier tabla cuando no hay ninguna operación a medias. */
function comprobar(estado: EstadoDeTabla, modelo: ReadonlySet<number>): void {
  const { forma, memoria, cabecera } = estado;
  const { tabla, n, libres, vieja } = cabecera;
  const casillas = rango(0, tabla.capacidad);
  expect(vieja).toBeNull();
  expect(n).toBe(modelo.size);
  expect(enOrden(clavesDe(estado, tabla))).toEqual(enOrden(modelo));

  if (forma.estrategia === 'listas') {
    expect(libres).toBe(maximoDe(forma, tabla.capacidad) - n);
    for (const cubo of casillas)
      for (const { clave } of nodosDe(memoria, tabla, cubo)) expect(sitioDe(forma, tabla, clave)).toBe(cubo);
    return;
  }

  const { control } = tabla;
  const marcas = casillas.filter((casilla) =>
    control === null
      ? mirar(memoria, direccionDeCasilla(tabla, casilla)) === LAPIDA
      : mirar(memoria, control + casilla) === CONTROL_LAPIDA,
  );
  expect(libres).toBe(maximoDe(forma, tabla.capacidad) - n - marcas.length);
  if (forma.borrado === 'desplazar') expect(marcas).toEqual([]);

  const ocupadas = casillas.flatMap((casilla) => {
    const clave = claveEn(memoria, tabla, casilla);
    return clave === null ? [] : [{ casilla, clave }];
  });
  for (const { casilla, clave } of ocupadas) {
    if (control !== null) {
      expect(mirar(memoria, control + casilla)).toBe(etiquetaDe(forma, clave));
      continue;
    }
    // Desde donde le toca hasta donde está no hay ninguna vacía: si la hubiera, la búsqueda acabaría ahí.
    const lejos = distancia(forma, tabla, clave, casilla);
    const camino = rango(0, lejos).map((paso) => (casilla - paso - 1 + tabla.capacidad) % tabla.capacidad);
    expect(camino.map((otra) => mirar(memoria, direccionDeCasilla(tabla, otra)))).not.toContain(VACIA);
    if (forma.estrategia === 'robin-hood' && lejos > 0) {
      const anterior = (casilla - 1 + tabla.capacidad) % tabla.capacidad;
      const vecina = claveEn(memoria, tabla, anterior);
      expect(vecina === null ? -1 : distancia(forma, tabla, vecina, anterior)).toBeGreaterThanOrEqual(
        lejos - 1,
      );
    }
  }
  if (control !== null) {
    const vacias = casillas.filter((casilla) => mirar(memoria, control + casilla) === CONTROL_VACIA);
    expect(vacias.length).toBeGreaterThan(0);
  }
}

const operacion = (maxima: number): fc.Arbitrary<Operacion> => {
  const clave = fc.integer({ min: 0, max: maxima });
  return fc.oneof(
    { weight: 5, arbitrary: fc.record({ tipo: fc.constant('poner' as const), clave }) },
    { weight: 3, arbitrary: fc.record({ tipo: fc.constant('quitar' as const), clave }) },
    { weight: 2, arbitrary: fc.record({ tipo: fc.constant('buscar' as const), clave }) },
  );
};

const sinPerderNada = fc.constantFrom<readonly [Estrategia, Borrado]>(
  ['listas', 'desplazar'],
  ['lineal', 'lapidas'],
  ['lineal', 'desplazar'],
  ['robin-hood', 'desplazar'],
  ['control', 'lapidas'],
);

test.prop(
  [
    sinPerderNada,
    fc.record({
      capacidad: fc.constantFrom(4, 8, 16, 32),
      carga: fc.constantFrom(50, 75, 90, 100, 200),
      semilla: fc.nat(),
      deUnVistazo: fc.boolean(),
      bitsDeEtiqueta: fc.integer({ min: 0, max: 7 }),
      montonUsado: fc.boolean(),
      principio: fc.constantFrom(0, 16, 32, 48),
    }),
    fc
      .constantFrom(12, 60, 400)
      .chain((maxima) => fc.array(operacion(maxima), { maxLength: 70, size: 'max' })),
  ],
  { numRuns: 250 },
)(
  'cada tabla contesta lo mismo que un Set, crece cuando le toca y conserva sus invariantes',
  ([estrategia, borrado], resto, lista) => {
    let estado = iniciarTabla(normalizar({ estrategia, borrado, ...resto }));
    const modelo = new Set<number>();
    for (const una of lista) {
      expect(motivoParaNoHacer(estado, una)).toBeNull();
      const estaba = modelo.has(una.clave);
      const plan = planear(estado, una);
      switch (una.tipo) {
        case 'poner':
          expect(plan.resultado.tipo).toBe(estaba ? 'ya-estaba' : 'puesta');
          modelo.add(una.clave);
          break;
        case 'quitar':
          expect(plan.resultado.tipo).toBe(estaba ? 'quitada' : 'no-estaba');
          modelo.delete(una.clave);
          break;
        case 'buscar':
          expect(plan.resultado.tipo).toBe(estaba ? 'esta' : 'no-esta');
          break;
      }
      estado = aplicarPlan(estado, plan);
    }
    comprobar(estado, modelo);
    for (const clave of modelo) expect(dondeSeEncuentra(estado, clave)).not.toBeNull();
  },
);
