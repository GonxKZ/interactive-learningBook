import { describe, expect, it } from 'vitest';
import { mesaDePasoAPaso } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import { casillasDe, renglonesDe } from './geometria.ts';

const { motor, escenarios } = mesaDePasoAPaso;
function tras(id: string, pasos: number): Estado {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena «${id}»`);
  let estado = motor.iniciar(escena.configuracion);
  for (let hechos = 0; hechos < pasos; hechos += 1)
    estado = motor.reducir(estado, { tipo: 'ejecutar' }).estado;
  return estado;
}

describe('el programa', () => {
  it('escribe los renglones que se ven', () => {
    expect(
      renglonesDe(tras('un-bucle', 0)).map((renglon) =>
        renglon.tipo === 'etiqueta' ? `${renglon.nombre}:` : renglon.id,
      ),
    ).toEqual(['suma:', 'linea-2', 'linea-3', 'linea-4', 'linea-5', 'otra:', 'linea-7']);
  });
  it('la flecha va delante de la que toca y, si la función ha vuelto, detrás de la última', () => {
    const flechas = (estado: Estado): readonly string[] =>
      renglonesDe(estado).flatMap((renglon) =>
        renglon.tipo === 'linea' && renglon.flecha !== null ? [`${renglon.id} ${renglon.flecha}`] : [],
      );
    expect([0, 1, 5].map((pasos) => flechas(tras('un-bucle', pasos)))).toEqual([
      ['linea-2 delante'],
      ['linea-3 delante'],
      ['linea-8 delante'],
    ]);
    expect(flechas(tras('un-bucle', 100))).toEqual(['linea-11 detras']);
    const parado = motor.reducir(motor.iniciar({ programa: 'ud2\nret', registros: [], v: [] }), {
      tipo: 'ejecutar',
    }).estado;
    expect(flechas(parado)).toEqual(['linea-1 detras']);
  });
});

describe('el array', () => {
  it('dice qué registro señala cada elemento', () => {
    const { casillas, pasado } = casillasDe(tras('un-bucle', 0));
    expect(casillas.map(({ valor }) => valor)).toEqual(['10', '20', '30', '40']);
    expect(casillas.map(({ senalada }) => senalada)).toEqual([['rdi'], [], [], []]);
    expect(pasado).toEqual([]);
  });
  it('al terminar, el puntero ha alcanzado al que guarda el final', () => {
    const { casillas, pasado } = casillasDe(tras('un-bucle', 100));
    expect(casillas.every(({ senalada }) => senalada.length === 0)).toBe(true);
    expect(pasado).toEqual(['rdx', 'rdi']);
  });
  it('sin array no hay casillas', () => {
    expect(casillasDe(tras('mover-y-sumar', 0))).toEqual({ casillas: [], pasado: [] });
  });
});
