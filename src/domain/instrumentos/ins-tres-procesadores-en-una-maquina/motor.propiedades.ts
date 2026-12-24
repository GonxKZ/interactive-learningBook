import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosSubgrupos } from './instrumento.ts';
import { HILOS, distanciasDe, motor } from './motor.ts';
import type { Ancho } from './motor.ts';

probarAccionesDelLector(mesaDeLosSubgrupos, fc.constantFrom({ tipo: 'vuelta' }, { tipo: 'sumar' }));

const ancho = fc.constantFrom<Ancho>(4, 8, 16, 32, 64);

test.prop([ancho, fc.boolean()])(
  'al total llegan todos si el bucle alcanza a medio subgrupo, y si no, los que alcance',
  (cuantos, pregunta) => {
    const configuracion = { ancho: cuantos, pregunta };
    let estado = motor.iniciar(configuracion);
    for (;;) {
      const accion = motor.siguiente(estado);
      if (accion === null) break;
      ({ estado } = motor.reducir(estado, accion));
    }
    const alcanza = 2 * (distanciasDe(configuracion)[0] ?? 0);
    expect(estado.total).toHaveLength((HILOS / cuantos) * Math.min(cuantos, alcanza));
  },
);
