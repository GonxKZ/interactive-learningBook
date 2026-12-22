import { describe, expect, it } from 'vitest';
import { darPaso, iniciarEjecucion, type Paso } from './ejecucion.ts';
import type { Ejecucion, IdEvento } from './grafo.ts';
import {
  aristasDe,
  cicloMasCorto,
  filaSeqCst,
  hayCiclo,
  type Arista,
  type PorQue,
  type Regla,
} from './ordenes.ts';
import type { Instruccion, Operando, Orden, Programa } from './programa.ts';
import { releyendoLoSuyo } from './programas.ts';

// ------------------------------------------------------------------ Cómo se escriben los programas

const guardar = (variable: string, valor: Operando, orden: Orden = 'relaxed'): Instruccion => ({
  tipo: 'guardar',
  variable,
  valor,
  orden,
});
const cargar = (variable: string, registro: string, orden: Orden = 'relaxed'): Instruccion => ({
  tipo: 'cargar',
  variable,
  registro,
  orden,
});
const sumar = (variable: string, orden: Orden = 'relaxed', registro = 's'): Instruccion => ({
  tipo: 'sumar',
  variable,
  operando: 1,
  registro,
  orden,
});
const valla = (orden: Orden): Instruccion => ({ tipo: 'valla', orden });
const si = (registro: string, igual: number, instruccion: Instruccion): Instruccion => ({
  ...instruccion,
  si: { registro, igual },
});
const conHilos = (...hilos: readonly (readonly Instruccion[])[]): Programa => ({
  variables: ['x', 'y', 'z'].map((nombre) => ({ nombre, atomica: true })),
  hilos,
});

/** `x0` es el valor con que empieza `x`; `1.2`, lo que hace la segunda línea del primer hilo. */
const idDe = (breve: string): IdEvento =>
  /^\d/u.test(breve)
    ? `hilo-${breve.replace('.', '/linea-')}`
    : `variable-${breve.replace(/0$/u, '')}/inicial`;

const breve = (id: IdEvento): string =>
  id.replace(/hilo-(\d+)\/linea-(\d+)/u, '$1.$2').replace('#escribe', 'w');

/** Una historia escrita como «hilo, de dónde lee o detrás de qué escribe»: `['1 x0', '2 1.1', '2']`. */
function seguir(programa: Programa, regla: Regla, pasos: readonly string[]): Ejecucion {
  return pasos.reduce((ejecucion, texto) => {
    const [hilo = '', con] = texto.split(' ');
    const paso: Paso = { hilo: Number(hilo), con: con === undefined ? null : idDe(con) };
    const dado = darPaso(programa, regla, ejecucion, paso);
    if (dado === null) throw new Error(`con ${regla} no se puede dar el paso «${texto}»`);
    return dado.ejecucion;
  }, iniciarEjecucion(programa));
}

const escribir = ({ desde, hasta, porque, mediante }: Arista): string =>
  `${breve(desde)} → ${breve(hasta)} ${porque}${mediante === undefined ? '' : ` por ${mediante.map(breve).join(' y ')}`}`;

const ordena = (regla: Regla, programa: Programa, pasos: readonly string[]): readonly string[] =>
  aristasDe(regla, programa, seguir(programa, regla, pasos))
    .map(escribir)
    .sort();

/** Con un solo hilo todo lee lo último que ha escrito él mismo, así que basta el programa. */
function ordenaUnHilo(regla: Regla, ...lineas: readonly Instruccion[]): readonly string[] {
  const programa = conHilos(lineas);
  let ejecucion = iniciarEjecucion(programa);
  for (let vueltas = 0; vueltas < lineas.length; vueltas += 1) {
    const { modificaciones } = ejecucion;
    const linea = lineas[ejecucion.hilos[0]?.siguiente ?? lineas.length];
    if (linea === undefined) break;
    const con = 'variable' in linea ? (modificaciones[linea.variable]?.at(-1) ?? null) : null;
    const dado = darPaso(programa, regla, ejecucion, { hilo: 1, con });
    if (dado === null) throw new Error(`no se puede dar el paso ${vueltas + 1}`);
    ({ ejecucion } = dado);
  }
  return aristasDe(regla, programa, ejecucion).map(escribir).sort();
}

