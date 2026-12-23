/** Grafos al azar para probar el compilador, y lo que hacen, calculado de otra manera. */
import { fc } from '@fast-check/vitest';
import { FICHA, PASES, RECURSOS } from '../grafo.ts';
import type { IdRecurso, Pase } from '../grafo.ts';

const DURACIONES = { min: 50, max: 2500 };

/**
 * Pases que leen de lo que ya hay escrito y escriben lo que quieren, a veces encima de lo mismo que leen.
 * El último enseña la imagen, si alguien la ha pintado.
 */
export const grafos: fc.Arbitrary<readonly Pase[]> = fc
  .array(
    fc.record({
      lee: fc.subarray([...RECURSOS], { maxLength: 4 }),
      escribe: fc.subarray([...RECURSOS], { minLength: 1, maxLength: 3 }),
      dura: fc.integer(DURACIONES),
    }),
    { minLength: 1, maxLength: PASES.length - 1 },
  )
  .map((borradores) => {
    const escritos = new Set<IdRecurso>(['historia']);
    const pases = borradores.map(({ lee, escribe, dura }, cual): Pase => {
      const suyo = {
        id: PASES[cual] ?? 'tono',
        lee: lee.filter((uno) => escritos.has(uno)),
        escribe,
        dura,
      };
      for (const uno of escribe) escritos.add(uno);
      return suyo;
    });
    const lee: readonly IdRecurso[] = escritos.has('imagen') ? ['imagen'] : [];
    return [...pases, { id: 'presentar', lee, escribe: [], dura: 100 }];
  });

/**
 * Lo que acaba en la pantalla y en el fotograma siguiente, como una fórmula: cada pase escribe algo que
 * depende de su nombre y de lo que ha leído. Si dos listas de pases dan lo mismo, dibujan lo mismo.
 */
export function dibujar(pases: readonly Pase[]): string {
  const hay = new Map<IdRecurso, string>();
  let pantalla = 'negra';
  for (const { id, lee, escribe } of pases) {
    const visto = lee.map((uno) => hay.get(uno) ?? `${uno} de ayer`).join(', ');
    if (id === 'presentar') pantalla = visto;
    for (const uno of escribe) hay.set(uno, `${id}.${uno}(${visto})`);
  }
  const queda = RECURSOS.filter((uno) => FICHA[uno].vida === 'sobrevive').map((uno) => hay.get(uno) ?? '');
  return [pantalla, ...queda].join(' | ');
}

/** Todos los órdenes de una lista. */
export function ordenes<Cosa>(lista: readonly Cosa[]): readonly (readonly Cosa[])[] {
  if (lista.length < 2) return [lista];
  return lista.flatMap((una, cual) => ordenes(lista.toSpliced(cual, 1)).map((resto) => [una, ...resto]));
}
