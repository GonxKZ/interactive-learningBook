import { describe, expect, it } from 'vitest';
import { estadosDeEscena } from './_pruebas/escena.ts';
import { examinar } from './piezas.ts';
import { iniciar, reducir, type Estado } from './planificador.ts';

const final = (escena: string, historia: 0 | 1): Estado => {
  const estado = estadosDeEscena(escena)[historia].at(-1);
  if (estado === undefined) throw new Error('La escena no tiene final');
  return estado;
};
const dice = (estado: Estado, id: string) => {
  const pieza = examinar(estado, id);
  return pieza === null ? null : `${pieza.nombre}: ${pieza.valor ?? ''}. ${pieza.explicacion}`;
};

describe('un rato de procesador cuenta por qué empieza y por qué acaba', () => {
  const bucle = final('superbucle', 0);
  const prioridades = final('superbucle', 1);

  it('el que empieza cuando le toca y el que empieza tarde', () => {
    expect(dice(bucle, 'tarea-1/rato-0')).toBe(
      'Rato de «motor», del 0 al 1: 1 ms de procesador. Empieza en cuanto le toca. Lo suelta porque ha acabado.',
    );
    expect(dice(bucle, 'tarea-1/rato-21')).toBe(
      'Rato de «motor», del 21 al 22: 1 ms de procesador. Le tocaba en el 5 y empieza 16 ms tarde. Lo suelta porque ha acabado.',
    );
  });

  it('el que tuvo que esperar dice a quién', () => {
    expect(examinar(bucle, 'tarea-1/rato-21')?.relaciones).toEqual([
      { tipo: 'espera', hacia: 'tarea-2/rato-1', explicacion: 'Le hizo esperar 16 ms.' },
    ]);
  });

  it('el que se queda a medias y el que sigue después', () => {
    expect(dice(prioridades, 'tarea-2/rato-6')).toBe(
      'Rato de «pantalla», del 6 al 10: 4 ms de procesador. Sigue por donde iba. Se lo quita «motor», que es más urgente.',
    );
  });

  it('el que cede su turno y el que no lo ha soltado', () => {
    expect(dice(final('turnos', 0), 'tarea-1/rato-0')).toContain(
      'Se le acaba el turno y sigue «comprime», que es igual de urgente.',
    );
    expect(dice(final('turnos', 1), 'tarea-1/rato-0')).toContain('Todavía lo tiene.');
  });

  it('el que se aparta a la mitad', () => {
    const { configuracion } = { configuracion: { politica: 'expropiativa', turnos: true, tic: 1 } } as const;
    let estado = iniciar({
      ...configuracion,
      tareas: [
        { nombre: 'a', prioridad: 1, ritmo: { periodo: 9, trabajo: 3 } },
        { nombre: 'b', prioridad: 1, ritmo: null },
      ],
    });
    for (const tipo of ['seguir', 'seguir', 'suspender'] as const) {
      estado = reducir(estado, tipo === 'seguir' ? { tipo } : { tipo, tarea: 0 }).estado;
    }
    expect(dice(estado, 'tarea-1/rato-0')).toContain('La apartan a la mitad.');
  });
});

describe('los ratos de una tarea', () => {
  it('dicen cuánto ha corrido y lo que más tardó en empezar', () => {
    expect(dice(final('superbucle', 0), 'tarea-1/historia')).toMatch(
      /^Los ratos de «motor»: \d+ ms de procesador\. Cada 5 ms le toca trabajar 1\. Una vez pasaron 16 ms/u,
    );
    expect(dice(final('superbucle', 1), 'tarea-1/historia')).toMatch(/le toca trabajar 1\.$/u);
    expect(dice(final('inanicion', 0), 'tarea-1/historia')).toContain('nunca suelta el procesador');
  });

  it('son sus partes, del primero al último', () => {
    expect(examinar(final('superbucle', 1), 'tarea-2/historia')?.partes.slice(0, 2)).toEqual([
      'tarea-2/rato-1',
      'tarea-2/rato-6',
    ]);
  });

  it('lo que no existe no se puede señalar', () => {
    const estado = final('superbucle', 0);
    for (const id of ['tarea-9/historia', 'tarea-1/rato-3', 'tarea-1/rato-', 'tarea-1/otra']) {
      expect(examinar(estado, id)).toBeNull();
    }
  });
});
