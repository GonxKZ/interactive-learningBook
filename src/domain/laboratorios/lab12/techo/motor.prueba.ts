/** Lo que se puede hacer en la mesa del tejado y lo que no puede pasar nunca. */
import { describe, expect, it } from 'vitest';
import { CORRER, cambiar, hacer, inicio, motor } from './_pruebas/historia.ts';
import { existe } from './motor.ts';
import type { EstadoDeTecho } from './motor.ts';
import { PROGRAMA, TODOS } from './programa.ts';

const corrido = hacer(inicio(), CORRER).estado;

describe('correr un programa', () => {
  it('pone su punto al final del rastro', () => {
    expect(corrido.corrido).toBe(true);
    expect(corrido.rastro.map(({ ritmo }) => ritmo)).toEqual([12.5]);
  });

  it('no se repite mientras no cambie nada', () => {
    const { estado, relato } = hacer(corrido, CORRER);
    expect(estado).toBe(corrido);
    expect(relato).toEqual([
      'Este programa ya ha corrido, y su punto está puesto. Cambia algo antes de volver a ejecutarlo.',
    ]);
  });

  it('un programa que vuelve a correr no deja dos puntos: el suyo pasa al final', () => {
    const { estado } = hacer(
      corrido,
      cambiar({ mando: 'cuentas', a: 2 }),
      CORRER,
      cambiar({ mando: 'cuentas', a: 1 }),
      CORRER,
    );
    expect(estado.rastro.map(({ programa }) => programa.cuentas)).toEqual([2, 1]);
  });
});

describe('cambiar un programa', () => {
  it('quita el punto de encima, porque ya no es el suyo', () => {
    const { estado } = hacer(corrido, cambiar({ mando: 'cuentas', a: 8 }));
    expect(estado.programa.cuentas).toBe(8);
    expect(estado.corrido).toBe(false);
    expect(estado.rastro).toBe(corrido.rastro);
  });

  it('solo deja poner programas medidos', () => {
    for (const cambio of [
      { mando: 'cuentas', a: 3 },
      { mando: 'cuentas', a: 512 },
      { mando: 'tesela', a: 48 },
    ] as const) {
      const { estado, relato } = hacer(corrido, cambiar(cambio));
      expect(estado).toBe(corrido);
      expect(relato).toEqual(['Ese programa no está medido, y la mesa solo enseña los que sí lo están.']);
    }
    expect(TODOS.every(existe)).toBe(true);
    expect(existe({ ...PROGRAMA, tesela: 8 })).toBe(false);
  });

  it('avisa si el mando ya estaba ahí o si el programa no lo usa', () => {
    expect(hacer(corrido, cambiar({ mando: 'cuentas', a: 1 }))).toEqual({
      estado: corrido,
      relato: ['El programa ya estaba así.'],
    });
    expect(hacer(corrido, cambiar({ mando: 'tesela', a: 64 }))).toEqual({
      estado: corrido,
      relato: [
        'Eso no cambia nada en este programa: 1 FMA con cada `float`, desde la memoria de la tarjeta.',
      ],
    });
  });
});

describe('el guion', () => {
  const guion = [
    { mando: 'cuentas', a: 2 },
    { mando: 'cuentas', a: 4 },
  ] as const;

  it('alterna correr y cambiar, y acaba cuando no queda nada', () => {
    const desde = inicio({}, guion);
    expect(motor.siguiente(desde)).toEqual(CORRER);
    const uno = hacer(desde, CORRER).estado;
    expect(motor.siguiente(uno)).toEqual(cambiar(guion[0]));
    const fin = hacer(uno, cambiar(guion[0]), CORRER, cambiar(guion[1]), CORRER).estado;
    expect(fin.guion).toEqual([]);
    expect(motor.siguiente(fin)).toBeNull();
  });

  it('si el lector se adelanta con otro cambio, el guion sigue donde estaba', () => {
    const { estado } = hacer(inicio({}, guion), CORRER, cambiar({ mando: 'operacion', a: 'suma' }), CORRER);
    expect(estado.guion).toEqual(guion);
    expect(motor.siguiente(estado)).toEqual(cambiar(guion[0]));
  });

  it('se salta los cambios que ya no cambian nada', () => {
    const { estado } = hacer(inicio({}, guion), cambiar({ mando: 'cuentas', a: 4 }), CORRER);
    expect(motor.siguiente(estado)).toEqual(cambiar(guion[0]));
    const { estado: enDos } = hacer(inicio({ cuentas: 2 }, guion), CORRER);
    expect(motor.siguiente(enDos)).toEqual(cambiar(guion[1]));
  });
});

describe('los invariantes', () => {
  const incumplidos = (estado: EstadoDeTecho): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  const conRitmo = (ritmo: number): EstadoDeTecho => ({
    ...corrido,
    rastro: corrido.rastro.map((punto) => ({ ...punto, ritmo })),
  });

  it('dejan una milésima para el redondeo, y nada más', () => {
    expect(incumplidos(corrido)).toEqual([]);
    expect(incumplidos(conRitmo(25.02))).toEqual([]);
    expect(incumplidos(conRitmo(25.03))).toEqual([
      'ningún programa pasa de su techo más bajo',
      'ninguna parte de la GPU trabaja más del tiempo que hay',
    ]);
  });

  it('notan un punto que no es el del programa puesto', () => {
    const otro = { ...corrido, programa: { ...PROGRAMA, cuentas: 8 } };
    expect(incumplidos(otro)).toEqual(['el último punto es el del programa que está puesto']);
    expect(incumplidos({ ...otro, corrido: false })).toEqual([]);
    expect(incumplidos({ ...corrido, rastro: [] })).toEqual([
      'el último punto es el del programa que está puesto',
    ]);
  });
});
