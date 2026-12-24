import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { NOMBRES_DE_GRAFO, cadenaMasLarga, cadenasDesde, medidasDe, tareasDe } from './grafos.ts';
import { conComa, cuentasDe, listasDe, mesaDelVoraz } from './instrumento.ts';
import type { Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDelVoraz;

const correr = (configuracion: Configuracion, orden: readonly number[]): Estado =>
  orden.reduce<Estado>(
    (estado, tarea) => motor.reducir(estado, { tarea }).estado,
    motor.iniciar(configuracion),
  );

const hastaElFinal = (configuracion: Configuracion): Estado => {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
};

const contar = (estado: Estado, tarea: number): string =>
  motor
    .reducir(estado, { tarea })
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const dos: Configuracion = { grafo: 'fila-y-sueltas', trabajadores: 2 };

describe('los grafos', () => {
  it.each([
    ['ordenar-cuatro', 12, 7],
    ['fila-y-sueltas', 8, 4],
    ['tres-filas', 12, 4],
    ['bucle', 18, 7],
  ] as const)('«%s» tiene %i tareas y una cadena de %i', (grafo, trabajo, profundidad) => {
    expect(medidasDe(tareasDe(grafo))).toEqual({ trabajo, profundidad });
  });

  it.each(NOMBRES_DE_GRAFO)('en «%s» van numeradas en orden y solo esperan a las de antes', (grafo) => {
    const tareas = tareasDe(grafo);
    expect(tareas.map(({ numero }) => numero)).toEqual(tareas.map((_, lugar) => lugar + 1));
    expect(tareas.every(({ numero, espera }) => espera.every((otra) => otra >= 1 && otra < numero))).toBe(
      true,
    );
  });

  it('al ordenar, cada mezcla espera a la última de sus dos mitades', () => {
    const tareas = tareasDe('ordenar-cuatro');
    expect(tareas.map(({ espera }) => espera)).toEqual([
      [],
      [],
      [],
      [],
      [1, 2],
      [5],
      [3, 4],
      [7],
      [6, 8],
      [9],
      [10],
      [11],
    ]);
    expect(tareas[8]?.que).toBe('Paso 1 de 4 de mezclar dos trozos de 2.');
  });

  it('las tres filas no se tocan', () => {
    expect([1, 3, 4, 12].map((numero) => tareasDe('tres-filas')[numero - 1]?.espera)).toEqual([
      [],
      [],
      [1],
      [9],
    ]);
  });

  it('al partir el bucle, cada vuelta cuelga de su trozo y se junta con su pareja', () => {
    const tareas = tareasDe('bucle');
    expect([1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 17, 18].map((numero) => tareas[numero - 1]?.espera)).toEqual([
      [],
      [1],
      [1],
      [2],
      [2],
      [3],
      [3],
      [4],
      [11],
      [12, 13],
      [14, 15],
      [16, 17],
    ]);
    expect(tareas[7]?.que).toBe('Paso 2 de 3 de la vuelta 1.');
  });

  it('la cadena se mide desde cualquier sitio y solo con las que quedan', () => {
    const tareas = tareasDe('fila-y-sueltas');
    expect(cadenaMasLarga(tareas)).toEqual([5, 6, 7, 8]);
    expect(cadenaMasLarga(tareas, (numero) => numero > 6)).toEqual([7, 8]);
    expect(cadenaMasLarga(tareas, () => false)).toEqual([]);
    expect(Object.fromEntries(cadenasDesde(tareas, (numero) => numero !== 8))).toEqual({
      1: 1,
      2: 1,
      3: 1,
      4: 1,
      5: 3,
      6: 2,
      7: 1,
    });
  });
});

describe('un turno', () => {
  it('se cierra cuando ya no queda nadie libre', () => {
    const aMedias = correr(dos, [1]);
    expect(aMedias).toMatchObject({ turnos: [], abierto: [1] });
    expect(correr(dos, [1, 5])).toMatchObject({ turnos: [[1, 5]], abierto: [] });
  });

  it('se cierra sin llenar cuando no queda nada listo', () => {
    // Las cuatro sueltas primero: la fila se hace luego de una en una.
    const estado = correr(dos, [1, 2, 3, 4, 5]);
    expect(estado.turnos).toEqual([[1, 2], [3, 4], [5]]);
    expect(cuentasDe(estado)).toMatchObject({ llenos: 2, sinLlenar: 1, suelo: 4, tope: 8 });
  });

  it('lo que se hace en un turno no deja lista a otra hasta el siguiente', () => {
    expect(listasDe(correr({ ...dos, trabajadores: 3 }, [5]))).toEqual([1, 2, 3, 4]);
    expect(listasDe(correr({ ...dos, trabajadores: 3 }, [5, 1, 2]))).toEqual([3, 4, 6]);
  });
});

describe('cuánto se tarda', () => {
  it.each([
    ['ordenar-cuatro', 1, 12],
    ['ordenar-cuatro', 2, 8],
    ['ordenar-cuatro', 4, 7],
    ['tres-filas', 3, 4],
    ['tres-filas', 6, 4],
    ['bucle', 8, 7],
  ] as const)('«%s» entre %i, %i turnos', (grafo, trabajadores, turnos) => {
    expect(hastaElFinal({ grafo, trabajadores }).turnos).toHaveLength(turnos);
  });

  it('con uno solo están todos llenos', () => {
    expect(cuentasDe(hastaElFinal({ grafo: 'bucle', trabajadores: 1 }))).toMatchObject({
      llenos: 18,
      sinLlenar: 0,
    });
  });
});

describe('lo que se lee', () => {
  it('cuenta quién hace cada tarea y cómo se cierra el turno', () => {
    const vacio = motor.iniciar(dos);
    expect(contar(vacio, 1)).toBe('El trabajador 1 hace la tarea 1.');
    expect(contar(correr(dos, [1]), 5)).toBe(
      'El trabajador 2 hace la tarea 5. Se cierra el turno 1, lleno. La cadena más larga pasa de 4 a 3.',
    );
    expect(contar(correr(dos, [1]), 2)).toBe(
      'El trabajador 2 hace la tarea 2. Se cierra el turno 1, lleno. La cadena más larga sigue midiendo 4.',
    );
    expect(contar(correr(dos, [1, 2, 3, 4]), 5)).toBe(
      'El trabajador 1 hace la tarea 5. Se cierra el turno 3 sin llenar, con 1 trabajador parado. La cadena más larga pasa de 4 a 3.',
    );
    expect(contar(correr({ ...dos, trabajadores: 5 }, [1, 2, 3, 4, 5, 6, 7]), 8)).toBe(
      'El trabajador 1 hace la tarea 8. Se cierra el turno 4 sin llenar, con 4 trabajadores parados. No queda nada por hacer.',
    );
    expect(contar(correr(dos, [1, 5, 2, 6, 3, 7, 4]), 8)).toContain('lleno. No queda nada por hacer.');
  });

  it('dice por qué no se puede dar una tarea y no cambia nada', () => {
    const estado = correr(dos, [1]);
    expect(motor.reducir(estado, { tarea: 7 }).estado).toBe(estado);
    expect(contar(estado, 7)).toBe('La tarea 7 no está lista. Espera a 1 tarea más.');
    expect(contar(estado, 1)).toBe('La tarea 1 ya la tiene alguien.');
    expect(contar(correr(dos, [1, 5]), 5)).toBe('La tarea 5 ya la tiene alguien.');
    expect(contar(estado, 9)).toBe('No hay ninguna tarea 9.');
    expect(motor.reducir(estado, { tarea: 9 }).estado).toBe(estado);
    expect(contar(motor.iniciar({ grafo: 'ordenar-cuatro', trabajadores: 2 }), 5)).toBe(
      'La tarea 5 no está lista. Espera a 2 tareas más.',
    );
  });

  it('dice a quién le toca y en qué turno va', () => {
    expect(motor.describir({ tarea: 5 }, correr(dos, [1]))).toBe('Dar la tarea 5 al trabajador 2');
    expect(motor.reloj?.momento(correr(dos, [1, 5, 2]))).toBe(1);
    expect(motor.reloj?.describir(3)).toBe('turno 3');
    expect(motor.alternativas?.(correr(dos, [1]))).toEqual([
      { tarea: 2 },
      { tarea: 3 },
      { tarea: 4 },
      { tarea: 5 },
    ]);
  });
});

describe('las piezas', () => {
  it('una tarea dice a cuáles espera, quién la tiene y quién la hizo', () => {
    const ficha = (estado: Estado, numero: number) => motor.examinar(estado, `tarea-${numero}`);
    const cuatro = motor.iniciar({ grafo: 'ordenar-cuatro', trabajadores: 4 });
    expect(ficha(cuatro, 5)).toEqual({
      id: 'tarea-5',
      padre: null,
      nombre: 'Tarea 5',
      valor: 'espera a 2',
      explicacion: 'Paso 1 de 2 de mezclar dos trozos de 1. Le falta que estén hechas la 1 y la 2.',
      partes: [],
      relaciones: [
        {
          tipo: 'precede',
          hacia: 'tarea-6',
          explicacion: 'La 6 no se puede empezar hasta que esta esté hecha.',
        },
      ],
    });
    expect(ficha(correr(dos, [1]), 1)).toMatchObject({
      valor: 'en este turno',
      explicacion:
        'Ni espera a nadie ni la espera nadie. La hace el trabajador 1. Estará hecha cuando se cierre el turno.',
    });
    expect(ficha(correr(dos, [1, 5]), 5)).toMatchObject({
      valor: 'hecha en el turno 1',
      explicacion: 'Es de la fila, y detrás va otra. La hizo el trabajador 2 en el turno 1.',
    });
    expect(ficha(correr(dos, [1, 5]), 6)).toMatchObject({ valor: 'lista' });
    expect(ficha(correr(dos, [1, 5]), 7)?.explicacion).toContain('Le falta que esté hecha la 6.');
  });

  it('un trabajador dice cuántas lleva y cuántos turnos ha estado parado', () => {
    const ficha = (orden: readonly number[], numero: number) =>
      motor.examinar(correr(dos, orden), `trabajador-${numero}`);
    expect(ficha([1], 1)).toMatchObject({
      nombre: 'Trabajador 1',
      valor: 'con la tarea 1',
      relaciones: [{ tipo: 'posee', hacia: 'tarea-1', explicacion: 'Es lo que hace en este turno.' }],
    });
    expect(ficha([1, 2, 3, 4, 5], 2)).toMatchObject({
      valor: '2 hechas',
      explicacion: 'Hace una tarea por turno. Lleva 2 hechas y ha estado 1 turno sin nada que hacer.',
      relaciones: [],
    });
    expect(ficha([1, 2], 1)).toMatchObject({ valor: '1 hecha' });
  });

  it('las cuentas llevan la demostración', () => {
    const estado = correr(dos, [1, 2, 3, 4, 5]);
    expect(motor.examinar(estado, 'llenos')).toMatchObject({
      valor: '2',
      explicacion: 'En cada uno se han hecho 2 tareas. Hay 8 en total, así que no puede haber más de 4.',
    });
    expect(motor.examinar(estado, 'sin-llenar')).toMatchObject({ valor: '1' });
    expect(motor.examinar(estado, 'cadena')).toMatchObject({
      valor: '3 tareas',
      explicacion:
        'Son tareas que se esperan una a otra, de la 6 a la 8. Por muchos trabajadores que haya, faltan por lo menos 3 turnos.',
    });
    expect(motor.examinar(hastaElFinal(dos), 'cadena')).toMatchObject({
      valor: '0 tareas',
      explicacion: 'No queda nada por hacer.',
    });
    expect(motor.examinar(motor.iniciar({ grafo: 'bucle', trabajadores: 3 }), 'tope')).toMatchObject({
      valor: '13 turnos',
      explicacion:
        'Los llenos que caben, 6, y los que se pueden quedar sin llenar, 7. El mejor reparto posible tampoco baja de 7.',
    });
    expect([5, 22 / 3, 4.5].map(conComa)).toEqual(['5', '7,33', '4,5']);
  });

  it('no existen si no hay tarea ni trabajador con ese número', () => {
    const estado = motor.iniciar(dos);
    for (const id of [
      'tarea-0',
      'tarea-9',
      'trabajador-3',
      'trabajador-0',
      'tarea-1/x',
      'una-tarea-1',
      'nada',
    ])
      expect(motor.examinar(estado, id)).toBeNull();
  });

  it('cada paso señala lo que cambia y nada más', () => {
    const citadas = (estado: Estado, tarea: number) =>
      motor.reducir(estado, { tarea }).sucesos.map((suceso) => motor.narrar(suceso).piezas);
    expect(citadas(motor.iniciar(dos), 1)).toEqual([['tarea-1', 'trabajador-1']]);
    expect(citadas(correr(dos, [1]), 5)).toEqual([
      ['tarea-5', 'trabajador-2'],
      ['tarea-1', 'tarea-6', 'trabajador-1', 'llenos', 'cadena'],
    ]);
    expect('piezas' in motor.narrar({ tipo: 'no-existe', tarea: 9 })).toBe(false);
  });
});

describe('la configuración', () => {
  it('admite entre 1 y 8 trabajadores', () => {
    const cuantos = (trabajadores: number) => motor.iniciar({ ...dos, trabajadores }).trabajadores;
    expect([0, -3, Number.NaN, 2.9, 99].map(cuantos)).toEqual([1, 1, 1, 2, 8]);
  });
});

describe('lo que descubre cada escena', () => {
  it.each([
    ['ordenar-cuatro', 2, 'Acaban en 8, con 4 turnos llenos y 4 sin llenar. En menos de 7 no puede ser'],
    ['a-quien-elijas', 1, 'Puede acabar en 4, 5 o 6 turnos.'],
    ['el-doble-de-gente', 2, 'Con tres son 4 turnos y con seis, 4.'],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const escena = escenarios.find((candidata) => candidata.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });
});

describe('lo que se promete', () => {
  const rota = (nombre: string, estado: Estado): boolean | undefined =>
    motor.invariantes.find((una) => una.nombre === nombre)?.seCumple(estado);

  it('se nota si alguien empieza antes de tiempo', () => {
    const estado = motor.iniciar(dos);
    expect(rota('nadie empieza antes de tiempo', { ...estado, turnos: [[5], [6]] })).toBe(true);
    expect(rota('nadie empieza antes de tiempo', { ...estado, turnos: [[5, 6]] })).toBe(false);
  });

  it('se nota si no es voraz', () => {
    const estado = motor.iniciar(dos);
    // Tres turnos sin llenar con cosas listas: la cadena no se ha movido.
    expect(rota('sin llenar, T∞ como mucho', { ...estado, turnos: [[1], [2], [3]] })).toBe(false);
    expect(
      rota('los llenos no pasan de T₁/P', { ...estado, turnos: Array.from({ length: 5 }, () => [1, 2]) }),
    ).toBe(false);
  });
});
