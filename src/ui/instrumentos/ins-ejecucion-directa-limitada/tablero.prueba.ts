import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeLasTresPiezas } from '#dominio/instrumentos/ins-ejecucion-directa-limitada/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-ejecucion-directa-limitada/maquina.ts';
import {
  gruposDe,
  puertaDe,
  registrosEn,
  renglonesDeLaRutina,
  renglonesDelNucleo,
  trazosDe,
} from './tablero.ts';

const { motor, escenarios } = mesaDeLasTresPiezas;

describe('los palotes', () => {
  test.prop([fc.nat(400)])(
    'hay uno por instrucción, y solo el último grupo puede ir sin llenar',
    (hechas) => {
      const grupos = gruposDe(hechas);
      expect(grupos.reduce((suma, grupo) => suma + grupo, 0)).toBe(hechas);
      expect(grupos.slice(0, -1).every((grupo) => grupo === 4)).toBe(true);
      expect(grupos.at(-1) ?? 4).toBeGreaterThan(0);
    },
  );

  it('cada palote es un trazo', () => {
    expect(trazosDe(3).match(/M/gu)).toHaveLength(3);
    expect(trazosDe(0)).toBe('');
  });
});

/** Todos los momentos de todas las escenas, también los de la otra máquina. */
function* momentos(): Generator<{ readonly estado: Estado; readonly puerta: ReturnType<typeof puertaDe> }> {
  for (const { configuracion, comparar, horizonte } of escenarios) {
    for (const suya of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])]) {
      let estado = motor.iniciar(suya);
      yield { estado, puerta: null };
      for (let paso = 0; paso < horizonte; paso += 1) {
        const dado = motor.reducir(estado, { tipo: 'paso' });
        ({ estado } = dado);
        const [suceso] = dado.sucesos;
        yield { estado, puerta: suceso === undefined ? null : puertaDe(suceso.que) };
      }
    }
  }
}

describe('el núcleo', () => {
  it('cuando trabaja, hay un renglón y solo uno que dice qué hace', () => {
    for (const { estado } of momentos()) {
      if (estado.quien !== 'nucleo') continue;
      const suyos = [...renglonesDelNucleo(estado), ...renglonesDeLaRutina(estado)];
      expect(suyos.filter(({ tarea }) => tarea !== null && tarea === estado.tarea)).toHaveLength(1);
    }
  });

  it('por una puerta se entra siempre en él', () => {
    const abiertas = [...momentos()].filter(({ puerta }) => puerta !== null);
    expect(abiertas.length).toBeGreaterThan(0);
    expect(abiertas.every(({ estado }) => estado.quien === 'nucleo')).toBe(true);
    expect(new Set(abiertas.map(({ puerta }) => puerta))).toEqual(new Set(['reloj', 'errores', 'libre']));
  });
});

describe('los registros', () => {
  it('van con el procesador si están cargados, y si no, esperan en el hueco de su programa', () => {
    for (const { estado } of momentos()) {
      for (const programa of ['a', 'b'] as const) {
        const { hueco, cargado } = registrosEn(estado, programa);
        expect(cargado).toBe(estado.cargado === programa);
        expect(hueco).toBe(cargado ? estado.quien : programa);
      }
      // En un hueco no pueden estar los del otro.
      if (estado.quien !== 'nucleo') expect(registrosEn(estado, estado.quien).cargado).toBe(true);
    }
  });
});
