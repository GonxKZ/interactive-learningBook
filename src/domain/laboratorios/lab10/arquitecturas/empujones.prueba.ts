import { describe, expect, it } from 'vitest';
import { avanzar, crearEstadoInicial } from '../../../particulas/modelo.ts';
import { disponer } from './disposicion.ts';
import type { Mundo } from './disposicion.ts';
import { empujar, ordenDePartida } from './empujones.ts';
import { cargar, particulasDe } from './programas.ts';

const mundo: Mundo = { cuantas: 20, semilla: 3, clases: 1, bytesFrios: 0, barajados: false };

describe('lo que se empujan las partículas', () => {
  const disposicion = disponer('variante', mundo);
  const memoria = cargar(disposicion, mundo);
  const tras = empujar(disposicion, memoria, ordenDePartida(20));

  it('deja el orden en que el modelo guarda las partículas después de repartirlas', () => {
    expect(tras.orden).toEqual(avanzar(crearEstadoInicial(20, 3)).particulas.map(({ id }) => id));
    expect(tras.orden).not.toEqual(ordenDePartida(20));
  });

  it('solo escribe el empujón de cada una, y alguno hay', () => {
    const antes = particulasDe(disposicion, memoria);
    const despues = particulasDe(disposicion, tras.memoria);
    expect(antes.every(({ fx, fy }) => fx === 0 && fy === 0)).toBe(true);
    expect(despues.some(({ fx, fy }) => fx !== 0 && fy !== 0)).toBe(true);
    expect(despues.map((una) => ({ ...una, fx: 0, fy: 0 }))).toEqual(antes);
    const iguales = tras.memoria.filter((palabra, lugar) => palabra === memoria[lugar]);
    expect(iguales.length).toBeGreaterThanOrEqual(memoria.length - 2 * 20);
  });

  it('sumados sobre todas, los empujones se anulan', () => {
    const suma = (campo: 'fx' | 'fy') =>
      particulasDe(disposicion, tras.memoria).reduce((total, una) => total + una[campo], 0);
    expect(suma('fx')).toBeCloseTo(0, 3);
    expect(suma('fy')).toBeCloseTo(0, 3);
  });
});