// ------------------------------------------------------------------------- Dos escriben y miran

/** Cada hilo escribe en una variable y mira la otra. El primero no ve al segundo, y el segundo sí lo ve. */
const cruzados = (escritura: Orden, lectura: Orden): Programa =>
  conHilos(
    [guardar('x', 1, escritura), cargar('y', 'r1', lectura)],
    [guardar('y', 1, escritura), cargar('x', 'r2', lectura)],
  );
const PRIMERO_EL_UNO = ['1 x0', '1 y0', '2 y0', '2 1.1'];
const LO_QUE_SE_LEE = ['1.1 → 2.2 lee-de', '1.2 → 2.1 lee-antes'];
/** Cada hilo respeta el orden de sus dos líneas, y cada regla tiene su motivo. */
const enFila = (porque: PorQue): readonly string[] => [
  `1.1 → 1.2 ${porque}`,
  '1.1 → 2.2 lee-de',
  '1.2 → 2.1 lee-antes',
  `2.1 → 2.2 ${porque}`,
];

const conVallas = (orden: Orden): Programa =>
  conHilos(
    [guardar('x', 1), valla(orden), cargar('y', 'r1')],
    [guardar('y', 1), valla(orden), cargar('x', 'r2')],
  );
const PRIMERO_EL_UNO_CON_VALLAS = ['1 x0', '1', '1 y0', '2 y0', '2', '2 1.1'];

describe('escribir en una variable y mirar la otra', () => {
  it.each<[Regla, PorQue]>([
    ['cpp', 'programa'],
    ['norma', 'programa'],
    ['x86', 'lleva-lock'],
    ['armv8', 'libera-y-adquiere'],
  ])('con seq_cst, %s lo pone todo en fila por «%s»', (regla, porque) => {
    expect(ordena(regla, cruzados('seq_cst', 'seq_cst'), PRIMERO_EL_UNO)).toEqual(enFila(porque));
  });

  it.each([
    { regla: 'cpp', aristas: [] },
    { regla: 'norma', aristas: [] },
    { regla: 'sc', aristas: [] },
    { regla: 'x86', aristas: LO_QUE_SE_LEE },
    { regla: 'armv8', aristas: enFila('libera-y-adquiere') },
  ] as const)('con release y acquire, $regla ordena $aristas', ({ regla, aristas }) => {
    expect(ordena(regla, cruzados('release', 'acquire'), PRIMERO_EL_UNO)).toEqual(aristas);
  });

  it('con relaxed, ninguna máquina ordena lo que hace un hilo', () => {
    for (const regla of ['x86', 'armv8'] as const) {
      expect(ordena(regla, cruzados('relaxed', 'relaxed'), PRIMERO_EL_UNO), regla).toEqual(LO_QUE_SE_LEE);
    }
  });

  it('en x86 basta con que la escritura sea seq_cst, porque es la que lleva el `xchg`', () => {
    expect(ordena('x86', cruzados('seq_cst', 'acquire'), PRIMERO_EL_UNO)).toEqual(enFila('lleva-lock'));
    expect(ordena('x86', cruzados('release', 'seq_cst'), PRIMERO_EL_UNO)).toEqual(LO_QUE_SE_LEE);
  });

  it.each(['cpp', 'norma'] as const)('con vallas seq_cst, %s ordena las vallas y nada más', (regla) => {
    expect(ordena(regla, conVallas('seq_cst'), PRIMERO_EL_UNO_CON_VALLAS)).toEqual([
      '1.2 → 2.2 lee-antes por 1.3 y 2.1',
    ]);
    expect(ordena(regla, conVallas('acq_rel'), PRIMERO_EL_UNO_CON_VALLAS)).toEqual([]);
  });

  it('una valla seq_cst ordena lo de delante con lo de detrás en las dos máquinas', () => {
    const esperado = ['1.1 → 1.3 valla', '1.1 → 2.3 lee-de', '1.3 → 2.1 lee-antes', '2.1 → 2.3 valla'];
    expect(ordena('x86', conVallas('seq_cst'), PRIMERO_EL_UNO_CON_VALLAS)).toEqual(esperado);
    expect(ordena('armv8', conVallas('seq_cst'), PRIMERO_EL_UNO_CON_VALLAS)).toEqual(esperado);
  });

  it('una valla más floja no separa la escritura de la lectura en x86, y en ARMv8 sí, menos la de acquire', () => {
    const sinElPrograma = ['1.1 → 2.3 lee-de', '1.3 → 2.1 lee-antes'];
    const deX86 = (orden: Orden) => ordena('x86', conVallas(orden), PRIMERO_EL_UNO_CON_VALLAS);
    const deArm = (orden: Orden) => ordena('armv8', conVallas(orden), PRIMERO_EL_UNO_CON_VALLAS);
    expect(deX86('acq_rel')).toEqual(sinElPrograma);
    expect(deArm('acquire')).toEqual(sinElPrograma);
    expect(deArm('release')).toContain('1.1 → 1.3 valla');
  });
});

