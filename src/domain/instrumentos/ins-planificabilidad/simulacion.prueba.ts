import { describe, expect, it } from 'vitest';
import {
  iniciar,
  reducir,
  siguiente,
  type Accion,
  type Configuracion,
  type Estado,
  type Suceso,
} from './simulacion.ts';

const seguir: Accion = { tipo: 'seguir' };
const dos = (regla: Configuracion['regla'], computoDeA = 2): Configuracion => ({
  regla,
  tareas: [
    { nombre: 'A', computo: computoDeA, periodo: 5 },
    { nombre: 'B', computo: 4, periodo: 7 },
  ],
});

function hastaElFinal(configuracion: Configuracion): Estado {
  let estado = iniciar(configuracion);
  while (siguiente(estado) !== null) estado = reducir(estado, seguir).estado;
  return estado;
}

/** Como lo dibuja ejemplos/tiempo-real/planificar: una letra por unidad de tiempo. */
function dibujo({ diario, tareas, ahora }: Estado): string {
  return Array.from({ length: ahora }, (_, momento) => {
    const tramo = diario.find(({ desde, hasta }) => desde <= momento && momento < hasta);
    return tramo === undefined ? '.' : (tareas[tramo.tarea]?.nombre ?? '?');
  }).join('');
}

describe('el reparto', () => {
  it.each<[string, Configuracion, string, readonly number[]]>([
    ['prioridades fijas', dos('rm'), 'AABBBAABBBAAB.BAABBBAABBBAABBBAABB.', [0, 1]],
    ['el plazo más cercano', dos('edf'), 'AABBBBAABBBBAABAABBBAABBBBAABBAABB.', [0, 0]],
    ['prioridades fijas y sobrecarga', dos('rm', 3), 'AAABBAAABBAAABBAAABBAAABBAAABBAAABB', [0, 4]],
    ['el plazo más cercano y sobrecarga', dos('edf', 3), 'AAABBBBAAABBBBAAAABBBAAABBBBAAAAABB', [2, 2]],
  ])('con %s hace lo mismo que el programa en C', (_, configuracion, esperado, incumplidos) => {
    const final = hastaElFinal(configuracion);
    expect(dibujo(final)).toBe(esperado);
    expect(final.tareas.map((tarea) => tarea.incumplidos)).toEqual(incumplidos);
  });

  it('termina cuando todas vuelven a coincidir', () => {
    expect(hastaElFinal(dos('rm')).ahora).toBe(35);
  });

  it('se queda con la peor respuesta de cada tarea', () => {
    expect(hastaElFinal(dos('edf')).tareas.map(({ peorRespuesta }) => peorRespuesta)).toEqual([4, 6]);
  });
});

describe('lo que se apunta', () => {
  const tras = (configuracion: Configuracion, pasos: number): Estado => {
    let estado = iniciar(configuracion);
    for (let i = 0; i < pasos; i += 1) estado = reducir(estado, seguir).estado;
    return estado;
  };

  it('de cada tramo, a qué trabajo se fue y quién esperaba con qué plazo', () => {
    expect(tras(dos('edf'), 3).diario).toEqual([
      { tarea: 0, desde: 0, hasta: 2, llego: 0, esperaban: [{ tarea: 1, plazo: 7 }] },
      { tarea: 1, desde: 2, hasta: 5, llego: 0, esperaban: [] },
      { tarea: 1, desde: 5, hasta: 6, llego: 0, esperaban: [{ tarea: 0, plazo: 10 }] },
    ]);
  });

  it('de cada trabajo, cuándo acabó o cuánto le faltaba al vencer', () => {
    expect(tras(dos('rm'), 3).cerrados).toEqual([
      { tarea: 0, llego: 0, plazo: 5, acabo: 2, faltaba: 0 },
      { tarea: 0, llego: 5, plazo: 10, acabo: 7, faltaba: 0 },
      { tarea: 1, llego: 0, plazo: 7, acabo: null, faltaba: 1 },
    ]);
  });

  it('un trabajo que acaba justo en su plazo ha llegado', () => {
    const justa = tras({ regla: 'rm', tareas: [{ nombre: 'A', computo: 3, periodo: 3 }] }, 1);
    expect(justa.cerrados).toEqual([{ tarea: 0, llego: 0, plazo: 3, acabo: 3, faltaba: 0 }]);
  });

  it('descansar no apunta nada', () => {
    expect(tras({ regla: 'rm', tareas: [{ nombre: 'A', computo: 1, periodo: 3 }] }, 2).diario).toHaveLength(
      1,
    );
  });
});

