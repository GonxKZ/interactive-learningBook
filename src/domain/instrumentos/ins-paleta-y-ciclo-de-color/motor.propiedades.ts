import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaPaleta } from './instrumento.ts';
import { motor, turnosPorImagen } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { casillasDe } from './paisaje.ts';

probarAccionesDelLector(
  mesaDeLaPaleta,
  fc.constantFrom({ tipo: 'turno' as const }, { tipo: 'imagen' as const }),
);

const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
  cambio: fc.constantFrom('rio' as const, 'tinte' as const),
  cuando: fc.constantFrom('en-la-vuelta' as const, 'en-cuanto-puede' as const),
  porTurno: fc.integer({ min: 1, max: 16 }),
  vuelta: fc.integer({ min: 1, max: 4 }),
});

function tras(configuracion: Configuracion, turnos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let turno = 0; turno < turnos; turno++) estado = motor.reducir(estado, { tipo: 'turno' }).estado;
  return estado;
}

test.prop([configuraciones, fc.nat({ max: 80 })])(
  'esperando a la vuelta, ninguna imagen sale mal si el cambio entero cabe en ella',
  (configuracion, turnos) => {
    const estado = tras({ ...configuracion, cuando: 'en-la-vuelta' }, turnos);
    expect(estado.nevadas).toBe(0);
    if (configuracion.porTurno * configuracion.vuelta >= casillasDe(configuracion.cambio)) {
      expect(estado.mezcladas).toBe(0);
    }
  },
);

test.prop([configuraciones, fc.nat({ max: 80 })])(
  'las casillas se escriben en orden, y nunca hay más de un cambio de diferencia entre dos',
  (configuracion, turnos) => {
    const { veces, cambio } = tras(configuracion, turnos);
    const suyas = veces.slice(0, casillasDe(cambio));
    expect(suyas).toEqual(suyas.toSorted((a, b) => b - a));
    expect((suyas[0] ?? 0) - (suyas.at(-1) ?? 0)).toBeLessThanOrEqual(1);
  },
);

test.prop([configuraciones, fc.nat({ max: 60 })])(
  'acabar la imagen de un golpe es dar los turnos que faltan',
  (configuracion, turnos) => {
    const { estado } = motor.reducir(tras(configuracion, turnos), { tipo: 'imagen' });
    expect(estado).toEqual(tras(configuracion, estado.turno));
    expect(estado.turno - turnos).toBeLessThanOrEqual(turnosPorImagen(configuracion));
  },
);
