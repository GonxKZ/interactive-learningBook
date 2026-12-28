import { describe, expect, it } from 'vitest';
import { cuantasHay, motor, peticion, puedeVerse } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const CON: Configuracion = { empiezan: 0, barrera: true };
const SIN: Configuracion = { ...CON, barrera: false };
const ULTIMO = 2 ** 32 - 1;
const RECOGE: Accion = { tipo: 'recoger' };
const escribe = (que: 'operacion' | 'descriptor' | 'cola'): Accion => ({ tipo: 'escribir', que });
const ENTERA = [escribe('operacion'), escribe('descriptor'), escribe('cola')];

function tras(
  configuracion: Configuracion,
  acciones: readonly Accion[],
): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    dicho.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, dicho };
}
const veces = (cuantas: number, acciones: readonly Accion[]): readonly Accion[] =>
  Array.from({ length: cuantas }, () => acciones).flat();
const incumple = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

describe('los contadores', () => {
  it('suben los dos, y nadie los pone a cero', () => {
    const { estado } = tras(CON, veces(11, [...ENTERA, RECOGE]));
    expect([estado.cabeza, estado.cola]).toEqual([11, 11]);
  });

  it('la resta dice cuántas hay, y con ocho no cabe otra', () => {
    const { estado } = tras(CON, veces(8, ENTERA));
    expect([estado.cabeza, estado.cola, cuantasHay(estado)]).toEqual([0, 8, 8]);
    expect(puedeVerse(estado)).toEqual([]);
    const { dicho } = tras(CON, [...veces(8, ENTERA), escribe('operacion')]);
    expect(dicho.at(-1)).toBe(
      'Los ocho huecos están ocupados. Hasta que el núcleo mueva la cabeza no cabe otra.',
    );
  });

  it('pasan de 4 294 967 295 a 0 y la cuenta sigue bien', () => {
    const { estado } = tras({ ...CON, empiezan: ULTIMO }, veces(3, ENTERA));
    expect([estado.cabeza, estado.cola, cuantasHay(estado)]).toEqual([ULTIMO, 2, 3]);
    // Del 7 se pasa al 0: ocho divide a 2³².
    expect(estado.huecos[7]?.operacion).toBe(ULTIMO);
    expect(estado.huecos[0]?.operacion).toBe(0);
  });
});

describe('la cola', () => {
  it('con la barrera no puede adelantarse a la entrada', () => {
    expect(puedeVerse(motor.iniciar(CON))).toEqual(['operacion', 'descriptor']);
    expect(puedeVerse(tras(CON, [escribe('descriptor')]).estado)).toEqual(['operacion']);
    expect(puedeVerse(tras(CON, [escribe('descriptor'), escribe('operacion')]).estado)).toEqual(['cola']);
    expect(tras(CON, [escribe('cola')]).dicho).toEqual([
      'La barrera no deja. Primero se tiene que ver la entrada entera.',
    ]);
  });

  it('sin ella, el núcleo se puede llevar lo que había antes en el hueco', () => {
    const otraVuelta = { ...SIN, empiezan: ULTIMO };
    const { estado, dicho } = tras(otraVuelta, [escribe('cola'), escribe('operacion'), RECOGE]);
    const vieja = peticion(ULTIMO - 8);
    expect(estado.recogidas).toEqual([{ numero: ULTIMO, operacion: ULTIMO, descriptor: ULTIMO - 8 }]);
    expect(dicho.at(-1)).toContain(
      `el descriptor ${String(vieja.descriptor)}, que es el de la vuelta anterior`,
    );
    expect(incumple(estado)).toEqual(['El núcleo se lleva cada entrada entera']);
  });

  it('y si no mira a destiempo, no se nota que falta', () => {
    const { estado } = tras(SIN, [escribe('cola'), escribe('operacion'), escribe('descriptor'), RECOGE]);
    expect(incumple(estado)).toEqual([]);
  });
});

describe('lo que se cuenta', () => {
  it('una entrada que se mete bien y se recoge', () => {
    expect(tras(CON, [...ENTERA, RECOGE]).dicho).toEqual([
      'El programa escribe en el hueco 0 qué quiere: leer.',
      'Escribe en el hueco 0 con qué descriptor, el 3.',
      'La cola pasa a 1. Es la que avisa de que la entrada está lista.',
      'El núcleo se lleva lo del hueco 0, leer con el descriptor 3, y la cabeza pasa a 1.',
    ]);
  });

  it('una cola que se adelanta', () => {
    expect(tras(SIN, [escribe('cola'), RECOGE]).dicho).toEqual([
      'La cola pasa a 1, y la entrada no está escrita. El núcleo ya se la puede llevar.',
      'El núcleo mira el hueco 0 y no hay nada escrito. Se lleva ceros, y la cabeza pasa a 1.',
    ]);
  });

  it('nada que recoger', () => {
    expect(tras(CON, [RECOGE]).dicho).toEqual([
      'La cabeza y la cola son iguales, así que no hay nada que recoger.',
    ]);
  });
});
