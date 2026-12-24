import { describe, expect, it } from 'vitest';
import { mesaDelBiestable } from '#dominio/instrumentos/ins-biestable-paso-a-paso/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import { columnasDe, comoSigue, enQueSeQueda, senalesDe, tramosA1 } from './cronograma.ts';

/** La historia que se cuenta sola, con los pasos de la tira que ha gastado. */
function contar(configuracion: Configuracion, horizonte: number): { estado: Estado; pasos: number } {
  let estado = motor.iniciar(configuracion);
  let pasos = 0;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    if (pasos === horizonte) break;
    ({ estado } = motor.reducir(estado, accion));
    pasos += 1;
  }
  return { estado, pasos };
}

const sr = (s: 0 | 1, r: 0 | 1): Estado =>
  motor.iniciar({ circuito: 'sr', guarda: 0, entradas: { s, r }, guion: [] });

describe('el cronograma', () => {
  it('junta los pasos seguidos en los que una señal vale 1', () => {
    expect(tramosA1([1, 1, 0, 0, 1])).toEqual([
      { desde: 0, hasta: 2 },
      { desde: 4, hasta: 5 },
    ]);
    expect(tramosA1([0, 0])).toEqual([]);
  });

  it.each(mesaDelBiestable.escenarios.map((escena) => [escena.id, escena] as const))(
    'tiene una columna para cada paso de «%s», y ninguna de más',
    (_, { configuracion, horizonte }) => {
      const { estado, pasos } = contar(configuracion, horizonte);
      expect(columnasDe(pasos, configuracion)).toBe(estado.paso + 1);
    },
  );

  it('da un renglón a cada cosa que se quiere seguir', () => {
    expect(senalesDe({ circuito: 'anillo', inversores: 3 })).toEqual([
      { punto: 'c1', nombre: '1.º' },
      { punto: 'c2', nombre: '2.º' },
      { punto: 'c3', nombre: '3.º' },
    ]);
    for (const circuito of ['sr', 'latch', 'flanco'] as const) {
      const { bits } = motor.iniciar({ circuito, guarda: 0, entradas: {}, guion: [] });
      for (const { punto } of senalesDe({ circuito, inversores: 2 })) expect(bits).toHaveProperty(punto);
    }
  });
});

describe('lo que se dice debajo del circuito', () => {
  it('cuenta las puertas que van a cambiar, o dice qué bit guarda', () => {
    const { reducir } = motor;
    expect(comoSigue(sr(1, 1))).toBe('Quieto, y guarda un 0.');
    expect(comoSigue(sr(0, 0))).toBe('Quieto, pero Q y Q̄ dicen lo mismo.');
    const baja = reducir(sr(1, 1), { tipo: 'toque', entrada: 's', valor: 0 }).estado;
    expect(comoSigue(baja)).toBe('Va a cambiar una puerta.');
    const s = reducir(sr(0, 0), { tipo: 'toque', entrada: 's', valor: 1 }).estado;
    expect(comoSigue(reducir(s, { tipo: 'toque', entrada: 'r', valor: 1 }).estado)).toBe(
      'Van a cambiar 2 puertas.',
    );
  });

  it('un latch con permiso deja pasar el dato, sin permiso lo guarda, y puede quedarse a medias', () => {
    const latch = (permiso: 0 | 1, q: 0 | 1, barra: 0 | 1) => ({ permiso, q, 'q-barra': barra });
    expect(enQueSeQueda(latch(1, 1, 0), { permiso: 'permiso', prefijo: '' })).toBe('pasa un 1');
    expect(enQueSeQueda(latch(0, 0, 1), { permiso: 'permiso', prefijo: '' })).toBe('guarda un 0');
    expect(enQueSeQueda(latch(0, 1, 1), { permiso: 'permiso', prefijo: '' })).toBe('a medias');
  });
});
