import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaMismaSuma } from './instrumento.ts';
import { errorDe, resultadoDe } from './lectura.ts';
import { MANERAS, motor } from './motor.ts';
import type { Accion, Estado, Manera } from './motor.ts';

const [primera, ...otras] = mesaDeLaMismaSuma.escenarios;
const conMil = (escena: typeof primera): typeof primera => ({
  ...escena,
  configuracion: { ...escena.configuracion, potencia: 10 },
});

/** Con la lista entera cada historia son dieciséis millones de sumas. El motor es el mismo con mil. */
const corta = {
  ...mesaDeLaMismaSuma,
  escenarios: [conMil(primera), ...otras.map(conMil)],
} satisfies typeof mesaDeLaMismaSuma;

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 9, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  { weight: 1, arbitrary: fc.constantFrom(...MANERAS).map((cual): Accion => ({ tipo: 'manera', cual })) },
);

probarAccionesDelLector(corta, accion, { historias: 60 });

function acabar(manera: Manera, potencia: number): Estado {
  let ahora = motor.iniciar({ manera, potencia });
  for (let toca = motor.siguiente(ahora); toca !== null; toca = motor.siguiente(ahora))
    ahora = motor.reducir(ahora, toca).estado;
  return ahora;
}

/** La misma lista, sin el motor. */
function lista(cuantos: number): readonly number[] {
  let z = 1n;
  return Array.from({ length: cuantos }, () => {
    z = (z * 1_664_525n + 1_013_904_223n) % 2n ** 32n;
    return Number(z >> 8n) / 2 ** 24;
  });
}

const enFila = (numeros: readonly number[]): number =>
  numeros.reduce((suma, uno) => Math.fround(suma + uno), 0);

function porParejas(numeros: readonly number[]): number {
  const [unico = 0, ...otros] = numeros;
  if (otros.length === 0) return unico;
  const mitad = numeros.length / 2;
  return Math.fround(porParejas(numeros.slice(0, mitad)) + porParejas(numeros.slice(mitad)));
}

test.prop([fc.integer({ min: 5, max: 14 })])('cada orden da lo mismo que escrito a mano', (potencia) => {
  const numeros = lista(2 ** potencia);
  const exacta = numeros.reduce((suma, uno) => suma + uno, 0);
  const carril = (c: number): number => enFila(numeros.filter((_, i) => i % 16 === c));
  const largo = numeros.length / 8;
  const trozo = (t: number): number => enFila(numeros.slice(t * largo, (t + 1) * largo));
  const aMano: Readonly<Record<Manera, number>> = {
    'en-orden': enFila(numeros),
    carriles: enFila(Array.from({ length: 16 }, (_, c) => carril(c))),
    trozos: enFila(Array.from({ length: 8 }, (_, t) => trozo(t))),
    parejas: porParejas(numeros),
  };
  for (const manera of MANERAS) {
    const final = acabar(manera, potencia);
    expect(resultadoDe(final)).toBe(aMano[manera]);
    expect(errorDe(final)).toBe(aMano[manera] - exacta);
  }
});
