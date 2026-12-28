import { describe, expect, it } from 'vitest';
import { mesaDePredictores } from '#dominio/instrumentos/ins-predictores-en-carrera/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-predictores-en-carrera/motor.ts';
import { CORREDORES } from '#dominio/instrumentos/ins-predictores-en-carrera/predictores.ts';
import { apuestaDe, proximo, sitiosDe, vasoQueToca, vasosDe } from './lectura.ts';

const { motor, escenarios } = mesaDePredictores;
const tras = (id: string, pasos: number): Estado => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena ${id}`);
  let estado = motor.iniciar(escena.configuracion);
  for (let i = 0; i < pasos; i += 1) ({ estado } = motor.reducir(estado, { tipo: 'correr' }));
  return estado;
};

describe('lo que va a apostar cada uno', () => {
  it('es lo que se cuenta después de su siguiente salto', () => {
    for (let pasos = 0; pasos < 20; pasos += 1) {
      const antes = tras('bucle-de-cuatro', pasos);
      const salto = proximo(antes);
      const visto = tras('bucle-de-cuatro', pasos + 1).recientes.at(-1);
      for (const id of CORREDORES)
        expect(apuestaDe(antes, id) === salto?.tomado).toBe(visto?.fallan.includes(id) === false);
    }
  });

  it('al acabar la carrera no hay más apuestas', () => {
    const acabada = tras('bucle-de-cuatro', 48);
    expect(proximo(acabada)).toBeUndefined();
    expect(apuestaDe(acabada, 'gshare')).toBeUndefined();
    expect(vasoQueToca(acabada, 'A')).toBe(-1);
  });
});

describe('los contadores de gshare', () => {
  it('hay uno por historia, y los que no se han usado están sin estrenar', () => {
    const vasos = vasosDe(tras('solo-si-son-distintos', 80), 'C');
    // Los dos últimos bits de la historia son lo que han hecho A y B. Con 2 o 3 apuesta que sí: si son distintos.
    const distintos = [false, true, true, false];
    expect(vasos.map((nivel) => (nivel ?? 0) >= 2)).toEqual([
      ...distintos,
      ...distintos,
      ...distintos,
      ...distintos,
    ]);
    expect(vasosDe(tras('bucle-de-cuatro', 0), 'A')).toEqual(Array.from({ length: 16 }, () => null));
  });

  it('el que toca es el de los cuatro últimos resultados, y solo en el salto que viene', () => {
    const estado = tras('bucle-de-cuatro', 3);
    // Han salido S, S y S, y antes no había nada.
    expect(vasoQueToca(estado, 'A')).toBe(0b0111);
    expect(vasoQueToca(estado, 'B')).toBe(-1);
  });
});

it('los sitios van en orden, y cada uno una vez', () => {
  expect(sitiosDe(tras('solo-si-son-distintos', 0))).toEqual(['A', 'B', 'C']);
  expect(sitiosDe(tras('tu-tira', 0))).toEqual(['A']);
});
