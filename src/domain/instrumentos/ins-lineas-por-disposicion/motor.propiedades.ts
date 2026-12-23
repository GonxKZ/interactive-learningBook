import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import {
  CALIENTES,
  DISPOSICIONES,
  FRIOS,
  lugarDe,
  lugarDelFrio,
  PARTICULAS,
  RECORRIDOS,
} from './disposicion.ts';
import { cuentaDe } from './estado.ts';
import { mesaDeLasDisposiciones } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

const disposiciones = fc.constantFrom(...DISPOSICIONES);
const recorridos = fc.constantFrom(...RECORRIDOS);
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 6, arbitrary: fc.constant({ tipo: 'seguir' as const }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('colocar' as const), disposicion: disposiciones }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('recorrer' as const), recorrido: recorridos }) },
);

probarAccionesDelLector(mesaDeLasDisposiciones, acciones);

describe('en cualquier disposición', () => {
  test.prop([disposiciones])(
    'cada campo tiene su sitio y entre todos llenan las 32 líneas',
    (disposicion) => {
      const sitios = Array.from({ length: PARTICULAS }, (_, particula) => [
        ...CALIENTES.map((campo) => lugarDe(disposicion, particula, campo)),
        ...Array.from({ length: FRIOS }, (_nada, cual) => lugarDelFrio(disposicion, particula, cual)),
      ]).flat();
      expect(sitios.toSorted((a, b) => a - b)).toEqual(sitios.map((_, i) => i * 4));
    },
  );

  test.prop([disposiciones, recorridos, fc.nat({ max: 32 })])(
    'traer más nunca baja lo usado, y se cumple lo que promete el motor',
    (disposicion, recorrido, pasos) => {
      let estado = motor.iniciar({ disposicion, recorrido });
      for (let i = 0; i < pasos; i += 1) {
        const antes = cuentaDe(estado);
        estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
        const despues = cuentaDe(estado);
        expect(despues.usados).toBeGreaterThanOrEqual(antes.usados);
        expect(despues.lineas).toBeGreaterThanOrEqual(antes.lineas);
        for (const { seCumple } of motor.invariantes) expect(seCumple(estado)).toBe(true);
      }
    },
  );
});
