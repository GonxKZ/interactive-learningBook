import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { AccionDeRaft, Disco } from './acciones.ts';
import { mesaDeRaft } from './mesa.ts';
import { GRUPO } from './reglas.ts';

const servidor = fc.constantFrom(...GRUPO);
const otro = fc.constantFrom(...GRUPO);
const disco = fc.constantFrom<Disco>('intacto', 'vacio');
/** Casi todos los mensajes que se cojan existirán: los primeros que manda cada servidor. */
const mensaje = fc
  .tuple(servidor, otro, fc.integer({ min: 1, max: 4 }))
  .map(([de, a, vez]) => `${de}-${a}-${vez}`);
const ms = fc.oneof(fc.integer({ min: 1, max: 400 }), fc.constantFrom(0, -7, 1.5, Number.NaN));

const acciones: fc.Arbitrary<AccionDeRaft> = fc.oneof(
  fc.constant({ tipo: 'seguir' } as const),
  fc.record({ tipo: fc.constantFrom('entregar', 'perder', 'duplicar'), mensaje }),
  fc.record({ tipo: fc.constant('retrasar' as const), mensaje, ms }),
  fc.record({ tipo: fc.constantFrom('cortar', 'reparar'), uno: servidor, otro }),
  fc.record({ tipo: fc.constant('partir' as const), lado: fc.uniqueArray(servidor, { maxLength: 5 }) }),
  fc.constant({ tipo: 'reparar-todo' } as const),
  fc.record({ tipo: fc.constantFrom('apagar', 'adelantar', 'pedir'), servidor }),
  fc.record({ tipo: fc.constantFrom('encender', 'reiniciar'), servidor, disco }),
  fc.record({
    tipo: fc.constant('convocar' as const),
    servidor,
    alcanza: fc.uniqueArray(otro, { maxLength: 5 }),
  }),
  fc.record({ tipo: fc.constant('copiar' as const), de: servidor, a: otro }),
);

probarAccionesDelLector(mesaDeRaft, acciones, { historias: 60 });
