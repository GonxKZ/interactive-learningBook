import { describe, expect, it } from 'vitest';
import { mesaDelAllreduce } from '#dominio/instrumentos/ins-coste-de-un-allreduce/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-coste-de-un-allreduce/motor.ts';
import { ajustes } from './ajustes.ts';
import { enlacesDe, flechaEntre, graficaDe, lugarDe, reglaDe, trozosDe, viajesDe } from './geometria.ts';

const { motor, escenarios } = mesaDelAllreduce;

function configuracionDe(id: string): Configuracion {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena «${id}»`);
  return escena.configuracion;
}
const LIBRE = configuracionDe('libre');

/** Los estados de una historia, uno por ronda. */
function historia(configuracion: Configuracion): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (;;) {
    const estado = estados.at(-1);
    const accion = estado === undefined ? null : motor.siguiente(estado);
    if (estado === undefined || accion === null) return estados;
    estados.push(motor.reducir(estado, accion).estado);
  }
}

describe('dónde va cada cosa', () => {
  it('ninguna tarjeta pisa a otra ni se sale, y la que sigue a otra es su vecina', () => {
    for (const cuantas of [2, 4, 8] as const) {
      const lugares = Array.from({ length: cuantas }, (_, numero) => lugarDe(numero, cuantas));
      for (const [numero, { x, y, ancho, alto }] of lugares.entries()) {
        expect([x - ancho / 2 >= 0, x + ancho / 2 <= 100, y - alto / 2 >= 0, y + alto / 2 <= 56]).toEqual([
          true,
          true,
          true,
          true,
        ]);
        const siguiente = lugares[(numero + 1) % cuantas];
        expect(siguiente?.x === x || siguiente?.y === y).toBe(true);
        for (const otra of lugares.slice(numero + 1))
          expect(Math.abs(otra.x - x) >= ancho + 5 || Math.abs(otra.y - y) >= alto + 5).toBe(true);
      }
    }
  });

  it('los mensajes van rectos entre vecinas y, si no, por el pasillo', () => {
    expect(flechaEntre({ de: 0, a: 1 }, 8).camino).toBe('M20 10L26.67 10');
    expect(flechaEntre({ de: 3, a: 4 }, 8).camino).toBe('M90 20L90 36');
    expect(flechaEntre({ de: 2, a: 0 }, 8).camino).toBe('M58.33 20C58.33 32 15 32 15 20');
    expect(flechaEntre({ de: 4, a: 0 }, 8).camino).toBe('M85 36C85 28 15 28 15 20');
    expect(flechaEntre({ de: 0, a: 1 }, 2).camino).toBe('M36 32L64 32');
    expect(flechaEntre({ de: 1, a: 0 }, 2).camino).toBe('M64 24L36 24');
    expect(flechaEntre({ de: 3, a: 4 }, 8).punta).toBe('M90 36L88.6 34.04L91.4 34.04Z');
  });

  it('se ven de antemano todos los caminos que se van a usar', () => {
    for (const manera of ['anillo', 'arbol', 'todas-a-la-0'] as const)
      for (const tarjetas of [2, 4, 8] as const) {
        const configuracion = { ...LIBRE, manera, tarjetas };
        const par = (de: number, a: number): string => [de, a].sort().join('-');
        const usados = historia(configuracion).flatMap(({ ultimos }) =>
          ultimos.map(({ de, a }) => par(de, a)),
        );
        const dibujados = enlacesDe(configuracion).map(({ de, a }) => par(de, a));
        expect(new Set(dibujados)).toEqual(new Set(usados));
      }
  });
});

describe('lo que cambia en una ronda', () => {
  it('sube el trozo que llega, y viaja con su número', () => {
    const [antes, ahora] = historia(configuracionDe('cuatro-en-anillo'));
    if (antes === undefined || ahora === undefined) throw new Error('la historia está vacía');
    expect(trozosDe(ahora, antes, 1)).toEqual([
      { numero: 0, lleva: 1, llevaba: 1, llega: false },
      { numero: 1, lleva: 1, llevaba: 1, llega: false },
      { numero: 2, lleva: 1, llevaba: 1, llega: false },
      { numero: 3, lleva: 2, llevaba: 1, llega: true },
    ]);
    expect(trozosDe(ahora, null, 1)[3]).toMatchObject({ lleva: 2, llevaba: 2 });
    expect(viajesDe(ahora)[0]).toEqual({ desde: 'tarjeta-0', hacia: 'tarjeta-1', que: '3' });
    const enArbol = historia({ ...LIBRE, manera: 'arbol' })[3];
    expect(enArbol === undefined ? [] : viajesDe(enArbol)).toEqual([
      { desde: 'tarjeta-4', hacia: 'tarjeta-0', que: 'todo' },
    ]);
    expect(enArbol === undefined ? [] : trozosDe(enArbol, null, 0).every(({ llega }) => llega)).toBe(true);
  });

  it('la regla mide lo que dura la historia, o lo que diga la escena', () => {
    const suya = reglaDe(LIBRE);
    expect(14 * (suya.fijo + suya.pasar)).toBeCloseTo(100, 9);
    const corta = reglaDe(configuracionDe('vector-corto'));
    expect(corta).toMatchObject({ mide: 150 });
    expect(14 * corta.fijo).toBeCloseTo((100 * 140) / 150, 9);
  });

  it('en las historias que se comparan, el tiempo cabe en la regla y las dos usan la misma', () => {
    for (const { configuracion, comparar } of escenarios) {
      if (comparar === undefined) continue;
      expect(comparar.configuracion.regla).toBe(configuracion.regla);
      for (const una of [configuracion, comparar.configuracion]) {
        const { fijo, pasar } = reglaDe(una);
        expect((historia(una).length - 1) * (fijo + pasar)).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('las tres curvas', () => {
  it('se cruzan donde el anillo alcanza al árbol', () => {
    const { curvas, ahora, cruce, tamanos, tiempos } = graficaDe(LIBRE);
    expect(curvas.map(({ manera, suya }) => [manera, suya])).toEqual([
      ['todas-a-la-0', false],
      ['arbol', false],
      ['anillo', true],
    ]);
    expect(ahora.rotulo).toBe('1 MiB');
    // 246 KiB es casi el segundo tamaño escrito, y queda antes del MiB que se prueba.
    expect(cruce?.x).toBeCloseTo(tamanos[1]?.donde ?? 0, 0);
    expect(cruce?.x).toBeLessThan(ahora.donde);
    expect(tamanos.map(({ rotulo }) => rotulo)).toEqual(['4 KiB', '256 KiB', '16 MiB', '1 GiB']);
    expect(tiempos.map(({ rotulo }) => rotulo)).toEqual(['100 µs', '1 ms', '10 ms', '100 ms', '1 s']);
  });

  it('caben en su marco con cualquier ajuste', () => {
    for (const tarjetas of [2, 4, 8] as const)
      for (const caudal of [13.4, 450])
        for (const latencia of [0, 10, 50])
          for (const bytes of [4096, 1024 ** 3]) {
            const { curvas, tiempos, cruce } = graficaDe({ ...LIBRE, tarjetas, caudal, latencia, bytes });
            // Los nombres van de arriba abajo, y la hoja de estilos solo tiene que bajar los que se pisan.
            const acaban = curvas.map(({ acaba }) => acaba);
            expect(acaban).toEqual(acaban.toSorted((una, otra) => una - otra));
            for (const y of [
              ...acaban,
              ...curvas.map(({ ahora }) => ahora),
              ...tiempos.map(({ donde }) => donde),
            ]) {
              expect(y).toBeGreaterThanOrEqual(2.99);
              expect(y).toBeLessThanOrEqual(37.01);
            }
            expect(tiempos.length).toBeGreaterThan(2);
            expect(tiempos.length).toBeLessThanOrEqual(5);
            if (latencia === 0 || tarjetas === 2) expect(cruce).toBeNull();
          }
  });
});

describe('los ajustes', () => {
  it('cada uno lee lo que ha puesto', () => {
    const valores: Readonly<Record<string, readonly (number | string)[]>> = {
      manera: ['arbol', 'todas-a-la-0', 'anillo'],
      tamano: [0, 4, 9],
      tarjetas: ['2', '4', '8'],
      enlace: ['nvlink', 'pcie'],
      latencia: [0, 25],
    };
    expect(ajustes.map(({ id }) => id)).toEqual(Object.keys(valores));
    for (const ajuste of ajustes)
      for (const valor of valores[ajuste.id] ?? []) {
        if (ajuste.clase === 'elegir' && typeof valor === 'string')
          expect(ajuste.leer(ajuste.poner(LIBRE, valor))).toBe(valor);
        if (ajuste.clase === 'numero' && typeof valor === 'number')
          expect(ajuste.leer(ajuste.poner(LIBRE, valor))).toBe(valor);
      }
    const tamano = ajustes.find(({ id }) => id === 'tamano');
    expect(tamano?.clase === 'numero' ? [0, 4, 9].map((v) => tamano.escribir?.(v)) : []).toEqual([
      '4 KiB',
      '1 MiB',
      '1 GiB',
    ]);
  });
});
