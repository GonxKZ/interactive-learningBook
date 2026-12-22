import { describe, expect, it } from 'vitest';
import {
  CARRERA,
  darPaso,
  desenlace,
  iniciarEjecucion,
  opcionesDe,
  pasosPosibles,
  type Paso,
} from './ejecucion.ts';
import { explorar } from './exploracion.ts';
import type { Ejecucion, Evento } from './grafo.ts';
import type { Regla } from './ordenes.ts';
import type { Instruccion, Orden, Programa } from './programa.ts';

const atomicas = (...nombres: string[]) => nombres.map((nombre) => ({ nombre, atomica: true }));

const guardar = (variable: string, valor: number, orden?: Orden): Instruccion =>
  orden === undefined ? { tipo: 'guardar', variable, valor } : { tipo: 'guardar', variable, valor, orden };
const cargar = (variable: string, registro: string, orden?: Orden): Instruccion =>
  orden === undefined
    ? { tipo: 'cargar', variable, registro }
    : { tipo: 'cargar', variable, registro, orden };

const sb = (escritura: Orden, lectura: Orden): Programa => ({
  variables: atomicas('x', 'y'),
  hilos: [
    [guardar('x', 1, escritura), cargar('y', 'r1', lectura)],
    [guardar('y', 1, escritura), cargar('x', 'r2', lectura)],
  ],
});

const mpConDatos = (escritura: Orden, lectura: Orden): Programa => ({
  variables: [
    { nombre: 'datos', atomica: false },
    { nombre: 'bandera', atomica: true },
  ],
  hilos: [
    [guardar('datos', 42), guardar('bandera', 1, escritura)],
    [
      cargar('bandera', 'r1', lectura),
      { tipo: 'cargar', variable: 'datos', registro: 'r2', si: { registro: 'r1', igual: 1 } },
    ],
  ],
});

const iriw = (escritura: Orden, primera: Orden, segunda: Orden): Programa => ({
  variables: atomicas('x', 'y'),
  hilos: [
    [guardar('x', 1, escritura)],
    [guardar('y', 1, escritura)],
    [cargar('x', 'r1', primera), cargar('y', 'r2', segunda)],
    [cargar('y', 'r3', primera), cargar('x', 'r4', segunda)],
  ],
});

const finales = (programa: Programa) => explorar(programa, 'cpp')?.finales;

/** Da los pasos en orden, o falla en el primero que no se pueda dar. */
function dar(programa: Programa, pasos: readonly Paso[]): Ejecucion {
  return pasos.reduce<Ejecucion>((ejecucion, paso) => {
    const dado = darPaso(programa, 'cpp', ejecucion, paso);
    if (dado === null) throw new Error(`no se puede dar ${JSON.stringify(paso)}`);
    return dado.ejecucion;
  }, iniciarEjecucion(programa));
}

const paso = (hilo: number, con: string | null): Paso => ({ hilo, con });

/** El hilo 2 hace su primera línea detrás de lo que haya. */
function darEnOrden(programa: Programa, regla: Regla, ejecucion: Ejecucion): Ejecucion {
  const suyo = pasosPosibles(programa, regla, ejecucion).find((dado) => dado.paso.hilo === 2);
  if (suyo === undefined) throw new Error('el hilo 2 no puede avanzar');
  return suyo.ejecucion;
}

