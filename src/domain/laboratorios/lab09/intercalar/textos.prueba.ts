import { describe, expect, it } from 'vitest';
import { CARRERA, ESPERA, SIN_OBSERVAR } from './ejecucion.ts';
import { ficha } from './ficha.ts';
import type { IdEvento } from './grafo.ts';
import type { Arista, Regla } from './ordenes.ts';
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
  const contar = (regla: Regla, arista: Partial<Arista>): string =>
    explicarMotivo(regla, {
      clase: 'ciclo',
      aristas: [{ desde: a, hasta: b, porque: 'programa', ...arista }],
    });
  const EN_FILA = 'Las operaciones `seq_cst` tienen que caber en una sola fila, y así se cierra en círculo: ';

  it.each<[Arista['porque'], string]>([
    ['programa', 'porque así está escrito en su hilo'],
    ['ocurre-antes', 'porque ocurre antes'],
    ['lee-de', 'porque escribe lo que lee la otra'],
    ['escribe-antes', 'porque escribe antes que la otra en la misma variable'],
    ['lee-antes', 'porque lee un valor que la otra sustituye'],
    ['dato', 'porque de lo que lee sale lo que escribe la otra'],
    [
      'salto',
      'porque entre las dos hay un salto que depende de lo que lee, y una escritura no se hace hasta saber adónde va',
    ],
    ['en-orden', 'porque x86-64 solo deja que una lectura se adelante a una escritura anterior'],
    [
      'lleva-lock',
      'porque una de las dos se hace con `lock` o con `xchg`, que vacían el búfer: ni se adelanta ni deja que la adelanten',
    ],
  ])('%s', (porque, razon) => {
    expect(contar('cpp', { porque })).toBe(
      `${EN_FILA}la línea 1 del hilo 1 va antes que la línea 1 del hilo 2 ${razon}.`,
    );
  });

  it('dice qué dos operaciones lo provocan, si no son las mismas', () => {
    expect(contar('norma', { porque: 'lee-de', mediante: [c, d] })).toBe(
      `${EN_FILA}la línea 1 del hilo 1 va antes que la línea 1 del hilo 2 porque la línea 1 del hilo 3 escribe lo que lee la línea 2 del hilo 3.`,
    );
    expect(contar('norma', { porque: 'escribe-antes', mediante: [c, d] })).toContain(
      ' porque la línea 1 del hilo 3 escribe antes que la línea 2 del hilo 3 en la misma variable.',
    );
    expect(contar('norma', { porque: 'lee-antes', mediante: [c, d] })).toContain(
      ' porque la línea 1 del hilo 3 lee un valor que la línea 2 del hilo 3 sustituye.',
    );
  });

  it('si la segunda solo lee, dice de dónde sale lo que ya ha leído', () => {
    const inicial = { escritura: 'variable-x/inicial', valor: 0 } as const;
    const uno = { escritura: c, valor: 1 } as const;
    const porque = 'lee-algo-posterior';
    expect(contar('norma', { porque, valores: [inicial, uno] })).toContain(
      ' porque lee el 0 inicial, y la otra lee ya el 1 de la línea 1 del hilo 3, que es posterior.',
    );
    expect(contar('norma', { porque, valores: [{ escritura: a, valor: 5 }, uno] })).toContain(
      ' porque escribe el 5, y la otra lee ya el 1 de la línea 1 del hilo 3, que es posterior.',
    );
    expect(contar('cpp', { porque, mediante: [d, b], valores: [inicial, uno] })).toContain(
      ' porque la línea 2 del hilo 3 lee el 0 inicial, y la línea 1 del hilo 2 lee ya el 1 de la línea 1 del hilo 3, que es posterior.',
    );
  });

  it('en ARMv8 nombra la instrucción que obliga', () => {
    const enArm = (arista: Partial<Arista>): string => contar('armv8', arista);
    expect(enArm({ porque: 'adquiere', instruccion: 'ldar' })).toContain(
      ' porque lee con `ldar`, y nada de lo que viene detrás se le adelanta.',
    );
    expect(enArm({ porque: 'libera', instruccion: 'stlxr' })).toContain(
      ' porque la otra escribe con `stlxr`, que espera a todo lo que tiene delante.',
    );
    expect(enArm({ porque: 'libera-y-adquiere' })).toContain(
      ' porque una libera y la otra adquiere, y ARMv8 no cambia de orden un `stlr` y un `ldar`.',
    );
    expect(enArm({ porque: 'valla', instruccion: 'dmb ishld' })).toContain(
      ' porque entre las dos hay una valla, `dmb ishld`.',
    );
  });

  it('en x86, la valla es una instrucción con `lock`', () => {
    expect(contar('x86', { porque: 'valla', instruccion: 'lock or' })).toContain(
      ' porque entre las dos hay una valla, `lock or`.',
    );
  });

  it('en ARMv8, lo que se hereda de una escritura del propio hilo', () => {
    expect(contar('armv8', { porque: 'sobrescribe', mediante: [c, d] })).toContain(
      ' porque la otra sobrescribe la línea 1 del hilo 3, que tiene que esperar a esta.',
    );
    expect(contar('armv8', { porque: 'lee-lo-suyo', mediante: [c, d] })).toContain(
      ' porque la otra lee lo que escribe la línea 1 del hilo 3, y ese valor sale de aquí.',
    );
  });

  it('en una máquina la llama por su nombre', () => {
    expect(contar('armv8', {})).toMatch(/^En ARMv8 esto tiene que caber en una sola fila, y así/u);
  });

  it('un bucle que lee otra cosa sigue esperando', () => {
    expect(explicarMotivo('cpp', { clase: 'sigue-esperando', leido: 1 })).toBe(
      'Con un 1 la línea no acaba: el hilo vuelve a leer hasta que cambie.',
    );
  });
});

