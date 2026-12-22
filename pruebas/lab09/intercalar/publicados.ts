/**
 * Lo que dicen los artículos de cada prueba clásica: si un final se permite o no. Los programas están
 * copiados de la página que se cita; el motor tiene que estar de acuerdo con todos.
 */
import type { Regla } from '#dominio/laboratorios/lab09/intercalar/ordenes.ts';
import type { Instruccion, Orden, Programa } from '#dominio/laboratorios/lab09/intercalar/programa.ts';

const w = (variable: string, valor: number, orden: Orden): Instruccion => ({
  tipo: 'guardar',
  variable,
  valor,
  orden,
});
const r = (variable: string, registro: string, orden: Orden): Instruccion => ({
  tipo: 'cargar',
  variable,
  registro,
  orden,
});
const suma = (variable: string, registro: string, orden: Orden): Instruccion => ({
  tipo: 'sumar',
  variable,
  operando: 1,
  registro,
  orden,
});
const f = (orden: Orden): Instruccion => ({ tipo: 'valla', orden });
const programa = (nombres: string, hilos: Programa['hilos'], observar?: readonly string[]): Programa => ({
  variables: Array.from(nombres, (nombre) => ({ nombre, atomica: true })),
  hilos,
  ...(observar === undefined ? {} : { observar }),
});

const [rlx, acq, rel, sc] = ['relaxed', 'acquire', 'release', 'seq_cst'] as const;

const sb = (a: Orden, b: Orden): Programa =>
  programa('xy', [
    [w('x', 1, a), r('y', 'a', b)],
    [w('y', 1, a), r('x', 'b', b)],
  ]);
const lb = (a: Orden, b: Orden): Programa =>
  programa('xy', [
    [r('x', 'a', a), w('y', 1, b)],
    [r('y', 'b', a), w('x', 1, b)],
  ]);
const mp = (a: Orden, b: Orden): Programa =>
  programa('xy', [
    [w('x', 1, a), w('y', 1, a)],
    [r('y', 'a', b), r('x', 'b', b)],
  ]);
const wrc = (a: Orden, b: Orden): Programa =>
  programa('xy', [[w('x', 1, a)], [r('x', 'a', b), w('y', 1, a)], [r('y', 'b', b), r('x', 'c', b)]]);
const iriw = (a: Orden, primera: Orden, segunda: Orden): Programa =>
  programa('xy', [
    [w('x', 1, a)],
    [r('x', 'a', primera), r('y', 'b', segunda)],
    [r('y', 'c', primera), r('x', 'd', segunda)],
    [w('y', 1, a)],
  ]);
const datos = (a: Orden, b: Orden): Programa => ({
  variables: [
    { nombre: 'x', atomica: false },
    { nombre: 'y', atomica: true },
  ],
  hilos: [
    [{ tipo: 'guardar', variable: 'x', valor: 1 }, w('y', 1, a)],
    [r('y', 'a', b), { tipo: 'cargar', variable: 'x', registro: 'b', si: { registro: 'a', igual: 1 } }],
  ],
});

export interface CasoPublicado {
  readonly nombre: string;
  readonly regla: Regla;
  readonly programa: Programa;
  readonly final: string;
  readonly permitido: boolean;
  readonly recurso: string;
  readonly lugar: string;
}

const BATTY = 'batty-2011-mathematizing';
const LAHAV = 'lahav-2017-repairing-sc';
const SEWELL = 'sewell-2010-x86tso';
const PULTE = 'pulte-sewell-2018-armv8';

const CEROS = 'a = 0, b = 0';
const DISCREPAN = 'a = 1, b = 0, c = 1, d = 0';

const caso = (
  regla: Regla,
  nombre: string,
  suyo: Programa,
  final: string,
  permitido: boolean,
  recurso: string,
  lugar: string,
): CasoPublicado => ({ nombre, regla, programa: suyo, final, permitido, recurso, lugar });

