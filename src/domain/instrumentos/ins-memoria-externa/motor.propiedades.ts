import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaMemoriaExterna } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const accion = fc.record<Accion>({ tipo: fc.constantFrom('leer', 'hasta-el-viaje', 'linea') });

probarAccionesDelLector(mesaDeLaMemoriaExterna, accion, { historias: 40 });

const configuracion = fc.record<Configuracion>({
  filas: fc.integer({ min: 1, max: 9 }),
  columnas: fc.integer({ min: 1, max: 9 }),
  porBloque: fc.integer({ min: 1, max: 6 }),
  caben: fc.integer({ min: 1, max: 8 }),
  recorrido: fc.constantFrom('por-filas', 'por-columnas', 'barajado'),
  semilla: fc.nat(),
  ritmo: fc.constantFrom('dato', 'linea'),
});

const viajes = (cual: Configuracion): number => {
  let estado: Estado = motor.iniciar(cual);
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
    estado = motor.reducir(estado, toca).estado;
  }
  return estado.viajes;
};

test.prop([configuracion, fc.array(accion, { maxLength: 90 })], { numRuns: casos(200) })(
  'se avance como se avance, el recorrido entero cuesta lo mismo',
  (cual, acciones) => {
    let estado = motor.iniciar(cual);
    for (const una of acciones) estado = motor.reducir(estado, una).estado;
    while (estado.hechas < estado.orden.length) estado = motor.reducir(estado, { tipo: 'leer' }).estado;
    expect(estado.viajes).toBe(viajes(cual));
  },
);

test.prop([configuracion], { numRuns: casos(200) })(
  'ningún recorrido baja de N/B viajes ni pasa de N, y por filas son los justos',
  (cual) => {
    const datos = cual.filas * cual.columnas;
    const justos = Math.ceil(datos / cual.porBloque);
    expect(viajes(cual)).toBeGreaterThanOrEqual(justos);
    expect(viajes(cual)).toBeLessThanOrEqual(datos);
    expect(viajes({ ...cual, recorrido: 'por-filas' })).toBe(justos);
  },
);

test.prop([configuracion], { numRuns: casos(200) })(
  'con más memoria cerca nunca hacen falta más viajes',
  (cual) => {
    expect(viajes({ ...cual, caben: cual.caben + 1 })).toBeLessThanOrEqual(viajes(cual));
  },
);

test.prop([configuracion], { numRuns: casos(100) })(
  'si cabe todo, da igual el orden: un viaje por bloque',
  (cual) => {
    const bloques = Math.ceil((cual.filas * cual.columnas) / cual.porBloque);
    expect(viajes({ ...cual, caben: bloques })).toBe(bloques);
  },
);