// ------------------------------------------------------------------------------- Lo que pide C++

describe('la fila de las operaciones seq_cst en C++', () => {
  it('cuenta lo que ocurre antes pasando por otra variable', () => {
    const programa = conHilos(
      [guardar('x', 1, 'seq_cst'), guardar('y', 1, 'release')],
      [cargar('y', 'r1', 'acquire'), cargar('z', 'r2', 'seq_cst')],
    );
    const pasos = ['1 x0', '1 y0', '2 1.2', '2 z0'];
    expect(ordena('cpp', programa, pasos)).toEqual(['1.1 → 2.2 ocurre-antes']);
    expect(ordena('norma', programa, pasos)).toEqual(['1.1 → 2.2 ocurre-antes']);
  });

  it('RC11 no la cuenta si la sincronización va por la misma variable, y la norma sí', () => {
    const porLaDeAntes = conHilos(
      [guardar('x', 1, 'seq_cst'), guardar('x', 2, 'release')],
      [cargar('x', 'r1', 'acquire'), cargar('z', 'r2', 'seq_cst')],
    );
    const porLaDeDespues = conHilos(
      [guardar('x', 1, 'seq_cst'), guardar('y', 1, 'release')],
      [cargar('y', 'r1', 'acquire'), cargar('y', 'r2', 'seq_cst')],
    );
    for (const [programa, pasos] of [
      [porLaDeAntes, ['1 x0', '1 1.1', '2 1.2', '2 z0']],
      [porLaDeDespues, ['1 x0', '1 y0', '2 1.2', '2 1.2']],
    ] as const) {
      expect(ordena('cpp', programa, pasos)).toEqual([]);
      expect(ordena('norma', programa, pasos)).toEqual(['1.1 → 2.2 ocurre-antes']);
    }
  });

  it('ninguna de las dos la cuenta si entre la seq_cst y la sincronización no hay nada', () => {
    const programa = conHilos(
      [guardar('y', 1, 'seq_cst')],
      [cargar('y', 'r1', 'acquire'), cargar('z', 'r2', 'seq_cst')],
    );
    const pasos = ['1 y0', '2 1.1', '2 z0'];
    expect(ordena('cpp', programa, pasos)).toEqual([]);
    expect(ordena('norma', programa, pasos)).toEqual([]);
  });

  it('dos lecturas del mismo valor quedan en fila si una ocurre antes que la otra', () => {
    const programa = conHilos(
      [cargar('x', 'r1', 'seq_cst'), guardar('y', 1, 'release')],
      [cargar('y', 'r2', 'acquire'), cargar('x', 'r3', 'seq_cst')],
    );
    expect(ordena('cpp', programa, ['1 x0', '1 y0', '2 1.2', '2 x0'])).toEqual(['1.1 → 2.2 ocurre-antes']);
    expect(ordena('cpp', programa, ['1 x0', '1 y0', '2 y0', '2 x0'])).toEqual([]);
  });

  it('leer algo posterior a una escritura seq_cst solo cuenta para la norma (LWG 3941)', () => {
    const programa = conHilos(
      [guardar('x', 1, 'seq_cst')],
      [cargar('x', 'r1', 'seq_cst')],
      [guardar('x', 2)],
    );
    const pasos = ['1 x0', '3 1.1', '2 3.1'];
    expect(ordena('cpp', programa, pasos)).toEqual([]);
    expect(ordena('norma', programa, pasos)).toEqual(['1.1 → 2.1 lee-algo-posterior']);
  });

  it('entre dos vallas cuenta lo que se lee, aunque los accesos sean relaxed', () => {
    const programa = conHilos([valla('seq_cst'), guardar('x', 1)], [cargar('x', 'r1'), valla('seq_cst')]);
    const pasos = ['1', '1 x0', '2 1.2', '2'];
    expect(ordena('cpp', programa, pasos)).toEqual(['1.1 → 2.2 lee-de por 1.2 y 2.1']);
    expect(ordena('norma', programa, pasos)).toEqual(['1.1 → 2.2 lee-de por 1.2 y 2.1']);
  });

  it('la norma pone una seq_cst antes que la valla que sigue a quien la lee; RC11, no', () => {
    const programa = conHilos([guardar('x', 1, 'seq_cst')], [cargar('x', 'r1'), valla('seq_cst')]);
    expect(ordena('cpp', programa, ['1 x0', '2 1.1', '2'])).toEqual([]);
    expect(ordena('norma', programa, ['1 x0', '2 1.1', '2'])).toEqual(['1.1 → 2.2 lee-de por 1.1 y 2.1']);
  });

  it('la norma solo compara los accesos atómicos', () => {
    const programa: Programa = {
      variables: [
        { nombre: 'd', atomica: false },
        { nombre: 'y', atomica: true },
      ],
      hilos: [
        [valla('seq_cst'), { tipo: 'guardar', variable: 'd', valor: 1 }, guardar('y', 1, 'release')],
        [cargar('y', 'r1', 'acquire'), { tipo: 'cargar', variable: 'd', registro: 'r2' }, valla('seq_cst')],
      ],
    };
    const pasos = ['1', '1 d0', '1 y0', '2 1.3', '2 1.2', '2'];
    expect(ordena('norma', programa, pasos)).toEqual([
      '1.1 → 2.3 lee-de por 1.3 y 2.1',
      '1.1 → 2.3 ocurre-antes',
    ]);
    expect(ordena('cpp', programa, pasos)).toContain('1.1 → 2.3 lee-de por 1.2 y 2.2');
  });
});

