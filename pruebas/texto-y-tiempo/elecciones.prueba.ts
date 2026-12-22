/** Lo que GCC y Clang dijeron de cada programa de la escena libre, frente a lo que dice el motor. */
import { describe, expect, it } from 'vitest';
import { analizar } from '#dominio/instrumentos/ins-texto-y-tiempo/analisis.ts';
import { DIAGNOSTICOS } from '#dominio/instrumentos/ins-texto-y-tiempo/diagnosticos.ts';
import { ELECCIONES, programaElegido } from '#dominio/instrumentos/ins-texto-y-tiempo/programas.ts';
import { fuenteDe, huellaDe } from './comparar.ts';
import guardado from './evidencias/elecciones.json' with { type: 'json' };

describe('los programas que se pueden elegir', () => {
  it('son los que se compilaron, uno por uno', () => {
    expect(ELECCIONES).toHaveLength(128);
    expect(ELECCIONES.map((eleccion) => huellaDe(fuenteDe(programaElegido(eleccion))))).toEqual(
      guardado.programas.map(({ huella }) => huella),
    );
  });

  it('compilan o no, y fallan en la misma línea y con el mismo mensaje, según los dos compiladores', () => {
    const segunElMotor = ELECCIONES.map((eleccion) => {
      const [primero] = analizar(programaElegido(eleccion)).errores;
      if (primero === undefined) return { gcc: null, clang: null };
      const { gcc, clang } = DIAGNOSTICOS[primero.regla] ?? {};
      return { gcc: [primero.linea, gcc], clang: [primero.linea, clang] };
    });
    expect(segunElMotor).toEqual(guardado.programas.map(({ gcc, clang }) => ({ gcc, clang })));
  });
});