describe('por qué no se puede volver a un valor anterior', () => {
  const por = 'hilo-1/linea-1';
  const motivo = (aviso: { readonly de: IdEvento; readonly en: IdEvento } | null): string =>
    explicarMotivo('cpp', { clase: 'tapada', por, aviso });
  const NADIE = 'Nadie vuelve a un valor anterior al que ya le consta.';

  it('en el mismo hilo, porque va delante', () => {
    expect(motivo(null)).toBe(
      `La línea 1 del hilo 1 va delante en este mismo hilo y ya ha llegado más allá en esa variable. ${NADIE}`,
    );
  });

  it('en otro hilo, dice qué los ha sincronizado', () => {
    expect(motivo({ de: 'hilo-1/linea-2', en: 'hilo-2/linea-1' })).toBe(
      `La línea 1 del hilo 1 ya ha llegado más allá en esa variable, y para este hilo ya ha ocurrido: va delante de la línea 2 del hilo 1, y con esa se ha sincronizado la línea 1 del hilo 2. ${NADIE}`,
    );
    expect(motivo({ de: por, en: 'hilo-2/linea-1' })).toBe(
      `La línea 1 del hilo 1 ya ha llegado más allá en esa variable, y para este hilo ya ha ocurrido: con ella se ha sincronizado la línea 1 del hilo 2. ${NADIE}`,
    );
  });

  it('si le llega por un tercero, también', () => {
    expect(motivo({ de: 'hilo-2/linea-2', en: 'hilo-3/linea-1' })).toBe(
      `La línea 1 del hilo 1 ya ha llegado más allá en esa variable, y para este hilo ya ha ocurrido: la línea 2 del hilo 2 ya contaba con ella, y con esa se ha sincronizado la línea 1 del hilo 3. ${NADIE}`,
    );
  });
});

describe('cuando nadie puede seguir', () => {
  it('es un interbloqueo solo si se esperan en círculo', () => {
    expect(contarFinal(ESPERA)).toBe('Nadie puede seguir y queda algún hilo esperando.');
    expect(contarFinal(ESPERA, [1, 2])).toBe(
      'Nadie puede seguir: el hilo 1 espera al 2 y el hilo 2 espera al 1. Es un interbloqueo.',
    );
    expect(contarFinal(ESPERA, [1, 3, 2])).toBe(
      'Nadie puede seguir: el hilo 1 espera al 3, el hilo 3 espera al 2 y el hilo 2 espera al 1. Es un interbloqueo.',
    );
  });
});

it('si son varios los que dan vueltas, los nombra a todos', () => {
  const esperan = [
    { hilo: 1, lugar: 'x' },
    { hilo: 3, lugar: 'y' },
  ];
  expect(narrar({ tipo: 'da-vueltas', esperan }).texto).toBe(
    'Ya nadie va a cambiar nada: el hilo 1 no sale con lo último que hay en `x` y el hilo 3 no sale con lo último que hay en `y`. Si no leen otra cosa, darán vueltas para siempre.',
  );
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
    [{ tipo: 'acaba', final: 'r1 = 1', circulo: [] }, ['finales']],
    [{ tipo: 'da-vueltas', esperan: [{ hilo: 2, lugar: 'x' }] }, ['hilo-2', 'finales']],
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
