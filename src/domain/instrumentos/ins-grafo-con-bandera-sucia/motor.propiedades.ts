import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelPuerto } from './instrumento.ts';
import { deVerdad, iniciar, reducir } from './simulacion.ts';
import type { Accion } from './simulacion.ts';

const pieza = fc.constantFrom(
  'suelo',
  'torre-1',
  'brazo-1',
  'cable-1',
  'gancho-1',
  'caja-2',
  'suelto-9',
  'ancla',
);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('seguir' as const) }),
  fc.record({ tipo: fc.constant('pintar' as const) }),
  fc.record({ tipo: fc.constantFrom('mover' as const, 'pedir' as const), pieza }),
);

probarAccionesDelLector(mesaDelPuerto, accion);

test.prop([fc.array(accion, { maxLength: 30 })])(
  'se mueva lo que se mueva, al pintar todo lo que se ve está en su sitio',
  (acciones) => {
    const { nodos } = [...acciones, { tipo: 'pintar' } as const].reduce(
      (estado, una) => reducir(estado, una).estado,
      iniciar({ arbol: { tipo: 'puerto' }, ocultas: 'grua-2', guion: [] }),
    );
    const lugares = deVerdad(nodos);
    for (const [cual, { visible, pintada }] of nodos.entries())
      if (visible) expect(pintada).toEqual(lugares[cual]);
  },
);