describe('lo que dice una arista para que se pueda contar', () => {
  const buscar = (regla: Regla, programa: Programa, pasos: readonly string[], porque: PorQue) =>
    aristasDe(regla, programa, seguir(programa, regla, pasos)).find((arista) => arista.porque === porque);

  it('si la segunda solo lee, de qué escritura posterior: esa línea no sustituye nada', () => {
    const pasos = ['1 x0', '1 1.1', '2 y0', '2 2.1', '2 x0'];
    expect(buscar('norma', releyendoLoSuyo, pasos, 'lee-algo-posterior')).toEqual({
      desde: idDe('2.3'),
      hasta: idDe('1.2'),
      porque: 'lee-algo-posterior',
      valores: [
        { escritura: idDe('x0'), valor: 0 },
        { escritura: idDe('1.1'), valor: 1 },
      ],
    });
  });

  it('lo que ha escrito la primera, si escribe', () => {
    const programa = conHilos(
      [guardar('x', 1, 'seq_cst')],
      [cargar('x', 'r1', 'seq_cst')],
      [guardar('x', 2)],
    );
    const arista = buscar('norma', programa, ['1 x0', '3 1.1', '2 3.1'], 'lee-algo-posterior');
    expect(arista?.valores).toEqual([
      { escritura: idDe('1.1'), valor: 1 },
      { escritura: idDe('3.1'), valor: 2 },
    ]);
  });

  it('también entre dos vallas, donde ninguna de las dos tiene que ser seq_cst', () => {
    const programa = conHilos(
      [valla('seq_cst'), cargar('x', 'r1')],
      [cargar('x', 'r2'), valla('seq_cst')],
      [guardar('x', 1)],
    );
    const pasos = ['3 x0', '1', '1 x0', '2 3.1', '2'];
    for (const regla of ['cpp', 'norma'] as const) {
      expect(ordena(regla, programa, pasos), regla).toEqual(['1.1 → 2.2 lee-algo-posterior por 1.2 y 2.1']);
    }
  });

  it('no dice «así está escrito en su hilo» de dos líneas de hilos distintos', () => {
    const programa = conHilos(
      [valla('seq_cst'), guardar('y', 1, 'release')],
      [cargar('y', 'r1', 'acquire'), guardar('x', 1, 'seq_cst')],
    );
    expect(ordena('cpp', programa, ['1', '1 y0', '2 1.2', '2 x0'])).toContain(
      '1.1 → 2.2 ocurre-antes por 2.1 y 2.2',
    );
  });

  it.each<[string, readonly Instruccion[], PorQue, string]>([
    ['una carga', [cargar('x', 'r1', 'acquire'), cargar('y', 'r2')], 'adquiere', 'ldar'],
    ['una suma', [sumar('x', 'acquire'), cargar('y', 'r2')], 'adquiere', 'ldaxr'],
    ['un guardado', [guardar('x', 1), guardar('y', 1, 'release')], 'libera', 'stlr'],
    ['una suma que libera', [guardar('x', 1), sumar('y', 'release')], 'libera', 'stlxr'],
    ['una valla de carga', [cargar('x', 'r1'), valla('acquire'), guardar('y', 1)], 'valla', 'dmb ishld'],
    ['una valla entera', [cargar('x', 'r1'), valla('acq_rel'), guardar('y', 1)], 'valla', 'dmb ish'],
  ])('en ARMv8, la instrucción que lo impone: %s', (_, lineas, porque, instruccion) => {
    const programa = conHilos(lineas);
    let ejecucion = iniciarEjecucion(programa);
    for (const linea of lineas) {
      const con = 'variable' in linea ? idDe(`${linea.variable}0`) : null;
      ejecucion = darPaso(programa, 'armv8', ejecucion, { hilo: 1, con })?.ejecucion ?? ejecucion;
    }
    const suya = aristasDe('armv8', programa, ejecucion).find((arista) => arista.porque === porque);
    expect(suya?.instruccion).toBe(instruccion);
  });
});

