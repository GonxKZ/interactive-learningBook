import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { cajaDelCapitulo, darPaso } from './caja.ts';
import type { IdConjetura } from './conjeturas.ts';
import { examinarConjetura, examinarUnaVez } from './conjeturas.ts';
import type { Accion } from './estado.ts';
import { hojaDe } from './estado.ts';
import { mesaDeLaCaja } from './instrumento.ts';
import { motor } from './motor.ts';

const nombres = fc.constantFrom('A', 'B', 'C', 'D', 'Z');
/** Con pocas cajas distintas: cada una obliga a mirar 160 000 estados la primera vez que se examina. */
const conCuatroCajas: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'paso' }),
  fc.constant<Accion>({ tipo: 'probar' }),
  fc.constantFrom(0, 1, 12, 0.5).map((casilla): Accion => ({ tipo: 'poner', nombre: 'A', casilla })),
  fc.constantFrom<IdConjetura>('bandos', 'suma-impar').map((conjetura): Accion => ({
    tipo: 'proponer',
    conjetura,
  })),
);
const conLaMano: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'paso' }),
  fc.record({ tipo: fc.constant('poner'), nombre: nombres, casilla: fc.integer({ min: -2, max: 11 }) }),
  fc.record({ tipo: fc.constant('girar'), nombre: nombres }),
);

probarAccionesDelLector(mesaDeLaCaja, conCuatroCajas);

describe('leyes de la caja como mesa', () => {
  test.prop([fc.array(conLaMano, { maxLength: 30 })])(
    'la nota basta: con la última fila y la regla sale lo mismo que con toda la historia',
    (acciones) => {
      let estado = motor.iniciar({ caja: cajaDelCapitulo, rebote: true, conjetura: null });
      for (const accion of acciones) estado = motor.reducir(estado, accion).estado;
      const hoja = hojaDe(estado);
      expect(hoja).toHaveLength(estado.t + 1);
      expect(hoja.at(-1)).toEqual(estado.ahora);
      expect(motor.reducir(estado, { tipo: 'paso' }).estado.ahora).toEqual(darPaso(estado.ahora, true));
    },
  );

  test.prop([fc.constantFrom<IdConjetura>('bandos', 'a-sola', 'suma-fija', 'dentro'), fc.boolean()], {
    numRuns: 8,
  })('recordar un examen no cambia lo que dice', (id, rebote) => {
    const caja = { ancho: 5, particulas: cajaDelCapitulo.particulas.slice(0, 2) };
    const recien = examinarConjetura(id, caja, rebote);
    expect(examinarUnaVez(id, caja, rebote)).toEqual(recien);
    expect(examinarUnaVez(id, caja, rebote)).toEqual(recien);
  });
});
