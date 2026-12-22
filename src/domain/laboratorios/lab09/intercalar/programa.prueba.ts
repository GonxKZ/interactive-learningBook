import { describe, expect, it } from 'vitest';
import {
  codigo,
  conOrden,
  declaraciones,
  esAtomica,
  lugarDe,
  ordenDe,
  ordenesAdmitidas,
  relajado,
  textoDeOperando,
  type Instruccion,
  type Orden,
  type Programa,
} from './programa.ts';
import { cruzados, dosCerrojos, EN_FILA, RELAJADO } from './programas.ts';

const PROGRAMA: Programa = {
  variables: [
    { nombre: 'x', atomica: true },
    { nombre: 'y', atomica: true, inicial: 7 },
    { nombre: 'datos', atomica: false },
    { nombre: 'n', atomica: false, inicial: 3 },
  ],
  cerrojos: ['m'],
  hilos: [[]],
};

interface Caso {
  readonly linea: Instruccion;
  readonly escrita: string;
  readonly admite: readonly Orden[];
  readonly con: Orden | null;
  readonly toca: string | null;
}

const TODOS: readonly Orden[] = ['relaxed', 'acquire', 'release', 'acq_rel', 'seq_cst'];

const CASOS: readonly Caso[] = [
  {
    linea: { tipo: 'guardar', variable: 'x', valor: 1, orden: 'release' },
    escrita: 'x.store(1, memory_order_release);',
    admite: ['relaxed', 'release', 'seq_cst'],
    con: 'release',
    toca: 'x',
  },
  {
    linea: { tipo: 'guardar', variable: 'x', valor: { registro: 'r1', mas: 1 } },
    escrita: 'x.store(r1 + 1, memory_order_seq_cst);',
    admite: ['relaxed', 'release', 'seq_cst'],
    con: 'seq_cst',
    toca: 'x',
  },
  {
    linea: { tipo: 'guardar', variable: 'datos', valor: { registro: 'r1' } },
    escrita: 'datos = r1;',
    admite: [],
    con: null,
    toca: 'datos',
  },
  {
    linea: { tipo: 'cargar', variable: 'x', registro: 'r1', orden: 'acquire' },
    escrita: 'r1 = x.load(memory_order_acquire);',
    admite: ['relaxed', 'acquire', 'seq_cst'],
    con: 'acquire',
    toca: 'x',
  },
  {
    linea: { tipo: 'cargar', variable: 'datos', registro: 'r2', si: { registro: 'r1', igual: 1 } },
    escrita: 'if (r1 == 1) r2 = datos;',
    admite: [],
    con: null,
    toca: 'datos',
  },
  {
    linea: { tipo: 'sumar', variable: 'x', operando: 2, registro: 'r1', orden: 'acq_rel' },
    escrita: 'r1 = x.fetch_add(2, memory_order_acq_rel);',
    admite: TODOS,
    con: 'acq_rel',
    toca: 'x',
  },
  {
    linea: { tipo: 'sumar', variable: 'x', operando: 1, orden: 'relaxed' },
    escrita: 'x.fetch_add(1, memory_order_relaxed);',
    admite: TODOS,
    con: 'relaxed',
    toca: 'x',
  },
  {
    linea: { tipo: 'intercambiar', variable: 'x', valor: 5, registro: 'r1', orden: 'acquire' },
    escrita: 'r1 = x.exchange(5, memory_order_acquire);',
    admite: TODOS,
    con: 'acquire',
    toca: 'x',
  },
  {
    linea: { tipo: 'girar', variable: 'x', orden: 'acquire' },
    escrita: 'while (x.exchange(1, memory_order_acquire) == 1) {}',
    admite: TODOS,
    con: 'acquire',
    toca: 'x',
  },
  {
    linea: { tipo: 'esperar', variable: 'x', valor: { registro: 'r1', mas: -1 }, orden: 'acquire' },
    escrita: 'while (x.load(memory_order_acquire) != r1 - 1) {}',
    admite: ['relaxed', 'acquire', 'seq_cst'],
    con: 'acquire',
    toca: 'x',
  },
  {
    linea: { tipo: 'valla', orden: 'acq_rel' },
    escrita: 'atomic_thread_fence(memory_order_acq_rel);',
    admite: ['acquire', 'release', 'acq_rel', 'seq_cst'],
    con: 'acq_rel',
    toca: null,
  },
  {
    linea: { tipo: 'bloquear', cerrojo: 'm' },
    escrita: 'm.lock();',
    admite: [],
    con: 'acquire',
    toca: 'm',
  },
  {
    linea: { tipo: 'desbloquear', cerrojo: 'm' },
    escrita: 'm.unlock();',
    admite: [],
    con: 'release',
    toca: 'm',
  },
];

