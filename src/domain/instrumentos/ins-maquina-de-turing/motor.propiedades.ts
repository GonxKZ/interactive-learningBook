import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { ajustarNumero, mesaDeTuring } from './instrumento.ts';
import { escribirCinta } from './maquina.ts';
import type { Accion } from './motor.ts';
import { motor } from './motor.ts';

const PASO: Accion = { tipo: 'paso' };
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant(PASO),
  fc.record({
    tipo: fc.constant('escribir'),
    casilla: fc.oneof(fc.integer({ min: -30, max: 30 }), fc.constantFrom(0.5, Number.NaN, 1e9)),
    simbolo: fc.constantFrom('0', '1', '9', ' ', 'x', '', '`', '10'),
  }),
);

probarAccionesDelLector(mesaDeTuring, acciones);

describe('leyes de la máquina como mesa', () => {
  test.prop([fc.integer({ min: 0, max: 999_999_999_998 })])('sumar uno suma uno', (numero) => {
    const maquina = ajustarNumero(String(numero));
    if ('error' in maquina) throw new Error(maquina.error);
    let estado = motor.iniciar(maquina);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      estado = motor.reducir(estado, accion).estado;
    }
    expect(Number(escribirCinta(estado.cinta))).toBe(numero + 1);
  });

  test.prop([fc.array(acciones, { maxLength: 40 })])(
    'cada casilla que se ve se puede señalar, y dice lo que hay en la cinta',
    (historia) => {
      let estado = motor.iniciar(mesaDeTuring.escenarios[0].configuracion);
      for (const accion of historia) estado = motor.reducir(estado, accion).estado;
      const casillas = motor.examinar(estado, 'cinta')?.partes ?? [];
      const escrito = casillas.map((id) => {
        const valor = motor.examinar(estado, id)?.valor;
        return valor === 'en blanco' ? ' ' : valor;
      });
      // Alrededor de lo recorrido se ven casillas en blanco.
      expect(escrito.join('').trim()).toBe(escribirCinta(estado.cinta).trim());
    },
  );
});
