import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelBanco } from './instrumento.ts';
import { DDR3, iniciar, reducir, siguiente } from './motor.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const filaCualquiera = fc.oneof(
  fc.integer({ min: 0, max: 40 }),
  fc.constantFrom(-1, 99, 100, 101, 511, 512, 32_767, 32_768, 1.5),
);

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({
    tipo: fc.constantFrom('abrir' as const, 'cerrar' as const, 'pedir' as const),
    fila: filaCualquiera,
  }),
  fc.record({ tipo: fc.constant('adelantar' as const), peticion: fc.integer({ min: 0, max: 30 }) }),
  fc.record({ tipo: fc.constantFrom('leer' as const, 'repasar' as const, 'golpear' as const) }),
);

probarAccionesDelLector(mesaDelBanco, accion);

const cola = fc.array(fc.integer({ min: 0, max: 2000 }), { minLength: 1, maxLength: 20 });

const BASE: Configuracion = { tiempos: DDR3, cola: [], bufer: 'uno-por-banco', refresco: null, golpeo: null };

function atender(configuracion: Configuracion): Estado {
  let estado = iniciar(configuracion);
  for (let turno = siguiente(estado); turno !== null; turno = siguiente(estado)) {
    estado = reducir(estado, turno).estado;
  }
  return estado;
}

test.prop([cola])('lo que tardan las peticiones suma lo que tarda la cola entera', (filas) => {
  const { atendidas, momento } = atender({ ...BASE, cola: filas });
  expect(atendidas.map(({ fila }) => fila)).toEqual(filas);
  expect(atendidas.reduce((suma, { tardo }) => suma + tardo, 0)).toBe(momento);
});

test.prop([cola])('juntar las peticiones de cada fila nunca tarda más ni abre más', (filas) => {
  const mezclada = atender({ ...BASE, cola: filas });
  const junta = atender({ ...BASE, cola: filas.toSorted((a, b) => a - b) });
  expect(junta.aperturas).toBe(new Set(filas).size);
  expect(junta.aperturas).toBeLessThanOrEqual(mezclada.aperturas);
  expect(junta.momento).toBeLessThanOrEqual(mezclada.momento);
});

test.prop([cola])('un búfer por subarray nunca tarda más que uno para todo el banco', (filas) => {
  const uno = atender({ ...BASE, cola: filas });
  const muchos = atender({ ...BASE, cola: filas, bufer: 'uno-por-subarray' });
  expect(muchos.momento).toBeLessThanOrEqual(uno.momento);
  expect(muchos.aperturas).toBeLessThanOrEqual(uno.aperturas);
});

test.prop([cola, fc.integer({ min: 200, max: 2000 }), fc.integer({ min: 1, max: 150 })])(
  'repasar retrasa la cola, y no cambia lo que se lee',
  (filas, cada, dura) => {
    const sin = atender({ ...BASE, cola: filas });
    const con = atender({ ...BASE, cola: filas, refresco: { cada, dura } });
    expect(con.atendidas.map(({ numero }) => numero)).toEqual(sin.atendidas.map(({ numero }) => numero));
    expect(con.momento).toBeGreaterThanOrEqual(sin.momento + con.repasos * dura);
  },
);