describe('una fila posible', () => {
  it('es el orden en que se ven las operaciones, no el de los hilos', () => {
    const programa = cruzados('seq_cst', 'seq_cst');
    const filaDe = (pasos: readonly string[]) =>
      filaSeqCst('cpp', programa, seguir(programa, 'cpp', pasos)).map(breve);
    expect(filaDe(PRIMERO_EL_UNO)).toEqual(['1.1', '1.2', '2.1', '2.2']);
    expect(filaDe(['2 y0', '2 x0', '1 x0', '1 2.1'])).toEqual(['2.1', '2.2', '1.1', '1.2']);
  });

  it('deja fuera lo que no es seq_cst', () => {
    const programa = cruzados('seq_cst', 'acquire');
    const fila = filaSeqCst('cpp', programa, seguir(programa, 'cpp', PRIMERO_EL_UNO));
    expect(fila.map(breve)).toEqual(['1.1', '2.1']);
  });

  it('no hay ninguna si unas operaciones obligan a las otras en círculo', () => {
    // Ninguno ve al otro: eso pasa con relaxed, y con seq_cst daría la vuelta.
    const programa = cruzados('relaxed', 'relaxed');
    const { hilos, ...resto } = seguir(programa, 'cpp', ['1 x0', '1 y0', '2 y0', '2 x0']);
    const conSeqCst: Ejecucion = {
      ...resto,
      hilos: hilos.map((hilo) => ({
        ...hilo,
        eventos: hilo.eventos.map((evento) => ({ ...evento, orden: 'seq_cst' as const })),
      })),
    };
    expect(filaSeqCst('cpp', programa, conSeqCst)).toEqual([]);
  });

  it('es la de la regla elegida: con la norma, quien lee el valor viejo va delante de quien ya lee el nuevo', () => {
    // El hilo 2 lee el 0 de `x` después de que el 1 haya releído su propio 1 (LWG 3941).
    const pasos = ['1 x0', '1 1.1', '2 y0', '2 2.1', '2 x0', '1 2.1'];
    const fila = (regla: Regla) =>
      filaSeqCst(regla, releyendoLoSuyo, seguir(releyendoLoSuyo, regla, pasos)).map(breve);
    expect(fila('norma')).toEqual(['2.2', '2.3', '1.2', '1.3']);
    expect(fila('cpp')).toEqual(['1.2', '1.3', '2.2', '2.3']);
  });
});

