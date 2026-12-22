/**
 * Las acciones que puede hacer el lector y que la simulación nunca elige sola. El resto del contrato lo
 * comprueba `pruebas/laboratorio/mesas.propiedades.ts` con todas las mesas.
 */
import fc from 'fast-check';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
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