describe('qué finales deja ver el modelo de C++', () => {
  it('con órdenes relajados, los dos hilos de SB pueden leer cero; con seq_cst, no', () => {
    expect(finales(sb('relaxed', 'relaxed'))).toContain('r1 = 0, r2 = 0');
    expect(finales(sb('release', 'acquire'))).toContain('r1 = 0, r2 = 0');
    expect(finales(sb('seq_cst', 'seq_cst'))).not.toContain('r1 = 0, r2 = 0');
    expect(finales(sb('seq_cst', 'seq_cst'))).toEqual(['r1 = 0, r2 = 1', 'r1 = 1, r2 = 0', 'r1 = 1, r2 = 1']);
  });

  it('una bandera relajada deja una carrera sobre los datos; con release y acquire no la hay', () => {
    expect(finales(mpConDatos('relaxed', 'relaxed'))).toEqual([CARRERA, 'r1 = 0']);
    expect(finales(mpConDatos('release', 'acquire'))).toEqual(['r1 = 0', 'r1 = 1, r2 = 42']);
  });

  it('dos lectores con acquire pueden ver las escrituras en órdenes distintos; con seq_cst, no', () => {
    const distinto = 'r1 = 1, r2 = 0, r3 = 1, r4 = 0';
    expect(finales(iriw('release', 'acquire', 'acquire'))).toContain(distinto);
    expect(finales(iriw('seq_cst', 'seq_cst', 'seq_cst'))).not.toContain(distinto);
  });

  it('C++20 deja leer en desacuerdo a IRIW-acq-sc, el ejemplo de Lahav y otros', () => {
    expect(finales(iriw('seq_cst', 'acquire', 'seq_cst'))).toContain('r1 = 1, r2 = 0, r3 = 1, r4 = 0');
  });

  it('en 2+2W relajado las dos variables pueden quedarse con la primera escritura; con seq_cst, no', () => {
    const dosMasDos = (orden: Orden): Programa => ({
      variables: atomicas('x', 'y'),
      hilos: [
        [guardar('x', 1, orden), guardar('y', 2, orden)],
        [guardar('y', 1, orden), guardar('x', 2, orden)],
      ],
      observar: ['x', 'y'],
    });
    expect(finales(dosMasDos('relaxed'))).toContain('x = 1, y = 1');
    expect(finales(dosMasDos('seq_cst'))).not.toContain('x = 1, y = 1');
  });

  it('un hilo que ya ha leído 1 no vuelve a leer el 0 de antes', () => {
    const corr: Programa = {
      variables: atomicas('x'),
      hilos: [[guardar('x', 1, 'relaxed')], [cargar('x', 'r1', 'relaxed'), cargar('x', 'r2', 'relaxed')]],
    };
    expect(finales(corr)).toEqual(['r1 = 0, r2 = 0', 'r1 = 0, r2 = 1', 'r1 = 1, r2 = 1']);
  });

  it('sigue a RC11 y no deja que los dos hilos de LB lean 1', () => {
    const lb: Programa = {
      variables: atomicas('x', 'y'),
      hilos: [
        [cargar('x', 'r1', 'relaxed'), guardar('y', 1, 'relaxed')],
        [cargar('y', 'r2', 'relaxed'), guardar('x', 1, 'relaxed')],
      ],
    };
    expect(finales(lb)).not.toContain('r1 = 1, r2 = 1');
    expect(finales(lb)).toHaveLength(3);
  });

  it('dos vallas seq_cst impiden que SB lea dos ceros; dos vallas acq_rel, no', () => {
    const conVallas = (valla: Orden): Programa => ({
      variables: atomicas('x', 'y'),
      hilos: [
        [guardar('x', 1, 'relaxed'), { tipo: 'valla', orden: valla }, cargar('y', 'r1', 'relaxed')],
        [guardar('y', 1, 'relaxed'), { tipo: 'valla', orden: valla }, cargar('x', 'r2', 'relaxed')],
      ],
    });
    expect(finales(conVallas('seq_cst'))).not.toContain('r1 = 0, r2 = 0');
    expect(finales(conVallas('acq_rel'))).toContain('r1 = 0, r2 = 0');
  });

  it('dos hilos que suman tres veces con carga y almacenamiento relajados dejan como poco un 2', () => {
    const vuelta: Instruccion[] = [
      cargar('c', 'r', 'relaxed'),
      { tipo: 'guardar', variable: 'c', valor: { registro: 'r', mas: 1 }, orden: 'relaxed' },
    ];
    const contador: Programa = {
      variables: atomicas('c'),
      hilos: [
        [...vuelta, ...vuelta, ...vuelta],
        [...vuelta, ...vuelta, ...vuelta],
      ],
      observar: ['c'],
    };
    expect(finales(contador)).toEqual(['c = 2', 'c = 3', 'c = 4', 'c = 5', 'c = 6']);
  });

  it('un fetch_add relajado alarga la secuencia de liberación y la sincronización sigue', () => {
    const conSuma = (intermedio: Instruccion): Programa => ({
      variables: [
        { nombre: 'datos', atomica: false },
        { nombre: 'x', atomica: true },
      ],
      hilos: [
        [guardar('datos', 1), guardar('x', 1, 'release')],
        [intermedio],
        [
          cargar('x', 'r1', 'acquire'),
          { tipo: 'cargar', variable: 'datos', registro: 'r2', si: { registro: 'r1', igual: 2 } },
        ],
      ],
    });
    const suma = finales(conSuma({ tipo: 'sumar', variable: 'x', operando: 1, orden: 'relaxed' }));
    expect(suma).toContain('r1 = 2, r2 = 1');
    expect(suma).not.toContain(CARRERA);
    expect(finales(conSuma(guardar('x', 2, 'relaxed')))).toContain(CARRERA);
  });

  it('dos hilos que suman bajo el mismo mutex no compiten y acaban en 2', () => {
    const vuelta: Instruccion[] = [
      { tipo: 'bloquear', cerrojo: 'm' },
      cargar('n', 'r'),
      { tipo: 'guardar', variable: 'n', valor: { registro: 'r', mas: 1 } },
      { tipo: 'desbloquear', cerrojo: 'm' },
    ];
    const resultado = finales({
      variables: [{ nombre: 'n', atomica: false }],
      cerrojos: ['m'],
      hilos: [vuelta, vuelta],
      observar: ['n'],
    });
    expect(resultado).toEqual(['n = 2']);
  });

  it('dos cerrojos tomados en orden contrario pueden dejar a los dos hilos esperando', () => {
    const resultado = finales({
      variables: [],
      cerrojos: ['a', 'b'],
      hilos: [
        [
          { tipo: 'bloquear', cerrojo: 'a' },
          { tipo: 'bloquear', cerrojo: 'b' },
          { tipo: 'desbloquear', cerrojo: 'b' },
          { tipo: 'desbloquear', cerrojo: 'a' },
        ],
        [
          { tipo: 'bloquear', cerrojo: 'b' },
          { tipo: 'bloquear', cerrojo: 'a' },
          { tipo: 'desbloquear', cerrojo: 'a' },
          { tipo: 'desbloquear', cerrojo: 'b' },
        ],
      ],
    });
    expect(resultado).toContain('se quedan esperando');
    expect(resultado).toContain('terminan');
  });

  it('esperar a una bandera con acquire evita la carrera; con relaxed, no', () => {
    const conEspera = (orden: Orden): Programa => ({
      variables: [
        { nombre: 'datos', atomica: false },
        { nombre: 'listo', atomica: true },
      ],
      hilos: [
        [guardar('datos', 7), guardar('listo', 1, 'release')],
        [{ tipo: 'esperar', variable: 'listo', valor: 1, orden }, cargar('datos', 'r1')],
      ],
    });
    expect(finales(conEspera('acquire'))).toEqual(['r1 = 7']);
    expect(finales(conEspera('relaxed'))).toEqual([CARRERA]);
  });
});

