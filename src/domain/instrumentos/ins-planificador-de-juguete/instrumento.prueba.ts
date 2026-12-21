import { describe, expect, it } from 'vitest';
import { estadosDeEscena } from './_pruebas/escena.ts';
import { mesaDelPlanificador } from './instrumento.ts';
import type { Estado } from './planificador.ts';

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
      partes: ['tarea-2/trabajo', 'tarea-2/vencidas'],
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
