import { describe, expect, it } from 'vitest';
import type { Montaje, Solido } from './montaje.ts';
import { sinPiezas } from './sin-piezas.ts';

const solido = (id: string, pieza?: string): Solido => ({
  id,
  forma: 'caja',
  mide: [1, 1, 1],
  en: [0, 0, 0],
  material: 'papel',
  ...(pieza === undefined ? {} : { pieza }),
});
const pose = { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 30 } as const;
const CELDA: Montaje = {
  metros: 1e-9,
  pose,
  solidos: [solido('puerta', 'puerta'), solido('canal', 'canal')],
};
const PLACA: Montaje = {
  metros: 1e-3,
  pose,
  niebla: [1, 2],
  solidos: [solido('mesa'), solido('chip-0', 'chip'), solido('chip-1', 'chip'), solido('reloj', 'reloj')],
  dentro: { pieza: 'chip', en: [1, 0, 0], montaje: CELDA },
};
const ids = ({ solidos }: Montaje): readonly string[] => solidos.map(({ id }) => id);

describe('quitar piezas de un montaje', () => {
  it('se van todos los sólidos de la pieza, y lo que no es de ninguna se queda', () => {
    expect(ids(sinPiezas(PLACA, new Set(['chip'])))).toEqual(['mesa', 'reloj']);
  });

  it('si se entraba en ella, lo de dentro se va también', () => {
    expect(sinPiezas(PLACA, new Set(['chip']))).not.toHaveProperty('dentro');
  });

  it('una de dentro se quita dentro, y lo demás sigue igual', () => {
    const queda = sinPiezas(PLACA, new Set(['puerta']));
    expect(queda).toEqual({
      ...PLACA,
      dentro: { ...PLACA.dentro, montaje: { ...CELDA, solidos: [solido('canal', 'canal')] } },
    });
  });

  it('sin quitar nada, sale igual', () => {
    expect(sinPiezas(PLACA, new Set())).toEqual(PLACA);
  });
});