// ----------------------------------------------------------------------------------- Las máquinas

describe('lo que un x86 respeta dentro de un hilo', () => {
  it('todo menos escribir y luego leer', () => {
    expect(ordenaUnHilo('x86', cargar('x', 'r1'), cargar('y', 'r2'))).toEqual(['1.1 → 1.2 en-orden']);
    expect(ordenaUnHilo('x86', cargar('x', 'r1'), guardar('y', 1))).toEqual(['1.1 → 1.2 en-orden']);
    expect(ordenaUnHilo('x86', guardar('x', 1), guardar('y', 1))).toEqual(['1.1 → 1.2 en-orden']);
    expect(ordenaUnHilo('x86', guardar('x', 1), cargar('y', 'r1'))).toEqual([]);
  });

  it('leer lo suyo del búfer no ordena nada', () => {
    expect(ordenaUnHilo('x86', guardar('x', 1), cargar('x', 'r1'))).toEqual([]);
  });

  it('una operación con `lock` no se adelanta ni deja que la adelanten', () => {
    expect(ordenaUnHilo('x86', sumar('x'), cargar('y', 'r1'))).toEqual(['1.1 → 1.2 lleva-lock']);
    expect(ordenaUnHilo('x86', guardar('x', 1), sumar('y'))).toEqual(['1.1 → 1.2 lleva-lock']);
    expect(ordenaUnHilo('x86', sumar('x'), sumar('y', 'relaxed', 't'))).toEqual(['1.1 → 1.2 lleva-lock']);
    // Aquí no hace falta el `lock`: esas parejas van siempre en orden.
    expect(ordenaUnHilo('x86', sumar('x'), guardar('y', 1))).toEqual(['1.1 → 1.2 en-orden']);
    expect(ordenaUnHilo('x86', cargar('x', 'r1'), sumar('y'))).toEqual(['1.1 → 1.2 en-orden']);
  });

  it('dos escrituras en la misma variable quedan en su orden, y lo que se lee antes también', () => {
    expect(ordenaUnHilo('x86', cargar('x', 'r1'), guardar('x', 1), guardar('x', 2))).toEqual([
      '1.1 → 1.2 en-orden',
      '1.1 → 1.2 lee-antes',
      '1.1 → 1.3 en-orden',
      '1.1 → 1.3 lee-antes',
      '1.2 → 1.3 en-orden',
      '1.2 → 1.3 escribe-antes',
    ]);
  });
});

