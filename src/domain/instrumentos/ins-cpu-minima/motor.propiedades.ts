import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaCpuMinima } from './instrumento.ts';
import { arrancar, ciclo } from './maquina.ts';
import type { Accion } from './motor.ts';

const direccion = fc.oneof(
  fc.constantFrom('contador' as const, 'instruccion' as const, null),
  fc.integer({ min: -1, max: 17 }),
);
const mandos = fc.record({
  direccion,
  memoria: fc.constantFrom('lee' as const, 'escribe' as const, null),
  instruccion: fc.boolean(),
  dato: fc.boolean(),
  alu: fc.constantFrom('suma' as const, 'y' as const, 'pasa' as const, null),
  contador: fc.constantFrom('sube' as const, 'salta' as const, null),
});

probarAccionesDelLector(
  mesaDeLaCpuMinima,
  fc.oneof(
    fc.constantFrom<Accion>({ tipo: 'ciclo' }, { tipo: 'orden' }),
    fc.record({ tipo: fc.constant('a-mano' as const), mandos }),
    fc.record({
      tipo: fc.constant('escribe' as const),
      celda: fc.integer({ min: -1, max: 17 }),
      valor: fc.integer({ min: -1, max: 300 }),
    }),
  ),
);

describe('cualquier contenido de la memoria es un programa', () => {
  test.prop([fc.array(fc.integer({ min: 0, max: 255 }), { minLength: 16, maxLength: 16 })])(
    'y la máquina lo ejecuta sin salirse de sus celdas ni de sus ocho cifras',
    (memoria) => {
      let maquina = arrancar(memoria);
      for (let i = 0; i < 300; i += 1) maquina = ciclo(maquina).maquina;
      expect(maquina.memoria).toHaveLength(16);
      for (const numero of [...maquina.memoria, maquina.acumulador, maquina.dato, maquina.instruccion]) {
        expect(Number.isInteger(numero) && numero >= 0 && numero <= 255).toBe(true);
      }
      expect(maquina.contador).toBeLessThan(16);
      expect(maquina.viajes.ordenes + maquina.viajes.datos).toBeLessThanOrEqual(maquina.ciclo);
    },
  );
});
