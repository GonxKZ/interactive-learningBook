import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelCambio } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDelCambio;
const base: Configuracion = { procesos: ['shell', 'cat'], porTurno: 2, guardaAlEntrar: true };

/** Deja correr la simulación sola durante unos pasos. */
function correr(configuracion: Partial<Configuracion>, pasos: number): { estado: Estado; textos: string[] } {
  let estado = motor.iniciar({ ...base, ...configuracion });
  const textos: string[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    textos.push(
      `${motor.describir(accion, estado)} → ${sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')}`,
    );
    estado = despues;
  }
  return { estado, textos };
}

const aplicar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('un cambio entero', () => {
  it('va del modo usuario al planificador y de ahí al otro proceso', () => {
    expect(correr({}, 12).textos).toEqual([
      'El programa shell ejecuta una instrucción → El programa shell ejecuta la instrucción de shell+0 y suma 1 en `a0`, que pasa a valer 1.',
      'El programa shell ejecuta una instrucción → El programa shell ejecuta la instrucción de shell+4 y suma 1 en `a0`, que pasa a valer 2.',
      'Salta el reloj → Salta el reloj. El procesador pasa a modo privilegiado, apunta en `sepc` que shell iba por shell+8 y salta a `uservec`. Los demás registros siguen siendo los de shell.',
      'Guardar los registros de shell → `uservec` copia los registros de shell en su `trapframe`, que está en la memoria.',
      'Entrar en el núcleo → El procesador pasa a la pila que el núcleo tiene para shell, y a las tablas del núcleo. Desde aquí, lo que hay en los registros es del núcleo.',
      'Ceder el turno → `yield` deja a shell en la lista de los listos y llama a `swtch` para irse al planificador.',
      'Guardar los del núcleo → `swtch` guarda catorce registros en el `context` de shell. Entre ellos van la pila y la dirección de vuelta.',
      'Cargar los del planificador → `swtch` carga los catorce que guardó el planificador y vuelve. Como la pila y la dirección de vuelta son otras, vuelve a la función `scheduler`.',
      'El planificador elige a cat → El planificador recorre la lista y elige a cat.',
      'Guardar los del planificador → `swtch` guarda los catorce registros del planificador, para cuando haya que volver a él.',
      'Cargar los del núcleo para cat → `swtch` carga los catorce de cat y vuelve. Es la primera vez que cat se ejecuta, así que va a parar a `forkret`.',
      'Volver al modo usuario → `userret` pone las tablas de cat y repone sus registros desde el `trapframe`, y `sret` baja al modo usuario. El programa cat empieza en cat+0.',
    ]);
  });

  it('a la vuelta, el primero sigue donde estaba', () => {
    const { estado, textos } = correr({}, 24);
    expect(textos.at(-2)).toBe(
      'Cargar los del núcleo para shell → `swtch` carga los catorce de shell y vuelve. Sigue dentro de `yield`, donde shell se quedó la última vez.',
    );
    expect(textos.at(-1)).toBe(
      'Volver al modo usuario → `userret` pone las tablas de shell y repone sus registros desde el `trapframe`, y `sret` baja al modo usuario. El programa shell sigue en shell+8 sin haber notado nada.',
    );
    expect(valor(estado, 'procesador/pc')).toBe('shell+8');
    expect(valor(estado, 'procesador/a0')).toBe('2');
    expect(estado.guardados).toEqual([
      'trapframe de shell',
      'context de shell',
      'context del planificador',
      'trapframe de cat',
      'context de cat',
    ]);
  });

  it('si nadie guarda los registros al entrar, el primero vuelve al principio', () => {
    const { estado, textos } = correr({ guardaAlEntrar: false }, 24);
    expect(textos[3]).toBe(
      'Entrar sin guardar los de shell → Nadie guarda los registros de shell. En su `trapframe` siguen los de la vez anterior.',
    );
    expect(textos.at(-1)).toBe(
      'Volver al modo usuario → `userret` pone las tablas de shell y repone sus registros desde el `trapframe`, y `sret` baja al modo usuario. El programa shell iba por shell+8 y se encuentra en shell+0, con otros valores en los registros.',
    );
    expect(estado.guardados).toEqual(['context de shell', 'context del planificador', 'context de cat']);
    expect(motor.invariantes.map(({ seCumple }) => seCumple(estado))).toEqual([false, true, true]);
    expect(motor.invariantes.map(({ exigible }) => exigible?.(estado))).toEqual([
      false,
      undefined,
      undefined,
    ]);
    expect(motor.invariantes[0]?.exigible?.(correr({}, 0).estado)).toBe(true);
  });
});

