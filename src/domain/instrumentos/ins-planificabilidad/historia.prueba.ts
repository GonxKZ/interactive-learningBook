import { describe, expect, it } from 'vitest';
import { finalDe, quitesDe, ratosDe, trabajosDe } from './historia.ts';
import { iniciar, reducir, type Configuracion, type Estado } from './simulacion.ts';

const dos = (regla: Configuracion['regla'], computoDeA = 2): Configuracion => ({
  regla,
  tareas: [
    { nombre: 'A', computo: computoDeA, periodo: 5 },
    { nombre: 'B', computo: 4, periodo: 7 },
  ],
});

function tras(configuracion: Configuracion, pasos: number): Estado {
  let estado = iniciar(configuracion);
  for (let i = 0; i < pasos; i += 1) estado = reducir(estado, { tipo: 'seguir' }).estado;
  return estado;
}

const extremos = (estado: Estado) => ratosDe(estado).map(({ tarea, desde, hasta }) => [tarea, desde, hasta]);

describe('los ratos', () => {
  it('no se parten porque llegue otra que no se lo quita', () => {
    expect(extremos(tras(dos('edf'), 3))).toEqual([
      [0, 0, 2],
      [1, 2, 6],
    ]);
    expect(ratosDe(tras(dos('edf'), 3))[1]?.tramos).toHaveLength(2);
  });

  it('se parten si otra se lo quita', () => {
    expect(extremos(tras(dos('rm', 1), 4))).toEqual([
      [0, 0, 1],
      [1, 1, 5],
      [0, 5, 6],
    ]);
  });

  it('se parten entre un trabajo y el siguiente de la misma tarea', () => {
    const llena: Configuracion = { regla: 'rm', tareas: [{ nombre: 'A', computo: 3, periodo: 3 }] };
    expect(
      ratosDe(tras({ ...llena, tareas: [...llena.tareas, { nombre: 'B', computo: 1, periodo: 9 }] }, 2)),
    ).toHaveLength(2);
  });
});

describe('los trabajos de una tarea', () => {
  it('el que tiene entre manos es el último', () => {
    expect(trabajosDe(tras(dos('rm'), 2), 0)).toEqual([
      { tarea: 0, numero: 1, llego: 0, plazo: 5, como: 'acabado', hasta: 2, falta: 0 },
      { tarea: 0, numero: 2, llego: 5, plazo: 10, como: 'pendiente', hasta: 5, falta: 2 },
    ]);
  });

  it('si ya ha acabado, no sale dos veces', () => {
    expect(trabajosDe(tras(dos('rm'), 1), 0)).toHaveLength(1);
  });

  it('el que no llega se queda con lo que le faltaba', () => {
    expect(trabajosDe(tras(dos('rm'), 3), 1)[0]).toEqual({
      tarea: 1,
      numero: 1,
      llego: 0,
      plazo: 7,
      como: 'vencido',
      hasta: 7,
      falta: 1,
    });
  });

  it('de una tarea que no existe no hay ninguno', () => {
    expect(trabajosDe(tras(dos('rm'), 3), 7)).toEqual([]);
  });
});

describe('a quién ha esperado cada trabajo', () => {
  const quites = (estado: Estado, tarea: number, cual: number) => {
    const trabajo = trabajosDe(estado, tarea)[cual];
    if (trabajo === undefined) throw new Error('ese trabajo no ha llegado');
    return quitesDe(estado, trabajo).map(({ rato, ms }) => [rato.tarea, rato.desde, ms]);
  };

  it('con prioridades fijas, B espera a los dos trabajos de A', () => {
    expect(quites(tras(dos('rm'), 3), 1, 0)).toEqual([
      [0, 0, 2],
      [0, 5, 2],
    ]);
    expect(quites(tras(dos('rm'), 3), 0, 1)).toEqual([]);
  });

  it('con el plazo más cercano, A espera solo desde que llega', () => {
    // El rato de B va del 2 al 6, y el trabajo de A llega en el 5.
    expect(quites(tras(dos('edf'), 3), 0, 1)).toEqual([[1, 2, 1]]);
  });
});

describe('por qué acaba un rato', () => {
  const finales = (estado: Estado) => ratosDe(estado).map((rato) => finalDe(estado, rato));

  it('porque se acaba el trabajo, porque se lo quitan o porque vence', () => {
    expect(finales(tras(dos('rm'), 3))).toEqual(['acaba', { seLoQuita: 0 }, 'acaba']);
    const sola: Configuracion = { regla: 'rm', tareas: [{ nombre: 'A', computo: 5, periodo: 3 }] };
    expect(finales(tras(sola, 1))).toEqual(['vence']);
  });

  it('se sabe quién se lo quita en cuanto llega, antes de que corra', () => {
    expect(finales(tras(dos('rm'), 2))).toEqual(['acaba', { seLoQuita: 0 }]);
  });

  it('todavía no ha acabado si le sigue tocando', () => {
    expect(finales(tras(dos('edf'), 2))).toEqual(['acaba', null]);
  });
});
