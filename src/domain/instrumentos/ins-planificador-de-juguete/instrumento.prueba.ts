import { describe, expect, it } from 'vitest';
import { contestar, estadosDeEscena } from './_pruebas/escena.ts';
import { mesaDelPlanificador } from './instrumento.ts';
import type { Configuracion, Estado } from './planificador.ts';

const { motor } = mesaDelPlanificador;

/** Lo que el capítulo afirma al lado de cada escena. */
describe('las escenas cuentan lo que dice el capítulo', () => {
  it('con el superbucle el motor llega a esperar 16 ms; quitando el procesador, nada', () => {
    const [bucle, rtos] = estadosDeEscena('superbucle');
    expect(bucle.at(-1)?.tareas[0]?.peorEspera).toBe(16);
    expect(rtos.at(-1)?.tareas[0]?.peorEspera).toBe(0);
  });

  it('el dibujo acaba en el 21 y en el 25', () => {
    const acaba = estadosDeEscena('superbucle').map(
      (estados) => estados.find(({ tareas }) => tareas[1]?.hechas === 1)?.ahora,
    );
    expect(acaba).toEqual([21, 25]);
  });

  it('con turnos avanzan las tres tareas a la par; sin turnos, solo la primera', () => {
    const [conTurnos, sinTurnos] = estadosDeEscena('turnos').map((estados) =>
      estados.at(-1)?.tareas.map(({ corrido }) => corrido),
    );
    expect(new Set(conTurnos).size).toBe(1);
    expect(sinTurnos?.slice(1)).toEqual([0, 0]);
  });

  it('con turnos hay un cambio por tic', () => {
    const final = estadosDeEscena('turnos')[0].at(-1);
    expect(final?.cambios).toBe(final?.ahora);
  });

  it('las de abajo no corren ni un poco si la de arriba está siempre lista', () => {
    const final = estadosDeEscena('inanicion')[0].at(-1);
    expect(final?.tareas.slice(1).map(({ corrido }) => corrido)).toEqual([0, 0]);
  });

  it('en «Libre» corren las tres, y basta con subir el trabajo de la primera para que la última no corra', () => {
    const final = estadosDeEscena('libre')[0].at(-1);
    expect(final?.tareas.every(({ hechas }) => hechas > 0)).toBe(true);
    const saturada = estadosDeEscena('libre', ({ tareas, ...resto }) => ({
      ...resto,
      tareas: tareas.map((tarea, i) =>
        i === 0 && tarea.ritmo !== null ? { ...tarea, ritmo: { ...tarea.ritmo, trabajo: 5 } } : tarea,
      ),
    }))[0].at(-1);
    expect(saturada?.tareas[2]?.corrido).toBe(0);
  });
});

/** Cuentas del capítulo que no salen en ninguna escena. */
describe('lo que el capítulo afirma fuera de las escenas', () => {
  const simular = (configuracion: Configuracion, hasta: number): Estado => {
    let estado = motor.iniciar(configuracion);
    while (estado.ahora < hasta) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
    return estado;
  };
  const MOTOR = { nombre: 'motor', prioridad: 2, ritmo: { periodo: 5, trabajo: 1 } };
  const corta = (nombre: string) => ({ nombre, prioridad: 1, ritmo: { periodo: 60, trabajo: 3 } });

  it.each([
    [1, 3],
    [4, 12],
  ])('en un superbucle, con %i funciones de 3 ms el motor llega a esperar %i ms', (cuantas, espera) => {
    const tareas = [MOTOR, ...Array.from({ length: cuantas }, (_, i) => corta(`corta ${i + 1}`))];
    const final = simular({ politica: 'superbucle', turnos: true, tic: 1, tareas }, 600);
    expect(final.tareas[0]?.peorEspera).toBe(espera);
  });

  // Una unidad son 100 µs: el tic es de 1 ms y la urgente trabaja 200 µs cada 10 ms.
  const iguales = ['a', 'b', 'c'].map((nombre) => ({ nombre, prioridad: 1, ritmo: null }));
  const urgente = { nombre: 'urgente', prioridad: 2, ritmo: { periodo: 100, trabajo: 2 } };
  it.each([
    ['con turnos y sin la urgente', true, iguales, 1000],
    ['con turnos y con la urgente', true, [...iguales, urgente], 1100],
    ['sin turnos y sin la urgente', false, iguales, 1],
    ['sin turnos y con la urgente', false, [...iguales, urgente], 200],
  ])('cambios de tarea en un segundo, %s', (_, turnos, tareas, cambios) => {
    const configuracion = { politica: 'expropiativa', turnos, tic: 10, tareas } as const;
    expect(simular(configuracion, 10_000).cambios).toBe(cambios);
  });
});

