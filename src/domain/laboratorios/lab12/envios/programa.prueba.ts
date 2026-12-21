import { describe, expect, it } from 'vitest';
import { partir, programa, repartir } from './programa.ts';
import type { Plan } from './programa.ts';

const plan = (cambios: Partial<Plan> = {}): Plan => ({
  memoria: 'fijada',
  bytes: 4096,
  trozos: 2,
  streams: [1, 2],
  calculo: 'ligero',
  espera: 'al-final',
  usar: false,
  ...cambios,
});

describe('partir el trabajo en trozos', () => {
  it('da trozos iguales cuando caben justos', () => {
    expect(partir(4096, 4)).toEqual([1024, 1024, 1024, 1024]);
  });

  it('redondea a múltiplos de 256 bytes y deja el resto en el último', () => {
    expect(partir(4096, 3)).toEqual([1280, 1280, 1536]);
    expect(partir(1000, 1)).toEqual([1000]);
  });
});

describe('repartir los trozos entre los streams', () => {
  it('va dando un trozo a cada stream por turnos', () => {
    expect(repartir(5, 2)).toEqual([1, 2, 1, 2, 1]);
    expect(repartir(3, 1)).toEqual([1, 1, 1]);
  });
});

describe('el programa que ejecuta el procesador', () => {
  it('encola ida, cálculo y vuelta de cada trozo y espera a todo al final', () => {
    expect(programa(plan())).toEqual([
      { tipo: 'encolar', trozo: 1, fase: 'ida' },
      { tipo: 'encolar', trozo: 1, fase: 'calculo' },
      { tipo: 'encolar', trozo: 1, fase: 'vuelta' },
      { tipo: 'encolar', trozo: 2, fase: 'ida' },
      { tipo: 'encolar', trozo: 2, fase: 'calculo' },
      { tipo: 'encolar', trozo: 2, fase: 'vuelta' },
      { tipo: 'esperar-todo' },
    ]);
  });

  it('al final usa cada resultado si se lo piden', () => {
    expect(programa(plan({ usar: true })).slice(-3)).toEqual([
      { tipo: 'esperar-todo' },
      { tipo: 'usar', trozo: 1 },
      { tipo: 'usar', trozo: 2 },
    ]);
  });

  it('esperando cada trozo, espera a su stream justo después de encolarlo', () => {
    expect(programa(plan({ espera: 'cada-trozo', usar: true, streams: [2, 1] })).slice(0, 5)).toEqual([
      { tipo: 'encolar', trozo: 1, fase: 'ida' },
      { tipo: 'encolar', trozo: 1, fase: 'calculo' },
      { tipo: 'encolar', trozo: 1, fase: 'vuelta' },
      { tipo: 'esperar-stream', stream: 2 },
      { tipo: 'usar', trozo: 1 },
    ]);
  });

  it('con eventos anota uno detrás de cada trozo y después espera a cada uno antes de usarlo', () => {
    expect(programa(plan({ espera: 'por-evento', usar: true }))).toEqual([
      { tipo: 'encolar', trozo: 1, fase: 'ida' },
      { tipo: 'encolar', trozo: 1, fase: 'calculo' },
      { tipo: 'encolar', trozo: 1, fase: 'vuelta' },
      { tipo: 'anotar-evento', trozo: 1 },
      { tipo: 'encolar', trozo: 2, fase: 'ida' },
      { tipo: 'encolar', trozo: 2, fase: 'calculo' },
      { tipo: 'encolar', trozo: 2, fase: 'vuelta' },
      { tipo: 'anotar-evento', trozo: 2 },
      { tipo: 'esperar-evento', trozo: 1 },
      { tipo: 'usar', trozo: 1 },
      { tipo: 'esperar-evento', trozo: 2 },
      { tipo: 'usar', trozo: 2 },
    ]);
  });

  it('sin esperar usa los resultados en cuanto los ha encolado todos, y espera a la GPU al acabar', () => {
    expect(programa(plan({ espera: 'ninguna', usar: true })).slice(-3)).toEqual([
      { tipo: 'usar', trozo: 1 },
      { tipo: 'usar', trozo: 2 },
      { tipo: 'esperar-todo' },
    ]);
  });
});
