import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { analizar } from './analizar.ts';
import type { Nodo } from './arbol.ts';
import { conTodosLosParentesis, escribir } from './arbol.ts';
import { darPaso } from './expandir.ts';

const grabado = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(
    JSON.parse(
      readFileSync('ejemplos/paquetes-y-lambdas/expansiones-del-instrumento/resultados.json', 'utf8'),
    ),
  );

const leer = (texto: string): Nodo => {
  const leido = analizar(texto);
  if ('error' in leido) throw new Error(`${texto}: ${leido.error}`);
  return leido.arbol;
};

/** Todo lo que queda por el camino, y `null` al final si no compila. */
function pasos(texto: string, elementos: readonly string[]): readonly (string | null)[] {
  const vistos: (string | null)[] = [];
  let arbol = leer(texto);
  for (let paso = darPaso(arbol, elementos); paso !== null; paso = darPaso(arbol, elementos)) {
    if (paso.arbol === null) return [...vistos, null];
    ({ arbol } = paso);
    vistos.push(escribir(arbol));
  }
  return vistos;
}

describe('paso a paso', () => {
  it('cada copia va delante de lo que queda por repartir', () => {
    expect(pasos('f(g(n)...)', ['a', 'b', 'c'])).toEqual([
      'f(g(a), g(n)...)',
      'f(g(a), g(b), g(n)...)',
      'f(g(a), g(b), g(c))',
    ]);
  });

  it('primero los puntos de dentro', () => {
    expect(pasos('f(n + g(n...)...)', ['a', 'b'])).toEqual([
      'f(n + g(a, n...)...)',
      'f(n + g(a, b)...)',
      'f(a + g(a, b), n + g(a, b)...)',
      'f(a + g(a, b), b + g(a, b))',
    ]);
  });

  it('un plegado a medias es otro plegado, con lo que ya se ha juntado delante o detrás', () => {
    expect(pasos('(... - n)', ['10', '3', '2'])).toEqual([
      '(10 - ... - n)',
      '((10 - 3) - ... - n)',
      '((10 - 3) - 2)',
    ]);
    expect(pasos('(n - ...)', ['10', '3', '2'])).toEqual([
      '(n - ... - 2)',
      '(n - ... - (3 - 2))',
      '(10 - (3 - 2))',
    ]);
  });

  it('con el paquete vacío no queda nada, y un plegado sin valor inicial no compila', () => {
    expect(pasos('f(g(n)..., x)', [])).toEqual(['f(x)']);
    expect(pasos('(x - ... - n)', [])).toEqual(['x']);
    expect(pasos('(n - ...)', [])).toEqual([null]);
  });

  it('con el paquete vacío, lo que hay dentro de una expansión no llega a existir', () => {
    expect(pasos('f(n * (... * n)...)', [])).toEqual(['f()']);
    expect(pasos('(x + ... + f(n, (... * n)))', [])).toEqual(['x']);
  });
});

describe('lo que no se entiende', () => {
  it.each([
    ['f(n', 'Falta cerrar un paréntesis.'],
    ['f(n))', 'Sobra un paréntesis.'],
    ['f(n)', 'Hay una `n` sin puntos. Son varias cosas, y falta decir qué hacer con cada una.'],
    ['f(x...)', 'A la izquierda de los puntos no está el paquete `n`.'],
    ['f(n +)', 'Falta algo detrás de `+`.'],
    ['(n + ... - x)', 'En un plegado, los dos operadores tienen que ser el mismo.'],
    ['n...', 'Los puntos solo caben entre los paréntesis de una llamada, o en un plegado.'],
    ['f(n @ 2)', 'No sé leer `@`.'],
    ['', 'Escribe algo como `f(n...)`.'],
    ['f(x)', 'Falta el paquete `n`, que es lo que se reparte.'],
    ['f(n(x)...)', 'Aquí `n` son valores, y no se pueden llamar.'],
    ['f(g((n + ... + n)...))', 'En un plegado, el paquete va a un solo lado de los puntos.'],
    ['f(n + ...)', 'Un plegado va entre sus propios paréntesis.'],
    ['n * ...', 'Un plegado va entre sus propios paréntesis.'],
  ])('«%s»', (texto, error) => {
    expect(analizar(texto)).toEqual({ error });
  });

  it.each(['(... + n * n)', '(n * n + ...)', '(x + ... + n * n)', '(1 + 2 + ... + n)', '(n + n * ...)'])(
    'en «%s» faltan los paréntesis del patrón, y se dice',
    (texto) => {
      expect(analizar(texto)).toEqual({
        error:
          'A cada lado de los puntos va una sola cosa. Si es una cuenta, entre paréntesis, como en `(... + (n * n))`.',
      });
    },
  );
});

describe('lo que rechazan los compiladores', () => {
  it.each(['rechazadas', 'rechazadas-clang'])('es lo mismo que se rechaza aquí (%s)', (paso) => {
    const renglones =
      grabado.pasos
        .find(({ id }) => id === paso)
        ?.salida.trimEnd()
        .split('\n') ?? [];
    expect(renglones).toHaveLength(16);
    const nuestros = renglones.map((renglon) => {
      const texto = renglon.replace(/: (?:no )?compila$/u, '');
      return `${texto}: ${'error' in analizar(texto) ? 'no compila' : 'compila'}`;
    });
    expect(nuestros).toEqual(renglones);
  });
});

describe('comparado con los compiladores', () => {
  it.each(['gcc', 'clang'])('queda lo mismo que con %s, en trece patrones y cinco paquetes', (paso) => {
    const salida =
      grabado.pasos
        .find(({ id }) => id === paso)
        ?.salida.trimEnd()
        .split('\n') ?? [];
    let elementos: readonly string[] = [];
    let mirados = 0;
    for (const renglon of salida) {
      const paquete = /^\[(.*)\]$/u.exec(renglon)?.[1];
      if (paquete !== undefined) {
        elementos = paquete === '' ? [] : paquete.split(' ');
        continue;
      }
      const [, texto = '', queda = ''] = /^ {2}(.*): (.*)$/u.exec(renglon) ?? [];
      let arbol: Nodo | null = leer(texto);
      for (let dado = darPaso(arbol, elementos); arbol !== null && dado !== null;) {
        ({ arbol } = dado);
        dado = arbol === null ? null : darPaso(arbol, elementos);
      }
      expect(
        arbol === null ? 'no compila' : conTodosLosParentesis(arbol),
        `${texto} con ${elementos.join(' ')}`,
      ).toBe(queda);
      mirados += 1;
    }
    expect(mirados).toBe(65);
  });
});
