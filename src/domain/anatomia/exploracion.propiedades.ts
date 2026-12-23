import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia } from './anatomia.ts';
import { EXPLORACION_INICIAL, explorar, legibles, vinculosALaVista } from './exploracion.ts';
import type { Gesto } from './exploracion.ts';
import { TIPOS_DE_RELACION } from './relacion.ts';

/** Anatomías con jerarquía y vínculos cualesquiera, y un recorrido por sus piezas. */
const anatomias = fc.array(fc.option(fc.nat()), { minLength: 2, maxLength: 10 }).chain((padres) => {
  const ids = padres.map((_, indice) => `p${indice}`);
  const id = fc.constantFrom(...ids);
  return fc
    .tuple(
      fc.array(fc.record({ tipo: fc.constantFrom(...TIPOS_DE_RELACION), desde: id, hacia: id }), {
        maxLength: 16,
      }),
      fc.array(id, { minLength: 2, maxLength: 5 }),
    )
    .map(([relaciones, paso]): Anatomia => ({
      piezas: ids.map((nombre, indice) => ({
        id: nombre,
        padre: indice === 0 || padres[indice] === null ? null : `p${(padres[indice] ?? 0) % indice}`,
        nombre,
        categoria: 'ilustracion',
        queEs: 'x',
        porQue: 'y',
      })),
      relaciones: relaciones
        .filter(({ desde, hacia }) => desde !== hacia)
        .map((relacion) => ({ ...relacion, explicacion: 'z' })),
      recorridos: [
        {
          id: 'r',
          titulo: 'R',
          pasos: [
            { pieza: paso[0] ?? 'p0', texto: 'a' },
            { pieza: paso[1] ?? 'p1', texto: 'b' },
            ...paso.slice(2).map((pieza) => ({ pieza, texto: 'c' })),
          ],
        },
      ],
    }));
});

const gesto = (ids: readonly string[]): fc.Arbitrary<Gesto> => {
  const id = fc.constantFrom(...ids, 'fantasma');
  return fc.oneof(
    fc.record({ tipo: fc.constant('senalar' as const), pieza: fc.option(id) }),
    fc.record({ tipo: fc.constant('elegir' as const), pieza: fc.option(id) }),
    fc.record({ tipo: fc.constant('abrir' as const), pieza: id }),
    fc.record({ tipo: fc.constant('salir' as const) }),
    fc.record({ tipo: fc.constant('quitar' as const), pieza: id }),
    fc.record({ tipo: fc.constant('reponer' as const), pieza: fc.option(id) }),
    fc.record({ tipo: fc.constant('recorrer' as const), recorrido: fc.option(fc.constantFrom('r', 'otro')) }),
    fc.record({ tipo: fc.constant('paso' as const), paso: fc.integer({ min: -2, max: 8 }) }),
    fc.record({ tipo: fc.constant('cerrar' as const) }),
    fc.record({
      tipo: fc.constant('tocar-relacion' as const),
      relacion: fc.option(fc.integer({ min: -1, max: 16 })),
    }),
  );
};

const sesiones = anatomias.chain((anatomia) =>
  fc.tuple(fc.constant(anatomia), fc.array(gesto(anatomia.piezas.map(({ id }) => id)), { maxLength: 30 })),
);

describe('leyes de la exploración', () => {
  test.prop([sesiones, fc.nat()])(
    'mover la cámara a mano cambia lo que se ve y nada más',
    ([anatomia, gestos], cual) => {
      const indice = indexarAnatomia(anatomia);
      const estado = gestos.reduce((actual, g) => explorar(actual, g, anatomia, indice), EXPLORACION_INICIAL);
      const pieza = anatomia.piezas[cual % anatomia.piezas.length]?.id ?? null;
      const despues = explorar(estado, { tipo: 'entrar', pieza }, anatomia, indice);
      expect({ ...despues, vista: estado.vista }).toEqual(estado);
      if (despues.vista !== null) expect(indice.partes(despues.vista).length).toBeGreaterThan(0);
    },
  );

  test.prop([sesiones])(
    'la pieza elegida siempre se ve: está entre las legibles o es la abierta',
    ([anatomia, gestos]) => {
      const indice = indexarAnatomia(anatomia);
      let estado = EXPLORACION_INICIAL;
      for (const g of gestos) {
        estado = explorar(estado, g, anatomia, indice);
        const { elegida, vista } = estado;
        if (elegida !== null)
          expect(elegida === vista || legibles(estado, indice).includes(elegida)).toBe(true);
      }
    },
  );

  test.prop([sesiones])('al cerrar solo queda lo que se ha quitado', ([anatomia, gestos]) => {
    const indice = indexarAnatomia(anatomia);
    const estado = gestos.reduce((actual, g) => explorar(actual, g, anatomia, indice), EXPLORACION_INICIAL);
    const cerrada = explorar(estado, { tipo: 'cerrar' }, anatomia, indice);
    const { quitadas, senalada } = estado;
    expect({ ...cerrada, relacion: null }).toEqual({ ...EXPLORACION_INICIAL, quitadas, senalada });
  });

  test.prop([sesiones])('solo se entra en piezas que tienen partes', ([anatomia, gestos]) => {
    const indice = indexarAnatomia(anatomia);
    const estado = gestos.reduce((actual, g) => explorar(actual, g, anatomia, indice), EXPLORACION_INICIAL);
    if (estado.vista !== null) expect(indice.partes(estado.vista).length).toBeGreaterThan(0);
  });

  test.prop([sesiones])(
    'las quitadas existen y no se repiten; el paso está dentro del recorrido',
    ([anatomia, gestos]) => {
      const indice = indexarAnatomia(anatomia);
      const estado = gestos.reduce((actual, g) => explorar(actual, g, anatomia, indice), EXPLORACION_INICIAL);
      expect(new Set(estado.quitadas).size).toBe(estado.quitadas.length);
      for (const id of estado.quitadas) expect(indice.pieza(id)).not.toBeNull();
      const pasos = anatomia.recorridos[0]?.pasos.length ?? 0;
      if (estado.recorrido !== null) expect(estado.recorrido.paso).toBeLessThan(pasos);
    },
  );

  test.prop([sesiones])('ningún vínculo dibujado es de otra lámina', ([anatomia, gestos]) => {
    const indice = indexarAnatomia(anatomia);
    const estado = gestos.reduce((actual, g) => explorar(actual, g, anatomia, indice), EXPLORACION_INICIAL);
    for (const { vinculo } of vinculosALaVista(estado, indice)) {
      expect(vinculo.lamina).toBeNull();
    }
  });

  test.prop([sesiones])(
    'abrir una pieza y salir devuelve la vista donde estaba si se abrió desde su nivel',
    ([anatomia, gestos]) => {
      const indice = indexarAnatomia(anatomia);
      const estado = gestos.reduce((actual, g) => explorar(actual, g, anatomia, indice), EXPLORACION_INICIAL);
      for (const pieza of legibles(estado, indice)) {
        const dentro = explorar(estado, { tipo: 'abrir', pieza }, anatomia, indice);
        if (dentro === estado) continue;
        expect(explorar(dentro, { tipo: 'salir' }, anatomia, indice).vista).toBe(estado.vista);
      }
    },
  );
});
