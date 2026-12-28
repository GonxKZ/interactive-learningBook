import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { tresPolimorfismos } from './instrumento.ts';
import { MANERAS, zonasDe } from './memoria.ts';

const { motor } = tresPolimorfismos;
probarAccionesDelLector(tresPolimorfismos, fc.constant({ tipo: 'avanzar' } as const));

const orden = fc.constantFrom('desordenadas', 'ordenadas', 'pedidas-en-orden' as const);
const caben = fc.integer({ min: 2, max: 20 });

test.prop([orden, caben])(
  'se traen todas las líneas, y con una caché más grande nunca hacen falta más viajes',
  (como, cuantas) => {
    const acabar = (lineas: number) => terminar(motor, motor.iniciar({ orden: como, caben: lineas })).cuentas;
    const [justa, mayor] = [acabar(cuantas), acabar(cuantas + 1)];
    for (const manera of MANERAS) {
      const hay = zonasDe(manera, como).reduce((suma, { lineas }) => suma + lineas, 0);
      expect(justa[manera].traidas).toHaveLength(hay);
      expect(mayor[manera].viajes).toBeLessThanOrEqual(justa[manera].viajes);
    }
  },
);
