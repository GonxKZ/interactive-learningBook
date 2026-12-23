import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelTunelizado } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';
import { atraviesa, cuantasAtraviesan, loQueAvanza, REMEDIOS } from './trayecto.ts';
import type { Configuracion } from './trayecto.ts';

probarAccionesDelLector(mesaDelTunelizado, fc.constant<Accion>({ tipo: 'seguir' }), { historias: 20 });

const medidas = fc.record<Configuracion>({
  pared: fc.constantFrom('dos-caras', 'maciza'),
  grosor: fc.integer({ min: 1, max: 100 }),
  radio: fc.integer({ min: 1, max: 40 }),
  avance: fc.integer({ min: 1, max: 200 }),
  remedio: fc.constantFrom(...REMEDIOS),
  salida: fc.integer({ min: 0, max: 99 }),
});

test.prop([medidas], { numRuns: casos(400) })(
  'la historia acaba como dicen las cien salidas',
  (configuracion) => {
    let estado = motor.iniciar(configuracion);
    while (motor.siguiente(estado) !== null) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
    expect(estado.fase.tipo === 'al-otro-lado').toBe(atraviesa(configuracion));
  },
);

test.prop([medidas], { numRuns: casos(400) })(
  'lo que mide menos que un trozo se cuela por una sola cara, y con dos nunca se cuela más',
  (pedida) => {
    const configuracion: Configuracion = { ...pedida, pared: 'dos-caras' };
    const pasan = cuantasAtraviesan(configuracion);
    if (configuracion.remedio === 'especulativo' || loQueAvanza(configuracion) < 2 * configuracion.radio) {
      expect(pasan).toBe(0);
      return;
    }
    const conUna = 100 * (1 - (2 * configuracion.radio) / loQueAvanza(configuracion));
    expect(pasan).toBeLessThanOrEqual(conUna + 4);
  },
);

test.prop([medidas, fc.integer({ min: 1, max: 60 })], { numRuns: casos(300) })(
  'un suelo macizo más grueso nunca deja pasar a más',
  (pedida, mas) => {
    const configuracion: Configuracion = { ...pedida, pared: 'maciza' };
    const gruesa = { ...configuracion, grosor: configuracion.grosor + mas };
    expect(cuantasAtraviesan(gruesa)).toBeLessThanOrEqual(cuantasAtraviesan(configuracion));
  },
);
