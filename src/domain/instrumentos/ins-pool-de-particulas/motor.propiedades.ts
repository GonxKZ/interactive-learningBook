import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaReserva } from './instrumento.ts';
import { CABEN, encendidas, iniciar, laLista, lasQueCuentaElJuego, reducir } from './simulacion.ts';
import type { Accion } from './simulacion.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom({ tipo: 'seguir' } as const, { tipo: 'encender' } as const, { tipo: 'avanzar' } as const),
  fc.record({ tipo: fc.constant('apagar' as const), casilla: fc.integer({ min: -1, max: 11 }) }),
);

probarAccionesDelLector(mesaDeLaReserva, accion);

test.prop([
  fc.integer({ min: CABEN.minimo, max: CABEN.maximo }),
  fc.constantFrom('no-nace' as const, 'corta' as const),
  fc.array(accion, { maxLength: 60 }),
])(
  'comprobando al apagar, cada casilla está encendida o en la lista, y nunca en los dos sitios',
  (caben, siNoCabe, acciones) => {
    const estado = acciones.reduce(
      (actual, una) => reducir(actual, una).estado,
      iniciar({ caben, siNoCabe, comprueba: true, guion: [] }),
    );
    expect(laLista(estado).length + encendidas(estado)).toBe(caben);
    expect(lasQueCuentaElJuego(estado)).toBe(encendidas(estado));
    expect(estado.nacidas).toBeGreaterThanOrEqual(encendidas(estado));
  },
);
