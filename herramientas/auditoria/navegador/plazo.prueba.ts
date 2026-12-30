/** Una página que no contesta se cierra y se examina otra vez en una limpia; lo que sí contesta se cree a la primera. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { conPlazo } from './plazo.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const PLAZO = 1000;
/** Una página que apunta cuándo se abre y cuándo se cierra. */
function paginas() {
  const visto: string[] = [];
  let van = 0;
  return {
    visto,
    abrir: (): Promise<{ close: () => Promise<void> }> => {
      const cual = String((van += 1));
      visto.push(`abre ${cual}`);
      return Promise.resolve({
        close: () => {
          visto.push(`cierra ${cual}`);
          return Promise.resolve();
        },
      });
    },
  };
}
const nunca = new Promise<never>(() => undefined);

it('lo que contesta a tiempo se hace una sola vez, y se cierra al acabar', async () => {
  const { abrir, visto } = paginas();
  await expect(conPlazo(PLAZO, abrir, () => Promise.resolve('dos defectos'))).resolves.toBe('dos defectos');
  expect(visto).toEqual(['abre 1', 'cierra 1']);
});

it('si no contesta, la cierra y empieza de nuevo en otra', async () => {
  const { abrir, visto } = paginas();
  const hacer = vi.fn<() => Promise<string>>().mockReturnValueOnce(nunca).mockResolvedValueOnce('bien');
  const hecho = conPlazo(PLAZO, abrir, hacer);
  await vi.advanceTimersByTimeAsync(PLAZO);
  await expect(hecho).resolves.toBe('bien');
  expect(visto).toEqual(['abre 1', 'cierra 1', 'abre 2', 'cierra 2']);
});

it('si no contesta ninguna de las dos veces, lo dice y no sigue probando', async () => {
  const { abrir, visto } = paginas();
  const hecho = expect(conPlazo(PLAZO, abrir, () => nunca)).rejects.toThrow(
    'no ha contestado en 1 s, dos veces',
  );
  await vi.advanceTimersByTimeAsync(2 * PLAZO);
  await hecho;
  expect(visto).toEqual(['abre 1', 'cierra 1', 'abre 2', 'cierra 2']);
});

it('un error de verdad se cuenta a la primera, sin repetir', async () => {
  const { abrir, visto } = paginas();
  await expect(conPlazo(PLAZO, abrir, () => Promise.reject(new Error('sale con un error')))).rejects.toThrow(
    'sale con un error',
  );
  expect(visto).toEqual(['abre 1', 'cierra 1']);
});

it('lo que se dejó a medias puede fallar después, al cerrarse su página, sin que nadie se entere', async () => {
  const { abrir } = paginas();
  let falla: (error: Error) => void = () => undefined;
  const aMedias = new Promise<string>((_, no) => (falla = no));
  const hacer = vi.fn<() => Promise<string>>().mockReturnValueOnce(aMedias).mockResolvedValueOnce('bien');
  const hecho = conPlazo(PLAZO, abrir, hacer);
  await vi.advanceTimersByTimeAsync(PLAZO);
  falla(new Error('Target closed'));
  await expect(hecho).resolves.toBe('bien');
});