describe('las vallas también sincronizan', () => {
  /** La bandera va relajada: solo las vallas pueden ordenar los datos. */
  const conVallas = (alEscribir: Orden, alLeer: Orden): Programa => ({
    variables: [
      { nombre: 'datos', atomica: false },
      { nombre: 'bandera', atomica: true },
    ],
    hilos: [
      [guardar('datos', 42), { tipo: 'valla', orden: alEscribir }, guardar('bandera', 1, 'relaxed')],
      [
        cargar('bandera', 'r1', 'relaxed'),
        { tipo: 'valla', orden: alLeer },
        { tipo: 'cargar', variable: 'datos', registro: 'r2', si: { registro: 'r1', igual: 1 } },
      ],
    ],
  });

  it('una de liberación y otra de adquisición publican los datos', () => {
    for (const alEscribir of ['release', 'acq_rel', 'seq_cst'] as const) {
      for (const alLeer of ['acquire', 'acq_rel', 'seq_cst'] as const) {
        expect(finales(conVallas(alEscribir, alLeer))).toEqual(['r1 = 0', 'r1 = 1, r2 = 42']);
      }
    }
  });

  it('si una de las dos va del revés, hay carrera', () => {
    expect(finales(conVallas('acquire', 'acquire'))).toEqual([CARRERA, 'r1 = 0']);
    expect(finales(conVallas('release', 'release'))).toEqual([CARRERA, 'r1 = 0']);
  });

  it('la flecha sale de la valla de liberación, no de la escritura', () => {
    const programa = conVallas('release', 'acquire');
    const antes = dar(programa, [
      paso(1, 'variable-datos/inicial'),
      paso(1, null),
      paso(1, 'variable-bandera/inicial'),
      paso(2, 'hilo-1/linea-3'),
    ]);
    expect(antes.hilos[1]?.eventos[0]).toMatchObject({ liberadores: ['hilo-1/linea-2'], sincronizaCon: [] });
    expect(darPaso(programa, 'cpp', antes, paso(2, null))?.evento.sincronizaCon).toEqual(['hilo-1/linea-2']);
  });
});