describe('quién puede hacer qué', () => {
  it('en modo usuario puede seguir el programa o saltar el reloj', () => {
    const { estado } = correr({}, 0);
    expect(motor.alternativas?.(estado)).toEqual([{ tipo: 'ejecuta' }, { tipo: 'tic' }]);
    expect(motor.siguiente(estado)).toEqual({ tipo: 'ejecuta' });
    expect(motor.siguiente(correr({}, 2).estado)).toEqual({ tipo: 'tic' });
  });

  it('dentro del núcleo solo se puede seguir, y el planificador elige entre los listos', () => {
    expect(motor.alternativas?.(correr({}, 3).estado)).toEqual([{ tipo: 'sigue' }]);
    const tres = correr({ procesos: ['a', 'b', 'c'] }, 8).estado;
    expect(motor.alternativas?.(tres)).toEqual([
      { tipo: 'elige', pid: 1 },
      { tipo: 'elige', pid: 2 },
      { tipo: 'elige', pid: 3 },
    ]);
    expect(motor.siguiente(tres)).toEqual({ tipo: 'elige', pid: 2 });
  });

  it('por turnos, después del último vuelve a tocarle al primero', () => {
    const elegidos: number[] = [];
    let estado = motor.iniciar({ ...base, procesos: ['a', 'b', 'c'], porTurno: 1 });
    for (let paso = 0; paso < 44; paso += 1) {
      const accion = motor.siguiente(estado);
      if (accion === null) break;
      if (accion.tipo === 'elige') elegidos.push(accion.pid);
      estado = motor.reducir(estado, accion).estado;
    }
    expect(elegidos).toEqual([2, 3, 1, 2]);
  });

  it('se puede volver a elegir al que acaba de dejarlo', () => {
    const estado = aplicar(
      correr({}, 8).estado,
      { tipo: 'elige', pid: 1 },
      { tipo: 'sigue' },
      { tipo: 'sigue' },
      { tipo: 'sigue' },
    );
    expect(valor(estado, 'procesador/pc')).toBe('shell+8');
    expect(estado.fase).toBe('usuario');
  });

  it.each<[string, number, Accion, string]>([
    [
      'reloj dentro del núcleo',
      3,
      { tipo: 'tic' },
      'Dentro del núcleo, xv6 no cede el turno en estos pasos. El reloj tendrá que esperar.',
    ],
    [
      'programa dentro del núcleo',
      3,
      { tipo: 'ejecuta' },
      'Ahora ejecuta el núcleo. Ningún programa puede avanzar.',
    ],
    [
      'seguir en modo usuario',
      0,
      { tipo: 'sigue' },
      'El núcleo no está ejecutando nada. Está esperando a que salte el reloj.',
    ],
    ['seguir sin elegir', 8, { tipo: 'sigue' }, 'El planificador tiene que elegir antes a quién le toca.'],
    [
      'elegir fuera de tiempo',
      0,
      { tipo: 'elige', pid: 2 },
      'El planificador no está en marcha, y no puede elegir a nadie.',
    ],
    ['elegir a quien no existe', 8, { tipo: 'elige', pid: 9 }, 'No hay ningún proceso 9.'],
  ])('no cambia nada con %s', (_, pasos, accion, texto) => {
    const { estado } = correr({}, pasos);
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    expect(despues).toBe(estado);
    expect(sucesos.map((suceso) => motor.narrar(suceso))).toEqual([{ texto }]);
  });

  it('describe también lo que no se puede hacer', () => {
    const { estado } = correr({}, 0);
    expect(motor.describir({ tipo: 'elige', pid: 9 }, estado)).toBe('Elegir al proceso 9, que no existe');
    expect(motor.describir({ tipo: 'sigue' }, estado)).toBe('El núcleo no tiene nada que hacer');
    expect(motor.describir({ tipo: 'sigue' }, correr({}, 8).estado)).toBe(
      'El núcleo no tiene nada que hacer',
    );
    expect(motor.describir({ tipo: 'ejecuta' }, correr({}, 3).estado)).toBe('Ningún programa puede avanzar');
  });
});

