import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { momento, partida, sinPausas } from './estado.ts';
import type { Estado } from './estado.ts';
import { mesaDelPerfilCausal } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(
  mesaDelPerfilCausal,
  fc.oneof(
    { weight: 5, arbitrary: fc.constant<Accion>({ tipo: 'seguir' }) },
    {
      weight: 1,
      arbitrary: fc.constantFrom<Accion>(
        { tipo: 'mejorar', hilo: 'A' },
        { tipo: 'mejorar', hilo: 'B' },
        { tipo: 'mejorar', hilo: 'C' },
      ),
    },
  ),
);

function acabar(inicial: Estado): Estado {
  let estado = inicial;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, accion));
  return estado;
}

describe('con cualquier par de hilos', () => {
  test.prop([
    fc.integer({ min: 1, max: 20 }),
    fc.integer({ min: 1, max: 20 }),
    fc.integer({ min: 2, max: 8 }),
    fc.integer({ min: 1, max: 7 }),
  ])('perdonar da lo mismo que acelerar, con un trozo de error como mucho', (deA, deB, dura, quita) => {
    fc.pre(quita < dura);
    const a = { nombre: 'A', trozos: deA, dura } as const;
    const b = { nombre: 'B', trozos: deB, dura } as const;
    const perdonada = acabar(partida({ hilos: [a, b], perdon: { a: 'A', ms: quita } }));
    const deVerdad = acabar(partida({ hilos: [{ ...a, dura: dura - quita }, b], perdon: null }));
    expect(Math.abs(sinPausas(perdonada) - momento(deVerdad))).toBeLessThanOrEqual(dura);
  });
});
