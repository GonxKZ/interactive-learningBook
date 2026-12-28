import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { alternativas, iniciar, loDecidido, loQueCabe, reducir, siguiente } from './estado.ts';
import type { Accion, Configuracion, Estado, Reparto } from './estado.ts';
import { MAQUINAS, NOMBRES } from './ronda.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/limites-de-lo-distribuido/consenso/resultados.json', 'utf8')),
);
const impreso = pasos.find(({ id }) => id === 'adversario')?.salida.split('\n') ?? [];

const con = (resto: Partial<Configuracion>): Estado =>
  iniciar({ valores: [0, 1, 1], muerta: null, red: 'buena', puedeMorir: true, ...resto });
const tras = (estado: Estado, acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => reducir(actual, accion).estado, estado);
/** Lo que ocurre si nadie elige, como mucho en esos pasos. */
function solo(estado: Estado, pasos: number): Estado {
  let actual = estado;
  for (let i = 0; i < pasos; i += 1) {
    const accion = siguiente(actual);
    if (accion === null) break;
    actual = reducir(actual, accion).estado;
  }
  return actual;
}
const decididas = (estado: Estado): number =>
  MAQUINAS.filter((maquina) => loDecidido(estado, maquina) !== null).length;

/** `A←B  B←A  C←B`, como en `nombres`. */
const escrito = (reparto: Reparto): string =>
  MAQUINAS.map(
    (p) => `${NOMBRES[p]}←${(reparto[p] ?? []).flatMap((q) => (q === p ? [] : [NOMBRES[q]])).join('')}`,
  ).join('  ');

describe('la red adversaria es la del programa', () => {
  it('reparte lo mismo en las dos rondas, y la tercera empieza como la primera', () => {
    const estado = solo(con({ red: 'adversaria' }), 13);
    const filas = estado.pasadas.map(
      ({ foto, primera, segunda }, i) =>
        `${String(i + 1).padStart(5)}  ${foto.valores.join(' ')}   ${escrito(primera).padEnd(18)} ${escrito(segunda)}`,
    );
    expect(filas).toEqual(impreso.slice(1, 3));
    expect(estado.foto).toEqual({ ...estado.pasadas[0]?.foto });
  });

  it('en veinte rondas no decide nadie, y siguen cabiendo las dos', () => {
    const estado = solo(con({ red: 'adversaria' }), 120);
    expect([estado.numero, decididas(estado), loQueCabe(estado)]).toEqual([20, 0, [0, 1]]);
  });

  it('con una muerta decide en la segunda ronda, haga lo que haga', () => {
    for (const muerta of MAQUINAS) {
      const estado = solo(con({ red: 'adversaria', muerta }), 100);
      expect(estado.numero).toBeLessThanOrEqual(2);
      expect(decididas(estado)).toBe(2);
    }
  });
});

describe('si reparte quien lee', () => {
  it('con todo a tiempo se decide en la primera ronda', () => {
    const estado = solo(con({}), 100);
    expect([estado.numero, decididas(estado)]).toEqual([1, 3]);
    expect(alternativas(estado)).toEqual([]);
  });

  it('dos rondas buenas para la red se repiten solas, y a las diez no ha decidido nadie', () => {
    const elegidas: Accion[] = [];
    let modelo = con({ red: 'adversaria' });
    for (let i = 0; i < 12; i += 1) {
      const accion = siguiente(modelo);
      if (accion === null) break;
      elegidas.push(accion);
      modelo = reducir(modelo, accion).estado;
    }
    const estado = solo(tras(con({}), elegidas), 48);
    expect([estado.numero, decididas(estado)]).toEqual([10, 0]);
  });

  it('solo se puede morir una, y al empezar una ronda', () => {
    const estado = con({});
    expect(alternativas(estado).filter(({ tipo }) => tipo === 'muere')).toHaveLength(3);
    const una = reducir(estado, { tipo: 'muere', maquina: 2 }).estado;
    expect(alternativas(una)).toEqual([{ tipo: 'oye', maquina: 0, a: [0, 1] }]);
    expect(reducir(una, { tipo: 'muere', maquina: 0 }).sucesos).toEqual([{ tipo: 'no-procede' }]);
    const enMedio = reducir(estado, { tipo: 'oye', maquina: 0, a: [0, 1] }).estado;
    expect(alternativas(enMedio).every(({ tipo }) => tipo === 'oye')).toBe(true);
  });

  it('avisa del paso en el que deja de caber una de las dos', () => {
    const avisos: string[] = [];
    let estado = con({});
    for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
      const paso = reducir(estado, accion);
      estado = paso.estado;
      avisos.push(paso.sucesos.map(({ tipo }) => tipo).join('+'));
    }
    expect(avisos.filter((uno) => uno.includes('ya-no-cabe'))).toHaveLength(1);
  });
});
