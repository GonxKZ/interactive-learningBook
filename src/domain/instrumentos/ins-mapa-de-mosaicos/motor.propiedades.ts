import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelMapaDeMosaicos } from './instrumento.ts';
import { corridaDe, motor, puntosDe } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { FILAS, HIERBA, LADO, LADRILLO, VISTAS } from './nivel.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'imagen' as const }) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'pon' as const }) },
  {
    weight: 1,
    arbitrary: fc.record({
      tipo: fc.constant('dibuja' as const),
      tesela: fc.constantFrom(LADRILLO, HIERBA),
    }),
  },
);

probarAccionesDelLector(mesaDelMapaDeMosaicos, acciones);

const paseos: fc.Arbitrary<Omit<Configuracion, 'manera'>> = fc.record({
  velocidad: fc.integer({ min: 0, max: 8 }),
  sopla: fc.boolean(),
});

const trozos = Array.from({ length: FILAS * VISTAS }, (_, trozo) => trozo);
const dibujado = (estado: Estado, trozo: number): string =>
  Array.from({ length: LADO }, (_, linea) => puntosDe(estado, trozo, linea).map(Number).join('')).join('/');

test.prop([paseos, fc.array(acciones, { maxLength: 40 })])(
  'de las dos maneras se ve lo mismo, y con números nunca se escribe más',
  (paseo, seguidas) => {
    let numeros = motor.iniciar({ ...paseo, manera: 'numeros' });
    let puntos = motor.iniciar({ ...paseo, manera: 'puntos' });
    for (const accion of seguidas) {
      numeros = motor.reducir(numeros, accion).estado;
      puntos = motor.reducir(puntos, accion).estado;
      expect(trozos.map((trozo) => dibujado(numeros, trozo))).toEqual(
        trozos.map((trozo) => dibujado(puntos, trozo)),
      );
      if (accion.tipo === 'imagen') expect(numeros.ultimos).toBeLessThanOrEqual(puntos.ultimos);
    }
  },
);

test.prop([paseos, fc.array(acciones, { maxLength: 40 })])(
  'con todos los puntos, cada trozo que cambia de aspecto se ha escrito',
  (paseo, seguidas) => {
    let estado = motor.iniciar({ ...paseo, manera: 'puntos' });
    for (const accion of seguidas) {
      const antes = estado;
      estado = motor.reducir(antes, accion).estado;
      const distintos = trozos.filter((trozo) => dibujado(antes, trozo) !== dibujado(estado, trozo));
      expect(estado.escritas).toEqual(expect.arrayContaining(distintos));
      expect(estado.ultimos).toBe(LADO * estado.escritas.length);
    }
  },
);

test.prop([paseos, fc.nat({ max: 60 })])(
  'el origen avanza lo mismo en cada imagen, y la corrida va de 0 a 7',
  (paseo, imagenes) => {
    let estado = motor.iniciar({ ...paseo, manera: 'numeros' });
    for (let i = 0; i < imagenes; i++) estado = motor.reducir(estado, { tipo: 'imagen' }).estado;
    expect(estado.origen).toBe(estado.velocidad * imagenes);
    expect(corridaDe(estado)).toBeLessThan(LADO);
  },
);
