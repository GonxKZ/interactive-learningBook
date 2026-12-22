import { fc, test } from '@fast-check/vitest';
import { expect, it } from 'vitest';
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

test.prop([cola, fc.integer({ min: 200, max: 2000 }), fc.integer({ min: 1, max: 150 })])(
  'lo que espera más lo que tarda es lo que pasa desde que llega hasta que tiene su dato',
  (filas, cada, dura) => {
    const { atendidas, momento } = atender({ ...BASE, cola: filas, refresco: { cada, dura } });
    const finales = atendidas.map(({ llego, espero, tardo }) => llego + espero + tardo);
    expect(finales).toEqual(finales.toSorted((a, b) => a - b));
    expect(finales.at(-1)).toBe(momento);
    for (const { tardo } of atendidas) expect(tardo).toBeLessThanOrEqual(50);
  },
);

/** Pocas filas, en dos subarrays, para que choquen a menudo. */
const enPocasFilas: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({
    tipo: fc.constantFrom('abrir' as const, 'cerrar' as const, 'pedir' as const),
    fila: fc.constantFrom(7, 9, 99, 600),
  }),
  fc.record({ tipo: fc.constant('adelantar' as const), peticion: fc.integer({ min: 1, max: 4 }) }),
  fc.record({ tipo: fc.constantFrom('leer' as const, 'repasar' as const, 'golpear' as const) }),
);

test.prop([
  fc.array(enPocasFilas, { maxLength: 25 }),
  fc.constantFrom('uno-por-banco' as const, 'uno-por-subarray' as const),
])(
  'haga lo que haga el lector, atender una petición es como mucho rellenar, cerrar, abrir y leer',
  (acciones, bufer) => {
    let final = acciones.reduce(
      (estado, accion) => reducir(estado, accion).estado,
      iniciar({
        ...BASE,
        bufer,
        golpeo: { filas: [100, 300], tanda: 10_000, repasos: 1 },
        refresco: { cada: 64_000_000, dura: 1_310_720 },
      }),
    );
    for (let turno = siguiente(final); turno !== null; turno = siguiente(final)) {
      final = reducir(final, turno).estado;
    }
    for (const { llego, espero, tardo } of final.atendidas) {
      expect(tardo).toBeLessThanOrEqual(DDR3.rellenar + DDR3.cerrar + DDR3.abrir + DDR3.leer);
      expect(espero).toBeGreaterThanOrEqual(0);
      expect(llego + espero + tardo).toBeLessThanOrEqual(final.momento);
    }
  },
);

test.prop([fc.array(fc.nat({ max: 40 }), { maxLength: 8 })])(
  'repasar de más nunca estropea nada',
  (cuandoRepasar) => {
    let estado = iniciar({
      ...BASE,
      golpeo: { filas: [100, 300], tanda: 10_000, repasos: 3 },
      refresco: { cada: 8_200_000, dura: 1_310_720 },
    });
    for (let paso = 0; paso < 60; paso += 1) {
      const accion: Accion | null = cuandoRepasar.includes(paso) ? { tipo: 'repasar' } : siguiente(estado);
      if (accion !== null) estado = reducir(estado, accion).estado;
      expect(estado.estropeadas).toEqual([]);
    }
  },
);

test.prop([cola])('lo que tardan las peticiones suma lo que tarda la cola entera', (filas) => {
  const { atendidas, momento } = atender({ ...BASE, cola: filas });
  expect(atendidas.map(({ fila }) => fila)).toEqual(filas);
  expect(atendidas.reduce((suma, { tardo }) => suma + tardo, 0)).toBe(momento);
});

const juntas = (filas: readonly number[]): readonly number[] => filas.toSorted((a, b) => a - b);

test.prop([cola])('juntar las peticiones de cada fila nunca abre más, y casi nunca tarda más', (filas) => {
  const mezclada = atender({ ...BASE, cola: filas });
  const junta = atender({ ...BASE, cola: juntas(filas) });
  expect(junta.aperturas).toBe(new Set(filas).size);
  expect(junta.aperturas).toBeLessThanOrEqual(mezclada.aperturas);
  // La última fila se queda abierta. Si se lee una sola vez, no espera a rellenarse, y al juntar puede acabar otra.
  const loQueSeAhorraLaUltima = DDR3.rellenar - DDR3.abrir - DDR3.leer;
  expect(junta.momento).toBeLessThanOrEqual(mezclada.momento + loQueSeAhorraLaUltima);
});

test.prop([cola])('si cada fila se pide dos veces o más, juntarlas nunca tarda más', (filas) => {
  const dobles = [...filas, ...filas];
  const mezclada = atender({ ...BASE, cola: dobles });
  expect(atender({ ...BASE, cola: juntas(dobles) }).momento).toBeLessThanOrEqual(mezclada.momento);
});

it('juntarlas puede tardar 5 ns más si la última se leía una sola vez', () => {
  const tarda = (filas: readonly number[]): number => atender({ ...BASE, cola: filas }).momento;
  expect([tarda([1995, 1995, 0]), tarda([0, 1995, 1995])]).toEqual([90, 95]);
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