describe('con quién se sincroniza una lectura', () => {
  const conSuma = (orden: Orden): Programa => ({
    variables: atomicas('x'),
    hilos: [
      [guardar('x', 1, 'release')],
      [{ tipo: 'sumar', variable: 'x', operando: 1, orden }],
      [cargar('x', 'r1', 'acquire')],
    ],
  });
  const flechas = (orden: Orden): readonly string[] | undefined => {
    const programa = conSuma(orden);
    const ejecucion = dar(programa, [paso(1, 'variable-x/inicial'), paso(2, 'hilo-1/linea-1')]);
    return darPaso(programa, 'cpp', ejecucion, paso(3, 'hilo-2/linea-1'))?.evento.sincronizaCon;
  };

  it('con todas las liberaciones de la secuencia, si ninguna ocurre antes que otra', () => {
    expect(flechas('relaxed')).toEqual(['hilo-1/linea-1']);
    expect(flechas('release')?.toSorted()).toEqual(['hilo-1/linea-1', 'hilo-2/linea-1']);
  });

  it('solo con la última, si las otras ya ocurrían antes', () => {
    expect(flechas('acq_rel')).toEqual(['hilo-2/linea-1']);
  });

  it('con nadie si lo leído no lleva ninguna liberación, ni en una máquina', () => {
    const sucesos = (escritura: Orden, regla: Regla): Evento | undefined => {
      const programa = sb(escritura, 'acquire');
      const inicio = iniciarEjecucion(programa);
      const [primero] = pasosPosibles(programa, regla, inicio);
      if (primero === undefined) throw new Error('el hilo 1 no puede empezar');
      return darPaso(programa, regla, darEnOrden(programa, regla, primero.ejecucion), {
        hilo: 2,
        con: 'hilo-1/linea-1',
      })?.evento;
    };
    expect(sucesos('relaxed', 'cpp')).toMatchObject({ leido: 1, liberadores: [], sincronizaCon: [] });
    expect(sucesos('release', 'armv8')).toMatchObject({ leido: 1, liberadores: [], sincronizaCon: [] });
    expect(sucesos('release', 'cpp')).toMatchObject({ leido: 1, liberadores: ['hilo-1/linea-1'] });
  });
});

describe('dónde se queda cada hilo', () => {
  it('un cerrojo giratorio solo da vueltas mientras lee un 1', () => {
    expect(
      finales({
        variables: [{ nombre: 'x', atomica: true, inicial: 2 }],
        hilos: [[{ tipo: 'girar', variable: 'x', orden: 'acquire' }]],
        observar: ['x'],
      }),
    ).toEqual(['x = 1']);
  });

  it('basta con que uno espere para siempre, aunque los demás terminen', () => {
    expect(
      finales({
        variables: atomicas('x', 'y'),
        hilos: [
          [{ tipo: 'esperar', variable: 'x', valor: 1, orden: 'relaxed' }],
          [guardar('y', 1, 'relaxed')],
        ],
      }),
    ).toEqual(['se quedan esperando']);
  });

  it('una escritura no lee, no libera nada si va relajada y no se sincroniza', () => {
    const programa = sb('relaxed', 'relaxed');
    const inicio = iniciarEjecucion(programa);
    expect(inicio.iniciales[0]).toEqual({
      id: 'variable-x/inicial',
      hilo: 0,
      linea: 0,
      clase: 'escritura',
      variable: 'x',
      orden: null,
      leido: null,
      escrito: 0,
      fuente: null,
      reloj: [0, 0],
      liberador: null,
      liberadores: [],
      sincronizaCon: [],
    });
    expect(darPaso(programa, 'cpp', inicio, paso(1, 'variable-x/inicial'))?.evento).toEqual({
      id: 'hilo-1/linea-1',
      hilo: 1,
      linea: 1,
      clase: 'escritura',
      variable: 'x',
      orden: 'relaxed',
      leido: null,
      escrito: 1,
      fuente: null,
      reloj: [1, 0],
      liberador: null,
      liberadores: [],
      sincronizaCon: [],
    });
  });
});

