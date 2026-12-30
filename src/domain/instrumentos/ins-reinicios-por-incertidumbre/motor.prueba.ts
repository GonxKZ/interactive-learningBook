import { describe, expect, it } from 'vitest';
import { ATRASO, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function acabar(configuracion: Configuracion): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, toca);
    dicho.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, dicho };
}
const conMargen = (margen: number, reloj = -8): Estado => acabar({ margen, reloj }).estado;

describe('lo que cambia con el margen', () => {
  it.each([
    [0, 1, 0, ['B']],
    [5, 1, 0, ['B']],
    [20, 1, 1, []],
    [100, 1, 2, []],
    [500, 2, 4, []],
  ])('con %i ms: %i intentos, %i dudas y atrasados %j', (margen, intentos, dudas, atrasados) => {
    const estado = conMargen(margen);
    expect(estado.confirmada).toBe(true);
    expect([estado.intentos, estado.dudas]).toEqual([intentos, dudas]);
    expect(estado.atrasados).toEqual(atrasados);
  });

  it('con lo que se separan de verdad los relojes, nunca se lee nada atrasado', () => {
    for (let reloj = -ATRASO; reloj <= ATRASO; reloj += 1)
      for (const margen of [2 * ATRASO, 100, 500]) expect(conMargen(margen, reloj).atrasados).toEqual([]);
  });

  it('al empezar otra vez, el margen acaba donde acababa', () => {
    const estado = conMargen(500);
    expect(estado.intentos).toBe(2);
    expect(estado.limite).toBe(692);
    expect(estado.marca).toBe(358);
  });
});

describe('lo que se cuenta', () => {
  it('con 500 ms, hasta que tiene que empezar otra vez', () => {
    expect(acabar({ margen: 500, reloj: -8 }).dicho).toEqual([
      'Empieza con la hora de su nodo, 192. Otro reloj puede ir 500 ms por delante, así que duda hasta el 692.',
      'Lee A. La última versión hasta su marca es la de 64.',
      'Lee B y encuentra una versión de 204, dentro del margen. No sabe si es de antes, y la da por buena. Sube su marca a 204. A no ha cambiado hasta ahí.',
      'Lee C y encuentra una versión de 262, dentro del margen. No sabe si es de antes, y la da por buena. Sube su marca a 262. A y B no han cambiado hasta ahí.',
      'Lee D y encuentra una versión de 295, dentro del margen. No sabe si es de antes, y la da por buena. Sube su marca a 295. A, B y C no han cambiado hasta ahí.',
      'Lee E y encuentra una versión de 358, dentro del margen. Tendría que subir su marca a 358, pero A cambió en la 337 y había leído la de antes. Tiene que empezar otra vez.',
      'Empieza otra vez, ya con la marca en 358. Sigue dudando hasta el 692.',
      'Lee A. La última versión hasta su marca es la de 337.',
      'Lee B. La última versión hasta su marca es la de 204.',
      'Lee C. La última versión hasta su marca es la de 262.',
      'Lee D. La última versión hasta su marca es la de 295.',
      'Lee E. La última versión hasta su marca es la de 358.',
      'Confirma. Ha leído los cinco datos como estaban en la 358.',
    ]);
  });

  it('con 5 ms se le escapa uno', () => {
    const { dicho } = acabar({ margen: 5, reloj: -8 });
    expect(dicho[2]).toBe(
      'Lee B. Hay una versión de 204, más allá del margen, y la toma por posterior. Se equivoca: se escribió 5 ms antes de que empezara, con un reloj que iba 9 ms adelantado.',
    );
    expect(dicho[3]).toBe(
      'Lee C. Hay una versión de 262, más allá del margen. Es posterior, y se queda con la de 27.',
    );
    expect(dicho.at(-1)).toBe(
      'Confirma. Ha leído los cinco datos como estaban en la 192, y el de B estaba atrasado.',
    );
  });
});

describe('la ficha del margen', () => {
  const explica = (margen: number): string | undefined =>
    motor.examinar(motor.iniciar({ margen, reloj: -8 }), 'margen')?.explicacion;

  it('dice entre qué dos marcas duda', () => {
    expect(explica(100)).toBe(
      'Lo que tenga una marca entre la suya y 292 puede ser de antes o de después. Se han supuesto 100 ms, y de verdad los relojes se separan 20 como mucho.',
    );
  });

  it('sin margen no hay nada de lo que dudar', () => {
    expect(explica(0)).toBe(
      'No se ha supuesto ninguno, así que todo lo que tenga una marca mayor que la suya se toma por posterior. De verdad los relojes se separan hasta 20 ms.',
    );
  });
});