describe('las piezas', () => {
  const [inicio] = estadosDeEscena('libre');

  it('una tarea cambia de sitio cuando cambia de estado, y conserva su nombre', () => {
    const sitios = inicio.map((estado) => motor.examinar(estado, 'tarea-1')?.padre);
    expect(sitios.slice(0, 3)).toEqual(['listas', 'procesador', 'bloqueadas']);
  });

  it('una tarea bloqueada dice hasta cuándo', () => {
    const dormida = inicio.find(({ tareas }) => tareas[0]?.estado === 'bloqueada');
    if (dormida === undefined) throw new Error('la tarea 1 no se duerme nunca');
    expect(motor.examinar(dormida, 'tarea-1')).toMatchObject({
      valor: 'bloqueada hasta el 5',
      relaciones: [expect.objectContaining({ tipo: 'espera', hacia: 'reloj' })],
    });
  });

  it('lo que no existe no se puede examinar', () => {
    const [primero] = inicio;
    if (primero === undefined) throw new Error('la escena no tiene ningún estado');
    expect(['tarea-0', 'tarea-9', 'tarea-1/nada', 'nada'].map((id) => motor.examinar(primero, id))).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('lo que se lee al señalar cada pieza', () => {
  const enElPaso = (escena: string, historia: 0 | 1, paso: number): Estado => {
    const estado = estadosDeEscena(escena)[historia][paso];
    if (estado === undefined) throw new Error(`«${escena}» no llega al paso ${paso}`);
    return estado;
  };
  const leer = (estado: Estado, id: string) => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? null : [pieza.nombre, pieza.valor, pieza.explicacion];
  };

  it('mientras la pantalla corre y el motor espera, con el superbucle', () => {
    const estado = enElPaso('superbucle', 0, 6);
    expect(motor.piezas(estado)).toEqual(['reloj', 'procesador', 'listas', 'bloqueadas']);
    expect(motor.piezas(estado).map((id) => leer(estado, id))).toEqual([
      [
        'El reloj',
        '15 ms',
        'El bucle lo mira en cada vuelta. No hay ninguna interrupción que lo haga por él.',
      ],
      ['El procesador', 'lo tiene «pantalla»', 'Solo hay uno, así que solo corre una tarea a la vez.'],
      ['Listas', '1 tarea', 'Podrían correr ahora mismo y no corren porque otra tiene el procesador.'],
      ['Bloqueadas', 'ninguna', 'Esperan a que llegue su momento. Mientras tanto no gastan procesador.'],
    ]);
    expect(leer(estado, 'suspendidas')).toBeNull();
    expect(leer(estado, 'tarea-1/vencidas')).toEqual([
      'Trabajos pendientes',
      'desde el 5, 10 y 15',
      'Los momentos en que le tocó trabajar y aún no ha acabado. Con más de uno, va con retraso.',
    ]);
    expect(leer(estado, 'tarea-2/trabajo')).toEqual([
      'Lo que le falta',
      '6 ms',
      'Está a medias. Los registros y las variables con las que sigue están guardados en su pila.',
    ]);
    expect(motor.examinar(estado, 'tarea-1')?.relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'tarea-2',
        explicacion: 'No corre hasta que «pantalla» suelte el procesador por su cuenta.',
      },
    ]);
  });

  it('mientras el motor corre y la pantalla espera, con prioridades', () => {
    const estado = enElPaso('superbucle', 1, 5);
    expect(leer(estado, 'reloj')).toEqual([
      'El reloj',
      '5 ms',
      'Interrumpe cada 1 ms. En cada tic el planificador despierta a quien le toca y mira si hay que cambiar de tarea.',
    ]);
    expect(motor.examinar(estado, 'procesador')).toMatchObject({
      partes: ['tarea-1'],
      cifras: [
        { nombre: 'Cambios de tarea', valor: '3' },
        { nombre: 'Tiempo sin hacer nada', valor: '0 ms' },
      ],
    });
    expect(motor.examinar(estado, 'tarea-2')).toMatchObject({
      padre: 'listas',
      nombre: 'Tarea «pantalla»',
      valor: 'lista',
      explicacion: 'Le toca cada 40 ms y necesita 20 ms de procesador cada vez.',
      cifras: [
        { nombre: 'Prioridad', valor: '1' },
        { nombre: 'Ha corrido', valor: '4 ms' },
        { nombre: 'Lo más que ha esperado', valor: '1 ms' },
        { nombre: 'Trabajos acabados', valor: '0' },
      ],
      partes: ['tarea-2/trabajo', 'tarea-2/vencidas', 'tarea-2/historia'],
      relaciones: [{ hacia: 'tarea-1', explicacion: 'Corre «motor», que tiene prioridad 2. Esta tiene 1.' }],
    });
    expect(leer(estado, 'tarea-2/vencidas')).toEqual([
      'Trabajos pendientes',
      'desde el 0',
      'Los momentos en que le tocó trabajar y aún no ha acabado.',
    ]);
  });

  it('una tarea que nunca se bloquea no cuenta trabajos acabados', () => {
    const estado = enElPaso('turnos', 0, 1);
    const tarea = motor.examinar(estado, 'tarea-1');
    expect(tarea?.valor).toBe('en ejecución');
    expect(tarea?.explicacion).toBe('Nunca espera nada, así que siempre tiene algo que calcular.');
    expect(tarea?.cifras?.map(({ nombre }) => nombre)).toEqual([
      'Prioridad',
      'Ha corrido',
      'Lo más que ha esperado',
    ]);
    expect(leer(estado, 'tarea-1/trabajo')?.[1]).toBe('no se acaba nunca');
    expect(leer(estado, 'tarea-2/trabajo')?.[2]).toBe('Todavía no ha empezado este trabajo.');
    expect(leer(estado, 'listas')?.[1]).toBe('2 tareas');
  });

  it('dormidas y apartadas', () => {
    const libre = enElPaso('libre', 0, 2);
    expect(leer(libre, 'procesador')?.[1]).toBe('libre');
    expect(leer(libre, 'tarea-1/vencidas')?.[1]).toBe('ninguno');
    const apartada = motor.reducir(libre, { tipo: 'suspender', tarea: 2 }).estado;
    expect(motor.examinar(apartada, 'suspendidas')).toMatchObject({
      nombre: 'Suspendidas',
      explicacion: 'Alguien las ha apartado. No las despiertan ni el reloj ni los avisos.',
      partes: ['tarea-3'],
    });
    expect(motor.examinar(apartada, 'tarea-3')).toMatchObject({ valor: 'suspendida', relaciones: [] });
  });
});

describe('las preguntas de las escenas', () => {
  const finales = (escena: string) => estadosDeEscena(escena).map((estados) => estados.at(-1));

  it('el dibujo de la pantalla acaba en el 25', () => {
    const [bucle, prioridades] = finales('superbucle');
    const { opcion, explicacion } = contestar('superbucle', bucle, prioridades);
    expect(opcion).toBe('En el 25');
    expect(explicacion).toMatch(/^Con el superbucle acaba en el 21 y con prioridades, en el 25\. /u);
  });

  it('acabaría en el 21 si el motor no le quitara el procesador, y en ninguno si no diera tiempo', () => {
    const [bucle] = finales('superbucle');
    expect(contestar('superbucle', bucle, bucle).opcion).toBe('En el 21, como con el superbucle');
    const [, prioridades] = estadosDeEscena('superbucle');
    const pronto = prioridades.find(({ ahora }) => ahora === 10);
    const { opcion, explicacion } = contestar('superbucle', pronto, pronto);
    expect(opcion).toBe('No termina, porque empieza de nuevo cada vez que se lo quitan');
    expect(explicacion).toContain('en el horizonte y con prioridades, en el horizonte.');
  });

  it('cuenta los 20 ms justos aunque la pantalla siga corriendo después', () => {
    const [bucle] = finales('superbucle');
    if (bucle === undefined) throw new Error('la escena no tiene final');
    const con = (diario: readonly (readonly [tarea: number, desde: number, hasta: number])[]): Estado => ({
      ...bucle,
      diario: diario.map(([tarea, desde, hasta], reparto) => ({
        tarea,
        desde,
        hasta,
        reparto,
        tocaba: 0,
        fin: null,
      })),
    });
    const seguido = con([
      [1, 0, 12],
      [0, 12, 20],
      [1, 20, 40],
    ]);
    expect(contestar('superbucle', seguido, seguido).explicacion).toContain('acaba en el 28 y');
    const corto = con([
      [1, 0, 12],
      [0, 12, 40],
      [1, 40, 47],
    ]);
    expect(contestar('superbucle', corto, corto).explicacion).toContain('acaba en el horizonte y');
  });

  it('sin turnos corre una de las tres', () => {
    const [turnos, sin] = finales('turnos');
    const { opcion, explicacion } = contestar('turnos', turnos, sin);
    expect(opcion).toBe('Una');
    expect(explicacion).toMatch(/^Con turnos han corrido (\d+), \1, \1 ms\. Sin ellos, \d+, 0, 0\. /u);
    expect(contestar('turnos', sin, turnos).opcion).toBe('Las tres, a otro ritmo');
  });

  it('el motor no da ni un paso si «calcula» está por encima', () => {
    const [encima, debajo] = finales('inanicion');
    const { opcion, explicacion } = contestar('inanicion', encima, debajo);
    expect(opcion).toBe('Ninguno');
    expect(explicacion).toMatch(/^Le han tocado 5 y ha dado 0\. /u);
  });

  it('los daría todos o alguno si «calcula» estuviera por debajo', () => {
    const [, debajo] = estadosDeEscena('inanicion');
    const alDia = debajo.findLast(({ tareas }) => tareas[1]?.vencidas.length === 0);
    const atrasado = debajo.find(({ tareas }) => tareas[1]?.hechas === 1 && tareas[1].vencidas.length === 1);
    expect(contestar('inanicion', alDia, alDia).opcion).toBe('Todos, aunque tarde');
    expect(contestar('inanicion', atrasado, atrasado).opcion).toBe(
      'Alguno, cuando el planificador le haga un hueco',
    );
  });
});

describe('cada escena llama a sus tareas por su nombre', () => {
  it.each([
    ['superbucle', ['motor', 'pantalla']],
    ['turnos', ['filtra', 'comprime', 'cifra']],
    ['inanicion', ['calcula', 'motor', 'pantalla']],
    ['libre', ['motor', 'sensor', 'pantalla']],
  ])('%s', (escena, nombres) => {
    for (const [inicio] of estadosDeEscena(escena)) {
      expect(inicio?.tareas.map(({ nombre }) => nombre)).toEqual(nombres);
    }
  });
});

describe('las reglas que se vigilan pueden romperse', () => {
  const [una, cuentas, urgente] = motor.invariantes;
  const [, estados] = estadosDeEscena('superbucle');
  const corriendo = estados.find(({ actual, diario }) => actual === 1 && diario.length > 1);
  if (una === undefined || cuentas === undefined || urgente === undefined || corriendo === undefined) {
    throw new Error('faltan reglas o la pantalla no corre');
  }
  const primera = (cambio: Partial<Estado['tareas'][number]>): Estado => ({
    ...corriendo,
    tareas: corriendo.tareas.map((tarea, i) => (i === 0 ? { ...tarea, ...cambio } : tarea)),
  });

  it('se cumplen mientras nadie toca nada', () => {
    expect([una, cuentas, urgente].every(({ seCumple }) => seCumple(corriendo))).toBe(true);
  });

  it('no pueden correr dos tareas, ni una que nadie ha elegido', () => {
    expect(una.seCumple(primera({ estado: 'en-ejecucion' }))).toBe(false);
    expect(una.seCumple({ ...corriendo, actual: null })).toBe(false);
  });

  it('no se puede perder ni inventar tiempo', () => {
    expect(cuentas.seCumple(primera({ corrido: 99 }))).toBe(false);
    expect(cuentas.seCumple({ ...corriendo, ahora: corriendo.ahora + 1 })).toBe(false);
  });

  it('no puede esperar una más urgente que la que acaba de correr', () => {
    expect(urgente.seCumple(primera({ estado: 'lista', desde: 0 }))).toBe(false);
    expect(urgente.seCumple(primera({ estado: 'lista', desde: corriendo.ahora }))).toBe(true);
    expect(urgente.seCumple(primera({ estado: 'lista', desde: 0, prioridad: 1 }))).toBe(true);
  });
});