describe('paso a paso', () => {
  it('una lectura ofrece cada escritura que puede leer, empezando por la última', () => {
    const programa = sb('relaxed', 'relaxed');
    const ejecucion = dar(programa, [paso(1, 'variable-x/inicial'), paso(2, 'variable-y/inicial')]);
    expect(pasosPosibles(programa, 'cpp', ejecucion).map((dado) => dado.paso)).toEqual([
      paso(1, 'hilo-2/linea-1'),
      paso(1, 'variable-y/inicial'),
      paso(2, 'hilo-1/linea-1'),
      paso(2, 'variable-x/inicial'),
    ]);
  });

  it('un paso que no está entre los posibles no se da', () => {
    const programa = sb('seq_cst', 'seq_cst');
    const inicio = iniciarEjecucion(programa);
    expect(darPaso(programa, 'cpp', inicio, paso(3, null))).toBeNull();
    expect(darPaso(programa, 'cpp', inicio, paso(1, 'variable-y/inicial'))).toBeNull();
  });

  it('al encontrar una carrera se detiene y no enseña ningún valor', () => {
    const programa = mpConDatos('relaxed', 'relaxed');
    const ejecucion = dar(programa, [
      paso(1, 'variable-datos/inicial'),
      paso(1, 'variable-bandera/inicial'),
      paso(2, 'hilo-1/linea-2'),
    ]);
    const [ultimo, ...otros] = pasosPosibles(programa, 'cpp', ejecucion);
    expect(otros).toEqual([]);
    expect(ultimo?.paso).toEqual(paso(2, null));
    expect(ultimo?.evento.leido).toBeNull();
    const con = dar(programa, [
      paso(1, 'variable-datos/inicial'),
      paso(1, 'variable-bandera/inicial'),
      paso(2, 'hilo-1/linea-2'),
      paso(2, null),
    ]);
    expect(con.carrera).toEqual({ primera: 'hilo-1/linea-1', segunda: 'hilo-2/linea-2', variable: 'datos' });
    expect(pasosPosibles(programa, 'cpp', con)).toEqual([]);
    expect(desenlace(programa, con)).toBe(CARRERA);
  });
});

describe('por qué no', () => {
  it('quien se ha sincronizado con una escritura ya no puede leer el valor de antes', () => {
    const programa: Programa = {
      variables: atomicas('x', 'y'),
      hilos: [
        [guardar('x', 1, 'relaxed'), guardar('y', 1, 'release')],
        [cargar('y', 'r1', 'acquire'), cargar('x', 'r2', 'relaxed')],
      ],
    };
    const ejecucion = dar(programa, [
      paso(1, 'variable-x/inicial'),
      paso(1, 'variable-y/inicial'),
      paso(2, 'hilo-1/linea-2'),
    ]);
    expect(opcionesDe(programa, 'cpp', ejecucion, 2)).toEqual([
      { paso: paso(2, 'hilo-1/linea-1'), valor: 1, motivo: null },
      {
        paso: paso(2, 'variable-x/inicial'),
        valor: 0,
        motivo: {
          clase: 'tapada',
          por: 'hilo-1/linea-1',
          aviso: { de: 'hilo-1/linea-2', en: 'hilo-2/linea-1' },
        },
      },
    ]);
  });

  it('con seq_cst, los dos ceros de SB cerrarían la fila en círculo', () => {
    const programa = sb('seq_cst', 'seq_cst');
    const ejecucion = dar(programa, [
      paso(1, 'variable-x/inicial'),
      paso(2, 'variable-y/inicial'),
      paso(1, 'variable-y/inicial'),
    ]);
    const [, cero] = opcionesDe(programa, 'cpp', ejecucion, 2);
    expect(cero?.motivo).toEqual({
      clase: 'ciclo',
      aristas: [
        { desde: 'hilo-1/linea-1', hasta: 'hilo-1/linea-2', porque: 'programa' },
        {
          desde: 'hilo-1/linea-2',
          hasta: 'hilo-2/linea-1',
          porque: 'lee-antes',
        },
        { desde: 'hilo-2/linea-1', hasta: 'hilo-2/linea-2', porque: 'programa' },
        {
          desde: 'hilo-2/linea-2',
          hasta: 'hilo-1/linea-1',
          porque: 'lee-antes',
        },
      ],
    });
  });
});

