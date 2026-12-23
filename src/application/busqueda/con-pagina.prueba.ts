import { describe, expect, it } from 'vitest';
import { nombrado } from './_pruebas/libro-pequeno.ts';
import { soloConPagina } from './con-pagina.ts';

const LIBRO = [
  nombrado('termino:tlb', 'TLB'),
  nombrado('capitulo:tlb', 'La TLB', { explica: ['termino:tlb'] }),
  nombrado('seccion:tlb#dentro', 'Por dentro', { explica: ['termino:tlb'] }),
  nombrado('hiperarista:he-memoria', 'Memoria'),
  nombrado('hito:ms-1962', 'Atlas'),
];
const quedan = (paginas: readonly string[]): readonly string[] =>
  soloConPagina(LIBRO, paginas).map(({ elemento }) => elemento);

describe('solo lo que tiene página que abrir', () => {
  it('queda lo que está en una carpeta con una página para cada cosa', () => {
    expect(quedan(['/src/pages/libro/[capitulo].astro'])).toEqual(['capitulo:tlb', 'seccion:tlb#dentro']);
    expect(quedan(['/src/pages/historia/temas/[tema].astro'])).toEqual(['hiperarista:he-memoria']);
    expect(quedan(['/src/pages/historia/[...hito].astro'])).toEqual(['hito:ms-1962']);
  });

  it('el índice de una carpeta no es la página de cada cosa', () => {
    expect(quedan(['/src/pages/libro/index.astro', '/src/pages/index.astro'])).toEqual([]);
  });

  it('un archivo que se parece a una página y no lo es no abre nada', () => {
    expect(quedan(['/copia/src/pages/libro/[capitulo].astro'])).toEqual([]);
    expect(quedan(['/src/pages/libro/[capitulo].astro.txt'])).toEqual([]);
  });

  it('nadie explica un término que no está', () => {
    const [capitulo] = soloConPagina(LIBRO, ['/src/pages/libro/[capitulo].astro']);
    expect(capitulo?.explica).toEqual([]);
    const todo = soloConPagina(LIBRO, [
      '/src/pages/libro/[capitulo].astro',
      '/src/pages/glosario/[termino].astro',
    ]);
    expect(todo.map(({ explica }) => explica)).toEqual([[], ['termino:tlb'], ['termino:tlb']]);
  });
});
