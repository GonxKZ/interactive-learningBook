import { describe, expect, it } from 'vitest';
import {
  AL_PRINCIPIO,
  aQuienEspera,
  duenoDe,
  elSiguiente,
  losSuyos,
  PLANES,
  puedenSeguir,
  TODOS,
  turnoDe,
} from './mesa.ts';
import type { NombreDePlan, Situacion } from './mesa.ts';

/** Todas las situaciones a las que se llega con un plan, como hace `explora` en el programa. */
function explorar(plan: NombreDePlan) {
  const vistas = new Set([JSON.stringify(AL_PRINCIPIO)]);
  const porVer: Situacion[] = [AL_PRINCIPIO];
  let paradas = 0;
  for (let situacion = porVer.pop(); situacion !== undefined; situacion = porVer.pop()) {
    const siguen = puedenSeguir(situacion, plan);
    if (siguen.length === 0) paradas++;
    for (const quien of siguen) {
      const { queda } = turnoDe(situacion, quien, plan);
      const escrita = JSON.stringify(queda);
      if (vistas.has(escrita)) continue;
      vistas.add(escrita);
      porVer.push(queda);
    }
  }
  return { situaciones: vistas.size, seParan: paradas > 0 };
}

describe('los planes', () => {
  // La tabla que imprime `filosofos.py`.
  it.each([
    ['izquierdo', 573, true],
    ['uno-al-reves', 534, false],
    ['numerados', 534, false],
    ['una-silla-menos', 491, false],
    ['lo-suelta', 573, false],
    ['por-turno', 5246, false],
  ] as const)('con «%s» se llega a %i situaciones, como en el capítulo', (plan, situaciones, seParan) => {
    expect(explorar(plan)).toEqual({ situaciones, seParan });
  });

  it('cada uno empieza por donde dice su plan', () => {
    const empiezan = (plan: NombreDePlan): readonly number[] =>
      TODOS.map((quien) => losSuyos(quien, plan)[0]);
    expect(empiezan('izquierdo')).toEqual([0, 1, 2, 3, 4]);
    expect(empiezan('uno-al-reves')).toEqual([0, 1, 2, 3, 0]);
    expect(empiezan('numerados')).toEqual([0, 1, 2, 3, 0]);
    expect(Object.keys(PLANES)).toHaveLength(6);
  });
});

/** Mueve a unos cuantos, uno detrás de otro. */
const mover = (plan: NombreDePlan, ...quienes: readonly number[]): Situacion =>
  quienes.reduce((situacion, quien) => turnoDe(situacion, quien, plan).queda, AL_PRINCIPIO);

describe('quién espera a quién', () => {
  it('si todos cogen el izquierdo, las esperas dan la vuelta a la mesa', () => {
    // La historia más corta que encuentra el programa.
    const parados = mover('izquierdo', 0, 0, 1, 1, 2, 2, 3, 3, 4, 4);
    expect(puedenSeguir(parados, 'izquierdo')).toEqual([]);
    expect(TODOS.map((quien) => aQuienEspera(parados, quien, 'izquierdo'))).toEqual([1, 2, 3, 4, 0]);
    expect(TODOS.map((palillo) => duenoDe(parados, palillo, 'izquierdo'))).toEqual([0, 1, 2, 3, 4]);
  });

  it('con los palillos numerados, el último espera con las manos vacías', () => {
    const casi = mover('numerados', 0, 0, 1, 1, 2, 2, 3, 3, 4, 4);
    expect(casi.van).toEqual([1, 1, 1, 1, 0]);
    expect(TODOS.map((quien) => aQuienEspera(casi, quien, 'numerados'))).toEqual([1, 2, 3, null, 0]);
    expect(puedenSeguir(casi, 'numerados')).toEqual([3]);
  });

  it('con turno, el que lo ha pedido va antes que el que vuelve', () => {
    const pedido = mover('por-turno', 1, 1, 1, 2, 2, 1, 1, 1, 1);
    // El 1 ha comido y ha vuelto. El 2 lo había pedido antes, y el palillo está en la mesa para él.
    expect(pedido.colas[2]).toEqual([2, 1]);
    expect(duenoDe(pedido, 2, 'por-turno')).toBeNull();
    expect(aQuienEspera(pedido, 1, 'por-turno')).toBe(2);
    expect(aQuienEspera(pedido, 2, 'por-turno')).toBeNull();
    // Sigue en la mesa, así que el siguiente es quien lo tiene reservado. Con dueño, el de detrás.
    expect(elSiguiente(pedido, 2, 'por-turno')).toBe(2);
    expect(elSiguiente(mover('por-turno', 1, 1, 1, 2, 2), 2, 'por-turno')).toBe(2);
    expect(elSiguiente(mover('por-turno', 1, 1), 1, 'por-turno')).toBeNull();
    expect(elSiguiente(pedido, 4, 'por-turno')).toBeNull();
  });

  it('quien piensa no espera a nadie, y sin silla no se sienta', () => {
    expect(aQuienEspera(AL_PRINCIPIO, 0, 'izquierdo')).toBeNull();
    const llena = mover('una-silla-menos', 0, 1, 2, 3);
    expect(turnoDe(llena, 4, 'una-silla-menos')).toEqual({ que: 'espera', palillo: null, queda: llena });
  });
});
