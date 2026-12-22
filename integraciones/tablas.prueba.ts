import type { Element } from 'hast';
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic';
import { visit } from 'unist-util-visit';
import { describe, expect, it } from 'vitest';
import { tablasEstrechas } from './tablas.ts';

function apuntes(html: string): readonly (readonly [string, unknown])[] {
  const arbol = fromHtmlIsomorphic(html, { fragment: true });
  tablasEstrechas()(arbol);
  const salen: (readonly [string, unknown])[] = [];
  visit(arbol, 'element', ({ tagName, properties }: Element) => {
    if (tagName === 'table') salen.push([tagName, properties['dataEstrecha']]);
    if (/^t[hd]$/u.test(tagName)) salen.push([tagName, properties['dataColumna']]);
  });
  return salen;
}

const tabla = (cabeza: readonly string[], ...filas: readonly (readonly string[])[]): string =>
  `<table><thead><tr>${cabeza.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas
    .map((fila) => `<tr>${fila.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;

describe('lo que se apunta en cada tabla', () => {
  it('cada celda sabe de qué columna es, menos la primera, que es el título de la fila', () => {
    expect(
      apuntes(tabla(['Tipo', 'Bits  de <em>más</em>', 'Año'], ['<code>int</code>', '32', '1972'])),
    ).toEqual([
      ['table', 'fichas'],
      ['th', undefined],
      ['th', undefined],
      ['th', undefined],
      ['td', undefined],
      ['td', 'Bits de más'],
      ['td', 'Año'],
    ]);
  });

  it('dos columnas estrechas caben; con un código largo dentro de una frase, no', () => {
    expect(apuntes(tabla(['Campo', 'Qué dice'], ['Pid', 'El de este hilo']))[0]).toEqual(['table', 'cabe']);
    expect(
      apuntes(
        tabla(['Orden', 'Qué hace'], ['<code>cat /proc/self/status</code>', 'Enseña el <code>estado</code>']),
      )[0],
    ).toEqual(['table', 'cabe']);
    expect(
      apuntes(
        tabla(['Orden', 'Qué hace'], ['<code>cat /proc/self/smaps</code>', 'Como <code>pmap -XX $$</code>']),
      )[0],
    ).toEqual(['table', 'fichas']);
  });

  it('la que no cabe ni en una página ancha lo lleva apuntado', () => {
    const ancha = (cuantas: number): unknown => {
      const nombres = Array.from({ length: cuantas }, () => 'inmediato');
      const arbol = fromHtmlIsomorphic(tabla(nombres, nombres), { fragment: true });
      tablasEstrechas()(arbol);
      const [primera] = arbol.children;
      return primera?.type === 'element' ? primera.properties['dataAncha'] : null;
    };
    expect(ancha(6)).toBeUndefined();
    expect(ancha(7)).toBe('');
  });

  it('la esquina de una tabla de doble entrada puede ir vacía; otra columna sin nombre la deja como estaba', () => {
    expect(apuntes(tabla(['', 'C', 'C++'], ['Año', '1972', '1985']))[0]).toEqual(['table', 'fichas']);
    expect(apuntes(tabla(['Tipo', ''], ['int', '32']))[0]).toEqual(['table', undefined]);
    expect(apuntes('<table><tbody><tr><td>1</td></tr></tbody></table>')[0]).toEqual(['table', undefined]);
  });
});
