import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { casoDe, loQueDiceElMotor } from './casos.ts';

const leido: unknown = JSON.parse(readFileSync(new URL('./evidencias/x86.json', import.meta.url), 'utf8'));

function respuestasGuardadas(): readonly unknown[] {
  if (typeof leido !== 'object' || leido === null || !('respuestas' in leido)) return [];
  return Array.isArray(leido.respuestas) ? leido.respuestas : [];
}

const respuestas = respuestasGuardadas();

describe('lo que contestó un x86 de verdad', () => {
  it('es lo que dice el motor, caso por caso', () => {
    expect(respuestas).toHaveLength(3000);
    const distintos = respuestas.flatMap((respuesta, i) => {
      const motor = loQueDiceElMotor(casoDe(i + 1));
      return motor === respuesta ? [] : [{ semilla: i + 1, motor, respuesta }];
    });
    expect(distintos).toEqual([]);
  });

  it('hay de todo: accesos que llegan, los que se niegan y los que se pierden', () => {
    const clases = new Set(
      respuestas.map((respuesta) => (/^\d/u.test(String(respuesta)) ? 'llega' : respuesta)),
    );
    expect(clases).toEqual(new Set(['llega', 'nadie', '#13 0', '#14 0', '#14 2', '#14 3']));
  });
});
