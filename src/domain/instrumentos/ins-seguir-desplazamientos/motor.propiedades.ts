import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosDesplazamientos } from './instrumento.ts';
import { CAMPOS } from './mensajes.ts';
import type { Formato, Masa } from './mensajes.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(mesaDeLosDesplazamientos, fc.constant<Accion>({ tipo: 'leer' }), { historias: 10 });

test.prop([fc.constantFrom(...CAMPOS.map(({ campo }) => campo)), fc.constantFrom<Masa[]>('sin', '1', '2.5')])(
  'los dos formatos dan el mismo valor, esté o no en el mensaje',
  (campo, masa) => {
    const lee = (formato: Formato): number | undefined => {
      const estado = motor.iniciar({ formato, campo, masa });
      return estado.camino.reduce((antes) => motor.reducir(antes, { tipo: 'leer' }).estado, estado).sale
        ?.valor;
    };
    expect(lee('flat')).toBe(lee('capn'));
    expect(lee('flat')).toBeDefined();
  },
);