describe('cada paso cuenta lo que ocurre', () => {
  const contar = (configuracion: Configuracion, pasos: number): readonly Suceso[] => {
    let estado = iniciar(configuracion);
    for (let i = 1; i < pasos; i += 1) estado = reducir(estado, seguir).estado;
    return reducir(estado, seguir).sucesos;
  };

  it('quién corre, quién acaba y cuánto ha tardado', () => {
    expect(contar(dos('rm'), 1)).toEqual([
      { tipo: 'corre', tarea: 0, nombre: 'A', desde: 0, hasta: 2 },
      { tipo: 'acaba', tarea: 0, nombre: 'A', ahora: 2, respuesta: 2 },
    ]);
  });

  it('quién vuelve a tener trabajo', () => {
    expect(contar(dos('rm'), 2)).toEqual([
      { tipo: 'corre', tarea: 1, nombre: 'B', desde: 2, hasta: 5 },
      { tipo: 'llega', tarea: 0, nombre: 'A', ahora: 5, plazo: 10 },
    ]);
  });

  it('quién no llega, y cuánto le faltaba', () => {
    expect(contar(dos('rm'), 3)).toEqual([
      { tipo: 'corre', tarea: 0, nombre: 'A', desde: 5, hasta: 7 },
      { tipo: 'acaba', tarea: 0, nombre: 'A', ahora: 7, respuesta: 2 },
      { tipo: 'incumple', tarea: 1, nombre: 'B', ahora: 7, faltaba: 1 },
      { tipo: 'llega', tarea: 1, nombre: 'B', ahora: 7, plazo: 14 },
    ]);
  });

  it('cuándo no hay nada que hacer', () => {
    expect(contar({ regla: 'rm', tareas: [{ nombre: 'A', computo: 1, periodo: 3 }] }, 2)).toEqual([
      { tipo: 'descansa', desde: 1, hasta: 3 },
    ]);
  });
});

describe('alargar un trabajo', () => {
  const enMarcha = reducir(iniciar(dos('edf')), seguir).estado;

  it('hace que la tarea necesite más de lo que decía', () => {
    const { estado, sucesos } = reducir(enMarcha, { tipo: 'alargar', tarea: 1 });
    expect(estado.tareas[1]?.queda).toBe(5);
    expect(estado.alargada).toBe(true);
    expect(sucesos).toEqual([{ tipo: 'se-alarga', tarea: 1, nombre: 'B', queda: 5 }]);
  });

  it.each([0, 2, -1])('no hace nada con la tarea %i, que ha acabado o no existe', (tarea) => {
    const { estado, sucesos } = reducir(enMarcha, { tipo: 'alargar', tarea });
    expect(estado).toBe(enMarcha);
    expect(sucesos).toHaveLength(1);
  });
});

describe('los extremos', () => {
  it('arregla los números imposibles', () => {
    const { tareas } = iniciar({ regla: 'rm', tareas: [{ nombre: 'A', computo: -1, periodo: Number.NaN }] });
    expect(tareas[0]).toMatchObject({ computo: 1, periodo: 1 });
  });

  it('sin tareas no ocurre nada', () => {
    const vacio = iniciar({ regla: 'rm', tareas: [] });
    expect(siguiente(vacio)).toBeNull();
    expect(reducir(vacio, seguir)).toEqual({
      estado: vacio,
      sucesos: [{ tipo: 'se-acabo', ahora: 0, coinciden: 0 }],
    });
  });

  it('no pasa de 1000 aunque tarden más en coincidir', () => {
    const lentas = [997, 991].map((periodo) => ({ nombre: 'A', computo: 1, periodo }));
    const inicio = iniciar({ regla: 'rm', tareas: lentas });
    expect([inicio.hasta, inicio.coinciden]).toEqual([1000, 988_027]);
  });
});
