import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mapaDelProceso } from './instrumento.ts';
import type { Accion, Configuracion } from './instrumento.ts';
import { DUENOS } from './nombres.ts';

const { motor } = mapaDelProceso;

const configuracion: fc.Arbitrary<Configuracion> = fc.record({
  forma: fc.constantFrom('dinamico', 'sin-relro', 'estatico'),
  lanzamiento: fc.integer({ min: -1, max: 9 }),
  adivinar: fc.boolean(),
});
const region = fc.constantFrom('programa-0', 'biblioteca-1', 'hilo', 'monton', 'pila', 'vdso', 'no-existe');
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  fc.record({ tipo: fc.constant('descubrir' as const), region }),
  fc.record({
    tipo: fc.constant('nombrar' as const),
    region,
    dueno: fc.constantFrom(...DUENOS.map(({ id }) => id)),
  }),
);

probarAccionesDelLector(mapaDelProceso, accion);

describe('el motor', () => {
  test.prop([configuracion, fc.array(accion, { maxLength: 40 })])(
    'acepta cualquier acción en cualquier momento, y siempre cuenta algo',
    (inicial, acciones) => {
      let estado = motor.iniciar(inicial);
      for (const pedida of acciones) {
        const antes = structuredClone(estado);
        const hecho = motor.reducir(estado, pedida);
        expect(estado).toEqual(antes);
        expect(motor.reducir(estado, pedida)).toEqual(hecho);
        expect(hecho.sucesos.length).toBeGreaterThan(0);
        for (const suceso of hecho.sucesos) {
          const { texto, piezas = [] } = motor.narrar(suceso);
          expect(texto).toMatch(/^[A-ZÁÉÍÓÚÑ`].*\.$/u);
          expect(texto).not.toMatch(/undefined|NaN|null/u);
          for (const id of piezas)
            expect(motor.examinar(hecho.estado, id) ?? motor.examinar(antes, id)).not.toBeNull();
        }
        ({ estado } = hecho);
        for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(estado), nombre).toBe(true);
      }
    },
  );

  test.prop([configuracion, fc.nat(25)])('todas las piezas encajan unas con otras', (inicial, pasos) => {
    let estado = motor.iniciar(inicial);
    for (let i = 0; i < pasos; i += 1) {
      const siguiente = motor.siguiente(estado);
      if (siguiente === null) break;
      ({ estado } = motor.reducir(estado, siguiente));
    }
    const visitar = (ids: readonly string[], padre: string | null): void => {
      for (const id of ids) {
        const pieza = motor.examinar(estado, id);
        expect(pieza).toMatchObject({ id, padre });
        for (const { hacia } of pieza?.relaciones ?? []) expect(motor.examinar(estado, hacia)).not.toBeNull();
        visitar(pieza?.partes ?? [], id);
      }
    };
    const primeras = motor.piezas(estado);
    expect(new Set(primeras).size).toBe(primeras.length);
    visitar(primeras, null);
  });
});
