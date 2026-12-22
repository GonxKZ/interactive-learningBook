import { describe, expect, it } from 'vitest';
import {
  elegida,
  iniciar,
  reducir,
  siguiente,
  type Accion,
  type Configuracion,
  type Estado,
  type TareaPedida,
} from './planificador.ts';

const motor: TareaPedida = { nombre: 'motor', prioridad: 2, ritmo: { periodo: 5, trabajo: 1 } };
const pantalla: TareaPedida = { nombre: 'pantalla', prioridad: 1, ritmo: { periodo: 40, trabajo: 20 } };
const sinParar = (nombre: string, prioridad: number): TareaPedida => ({ nombre, prioridad, ritmo: null });

const con = (cambios: Partial<Configuracion>): Configuracion => ({
  politica: 'expropiativa',
  turnos: true,
  tic: 1,
  tareas: [motor, pantalla],
  ...cambios,
});

/** Lo que pasa si nadie toca nada, hasta que el reloj llega a `hasta`. */
function dejar(estado: Estado, hasta: number): Estado {
  let ahora = estado;
  for (let pasos = 0; ahora.ahora < hasta && pasos < 10_000; pasos += 1) {
    const accion = siguiente(ahora);
    if (accion === null) return ahora;
    ahora = reducir(ahora, accion).estado;
  }
  return ahora;
}

/** «motor 0-1, pantalla 1-21»: quién ha corrido y cuándo. */
const historia = (estado: Estado): string =>
  estado.diario
    .map(({ tarea, desde, hasta }) => `${estado.tareas[tarea]?.nombre ?? '?'} ${desde}-${hasta}`)
    .join(', ');

const aplicar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((anterior, accion) => reducir(anterior, accion).estado, estado);

const seguir: Accion = { tipo: 'seguir' };

describe('un superbucle', () => {
  it('no mira a nadie hasta que vuelve la función que está corriendo', () => {
    const final = dejar(iniciar(con({ politica: 'superbucle' })), 25);
    expect(historia(final)).toBe(
      'motor 0-1, pantalla 1-21, motor 21-22, motor 22-23, motor 23-24, motor 24-25',
    );
    expect(final.tareas[0]?.peorEspera).toBe(16);
  });

  it('atiende en el orden en que están escritas, sin mirar la prioridad', () => {
    const tareas = [pantalla, { ...motor, prioridad: 9 }, { ...motor, nombre: 'radio', prioridad: 5 }];
    expect(historia(dejar(iniciar(con({ politica: 'superbucle', tareas })), 22))).toBe(
      'pantalla 0-20, motor 20-21, radio 21-22',
    );
  });

  it('se queda para siempre en una función que no vuelve', () => {
    const estado = aplicar(
      iniciar(con({ politica: 'superbucle', tareas: [sinParar('calcula', 1), sinParar('otra', 1)] })),
      seguir,
    );
    expect(estado.actual).toBe(0);
    expect(siguiente(estado)).toBeNull();
  });
});

describe('con prioridades y quitando el procesador', () => {
  it('la más urgente entra en cuanto despierta, y la otra sigue por donde iba', () => {
    const final = dejar(iniciar(con({})), 25);
    expect(historia(final)).toBe(
      'motor 0-1, pantalla 1-5, motor 5-6, pantalla 6-10, motor 10-11, pantalla 11-15, motor 15-16, pantalla 16-20, motor 20-21, pantalla 21-25',
    );
    expect(final.tareas[0]?.peorEspera).toBe(0);
    expect(final.tareas[1]?.hechas).toBe(1);
  });

  it('distingue quitar el procesador de pasar el turno', () => {
    const tareas = [{ ...motor, ritmo: { periodo: 3, trabajo: 1 } }, sinParar('a', 1), sinParar('b', 1)];
    let estado = iniciar(con({ tareas }));
    const entradas: string[] = [];
    while (estado.ahora < 5) {
      const paso = reducir(estado, seguir);
      for (const suceso of paso.sucesos) {
        if (suceso.tipo === 'entra')
          entradas.push(`${suceso.quien.nombre} ${suceso.turno ? 'turno' : 'entra'}`);
      }
      estado = paso.estado;
    }
    expect(entradas).toEqual(['motor entra', 'a entra', 'b turno', 'motor entra', 'a entra']);
  });

  it('cuenta los cambios de una tarea a otra', () => {
    expect(dejar(iniciar(con({})), 25).cambios).toBe(10);
  });

  it('una tarea que siempre está lista deja sin correr a las menos urgentes', () => {
    const tareas = [sinParar('calcula', 3), motor, pantalla];
    const final = dejar(iniciar(con({ tareas })), 30);
    expect(final.tareas.map(({ corrido }) => corrido)).toEqual([30, 0, 0]);
    expect(final.tareas[1]?.vencidas).toEqual([0, 5, 10, 15, 20, 25, 30]);
  });

  it('si no hay nadie listo, el procesador descansa hasta que alguien despierta', () => {
    const final = dejar(iniciar(con({ tareas: [motor] })), 6);
    expect(historia(final)).toBe('motor 0-1, motor 5-6');
    expect(final.ocioso).toBe(4);
  });
});

