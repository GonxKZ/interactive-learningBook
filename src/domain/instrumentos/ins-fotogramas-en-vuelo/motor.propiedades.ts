import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelVuelo } from './instrumento.ts';
import { medidas, motor } from './motor.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(mesaDelVuelo, fc.constant<Accion>({ tipo: 'seguir' }), { historias: 10 });

const ms = fc.integer({ min: 2, max: 20 });

test.prop([ms, ms, fc.integer({ min: 2, max: 3 })])(
  'con dos ya se va al ritmo de la más lenta, y uno más solo añade espera',
  (cpu, gpu, enVuelo) => {
    const alFinal = (cuantos: number): ReturnType<typeof medidas> => {
      let estado = motor.iniciar({ cpu, gpu, enVuelo: cuantos, tropieza: false });
      for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
        ({ estado } = motor.reducir(estado, toca));
      return medidas(estado);
    };
    const [menos, mas] = [alFinal(enVuelo), alFinal(enVuelo + 1)];
    expect(menos?.ritmo).toBe(Math.max(cpu, gpu));
    expect(mas?.ritmo).toBe(Math.max(cpu, gpu));
    expect(mas?.tarda).toBeGreaterThanOrEqual(menos?.tarda ?? Infinity);
  },
);