describe('cada línea', () => {
  it.each(CASOS)('$escrita', ({ linea, escrita, admite, con, toca }) => {
    expect(codigo(PROGRAMA, linea)).toBe(escrita);
    expect(ordenesAdmitidas(PROGRAMA, linea)).toEqual(admite);
    expect(ordenDe(PROGRAMA, linea)).toBe(con);
    expect(lugarDe(linea)).toBe(toca);
  });
});

describe('las declaraciones', () => {
  it('distinguen lo atómico de lo normal, dicen el valor inicial y nombran los cerrojos', () => {
    expect(declaraciones(PROGRAMA)).toEqual([
      'atomic<int> x{0};',
      'atomic<int> y{7};',
      'int datos = 0;',
      'int n = 3;',
      'mutex m;',
    ]);
    expect(declaraciones(cruzados(RELAJADO))).toEqual(['atomic<int> x{0};', 'atomic<int> y{0};']);
  });

  it('un cerrojo cuenta como atómico, y una variable normal o desconocida no', () => {
    expect(['x', 'm', 'datos', 'z'].map((nombre) => esAtomica(PROGRAMA, nombre))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(esAtomica(cruzados(RELAJADO), 'Stryker was here')).toBe(false);
  });
});

it('un operando es un número, un registro o una cuenta corta con él', () => {
  expect(
    [
      4,
      { registro: 'r1' },
      { registro: 'r1', mas: 0 },
      { registro: 'r1', mas: 2 },
      { registro: 'r1', mas: -2 },
    ].map(textoDeOperando),
  ).toEqual(['4', 'r1', 'r1', 'r1 + 2', 'r1 - 2']);
});

describe('cambiar el orden de una línea', () => {
  const programa = cruzados(EN_FILA);
  const ordenes = ({ hilos, ...resto }: Programa): readonly (Orden | null)[] =>
    hilos.flat().map((linea) => ordenDe({ hilos, ...resto }, linea));

  it('cambia esa línea y ninguna más', () => {
    expect(ordenes(conOrden(programa, 2, 1, 'release'))).toEqual([
      'seq_cst',
      'seq_cst',
      'release',
      'seq_cst',
    ]);
  });

  it('no hace nada con un orden que esa línea no admite ni con una línea que no existe', () => {
    expect(conOrden(programa, 2, 1, 'acquire')).toBe(programa);
    expect(conOrden(programa, 3, 1, 'relaxed')).toBe(programa);
    expect(conOrden(programa, 1, 9, 'relaxed')).toBe(programa);
  });

  it('relajarlo todo deja como estaban los cerrojos', () => {
    expect(new Set(ordenes(relajado(programa)))).toEqual(new Set(['relaxed']));
    expect(relajado(dosCerrojos)).toBe(dosCerrojos);
  });

  it('y quita el efecto a las vallas, que así no cuentan', () => {
    const conValla = relajado(cruzados(EN_FILA, 'seq_cst'));
    expect(new Set(ordenes(conValla))).toEqual(new Set(['relaxed']));
    // Al lector no se le ofrece: en C++ se puede escribir, pero no hace nada.
    expect(ordenesAdmitidas(conValla, { tipo: 'valla', orden: 'seq_cst' })).not.toContain('relaxed');
  });
});