describe('las piezas', () => {
  it('son el procesador, el planificador y los procesos', () => {
    const { estado } = correr({}, 0);
    expect(motor.piezas(estado)).toEqual(['procesador', 'proceso-1', 'proceso-2', 'planificador']);
    expect(motor.examinar(estado, 'procesador')).toEqual({
      id: 'procesador',
      padre: null,
      nombre: 'El procesador',
      valor: 'modo usuario, con shell',
      explicacion:
        'Tiene un solo juego de registros para todos. Usa las tablas de páginas de shell, y solo ve su memoria.',
      partes: ['procesador/pc', 'procesador/sp', 'procesador/ra', 'procesador/s0', 'procesador/a0'],
      relaciones: [],
    });
    expect(motor.examinar(estado, 'proceso-1')).toEqual({
      id: 'proceso-1',
      padre: null,
      nombre: 'Proceso shell',
      termino: 'proceso',
      valor: 'en ejecución',
      explicacion: 'Lo que el núcleo guarda para poder pararlo y seguirlo.',
      partes: ['proceso-1/trapframe', 'proceso-1/context'],
      relaciones: [],
    });
    expect(motor.examinar(estado, 'proceso-2')?.valor).toBe('listo');
    expect(motor.examinar(estado, 'planificador')).toEqual({
      id: 'planificador',
      padre: null,
      nombre: 'El planificador',
      termino: 'planificador',
      valor: 'parado',
      explicacion:
        'Un hilo del núcleo con su propia pila, uno por procesador. Decide quién sigue y no es de ningún proceso.',
      partes: ['planificador/context'],
      relaciones: [],
    });
    expect(motor.examinar(correr({}, 8).estado, 'planificador')?.valor).toBe('en marcha');
  });

  it('enseñan los registros del procesador, que cambian de dueño', () => {
    const { estado } = correr({}, 1);
    const lee = (id: string): unknown => {
      const {
        nombre,
        padre,
        valor: cuanto,
        explicacion,
        termino,
      } = motor.examinar(estado, `procesador/${id}`) ?? {};
      return { nombre, padre, cuanto, explicacion, termino };
    };
    expect(['pc', 'sp', 'ra', 's0', 'a0'].map(lee)).toEqual([
      {
        nombre: '`pc`',
        padre: 'procesador',
        cuanto: 'shell+4',
        termino: 'contador-de-programa',
        explicacion: 'La siguiente instrucción.',
      },
      {
        nombre: '`sp`',
        padre: 'procesador',
        cuanto: 'pila de shell',
        termino: 'puntero-de-pila',
        explicacion: 'La cima de la pila que se está usando.',
      },
      {
        nombre: '`ra`',
        padre: 'procesador',
        cuanto: 'main de shell',
        termino: 'direccion-de-vuelta',
        explicacion: 'Adónde se vuelve al acabar la función.',
      },
      {
        nombre: '`s0`',
        padre: 'procesador',
        cuanto: 'dato de shell',
        termino: 'registro-preservado',
        explicacion: 'Uno de los doce que toda función devuelve como los encontró. `swtch` los guarda.',
      },
      {
        nombre: '`a0`',
        padre: 'procesador',
        cuanto: '1',
        termino: 'registro',
        explicacion: 'Uno de los que cualquier función puede pisar. `swtch` no lo guarda.',
      },
    ]);
    const dentro = correr({}, 5).estado;
    expect(['pc', 'sp', 'ra', 's0', 'a0'].map((id) => valor(dentro, `procesador/${id}`))).toEqual([
      'usertrap',
      'pila del núcleo para shell',
      'usertrap de shell',
      'dato del núcleo por shell',
      'cosas del núcleo',
    ]);
    expect(motor.examinar(dentro, 'procesador')).toMatchObject({
      valor: 'modo privilegiado, por shell',
      explicacion:
        'Tiene un solo juego de registros para todos. Usa las tablas del núcleo, y ve toda la memoria.',
    });
    expect(motor.examinar(correr({}, 3).estado, 'procesador')?.explicacion).toBe(
      'Tiene un solo juego de registros para todos. Ya está en modo privilegiado, pero todavía usa las tablas de shell.',
    );
    const enMedio = correr({}, 8).estado;
    expect(motor.examinar(enMedio, 'procesador')?.valor).toBe('modo privilegiado, con el planificador');
    expect(valor(enMedio, 'procesador/sp')).toBe('pila del planificador');
    expect(valor(enMedio, 'procesador/pc')).toBe('scheduler');
  });

  it('enseñan lo guardado y dicen si está al día', () => {
    const { estado } = correr({}, 4);
    expect(motor.examinar(estado, 'proceso-1/trapframe')).toEqual({
      id: 'proceso-1/trapframe',
      padre: 'proceso-1',
      nombre: '`trapframe` de shell',
      valor: 'pc shell+8, a0 2',
      explicacion:
        'Los registros del programa, tal como estaban al entrar en el núcleo por última vez. Son 31, más la dirección de la siguiente instrucción.',
      partes: [],
      relaciones: [
        {
          tipo: 'copia',
          hacia: 'procesador',
          explicacion: 'De aquí saldrán los registros cuando shell vuelva al modo usuario.',
        },
      ],
    });
    expect(motor.examinar(correr({}, 7).estado, 'proceso-1/context')).toEqual({
      id: 'proceso-1/context',
      padre: 'proceso-1',
      nombre: '`context` de shell',
      valor: 'ra yield de shell, sp pila del núcleo para shell',
      explicacion:
        'Los registros del núcleo cuando dejó de trabajar para shell. Son catorce, los que una función tiene que conservar.',
      partes: [],
      relaciones: [],
    });
    expect(valor(estado, 'proceso-2/context')).toBe('ra forkret, sp pila del núcleo para cat');
    expect(motor.examinar(estado, 'planificador/context')).toEqual({
      id: 'planificador/context',
      padre: 'planificador',
      nombre: '`context` del planificador',
      valor: 'ra scheduler, sp pila del planificador',
      explicacion: 'Los catorce registros con los que el planificador seguirá su bucle.',
      partes: [],
      relaciones: [],
    });
  });

  it('no existen con otro nombre', () => {
    const { estado } = correr({}, 0);
    for (const id of [
      'proceso-3',
      'proceso-0',
      'proceso-1/otro',
      'procesador/t0',
      'planificador/x',
      'nada',
      'proceso-3/context',
    ])
      expect(motor.examinar(estado, id)).toBeNull();
  });
});

