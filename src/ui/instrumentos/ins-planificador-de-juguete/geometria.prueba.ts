import { describe, expect, it } from 'vitest';
import { iniciar, reducir } from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import { cuandoSale, escalaDe, loQueLeQueda, sitioDeLaCuenta, varillas } from './geometria.ts';

const configuracion: Configuracion = {
  politica: 'expropiativa',
  turnos: true,
  tic: 1,
  tareas: [
    { nombre: 'baja', prioridad: 0, ritmo: null },
    { nombre: 'alta', prioridad: 5, ritmo: { periodo: 5, trabajo: 2 } },
    { nombre: 'media', prioridad: 3, ritmo: { periodo: 9, trabajo: 1 } },
  ],
};
const tras = (...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => reducir(estado, accion).estado, iniciar(configuracion));

describe('las varillas', () => {
  it('van de la más urgente a la menos, y con un superbucle en el orden en que las llama', () => {
    expect(varillas(iniciar(configuracion))).toEqual([1, 2, 0]);
    expect(varillas(iniciar({ ...configuracion, politica: 'superbucle' }))).toEqual([0, 1, 2]);
  });
});

describe('las cuentas', () => {
  it('están más a la derecha cuanto más cerca del procesador', () => {
    const estado = tras({ tipo: 'seguir' }, { tipo: 'seguir' }, { tipo: 'seguir' });
    expect(estado.tareas.map(({ estado: suyo }) => suyo)).toEqual(['lista', 'bloqueada', 'lista']);
    const [baja, alta] = [0, 1].map((tarea) => sitioDeLaCuenta(estado, tarea));
    expect(alta).toEqual({ x: '21%', y: '0px' });
    expect(baja).toEqual({ x: '56%', y: '0px' });
    expect(sitioDeLaCuenta(tras({ tipo: 'seguir' }), 1).x).toBe('85%');
  });

  it('las apartadas bajan a la bandeja, sin pisarse', () => {
    const estado = tras({ tipo: 'suspender', tarea: 1 }, { tipo: 'suspender', tarea: 0 });
    expect(sitioDeLaCuenta(estado, 1)).toEqual({
      x: 'calc(100% - 2.875rem)',
      y: 'calc(2 * var(--varilla) + var(--baja))',
    });
    expect(sitioDeLaCuenta(estado, 0)).toEqual({
      x: 'calc(100% - 1rem)',
      y: 'calc(0 * var(--varilla) + var(--baja))',
    });
  });

  it('se mueven al final si en el paso corre el reloj, y desde el principio si no', () => {
    expect(cuandoSale(null, { ahora: 0 })).toBe(0);
    expect(cuandoSale({ ahora: 3 }, { ahora: 3 })).toBe(0);
    expect(cuandoSale({ ahora: 3 }, { ahora: 5 })).toBeGreaterThan(0.5);
  });
});

it('al lado del nombre se escribe lo que le queda', () => {
  const [baja, alta] = iniciar(configuracion).tareas;
  if (baja === undefined || alta === undefined) throw new Error('Faltan tareas');
  expect(loQueLeQueda(baja)).toBe('sin fin');
  expect(loQueLeQueda(alta)).toBe('faltan 2');
  expect(loQueLeQueda({ ...alta, queda: 1 })).toBe('falta 1');
  expect(loQueLeQueda({ ...alta, estado: 'bloqueada' })).toBe('luego, 2');
});

describe('la escala', () => {
  it('deja ver el rato más corto, que aquí dura 1 ms', () => {
    expect(escalaDe([configuracion], 12).minima).toBe(5);
  });

  it('es la misma para dos historias, y caben las dos', () => {
    const una = escalaDe([configuracion], 12);
    const otra = escalaDe([{ ...configuracion, politica: 'superbucle' }], 12);
    const juntas = escalaDe([configuracion, { ...configuracion, politica: 'superbucle' }], 12);
    expect(juntas.minima).toBe(Math.max(una.minima, otra.minima));
    expect(juntas.ventana).toBe(Math.max(una.ventana, otra.ventana));
  });

  it('no cuenta con más de lo que hay cuando ningún rato es corto', () => {
    const largas = {
      ...configuracion,
      turnos: false,
      tareas: [{ nombre: 'sola', prioridad: 1, ritmo: null }],
    };
    expect(escalaDe([largas], 40).minima).toBeLessThan(5);
  });
});
