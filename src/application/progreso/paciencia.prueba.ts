import { describe, expect, it } from 'vitest';
import { cansarse } from './paciencia.ts';

/** Un reloj que avanza a mano, y una página que puede quedarse ocupada un rato sin atender a nadie. */
function reloj() {
  let ahora = 0;
  const pendientes: { readonly cuando: number; readonly seguir: () => void }[] = [];
  return {
    esperar: (ms: number) =>
      new Promise<void>((seguir) => {
        pendientes.push({ cuando: ahora + ms, seguir });
      }),
    /** Pasa el tiempo de golpe: lo que venció mientras tanto se atiende al final, y una vez. */
    pasar: async (ms: number) => {
      ahora += ms;
      for (const uno of pendientes.splice(0)) {
        if (uno.cuando <= ahora) uno.seguir();
        else pendientes.push(uno);
      }
      for (let i = 0; i < 5; i += 1) await Promise.resolve();
    },
  };
}
async function seCansa(pasos: readonly number[]): Promise<boolean> {
  const { esperar, pasar } = reloj();
  let cansado = false;
  cansarse(6000, esperar).catch(() => {
    cansado = true;
  });
  for (const ms of pasos) await pasar(ms);
  return cansado;
}

describe('esperar al almacén', () => {
  it('se cansa cuando la página ha estado libre todo ese tiempo', async () => {
    expect(await seCansa(Array.from({ length: 23 }, () => 250))).toBe(false);
    expect(await seCansa(Array.from({ length: 24 }, () => 250))).toBe(true);
  });

  it('no cuenta el rato en que la página estaba ocupada y no podía atender la respuesta', async () => {
    expect(await seCansa([20_000])).toBe(false);
    expect(await seCansa([20_000, ...Array.from({ length: 22 }, () => 250)])).toBe(false);
    expect(await seCansa([20_000, ...Array.from({ length: 23 }, () => 250)])).toBe(true);
  });
});