describe('la letra de la norma', () => {
  // El ejemplo de Lahav y otros (2017, §4) que recoge el defecto LWG 3941.
  const programa: Programa = {
    variables: atomicas('x', 'y'),
    hilos: [
      [guardar('x', 1, 'release'), cargar('x', 'r1', 'seq_cst'), cargar('y', 'r2', 'seq_cst')],
      [guardar('y', 1, 'release'), cargar('y', 'r3', 'seq_cst'), cargar('x', 'r4', 'seq_cst')],
    ],
  };
  const raro = 'r1 = 1, r2 = 0, r3 = 1, r4 = 0';

  it('prohíbe un final que da cualquier x86 y que RC11 permite', () => {
    expect(explorar(programa, 'norma')?.finales).not.toContain(raro);
    expect(explorar(programa, 'cpp')?.finales).toContain(raro);
    expect(explorar(programa, 'x86')?.finales).toContain(raro);
  });
});

describe('lo mismo en una máquina', () => {
  const mp = (escritura: Orden, lectura: Orden): Programa => ({
    variables: atomicas('x', 'y'),
    hilos: [
      [guardar('x', 1, 'relaxed'), guardar('y', 1, escritura)],
      [cargar('y', 'r1', lectura), cargar('x', 'r2', 'relaxed')],
    ],
  });
  const vieja = 'r1 = 1, r2 = 0';

  it('el paso de mensaje relajado no falla nunca en x86 y sí en ARMv8, salvo con stlr y ldar', () => {
    expect(explorar(mp('relaxed', 'relaxed'), 'sc')?.finales).not.toContain(vieja);
    expect(explorar(mp('relaxed', 'relaxed'), 'x86')?.finales).not.toContain(vieja);
    expect(explorar(mp('relaxed', 'relaxed'), 'armv8')?.finales).toContain(vieja);
    expect(explorar(mp('release', 'acquire'), 'armv8')?.finales).not.toContain(vieja);
  });

  it('SB con release y acquire da dos ceros en x86, y en ARMv8 no, porque ldar espera a stlr', () => {
    const ceros = 'r1 = 0, r2 = 0';
    expect(explorar(sb('release', 'acquire'), 'x86')?.finales).toContain(ceros);
    expect(explorar(sb('release', 'acquire'), 'armv8')?.finales).not.toContain(ceros);
    expect(explorar(sb('relaxed', 'relaxed'), 'armv8')?.finales).toContain(ceros);
    expect(explorar(sb('seq_cst', 'seq_cst'), 'x86')?.finales).not.toContain(ceros);
  });

  it('IRIW: C++ deja que los dos lectores discrepen con acquire, y ARMv8 no', () => {
    const discrepan = 'r1 = 1, r2 = 0, r3 = 1, r4 = 0';
    expect(explorar(iriw('release', 'acquire', 'acquire'), 'cpp')?.finales).toContain(discrepan);
    expect(explorar(iriw('release', 'acquire', 'acquire'), 'armv8')?.finales).not.toContain(discrepan);
    expect(explorar(iriw('relaxed', 'relaxed', 'relaxed'), 'armv8')?.finales).toContain(discrepan);
    expect(explorar(iriw('relaxed', 'relaxed', 'relaxed'), 'x86')?.finales).not.toContain(discrepan);
  });
});