describe('sin quitar el procesador', () => {
  it('nadie entra hasta que la que corre acaba, y entonces entra la más urgente', () => {
    const tareas = [
      pantalla,
      { nombre: 'radio', prioridad: 1, ritmo: { periodo: 30, trabajo: 1 } },
      { ...motor, prioridad: 9 },
    ];
    expect(historia(dejar(iniciar(con({ politica: 'cooperativa', tareas })), 25))).toBe(
      'motor 0-1, pantalla 1-21, motor 21-22, motor 22-23, motor 23-24, motor 24-25',
    );
  });
});

describe('los turnos entre iguales', () => {
  const tareas = [sinParar('a', 1), sinParar('b', 1), sinParar('c', 1)];

  it('cambian de tarea en cada tic', () => {
    expect(historia(dejar(iniciar(con({ tareas })), 4))).toBe('a 0-1, b 1-2, c 2-3, a 3-4');
  });

  it('duran lo que dura el tic', () => {
    expect(historia(dejar(iniciar(con({ tareas, tic: 5 })), 20))).toBe('a 0-5, b 5-10, c 10-15, a 15-20');
  });

  it('apagados, la primera se queda con el procesador aunque llegue el tic', () => {
    const final = dejar(iniciar(con({ tareas, turnos: false })), 4);
    expect(historia(final)).toBe('a 0-4');
    expect(final.cambios).toBe(1);
  });

  it('no existen en un reparto cooperativo', () => {
    expect(historia(dejar(iniciar(con({ tareas, politica: 'cooperativa' })), 4))).toBe('a 0-4');
  });

  it('siguen su orden aunque una más urgente se cuele en medio', () => {
    const con_urgente = [{ ...motor, prioridad: 5, ritmo: { periodo: 3, trabajo: 1 } }, ...tareas];
    expect(historia(dejar(iniciar(con({ tareas: con_urgente })), 9))).toBe(
      'motor 0-1, a 1-2, b 2-3, motor 3-4, c 4-5, a 5-6, motor 6-7, b 7-8, c 8-9',
    );
  });
});

describe('el tic', () => {
  it('es cuando se mira el reloj: quien duerme no despierta antes', () => {
    const final = dejar(iniciar(con({ tareas: [motor], tic: 10 })), 11);
    expect(historia(final)).toBe('motor 0-1, motor 10-11');
    expect(final.tareas[0]?.peorEspera).toBe(5);
  });

  it('no hace falta en un superbucle, que mira el reloj en cada vuelta', () => {
    const final = dejar(iniciar(con({ politica: 'superbucle', tareas: [motor], tic: 10 })), 6);
    expect(historia(final)).toBe('motor 0-1, motor 5-6');
  });

  it('no se cuenta aparte si en ese momento despierta otra más urgente', () => {
    const lenta = { ...motor, ritmo: { periodo: 1, trabajo: 1 } };
    const estado = aplicar(
      iniciar(
        con({
          tareas: [{ ...lenta, ritmo: { periodo: 2, trabajo: 1 } }, sinParar('a', 1), sinParar('b', 0)],
        }),
      ),
      seguir,
      seguir,
      seguir,
    );
    expect(reducir(estado, seguir).sucesos.map(({ tipo }) => tipo)).toEqual(['corre', 'despierta']);
  });

  it('si pasa y nadie puede entrar, se cuenta igual', () => {
    const estado = aplicar(iniciar(con({ tareas: [sinParar('calcula', 3), sinParar('otra', 1)] })), seguir);
    expect(reducir(estado, seguir).sucesos).toContainEqual({
      tipo: 'tic',
      ahora: 1,
      sigue: { tarea: 0, nombre: 'calcula' },
      espera: [{ tarea: 1, nombre: 'otra' }],
      motivo: 'menos-urgentes',
    });
  });
});

