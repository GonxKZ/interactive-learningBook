/**
 * Las acciones que puede hacer el lector y que la simulación nunca elige sola. El resto del contrato lo
 * comprueba `pruebas/laboratorio/mesas.propiedades.ts` con todas las mesas.
 */
import fc from 'fast-check';
import { expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { revisarRecorrido } from '#aplicacion/laboratorio/revision.ts';
import { mesaDeSucesos } from './mesa.ts';
import type { AccionDeSucesos } from './tipos.ts';
import { CLASES_DE_PETICION } from './tipos.ts';

/** Casi siempre una de las conexiones que hay; a veces, una que no existe. */
const conexion = fc.oneof({ weight: 9, arbitrary: fc.nat(99) }, { weight: 1, arbitrary: fc.integer() });

const acciones: fc.Arbitrary<AccionDeSucesos> = fc.oneof(
  fc.record({ tipo: fc.constant('sigue') }),
  fc.record({ tipo: fc.constant('habla'), conexion, clase: fc.constantFrom(...CLASES_DE_PETICION) }),
  fc.record({ tipo: fc.constant('cuelga'), conexion }),
);

// Cada historia examina cien conexiones en cada paso. Con las cien historias de costumbre, en una máquina
// lenta se acerca al plazo de la prueba. Para buscar más a fondo: SEMILLA=123 pnpm exec vitest run …
probarAccionesDelLector(mesaDeSucesos, acciones, { historias: 40 });

it('el hilo recoge una lectura y la siguiente ya está hecha: la cola se queda como estaba', () => {
  const atasco = mesaDeSucesos.escenarios.find(({ id }) => id === 'el-que-lo-atasca-todo');
  if (atasco === undefined) throw new Error('Falta la escena');
  const habla = {
    tipo: 'propia',
    accion: { tipo: 'habla', conexion: 1, clase: 'a-medias' },
  } as const;
  const sigue = { tipo: 'piloto' } as const;
  // La 1 es la historia de comparar, «Avísame cuando esté».
  const defectos = revisarRecorrido({ ...mesaDeSucesos, escenarios: [atasco] }, 1, [
    habla,
    habla,
    sigue,
    sigue,
  ]);
  expect(defectos.map(({ mensaje }) => mensaje)).toEqual([]);
});