describe('lo que un ARMv8 respeta dentro de un hilo', () => {
  it('nada, si no hay nada que lo pida', () => {
    for (const linea of [cargar('y', 'r2'), guardar('y', 1)]) {
      expect(ordenaUnHilo('armv8', cargar('x', 'r1'), linea)).toEqual([]);
      expect(ordenaUnHilo('armv8', guardar('x', 1), linea)).toEqual([]);
    }
  });

  it('`ldar` va antes que lo de detrás y `stlr`, después de lo de delante', () => {
    expect(ordenaUnHilo('armv8', cargar('x', 'r1', 'acquire'), cargar('y', 'r2'))).toEqual([
      '1.1 → 1.2 adquiere',
    ]);
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), cargar('y', 'r2', 'acquire'))).toEqual([]);
    expect(ordenaUnHilo('armv8', guardar('x', 1), guardar('y', 1, 'release'))).toEqual(['1.1 → 1.2 libera']);
    expect(ordenaUnHilo('armv8', guardar('x', 1, 'release'), guardar('y', 1))).toEqual([]);
    expect(ordenaUnHilo('armv8', guardar('x', 1, 'release'), cargar('y', 'r1'))).toEqual([]);
  });

  it('`dmb ishld` ordena las lecturas con lo de detrás, y `dmb ish`, todo', () => {
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), valla('acquire'), guardar('y', 1))).toEqual([
      '1.1 → 1.3 valla',
    ]);
    expect(ordenaUnHilo('armv8', guardar('x', 1), valla('acquire'), guardar('y', 1))).toEqual([]);
    expect(ordenaUnHilo('armv8', guardar('x', 1), valla('release'), guardar('y', 1))).toEqual([
      '1.1 → 1.3 valla',
    ]);
  });

  it('una escritura espera a la lectura que da su valor o que decide si se hace, y una lectura no', () => {
    const delRegistro = { registro: 'r1' };
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), guardar('y', delRegistro))).toEqual(['1.1 → 1.2 dato']);
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), si('r1', 0, guardar('y', 1)))).toEqual([
      '1.1 → 1.2 salto',
    ]);
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), si('r1', 0, cargar('y', 'r2')))).toEqual([]);
  });

  it('un salto cuenta para todo lo que viene detrás, también si la línea no se hace', () => {
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), si('r1', 1, guardar('y', 1)), guardar('z', 1))).toEqual([
      '1.1 → 1.3 salto',
    ]);
  });

  it('el valor es el de la última lectura que ha dejado algo en el registro', () => {
    expect(
      ordenaUnHilo('armv8', cargar('x', 'r1'), cargar('y', 'r1'), guardar('z', { registro: 'r1' })),
    ).toEqual(['1.2 → 1.3 dato']);
    expect(ordenaUnHilo('armv8', sumar('x', 'relaxed', 'r1'), guardar('y', { registro: 'r1' }))).toEqual([
      '1.1 → 1.1w programa',
      '1.1 → 1.2 dato',
    ]);
  });

  it('un bucle de espera es un salto que depende de lo que lee y de con qué lo compara', () => {
    const esperar: Instruccion = {
      tipo: 'esperar',
      variable: 'y',
      valor: { registro: 'r1' },
      orden: 'relaxed',
    };
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), esperar, guardar('z', 1))).toEqual([
      '1.1 → 1.3 salto',
      '1.2 → 1.3 salto',
    ]);
    const girar: Instruccion = { tipo: 'girar', variable: 'x', orden: 'relaxed' };
    expect(ordenaUnHilo('armv8', girar, guardar('y', 1))).toEqual(['1.1 → 1.1w programa', '1.1 → 1.2 salto']);
  });
});

describe('leer y escribir de una vez en ARMv8 son dos sucesos', () => {
  it('sin orden, solo van seguidos los dos suyos', () => {
    expect(ordenaUnHilo('armv8', sumar('x'), cargar('y', 'r1'))).toEqual(['1.1 → 1.1w programa']);
  });

  it('el acquire lo lleva la lectura y el release, la escritura', () => {
    expect(ordenaUnHilo('armv8', sumar('x', 'acquire'), guardar('y', 1))).toEqual([
      '1.1 → 1.1w programa',
      '1.1 → 1.2 adquiere',
    ]);
    expect(ordenaUnHilo('armv8', guardar('y', 1), sumar('x', 'release'))).toEqual([
      '1.1 → 1.2w libera',
      '1.2 → 1.2w programa',
    ]);
    expect(ordenaUnHilo('armv8', sumar('x', 'release'), cargar('y', 'r1', 'acquire'))).toEqual([
      '1.1 → 1.1w programa',
      '1.1w → 1.2 libera-y-adquiere',
    ]);
  });

  it('entre hilos, cada parte por su lado', () => {
    const programa = conHilos([sumar('x')], [sumar('x')]);
    expect(ordena('armv8', programa, ['1 x0', '2 1.1'])).toEqual([
      '1.1 → 1.1w programa',
      '1.1 → 2.1w lee-antes',
      '1.1w → 2.1 lee-de',
      '1.1w → 2.1w escribe-antes',
      '2.1 → 2.1w programa',
    ]);
  });
});

