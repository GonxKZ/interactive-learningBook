import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelHaz } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { ALTO, ANCHO, TURNOS_POR_IMAGEN } from './pantalla.ts';

probarAccionesDelLector(mesaDelHaz, fc.constantFrom({ tipo: 'turno' as const }, { tipo: 'imagen' as const }));

const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
  manera: fc.constantFrom(
    'directo' as const,
    'paginas-sin-esperar' as const,
    'paginas' as const,
    'sucios' as const,
  ),
  rapidez: fc.integer({ min: 1, max: 12 }),
  cuentas: fc.integer({ min: 0, max: 20 }),
});

function tras(configuracion: Configuracion, turnos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let turno = 0; turno < turnos; turno++) estado = motor.reducir(estado, { tipo: 'turno' }).estado;
  return estado;
}

describe('con cualquier programa', () => {
  test.prop([configuraciones, fc.nat({ max: 90 })])('el monitor va a lo suyo', (configuracion, turnos) => {
    const { imagenes } = tras(configuracion, turnos);
    expect(imagenes).toBe(Math.floor((turnos + TURNOS_POR_IMAGEN - ALTO) / TURNOS_POR_IMAGEN));
  });

  test.prop([configuraciones, fc.nat({ max: 90 })])(
    'no se escribe más de lo que cabe',
    (configuracion, turnos) => {
      expect(tras(configuracion, turnos).bytes).toBeLessThanOrEqual(turnos * configuracion.rapidez * ANCHO);
    },
  );

  test.prop([configuraciones, fc.nat({ max: 60 })])(
    'acabar la imagen de un golpe es dar los turnos que faltan',
    (configuracion, turnos) => {
      const antes = tras(configuracion, turnos);
      const { estado } = motor.reducir(antes, { tipo: 'imagen' });
      expect(estado).toEqual(tras(configuracion, estado.turno));
      expect(estado.imagenes).toBe(antes.imagenes + 1);
    },
  );
});

describe('con dos páginas y esperando', () => {
  test.prop([configuraciones, fc.nat({ max: 120 })])(
    'no se parte ninguna y no se ven más de las que hay',
    (configuracion, turnos) => {
      const { partidas, acabadas, imagenes } = tras({ ...configuracion, manera: 'paginas' }, turnos);
      expect(partidas).toBe(0);
      expect(acabadas).toBeLessThanOrEqual(imagenes);
    },
  );
});
