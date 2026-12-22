import { describe, expect, it } from 'vitest';
import { ajustar, escribir, partir, programa, repartir } from './programa.ts';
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
      { tipo: 'esperar-todo', numero: 0 },
    ]);
  });

  it('al final usa cada resultado si se lo piden', () => {
    expect(programa(plan({ usar: true })).slice(-3)).toEqual([
      { tipo: 'esperar-todo', numero: 0 },
      { tipo: 'usar', trozo: 1 },
      { tipo: 'usar', trozo: 2 },
    ]);
  });

  it('esperando cada trozo, espera a su stream justo después de encolarlo', () => {
    expect(programa(plan({ espera: 'cada-trozo', usar: true, streams: [2, 1] })).slice(0, 5)).toEqual([
      { tipo: 'encolar', trozo: 1, fase: 'ida' },
      { tipo: 'encolar', trozo: 1, fase: 'calculo' },
      { tipo: 'encolar', trozo: 1, fase: 'vuelta' },
      { tipo: 'esperar-stream', trozo: 1, stream: 2 },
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
      { tipo: 'esperar-todo', numero: 0 },
    ]);
  });
});

describe('ajustar un plan', () => {
  it('no toca uno que ya se puede ejecutar', () => {
    const bueno = plan({ streams: [3, 1] });
    expect(ajustar(bueno)).toEqual(bueno);
  });

  it('lleva a los límites lo que se sale de ellos', () => {
    expect(ajustar(plan({ trozos: 0, streams: [] }))).toMatchObject({ trozos: 1, streams: [1] });
    expect(ajustar(plan({ trozos: 1000, bytes: 2 ** 40, streams: [99] }))).toMatchObject({
      trozos: 64,
      bytes: 2 ** 28,
    });
    expect(ajustar(plan({ trozos: 3, streams: [9, 0, 2] })).streams).toEqual([8, 1, 2]);
  });

  it('da a cada trozo 256 bytes por lo menos y deja los bytes en múltiplos de 4', () => {
    expect(ajustar(plan({ trozos: 2, bytes: 10 })).bytes).toBe(512);
    expect(ajustar(plan({ trozos: 1, streams: [1], bytes: 1001 })).bytes).toBe(1000);
    expect(ajustar(plan({ trozos: Number.NaN, streams: [1] })).trozos).toBe(1);
  });
});

describe('escribir una instrucción', () => {
  it('la escribe como en el programa de CUDA, con el stream de su trozo', () => {
    const suyo = plan({ streams: [1, 3] });
    expect(escribir({ tipo: 'encolar', trozo: 2, fase: 'ida' }, suyo)).toBe(
      'cudaMemcpyAsync(gpu.trozo[2], datos.trozo[2], bytes, cudaMemcpyHostToDevice, s3)',
    );
    expect(escribir({ tipo: 'encolar', trozo: 1, fase: 'vuelta' }, suyo)).toBe(
      'cudaMemcpyAsync(datos.trozo[1], gpu.trozo[1], bytes, cudaMemcpyDeviceToHost, s1)',
    );
    expect(escribir({ tipo: 'encolar', trozo: 2, fase: 'calculo' }, suyo)).toBe(
      'trabajar<<<bloques, 256, 0, s3>>>(gpu.trozo[2])',
    );
    expect(escribir({ tipo: 'anotar-evento', trozo: 2 }, suyo)).toBe('cudaEventRecord(listo[2], s3)');
    expect(escribir({ tipo: 'esperar-evento', trozo: 2 }, suyo)).toBe('cudaEventSynchronize(listo[2])');
    expect(escribir({ tipo: 'esperar-stream', trozo: 2, stream: 3 }, suyo)).toBe('cudaStreamSynchronize(s3)');
    expect(escribir({ tipo: 'esperar-todo', numero: 0 }, suyo)).toBe('cudaDeviceSynchronize()');
    expect(escribir({ tipo: 'usar', trozo: 1 }, suyo)).toBe('total += sumar(datos.trozo[1])');
  });
});
