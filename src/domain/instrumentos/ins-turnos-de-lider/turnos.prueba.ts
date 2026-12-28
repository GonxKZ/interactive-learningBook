import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { alternativas, iniciar, reducir, REPARTOS, siguiente } from './turnos.ts';
import type { Configuracion, Estado } from './turnos.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/patrones-de-concurrencia/club/resultados.json', 'utf8')),
);

function hastaElFinal(configuracion: Configuracion): Estado {
  let estado = iniciar(configuracion);
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado))
    estado = reducir(estado, accion).estado;
  return estado;
}
const despertares = (configuracion: Configuracion): readonly number[] =>
  hastaElFinal(configuracion)
    .contestadas.toSorted((una, otra) => una.de - otra.de)
    .map((jugada) => jugada.despertares);

describe('de una en una, lo mismo que midió el capítulo', () => {
  it.each(REPARTOS)('%s', (reparto) => {
    const { cuentas } = hastaElFinal({ reparto, tandas: [1, 1, 1] });
    const porJugada = [cuentas.entra, cuentas.duerme, cuentas.pide].map((cuenta) =>
      (cuenta / 3).toFixed(1).replace('.', ','),
    );
    const salida = pasos.find(({ id }) => id === `contar-${reparto}`)?.salida ?? '';
    expect(salida).toMatch(new RegExp(`^${reparto} +${porJugada.join(' +')}$`, 'm'));
  });
});

describe('a quién espera cada jugada', () => {
  it('con la cola a dos que se despiertan, y con los turnos a uno', () => {
    expect(despertares({ reparto: 'mitades', tandas: [1, 1] })).toEqual([2, 2]);
    expect(despertares({ reparto: 'lider', tandas: [1, 1] })).toEqual([1, 1]);
    expect(despertares({ reparto: 'todos', tandas: [1, 1] })).toEqual([1, 1]);
  });
  it('si llegan cuatro a la vez, los líderes ascienden de uno en uno', () => {
    expect(despertares({ reparto: 'mitades', tandas: [4] })).toEqual([2, 2, 2, 2]);
    expect(despertares({ reparto: 'lider', tandas: [4] })).toEqual([1, 2, 3, 4]);
    expect(despertares({ reparto: 'todos', tandas: [4] })).toEqual([1, 1, 1, 1]);
  });
});

/** Todos los estados a los que se puede llegar. */
function todos(configuracion: Configuracion): readonly Estado[] {
  const vistos = new Map<string, Estado>();
  const pendientes = [iniciar(configuracion)];
  for (let estado = pendientes.pop(); estado !== undefined; estado = pendientes.pop()) {
    // Las cuentas no cambian lo que puede pasar después.
    const clave = JSON.stringify({ ...estado, cuentas: null });
    if (vistos.has(clave)) continue;
    vistos.set(clave, estado);
    const ahora = estado;
    pendientes.push(...alternativas(ahora).map((accion) => reducir(ahora, accion).estado));
  }
  return [...vistos.values()];
}

describe('ocurra en el orden que ocurra', () => {
  it.each(REPARTOS)('%s contesta todas y acaba con alguien esperando a la red', (reparto) => {
    const estados = todos({ reparto, tandas: [2, 1] });
    const finales = estados.filter((estado) => siguiente(estado) === null);
    expect(finales.length).toBeGreaterThan(0);
    for (const { contestadas, hilos, nucleo, cola } of finales) {
      expect(contestadas.map(({ de }) => de).toSorted()).toEqual([0, 1, 2]);
      expect([nucleo.length, cola.length]).toEqual([0, 0]);
      expect(hilos.some(({ donde }) => donde === 'puesto')).toBe(true);
    }
  });
  it('en el puesto no hay nunca dos, y con cinco a la vez puede no haber ninguno', () => {
    const cuantos = ({ hilos }: Estado): number => hilos.filter(({ donde }) => donde === 'puesto').length;
    expect(Math.max(...todos({ reparto: 'lider', tandas: [2, 1] }).map(cuantos))).toBe(1);
    let estado = iniciar({ reparto: 'lider', tandas: [5] });
    while (estado.hilos.some(({ donde }) => donde !== 'contesta')) {
      const accion = siguiente(estado);
      if (accion === null) break;
      estado = reducir(estado, accion).estado;
    }
    expect(estado.hilos.map(({ donde }) => donde)).toEqual(['contesta', 'contesta', 'contesta', 'contesta']);
    expect(estado.nucleo).toMatchObject([{ de: 4 }]);
  });
});