export const PUBLICADOS: readonly CasoPublicado[] = [
  caso('cpp', 'SB, relaxed', sb(rlx, rlx), CEROS, true, BATTY, '§3, p. 7'),
  caso('cpp', 'SB, release y acquire', sb(rel, acq), CEROS, true, BATTY, '§3, p. 7'),
  caso('cpp', 'SB, seq_cst', sb(sc, sc), CEROS, false, BATTY, '§3, p. 7'),
  caso('cpp', 'MP con datos normales, relaxed', datos(rlx, rlx), 'carrera de datos', true, BATTY, '§3, p. 7'),
  caso(
    'cpp',
    'MP con datos normales, release y acquire',
    datos(rel, acq),
    'carrera de datos',
    false,
    BATTY,
    '§3, p. 7',
  ),
  caso('cpp', 'LB, release y acquire', lb(acq, rel), 'a = 1, b = 1', false, BATTY, '§3, p. 7'),
  caso('cpp', 'LB, seq_cst', lb(sc, sc), 'a = 1, b = 1', false, BATTY, '§3, p. 7'),
  caso('cpp', 'WRC, relaxed', wrc(rlx, rlx), 'a = 1, b = 1, c = 0', true, BATTY, '§3, p. 7'),
  caso('cpp', 'WRC, release y acquire', wrc(rel, acq), 'a = 1, b = 1, c = 0', false, BATTY, '§3, p. 7'),
  caso('cpp', 'IRIW, relaxed', iriw(rlx, rlx, rlx), DISCREPAN, true, BATTY, '§3, p. 8'),
  caso('cpp', 'IRIW, release y acquire', iriw(rel, acq, acq), DISCREPAN, true, BATTY, '§3, p. 8'),
  caso('cpp', 'IRIW, seq_cst', iriw(sc, sc, sc), DISCREPAN, false, BATTY, '§3, p. 7 y 8'),
  caso(
    'cpp',
    'CoRR, relaxed',
    programa('x', [[w('x', 1, rlx)], [r('x', 'a', rlx), r('x', 'b', rlx)]]),
    'a = 1, b = 0',
    false,
    BATTY,
    '§2.7, p. 6',
  ),
  caso(
    'cpp',
    'CoWR, relaxed',
    programa('x', [[w('x', 1, rlx), w('x', 2, rlx), r('x', 'a', rlx)]]),
    'a = 1',
    false,
    BATTY,
    '§2.7, p. 6',
  ),
  caso('cpp', 'IRIW-acq-sc', iriw(sc, acq, sc), DISCREPAN, true, LAHAV, '§1, p. 2'),
  caso(
    'cpp',
    '2+2W, seq_cst con lecturas relaxed',
    programa('xy', [
      [w('x', 1, sc), w('y', 2, sc), r('y', 'a', rlx)],
      [w('y', 1, sc), w('x', 2, sc), r('x', 'b', rlx)],
    ]),
    'a = 1, b = 1',
    false,
    LAHAV,
    '§2, p. 4',
  ),
  caso(
    'cpp',
    'Z6.U',
    programa('xy', [
      [w('x', 1, sc), w('y', 1, rel)],
      [suma('y', 'b', sc), r('y', 'c', rlx)],
      [w('y', 3, sc), r('x', 'a', sc)],
    ]),
    'b = 1, c = 3, a = 0',
    true,
    LAHAV,
    '§2.1, p. 4 y 5',
  ),
  caso(
    'cpp',
    'RWC+syncs',
    programa('xy', [
      [w('x', 1, rlx)],
      [r('x', 'a', rlx), f(sc), r('y', 'b', rlx)],
      [w('y', 1, rlx), f(sc), r('x', 'c', rlx)],
    ]),
    'a = 1, b = 0, c = 0',
    false,
    LAHAV,
    '§2.2, p. 6',
  ),
  caso(
    'cpp',
    'W+RWC',
    programa('xyz', [
      [w('x', 1, rlx), w('z', 1, rel)],
      [r('z', 'a', acq), f(sc), r('y', 'b', rlx)],
      [w('y', 1, rlx), f(sc), r('x', 'c', rlx)],
    ]),
    'a = 1, b = 0, c = 0',
    false,
    LAHAV,
    '§2.2.1, p. 6 y 7',
  ),
  caso('cpp', 'LB, relaxed (RC11)', lb(rlx, rlx), 'a = 1, b = 1', false, LAHAV, '§2.3, p. 7'),
  caso(
    'cpp',
    'SB+rfis',
    programa('xy', [
      [w('x', 1, rel), r('x', 'a', sc), r('y', 'b', sc)],
      [w('y', 1, rel), r('y', 'c', sc), r('x', 'd', sc)],
    ]),
    'a = 1, b = 0, c = 1, d = 0',
    true,
    LAHAV,
    '§4, p. 10',
  ),
  caso(
    'norma',
    'SB+rfis, al pie de la letra',
    programa('xy', [
      [w('x', 1, rel), r('x', 'a', sc), r('y', 'b', sc)],
      [w('y', 1, rel), r('y', 'c', sc), r('x', 'd', sc)],
    ]),
    'a = 1, b = 0, c = 1, d = 0',
    false,
    'https://cplusplus.github.io/LWG/issue3941',
    'enunciado',
  ),
  caso('x86', 'Ejemplo 8-1 de Intel (MP)', mp(rlx, rlx), 'a = 1, b = 0', false, SEWELL, '§3.2, p. 5'),
  caso('x86', 'Ejemplo 8-2 de Intel (LB)', lb(rlx, rlx), 'a = 1, b = 1', false, SEWELL, '§3.2, p. 5'),
  caso('x86', 'Ejemplo 8-3 de Intel (SB)', sb(rlx, rlx), CEROS, true, SEWELL, '§3.2, p. 5'),
  caso(
    'x86',
    'amd3',
    programa('xy', [
      [w('x', 1, rlx), w('x', 2, rlx), r('y', 'a', rlx)],
      [w('y', 1, rlx), w('y', 2, rlx), r('x', 'b', rlx)],
    ]),
    CEROS,
    true,
    SEWELL,
    '§3.2, p. 5 y 6',
  ),
  caso(
    'x86',
    'Ejemplo 8-4 de Intel',
    programa('x', [[w('x', 1, rlx), r('x', 'a', rlx)]]),
    'a = 0',
    false,
    SEWELL,
    '§3.2, p. 6',
  ),
  caso(
    'x86',
    'Ejemplo 8-6 de Intel (WRC)',
    wrc(rlx, rlx),
    'a = 1, b = 1, c = 0',
    false,
    SEWELL,
    '§3.2, p. 6',
  ),
  caso('x86', 'Ejemplo 8-7 de Intel (IRIW)', iriw(rlx, rlx, rlx), DISCREPAN, false, SEWELL, '§3.2, p. 6'),
  caso(
    'x86',
    'Ejemplo 8-8 de Intel (IRIW con xchg)',
    iriw(sc, rlx, rlx),
    DISCREPAN,
    false,
    SEWELL,
    '§3.2, p. 6',
  ),
  caso('x86', 'Ejemplo 8-9 de Intel (SB con xchg)', sb(sc, rlx), CEROS, false, SEWELL, '§3.2, p. 6'),
  caso(
    'x86',
    'Ejemplo 8-9 con un solo xchg',
    programa('xy', [
      [w('x', 1, sc), r('y', 'a', rlx)],
      [w('y', 1, rlx), r('x', 'b', rlx)],
    ]),
    CEROS,
    true,
    SEWELL,
    '§3.2, p. 6',
  ),
  caso(
    'x86',
    'Ejemplo 8-10 de Intel (MP con xchg)',
    programa('xy', [
      [w('x', 1, sc), w('y', 1, rlx)],
      [r('y', 'a', rlx), r('x', 'b', rlx)],
    ]),
    'a = 1, b = 0',
    false,
    SEWELL,
    '§3.2, p. 6',
  ),
  caso(
    'x86',
    'amd5',
    programa('xy', [
      [w('x', 1, rlx), f(sc), r('y', 'a', rlx)],
      [w('y', 1, rlx), f(sc), r('x', 'b', rlx)],
    ]),
    CEROS,
    false,
    SEWELL,
    '§3.2, p. 6',
  ),
  caso(
    'x86',
    'n6',
    programa(
      'xy',
      [
        [w('x', 1, rlx), r('x', 'a', rlx), r('y', 'b', rlx)],
        [w('y', 2, rlx), w('x', 2, rlx)],
      ],
      ['a', 'b', 'x'],
    ),
    'a = 1, b = 0, x = 1',
    true,
    SEWELL,
    '§2.2, p. 3, y §3.2, p. 5',
  ),
  caso(
    'x86',
    'n5',
    programa('x', [
      [w('x', 1, rlx), r('x', 'a', rlx)],
      [w('x', 2, rlx), r('x', 'b', rlx)],
    ]),
    'a = 2, b = 1',
    false,
    SEWELL,
    '§2.3, p. 3, y §3.2, p. 5',
  ),
  caso('armv8', 'IRIW+poaas+LL', iriw(rel, acq, acq), DISCREPAN, false, PULTE, '§3, p. 5'),
  caso('armv8', 'IRIW+poaps+LL', iriw(rel, acq, rlx), DISCREPAN, false, PULTE, '§3, p. 5'),
];
