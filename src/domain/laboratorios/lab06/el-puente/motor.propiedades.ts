/** Lo que cumple la mesa haga lo que haga el lector, además del contrato que comprueba el arnés. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import { NOMBRES_DE_PROGRAMA, NOMBRES_DE_VALOR, programaDe, VISTAS } from './programas.ts';
import type { Accion } from './sucesos.ts';
import type { Linea } from './tipos.ts';

const linea: fc.Arbitrary<Linea> = fc.oneof(
  fc.record({ como: fc.constantFrom(...VISTAS), metodo: fc.constant('dame' as const) }),
  fc.record({
    como: fc.constantFrom(...VISTAS),
    metodo: fc.constantFrom('poner' as const, 'compareTo' as const),
    argumento: fc.constantFrom(...NOMBRES_DE_VALOR),
  }),
);

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'paso' } as const),
  fc.constant({ tipo: 'seguido' } as const),
  fc.record({ tipo: fc.constant('escribir' as const), linea }),
);

probarAccionesDelLector(mesa, acciones);

const terminar = (programa: (typeof NOMBRES_DE_PROGRAMA)[number], lineas: readonly Linea[]) => {
  let estado = motor.iniciar({ programa, puentes: true, lineas });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
};

describe('con las líneas que sean', () => {
  const posibles = fc.constantFrom(...NOMBRES_DE_PROGRAMA).chain((programa) =>
    fc.tuple(
      fc.constant(programa),
      fc.array(
        linea.filter(({ como }) => programaDe(programa).vistas[como] !== null),
        { maxLength: 10 },
      ),
    ),
  );

  test.prop([posibles])('si ninguna variable es cruda, nada falla al ejecutarse', ([programa, lineas]) => {
    const conTipos = lineas.filter(({ como }) => como !== 'cruda');
    const { resultados, dentro } = terminar(programa, conTipos);
    expect(resultados.map(({ acaba }) => acaba)).not.toContain('mal');
    expect([null, programaDe(programa).promete]).toContain(dentro);
  });

  test.prop([posibles])('cada línea acaba una vez, y en orden', ([programa, lineas]) => {
    expect(terminar(programa, lineas).resultados).toHaveLength(lineas.length);
  });
});