describe('la configuración', () => {
  it('admite de uno a cuatro procesos y pone nombre a los que no lo tienen', () => {
    const nombres = (procesos: readonly string[]): readonly string[] =>
      motor.iniciar({ ...base, procesos }).procesos.map(({ nombre }) => nombre);
    expect(nombres([])).toEqual(['proceso']);
    expect(nombres(['a', ' ', 'c', 'd', 'e'])).toEqual(['a', 'proceso', 'c', 'd']);
    expect(motor.iniciar({ ...base, porTurno: -3 }).porTurno).toBe(0);
    expect(motor.iniciar({ ...base, porTurno: 2.7 }).porTurno).toBe(2);
    expect(motor.iniciar({ ...base, porTurno: Number.NaN }).porTurno).toBe(0);
  });
});

describe('lo que descubre cada escena', () => {
  it.each([
    ['un-cambio', 2, 'trapframe de shell, context de shell, context del planificador'],
    ['entre-dos', 2, 'pila del planificador'],
    ['sin-guardar', 1, 'shell+0'],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const escena = escenarios.find((candidata) => candidata.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });
});

describe('lo que da la vuelta a las respuestas', () => {
  const contestar = (
    id: string,
    ...registros: readonly Partial<Estado['registros']>[]
  ): number | undefined => {
    const prediccion = escenarios.find((escena) => escena.id === id)?.prediccion;
    const inicial = motor.iniciar(base);
    const [primero, segundo] = registros.map((cambio) => ({
      estado: { ...inicial, registros: { ...inicial.registros, ...cambio } },
      terminada: false,
    }));
    if (prediccion === undefined || primero === undefined) return undefined;
    if (prediccion.segun === 'esta-historia') return prediccion.correcta([primero]);
    return prediccion.segun === 'las-dos-historias' && segundo !== undefined
      ? prediccion.correcta([primero, segundo])
      : undefined;
  };

  it('la pila del planificador, según de quién sea', () => {
    expect(contestar('entre-dos', { sp: 'pila del núcleo para shell' })).toBe(0);
    expect(contestar('entre-dos', { sp: 'pila del núcleo para cat' })).toBe(1);
    expect(contestar('entre-dos', { sp: 'pila del planificador' })).toBe(2);
  });

  it('por dónde sigue shell, según dónde aparezca', () => {
    expect(contestar('sin-guardar', { pc: 'shell+8' }, { pc: 'shell+8' })).toBe(0);
    expect(contestar('sin-guardar', { pc: 'shell+8' }, { pc: 'shell+0' })).toBe(1);
    expect(contestar('sin-guardar', { pc: 'shell+8' }, { pc: 'cat+8' })).toBe(2);
  });
});

describe('lo que se cumple siempre', () => {
  const { estado } = correr({}, 1);
  const [, unoSolo, susTablas] = motor.invariantes;

  it('se rompe si hay dos procesos fuera de la lista', () => {
    expect(unoSolo?.seCumple(estado)).toBe(true);
    const dosFuera = {
      ...estado,
      procesos: estado.procesos.map((proceso) => ({ ...proceso, listo: false })),
    };
    expect(unoSolo?.seCumple(dosFuera)).toBe(false);
  });

  it('se rompe si un programa corre con las tablas de otro', () => {
    expect(susTablas?.seCumple(estado)).toBe(true);
    expect(susTablas?.seCumple({ ...estado, tablas: 2 })).toBe(false);
  });
});

describe('las piezas que cita cada paso', () => {
  const citadas = (configuracion: Partial<Configuracion>, pasos: number): readonly string[] => {
    const { estado } = correr(configuracion, pasos);
    const accion = motor.siguiente(estado);
    if (accion === null) return [];
    return motor.reducir(estado, accion).sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? []);
  };

  it('son las que han cambiado', () => {
    expect(citadas({}, 0)).toContain('procesador/a0');
    expect(citadas({}, 3)).toContain('proceso-1/trapframe');
    expect(citadas({}, 3)).not.toContain('proceso-2');
  });

  it('no hay ninguna si no ha pasado nada', () => {
    const { sucesos } = motor.reducir(motor.iniciar(base), { tipo: 'sigue' });
    expect(sucesos.map((suceso) => 'piezas' in motor.narrar(suceso))).toEqual([false]);
  });

  it('el planificador solo ofrece los que están listos', () => {
    const { estado } = correr({}, 8);
    expect(estado.fase).toBe('planificador');
    const solo = { ...estado, procesos: estado.procesos.map((una) => ({ ...una, listo: una.pid === 2 })) };
    if (motor.alternativas === undefined) throw new Error('El motor no dice qué se puede elegir');
    expect(motor.alternativas(solo)).toEqual([{ tipo: 'elige', pid: 2 }]);
  });
});
