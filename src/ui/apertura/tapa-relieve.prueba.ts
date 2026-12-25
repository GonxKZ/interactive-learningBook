import { describe, expect, it } from 'vitest';
import { acercarse, CORRE, corrida, DE_FRENTE } from './tapa-relieve.ts';

describe('el relieve de la tapa', () => {
  it('mirando de frente no se corre nada, y la de atrás no se mueve nunca', () => {
    expect(corrida(DE_FRENTE, 1)).toEqual([0, 0]);
    expect(corrida({ x: 1, y: -1 }, 0)).toEqual([0, 0]);
  });

  it('al mirar desde la derecha, lo de delante se va a la izquierda, y más cuanto más cerca', () => {
    const [x, y] = corrida({ x: 1, y: 1 }, 1);
    expect([x, y]).toEqual([-CORRE.x, -CORRE.y]);
    expect(corrida({ x: 1, y: 1 }, 0.5)[0]).toBe(-CORRE.x / 2);
  });

  it('va hacia donde se mira sin pasarse, y acaba parándose', () => {
    let donde = DE_FRENTE;
    let antes = 0;
    for (let i = 0; i < 200; i += 1) {
      donde = acercarse(donde, { x: 0.8, y: -0.4 }, 1 / 60);
      expect(donde.x).toBeGreaterThanOrEqual(antes);
      expect(donde.x).toBeLessThanOrEqual(0.8);
      antes = donde.x;
    }
    expect(donde).toEqual({ x: 0.8, y: -0.4 });
  });
});
