import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { cota, tiempoDeRespuesta, utilizacion, type Pedida } from './cuentas.ts';
import { iniciar, reducir, siguiente, type Estado } from './simulacion.ts';

const tareas = fc.array(
  fc
    .tuple(fc.integer({ min: 1, max: 6 }), fc.constantFrom(2, 3, 4, 5, 6, 8, 10, 12, 15, 20))
    .map(([computo, periodo]): Pedida => ({ nombre: 'x', computo: Math.min(computo, periodo), periodo })),
  { minLength: 1, maxLength: 4 },
);

function simular(regla: 'rm' | 'edf', pedidas: readonly Pedida[]): Estado {
  let estado = iniciar({ regla, tareas: pedidas });
  while (siguiente(estado) !== null) estado = reducir(estado, { tipo: 'seguir' }).estado;
  return estado;
}

const incumplidos = ({ tareas: vivas }: Estado): readonly number[] => vivas.map((tarea) => tarea.incumplidos);

test.prop([tareas])(
  'con prioridades fijas, la cuenta y la simulación dicen lo mismo de cada tarea',
  (pedidas) => {
    // Una tarea que tira lo que no acaba deja más sitio a las de abajo, así que solo se compara si caben las de arriba.
    const cuentas = pedidas.map((_, i) => tiempoDeRespuesta(pedidas, i));
    const final = simular('rm', pedidas);
    if (cuentas.every(({ cabe }) => cabe)) {
      expect(incumplidos(final)).toEqual(pedidas.map(() => 0));
      expect(final.tareas.map(({ peorRespuesta }) => peorRespuesta)).toEqual(
        cuentas.map(({ pasos }) => pasos.at(-1)),
      );
    } else {
      expect(incumplidos(final).some((cuantos) => cuantos > 0)).toBe(true);
    }
  },
);

test.prop([tareas])('por debajo de la cota, las prioridades por frecuencia cumplen siempre', (pedidas) => {
  fc.pre(utilizacion(pedidas) <= cota(pedidas.length));
  expect(incumplidos(simular('rm', pedidas)).every((cuantos) => cuantos === 0)).toBe(true);
});

test.prop([tareas])('el plazo más cercano cumple justo cuando la utilización no pasa de uno', (pedidas) => {
  const cumplen = incumplidos(simular('edf', pedidas)).every((cuantos) => cuantos === 0);
  expect(cumplen).toBe(utilizacion(pedidas) <= 1 + 1e-9);
});

test.prop([tareas])('si caben con prioridades fijas, caben con el plazo más cercano', (pedidas) => {
  fc.pre(incumplidos(simular('rm', pedidas)).every((cuantos) => cuantos === 0));
  expect(incumplidos(simular('edf', pedidas)).every((cuantos) => cuantos === 0)).toBe(true);
});