describe('lo que en ARMv8 se hereda de una escritura del propio hilo', () => {
  const delRegistro = { registro: 'r1' };

  it('quien la lee espera a lo que daba su valor, pero no al salto que la permitía', () => {
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), guardar('y', delRegistro), cargar('y', 'r2'))).toEqual([
      '1.1 → 1.2 dato',
      '1.1 → 1.3 lee-lo-suyo por 1.2 y 1.3',
    ]);
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), si('r1', 0, guardar('y', 1)), cargar('y', 'r2'))).toEqual(
      ['1.1 → 1.2 salto'],
    );
  });

  it('quien la sobrescribe espera a las dos cosas', () => {
    expect(ordenaUnHilo('armv8', cargar('x', 'r1'), guardar('y', delRegistro), guardar('y', 2))).toEqual([
      '1.1 → 1.2 dato',
      '1.1 → 1.3 sobrescribe por 1.2 y 1.3',
    ]);
    // La línea 3 ya depende del salto por estar detrás, y además lo hereda.
    expect(
      new Set(ordenaUnHilo('armv8', cargar('x', 'r1'), si('r1', 0, guardar('y', 1)), guardar('y', 2))),
    ).toEqual(new Set(['1.1 → 1.2 salto', '1.1 → 1.3 salto', '1.1 → 1.3 sobrescribe por 1.2 y 1.3']));
  });

  it('quien sobrescribe un `stlr` espera a todo lo que ese `stlr` tenía delante', () => {
    expect(ordenaUnHilo('armv8', guardar('x', 1), guardar('y', 1, 'release'), guardar('y', 2))).toEqual([
      '1.1 → 1.2 libera',
      '1.1 → 1.3 sobrescribe por 1.2 y 1.3',
    ]);
    expect(ordenaUnHilo('armv8', guardar('x', 1), guardar('y', 1, 'release'), guardar('z', 2))).toEqual([
      '1.1 → 1.2 libera',
    ]);
  });

  it('un `ldar` que lee lo que acaba de dejar su propio `stxr` va detrás de él', () => {
    expect(ordenaUnHilo('armv8', sumar('x'), cargar('x', 'r1', 'acquire'))).toEqual([
      '1.1 → 1.1w programa',
      '1.1w → 1.2 lee-de',
    ]);
    expect(ordenaUnHilo('armv8', sumar('x'), cargar('x', 'r1'))).toEqual(['1.1 → 1.1w programa']);
    expect(ordenaUnHilo('armv8', guardar('x', 1), cargar('x', 'r1', 'acquire'))).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------ Los ciclos

const flecha = (desde: IdEvento, hasta: IdEvento): Arista => ({ desde, hasta, porque: 'programa' });

describe('los ciclos', () => {
  it('no hay ninguno si dos caminos llegan al mismo sitio', () => {
    const rombo = [flecha('a', 'b'), flecha('a', 'c'), flecha('b', 'd'), flecha('c', 'd')];
    expect(hayCiclo(rombo)).toBe(false);
    expect(cicloMasCorto(rombo)).toBeNull();
    expect(hayCiclo([])).toBe(false);
    expect(cicloMasCorto([])).toBeNull();
  });

  it('se encuentra aunque se entre en él desde fuera', () => {
    const conEntrada = [flecha('a', 'b'), flecha('b', 'c'), flecha('c', 'b')];
    expect(hayCiclo(conEntrada)).toBe(true);
    expect(cicloMasCorto(conEntrada)).toEqual([flecha('b', 'c'), flecha('c', 'b')]);
  });

  it('de varios se da el más corto, y si empatan, el primero', () => {
    const largo = [flecha('a', 'b'), flecha('b', 'c'), flecha('c', 'a')];
    const corto = [flecha('d', 'e'), flecha('e', 'd')];
    const otro = [flecha('f', 'g'), flecha('g', 'f')];
    expect(cicloMasCorto([...largo, ...corto, ...otro])).toEqual(corto);
    expect(cicloMasCorto([...corto, ...largo])).toEqual(corto);
  });

  it('las dos mitades de una operación de ARMv8 se cuentan como una', () => {
    const lectura = 'hilo-1/linea-1';
    const escritura = `${lectura}#escribe`;
    const ciclo = [flecha(lectura, escritura), flecha(escritura, 'b'), flecha('b', lectura)];
    expect(cicloMasCorto(ciclo)).toEqual([flecha(lectura, 'b'), flecha('b', lectura)]);
  });
});