describe('lo que puede hacer el lector', () => {
  /** La pantalla acaba de coger el procesador, en el milisegundo 1. */
  const enMarcha = aplicar(iniciar(con({})), seguir, seguir, seguir);

  it('un aviso despierta a una tarea antes de su hora', () => {
    const avisado = aplicar(enMarcha, { tipo: 'avisar', tarea: 0 });
    expect(avisado.tareas[0]).toMatchObject({ estado: 'lista', vencidas: [enMarcha.ahora] });
    expect(historia(aplicar(avisado, seguir, seguir))).toContain(`motor ${enMarcha.ahora}-`);
  });

  it('un aviso a quien ya tiene trabajo se acumula', () => {
    const avisado = aplicar(enMarcha, { tipo: 'avisar', tarea: 1 });
    expect(avisado.tareas[1]?.vencidas).toEqual([0, enMarcha.ahora]);
  });

  it('suspender a la que corre deja libre el procesador', () => {
    const parado = aplicar(enMarcha, { tipo: 'suspender', tarea: 1 });
    expect(parado.actual).toBeNull();
    expect(parado.tareas[1]?.estado).toBe('suspendida');
    expect(historia(dejar(parado, 30))).not.toContain('pantalla');
  });

  it('cada tarea recuerda desde cuándo está como está', () => {
    expect(enMarcha.tareas.map(({ desde }) => desde)).toEqual([1, 1]);
    const parado = dejar(aplicar(enMarcha, { tipo: 'suspender', tarea: 0 }), 12);
    expect(parado.tareas.map(({ desde }) => desde)).toEqual([1, parado.ahora]);
    expect(aplicar(parado, { tipo: 'reanudar', tarea: 0 }).tareas[0]?.desde).toBe(parado.ahora);
  });

  it('una suspendida no despierta cuando le toca, y al reanudarla vuelve a la lista', () => {
    const parado = dejar(aplicar(enMarcha, { tipo: 'suspender', tarea: 0 }), 12);
    expect(parado.tareas[0]).toMatchObject({ estado: 'suspendida', vencidas: [] });
    const vuelve = aplicar(parado, { tipo: 'reanudar', tarea: 0 });
    expect(vuelve.tareas[0]).toMatchObject({ estado: 'lista', vencidas: [parado.ahora] });
  });

  it.each<[string, Accion, string]>([
    ['una tarea que no existe', { tipo: 'avisar', tarea: 7 }, 'no-existe'],
    ['reanudar a quien no está suspendida', { tipo: 'reanudar', tarea: 0 }, 'no-estaba-suspendida'],
    ['un número con decimales', { tipo: 'suspender', tarea: 0.5 }, 'no-existe'],
  ])('%s no cambia nada y se explica', (_, accion, tipo) => {
    const { estado, sucesos } = reducir(enMarcha, accion);
    expect(estado).toBe(enMarcha);
    expect(sucesos).toEqual([expect.objectContaining({ tipo })]);
  });

  it('suspender dos veces, o avisar a una suspendida, no cambia nada', () => {
    const parado = aplicar(enMarcha, { tipo: 'suspender', tarea: 0 });
    expect(reducir(parado, { tipo: 'suspender', tarea: 0 }).estado).toBe(parado);
    expect(reducir(parado, { tipo: 'avisar', tarea: 0 }).estado).toBe(parado);
  });

  it('si se aparta a la que iba a entrar, sigue la que estaba', () => {
    const iguales = iniciar(con({ tareas: [sinParar('a', 1), sinParar('b', 1)] }));
    const enElTic = aplicar(iguales, seguir, seguir);
    expect(enElTic.turnoAcabado).toBe(true);
    const sola = aplicar(enElTic, { tipo: 'suspender', tarea: 1 });
    expect(elegida(sola)).toBe(0);
    expect(siguiente(sola)).toBeNull();
  });

  it('un superbucle no sabe apartar una función', () => {
    const bucle = iniciar(con({ politica: 'superbucle' }));
    expect(reducir(bucle, { tipo: 'suspender', tarea: 0 })).toEqual({
      estado: bucle,
      sucesos: [{ tipo: 'sin-planificador' }],
    });
  });
});

describe('una configuración imposible', () => {
  it('se arregla con el valor posible más cercano', () => {
    const estado = iniciar(
      con({
        tic: 0,
        tareas: [
          { nombre: 'a', prioridad: 1, ritmo: { periodo: 0, trabajo: -3 } },
          { nombre: 'b', prioridad: 1, ritmo: { periodo: 2.7, trabajo: 1.2 } },
        ],
      }),
    );
    expect(estado.tic).toBe(1);
    expect(estado.tareas.map(({ ritmo }) => ritmo)).toEqual([
      { periodo: 1, trabajo: 1 },
      { periodo: 2, trabajo: 1 },
    ]);
  });

  it('sin tareas no ocurre nada', () => {
    expect(siguiente(iniciar(con({ tareas: [] })))).toBeNull();
    expect(reducir(iniciar(con({ tareas: [] })), seguir).sucesos).toEqual([{ tipo: 'nada-que-hacer' }]);
  });
});
