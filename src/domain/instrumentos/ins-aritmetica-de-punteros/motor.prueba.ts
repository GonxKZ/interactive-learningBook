import { describe, expect, it } from 'vitest';
import type { Accion, Estado } from './maquina.ts';
import { insAritmeticaDePunteros } from './instrumento.ts';
import { motor } from './motor.ts';

const escena = (id: string) => {
  const encontrada = insAritmeticaDePunteros.escenarios.find((otra) => otra.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

/** Deja correr el guion y devuelve todos los estados. */
function correr(estado: Estado): readonly Estado[] {
  const accion = motor.siguiente(estado);
  return accion === null ? [estado] : [estado, ...correr(motor.reducir(estado, accion).estado)];
}
const final = (estados: readonly Estado[]): Estado | undefined => estados.at(-1);
const seguir = (id: string) => correr(motor.iniciar(escena(id).configuracion));

describe('las escenas del capítulo', () => {
  it('la misma orden mueve cada puntero lo que mide su tipo', () => {
    const [, trasUna] = seguir('mismo-paso-distinto-tamano');
    const recorridos = trasUna?.punteros.map(({ direccion, sobre }) => direccion - sobre.base);
    expect(recorridos).toEqual([1, 4, 8, 8]);
  });

  it('un bucle bien escrito acaba en la posición siguiente a la última sin leerla', () => {
    const estados = seguir('hasta-el-final-y-uno-mas');
    expect(estados).toHaveLength(12);
    expect(final(estados)?.parada).toBeNull();
    expect(final(estados)?.cuenta).toEqual({ expresion: 'p == fin', valor: '1' });
  });

  it('con una vuelta de más se detiene al leer', () => {
    const { comparar } = escena('hasta-el-final-y-uno-mas');
    if (comparar === undefined) throw new Error('La escena no compara nada');
    const ultimo = final(correr(motor.iniciar(comparar.configuracion)));
    expect(ultimo?.parada?.motivo).toBe('leer-el-final');
    expect(ultimo?.punteros[0]?.indice).toBe(5);
  });

  it('el vecino compara igual y no se puede leer', () => {
    const estados = seguir('el-vecino');
    expect(estados.map(({ cuenta }) => cuenta?.valor ?? null)).toEqual([null, '1', '20', '20']);
    expect(final(estados)?.parada).toEqual({ motivo: 'leer-el-final', expresion: '*p', punteros: ['p'] });
  });

  it('en la libre no pasa nada hasta que el lector hace algo', () => {
    const { configuracion } = escena('libre');
    expect(motor.siguiente(motor.iniciar(configuracion))).toBeNull();
    expect(configuracion.arrays.map(({ nombre, valores }) => [nombre, valores.length])).toEqual([
      ['a', 5],
      ['b', 3],
    ]);
  });

  it.each(['libre', 'el-vecino'])('en «%s», un array empieza donde acaba el otro', (id) => {
    const [a, b] = escena(id).configuracion.arrays;
    expect(b?.base).toBe((a?.base ?? 0) + 4 * (a?.valores.length ?? 0));
  });
});

it('después de detenerse no propone nada, aunque quede guion', () => {
  const guion: readonly Accion[] = [{ tipo: 'leer', puntero: 'p' }];
  const estado = motor.iniciar({ ...escena('el-vecino').configuracion, guion });
  expect(motor.siguiente(estado)).toEqual(guion[0]);
  const parado = motor.reducir(estado, { tipo: 'mover', puntero: 'p', cuanto: 1 }).estado;
  expect(parado.guion).toEqual(guion);
  expect(motor.siguiente(parado)).toBeNull();
});

describe('los invariantes notan un estado estropeado', () => {
  const estado = motor.iniciar(escena('libre').configuracion);
  const estropear = (cambio: object): Estado => ({
    ...estado,
    punteros: estado.punteros.map((puntero) => ({ ...puntero, ...cambio })),
  });
  const rotos = (roto: Estado) => motor.invariantes.filter(({ seCumple }) => !seCumple(roto)).length;

  it('los dos se cumplen al empezar', () => {
    expect(rotos(estado)).toBe(0);
  });

  it.each([
    ['fuera por detrás', { indice: 9, direccion: 36 }],
    ['fuera por delante', { indice: -1, direccion: -4 }],
    ['con una dirección que no es la suya', { direccion: 3 }],
  ])('%s', (_, cambio) => {
    expect(rotos(estropear(cambio))).toBeGreaterThan(0);
  });
});
