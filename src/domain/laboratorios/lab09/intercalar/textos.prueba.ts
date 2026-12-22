import { describe, expect, it } from 'vitest';
import { CARRERA, ESPERA, SIN_OBSERVAR } from './ejecucion.ts';
import { ficha } from './ficha.ts';
import type { Arista } from './ordenes.ts';
import {
  contarFinal,
  decirFinal,
  enumerar,
  explicarMotivo,
  narrar,
  nombrar,
  rotularFinal,
} from './textos.ts';

describe('los nombres', () => {
  it('una línea o un valor inicial', () => {
    expect(nombrar('hilo-12/linea-34')).toBe('la línea 34 del hilo 12');
    expect(nombrar('variable-dato/inicial')).toBe('el valor inicial de `dato`');
    // Una variable puede llamarse como quiera sin que se confunda con una línea.
    expect(nombrar('variable-hilo-1/linea-2/inicial')).toBe('el valor inicial de `hilo-1/linea-2`');
  });

  it('enumera con comas y una conjunción', () => {
    expect([[], ['a'], ['a', 'b'], ['a', 'b', 'c']].map((cosas) => enumerar(cosas))).toEqual([
      '',
      'a',
      'a y b',
      'a, b y c',
    ]);
    expect(enumerar(['a', 'b', 'c'], 'o')).toBe('a, b o c');
  });
});

it('cada relación dice cómo la llaman en inglés', () => {
  expect(ficha.matices?.map(({ id, ingles }) => [id, ingles])).toEqual([
    ['antes-en-el-programa', 'sequenced before'],
    ['lee-de', 'reads from'],
    ['se-sincroniza-con', 'synchronizes with'],
    ['antes-en-la-variable', 'modification order'],
    ['lee-antes-que', 'from-read'],
    ['en-carrera-con', 'data race'],
  ]);
});

describe('un final', () => {
  it.each([
    [CARRERA, 'Carrera de datos', 'Ha salido una carrera de datos'],
    [ESPERA, 'Se quedan esperando', 'Se han quedado esperando'],
    [SIN_OBSERVAR, 'Todos terminan', 'Han terminado todos'],
    ['r1 = 1', '`r1 = 1`', 'Ha salido `r1 = 1`'],
  ])('%s', (final, rotulo, dicho) => {
    expect(rotularFinal(final)).toBe(rotulo);
    expect(decirFinal(final)).toBe(dicho);
  });

  it('se cuenta con todos sus valores', () => {
    expect(contarFinal(SIN_OBSERVAR)).toBe('Todos los hilos han terminado.');
    expect(contarFinal('r1 = 1, n = 2')).toBe('Todos los hilos han terminado: `r1 = 1`, `n = 2`.');
  });
});

describe('por qué se cierra un círculo', () => {
  const [a, b, c, d] = ['hilo-1/linea-1', 'hilo-2/linea-1', 'hilo-3/linea-1', 'hilo-3/linea-2'] as const;
  const contar = (regla: 'cpp' | 'norma' | 'sc' | 'armv8', arista: Partial<Arista>): string =>
    explicarMotivo(regla, {
      clase: 'ciclo',
      aristas: [{ desde: a, hasta: b, porque: 'programa', ...arista }],
    });
  const EN_FILA = 'Las operaciones `seq_cst` tienen que caber en una sola fila, y así se cierra en círculo: ';

  it.each<[Arista['porque'], string]>([
    ['programa', 'porque así está escrito en su hilo'],
    ['ocurre-antes', 'porque ocurre antes'],
    ['lee-de', 'porque una lee lo que escribe la otra'],
    ['escribe-antes', 'porque escribe antes en la misma variable'],
    ['lee-antes', 'porque lee un valor que la otra sustituye'],
  ])('%s', (porque, razon) => {
    expect(contar('cpp', { porque })).toBe(
      `${EN_FILA}la línea 1 del hilo 1 va antes que la línea 1 del hilo 2 ${razon}.`,
    );
  });

  it('dice qué dos operaciones lo provocan, si no son las mismas', () => {
    expect(contar('norma', { porque: 'lee-de', mediante: [c, d] })).toBe(
      `${EN_FILA}la línea 1 del hilo 1 va antes que la línea 1 del hilo 2 porque una lee lo que escribe la otra (la línea 1 del hilo 3 y la línea 2 del hilo 3).`,
    );
    expect(contar('norma', { porque: 'lee-de', mediante: [c, c] })).not.toContain('(');
  });

  it('en una máquina la llama por su nombre', () => {
    expect(contar('armv8', {})).toMatch(/^En ARMv8 esto tiene que caber en una sola fila, y así/u);
    expect(contar('sc', {})).toMatch(/^En intercalar línea a línea esto tiene que caber/u);
  });

  it('un bucle que lee otra cosa sigue esperando', () => {
    expect(explicarMotivo('cpp', { clase: 'sigue-esperando', leido: 1 })).toBe(
      'Con un 1 la línea no acaba: el hilo vuelve a leer hasta que cambie.',
    );
  });
});

describe('las piezas que señala cada suceso', () => {
  const [lineaDos, inicial] = ['hilo-1/linea-2', 'variable-x/inicial'] as const;
  const suya = { hilo: 1, linea: 2 };

  it.each([
    [
      { tipo: 'escribe', ...suya, variable: 'x', valor: 1, delanteDe: null },
      ['hilo-1', lineaDos, 'variable-x'],
    ],
    [
      {
        tipo: 'lee',
        ...suya,
        variable: 'x',
        valor: 0,
        fuente: inicial,
        registro: 'r1',
        atrasada: false,
        sale: false,
      },
      ['hilo-1', lineaDos, inicial, 'hilo-1/registro-r1'],
    ],
    [
      {
        tipo: 'lee',
        ...suya,
        variable: 'x',
        valor: 0,
        fuente: inicial,
        registro: null,
        atrasada: false,
        sale: true,
      },
      ['hilo-1', lineaDos, inicial],
    ],
    [
      {
        tipo: 'lee-y-escribe',
        ...suya,
        variable: 'x',
        leido: 0,
        escrito: 1,
        fuente: inicial,
        registro: 'r1',
      },
      ['hilo-1', lineaDos, 'variable-x', inicial, 'hilo-1/registro-r1'],
    ],
    [{ tipo: 'pasa-valla', ...suya, orden: 'seq_cst' }, ['hilo-1', lineaDos]],
    [
      { tipo: 'toma', ...suya, cerrojo: 'm', fuente: 'variable-m/inicial' },
      ['hilo-1', lineaDos, 'variable-m', 'variable-m/inicial'],
    ],
    [{ tipo: 'suelta', ...suya, cerrojo: 'm', fuente: null }, ['hilo-1', lineaDos, 'variable-m']],
    [{ tipo: 'salta', ...suya, registro: 'r1', vale: 0, hacia: 1 }, [lineaDos]],
    [{ tipo: 'acaba', final: 'r1 = 1' }, ['finales']],
    [{ tipo: 'se-sincroniza', ...suya, con: 'hilo-12/linea-1' }, ['hilo-12/linea-1', lineaDos]],
  ] as const)('$0.tipo', (suceso, piezas) => {
    expect(narrar(suceso).piezas).toEqual(piezas);
  });

  it('nombra bien a un hilo con dos cifras', () => {
    expect(narrar({ tipo: 'se-sincroniza', ...suya, con: 'hilo-12/linea-1' }).texto).toContain(
      'lo que el hilo 12 había hecho hasta ahí',
    );
  });
});
