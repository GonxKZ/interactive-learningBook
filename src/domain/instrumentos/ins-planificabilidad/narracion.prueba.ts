import { describe, expect, it } from 'vitest';
import { describir, narrar } from './narracion.ts';
import { iniciar, reducir, type Suceso } from './simulacion.ts';

const A = { tarea: 0, nombre: 'A' } as const;

describe('lo que se cuenta de cada suceso', () => {
  it.each<[Suceso, string, readonly string[] | undefined]>([
    [{ tipo: 'corre', ...A, desde: 2, hasta: 5 }, 'Corre «A» del 2 al 5.', ['reloj', 'tarea-1']],
    [
      { tipo: 'descansa', desde: 12, hasta: 14 },
      'Nadie tiene nada que hacer del 12 al 14, y el procesador descansa.',
      ['reloj', 'procesador'],
    ],
    [
      { tipo: 'acaba', ...A, ahora: 6, respuesta: 6 },
      'Acaba «A» en el 6, a los 6 ms de llegar.',
      ['tarea-1'],
    ],
    [
      { tipo: 'incumple', ...A, ahora: 7, faltaba: 1 },
      'Vence en el 7 el plazo de «A», y le faltaba 1 ms de trabajo. Lo que no ha hecho se tira.',
      ['tarea-1'],
    ],
    [
      { tipo: 'incumple', ...A, ahora: 7, faltaba: 3 },
      'Vence en el 7 el plazo de «A», y le faltaban 3 ms de trabajo. Lo que no ha hecho se tira.',
      ['tarea-1'],
    ],
    [
      { tipo: 'llega', ...A, ahora: 5, plazo: 10 },
      'Llega en el 5 otro trabajo para «A», que tiene que estar en el 10.',
      ['tarea-1', 'tarea-1/plazo'],
    ],
    [
      { tipo: 'se-alarga', ...A, queda: 3 },
      'El trabajo de «A» necesita 1 ms más de lo que decía la cuenta. Le quedan 3.',
      ['tarea-1', 'tarea-1/trabajo'],
    ],
    [
      { tipo: 'ya-habia-acabado', ...A },
      'No hay nada que alargar, porque «A» ya ha acabado su trabajo.',
      undefined,
    ],
    [{ tipo: 'no-existe' }, 'No hay ninguna tarea con ese número.', undefined],
    [
      { tipo: 'se-acabo', ahora: 35, coinciden: 35 },
      'Todas han vuelto a llegar a la vez. Desde aquí se repite todo lo que has visto.',
      undefined,
    ],
    [
      { tipo: 'se-acabo', ahora: 1000, coinciden: 1400 },
      'La historia se para en el 1000, sin repetirse todavía. Todas vuelven a llegar a la vez en el 1400.',
      undefined,
    ],
  ])('%o', (suceso, texto, piezas) => {
    const contado = narrar(suceso);
    expect(contado.texto).toBe(texto);
    expect(contado.piezas).toEqual(piezas);
  });
});

describe('cómo se llama lo que va a pasar', () => {
  const inicio = iniciar({
    regla: 'rm',
    tareas: [{ nombre: 'A', computo: 1, periodo: 3 }],
  });
  const acabada = reducir(inicio, { tipo: 'seguir' }).estado;
  const final = reducir(acabada, { tipo: 'seguir' }).estado;

  it('seguir dice quién corre y hasta cuándo', () => {
    expect(describir({ tipo: 'seguir' }, inicio)).toBe('Corre «A» hasta el 1');
    expect(describir({ tipo: 'seguir' }, acabada)).toBe('El procesador descansa hasta el 3');
    expect(describir({ tipo: 'seguir' }, final)).toBe('No queda nada por ocurrir');
  });

  it('alargar dice a quién', () => {
    expect(describir({ tipo: 'alargar', tarea: 0 }, inicio)).toBe('Se alarga 1 ms el trabajo de «A»');
    expect(describir({ tipo: 'alargar', tarea: 1 }, inicio)).toBe('No hay ninguna tarea con ese número');
  });
});
