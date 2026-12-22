import { describe, expect, it } from 'vitest';
import type { Decisor, Programa, Resultado } from './decisores.ts';
import { contrariaDe } from './decisores.ts';
import { comoDecide, dondeSeQueda, lineasDe, nombreDeDecisor, nombreDePrograma } from './texto.ts';

const limite = (pasos: number): Decisor => ({ tipo: 'limite', pasos });
const DECISORES: readonly Decisor[] = [
  { tipo: 'siempre-si' },
  { tipo: 'siempre-no' },
  limite(1),
  limite(10_000),
  { tipo: 'repeticion' },
];
const PROGRAMAS: readonly Programa[] = [
  contrariaDe(limite(1000)),
  { tipo: 'cuenta', hasta: 20_000 },
  { tipo: 'da-vueltas' },
  { tipo: 'cuenta-sin-fin' },
];

describe('cómo se llama y cómo decide cada decisor', () => {
  it('por su nombre', () => {
    expect(DECISORES.map(nombreDeDecisor)).toEqual([
      'siempre dice que se para',
      'siempre dice que no se para',
      'espera 1 paso',
      'espera 10\u202f000 pasos',
      'busca repeticiones',
    ]);
  });

  it('por su método', () => {
    expect(DECISORES.map(comoDecide)).toEqual([
      'Contesta que se para sin mirar el programa.',
      'Contesta que no se para sin mirar el programa.',
      'Ejecuta una copia del programa. Si se para en 1 paso o menos, contesta que se para. Si no, contesta que no.',
      'Ejecuta una copia del programa. Si se para en 10\u202f000 pasos o menos, contesta que se para. Si no, contesta que no.',
      'Ejecuta una copia del programa hasta que se para o hasta que vuelve a un estado por el que ya había pasado. No tiene límite de pasos.',
    ]);
  });
});

describe('el texto de los programas', () => {
  it('es C, y su nombre es el de la función', () => {
    expect(
      PROGRAMAS.map((programa) =>
        lineasDe(programa)
          .map(({ codigo }) => codigo)
          .join('\n'),
      ),
    ).toEqual([
      'void contraria(const char *programa) {\n    if (se_para(programa, programa) == 1)\n        while (1) { }\n}',
      'void cuenta(void) {\n    entero i = 0;\n    while (i < 20000) i = i + 1;\n}',
      'void vueltas(void) {\n    while (1) { }\n}',
      'void sin_fin(void) {\n    entero i = 0;\n    while (1) i = i + 1;\n}',
    ]);
    for (const programa of PROGRAMAS) {
      expect(lineasDe(programa)[0]?.codigo).toBe(
        `void ${nombreDePrograma(programa)}(${programa.tipo === 'contraria' ? 'const char *programa' : 'void'}) {`,
      );
    }
  });

  it('cada línea dice qué hace', () => {
    expect(PROGRAMAS.map((programa) => lineasDe(programa).map(({ queHace }) => queHace))).toEqual([
      [
        'Recibe el texto de un programa. Aquí se le ha dado el suyo.',
        'Le pregunta al decisor qué hará ese programa con su propio texto, o sea, qué hará ella misma. Un 1 quiere decir que se para.',
        'Da vueltas sin hacer nada.',
        'Aquí acaba, y el programa se para.',
      ],
      [
        'Empieza el programa.',
        'Guarda la cuenta.',
        'Suma uno hasta llegar a 20\u202f000.',
        'Aquí acaba, y el programa se para.',
      ],
      ['Empieza el programa.', 'Da vueltas sin hacer nada.', 'Aquí acaba, y el programa se para.'],
      [
        'Empieza el programa.',
        'Guarda la cuenta.',
        'Suma uno, y otro, y otro. El número nunca es el mismo.',
        'Aquí acaba, y el programa se para.',
      ],
    ]);
  });

  it('el que se para llega a la última línea, y el que no se queda en su bucle o esperando', () => {
    const seRepite: Resultado = { tipo: 'sigue', repite: true, pasos: 4 };
    const noSeSabe: Resultado = { tipo: 'sigue', repite: false };
    expect(PROGRAMAS.map((programa) => dondeSeQueda(programa, { tipo: 'se-para', pasos: 5 }))).toEqual([
      4, 4, 3, 4,
    ]);
    expect(PROGRAMAS.map((programa) => dondeSeQueda(programa, seRepite))).toEqual([3, 3, 2, 3]);
    expect(PROGRAMAS.map((programa) => dondeSeQueda(programa, noSeSabe))).toEqual([2, 3, 2, 3]);
  });
});
