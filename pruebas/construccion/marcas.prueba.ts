/**
 * Ningún lector ve una marca sin interpretar. Los textos que van en un atributo (el título de una nota, la
 * pregunta de una predicción, el lugar de una cita) no pasan por Markdown, y sus acentos graves saldrían tal
 * cual en la página. En los capítulos escritos lo mira escritos.prueba.ts.
 */
import { readdir } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { construir } from './construir.ts';
import { marcasSueltas } from './marcas.ts';

describe('las marcas de los textos que van en un atributo', () => {
  it('se dibujan: código y cursiva en todos los componentes', async () => {
    const { bien, registro, leer } = await construir('marcas', {
      'v1/marcas.mdx': [
        '## Marcas',
        '<Nota titulo="Al `recibir` le falta *algo*">\n\nUna nota.\n\n</Nota>',
        '<Comparativa titulo="Quién puso cada `mapa`">\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n</Comparativa>',
        '<Predice id="una" pregunta="¿Qué escribe `main`?">\n  <Opcion correcta>Uno</Opcion>\n  <Opcion>Dos</Opcion>\n  <Respuesta>Uno.</Respuesta>\n</Predice>',
        '<Ejercicio id="dos" titulo="Un `for` traducido a mano" tipo="lapiz">\n\nTradúcelo.\n\n<Solucion>\n\nAsí.\n\n</Solucion>\n\n</Ejercicio>',
        'El compilador avisa <F id="04-especificacion-2024-wg14-c23-n3220" en="§3.9, `-Wall`" />.',
      ].join('\n\n'),
    });
    expect(registro).not.toMatch(/\[ERROR\]/u);
    expect(bien).toBe(true);
    const html = await leer('libro/marcas/index.html');
    expect(marcasSueltas(html)).toEqual([]);
    for (const dicho of ['recibir', 'mapa', 'main', 'for', '-Wall'])
      expect(html).toContain(`<code>${dicho}</code>`);
    expect(html).toContain('<em>algo</em>');
    expect(html).toContain('aria-label="Nota: Al recibir le falta algo"');

    // Y las páginas del glosario, que se construyen con cualquier libro.
    const palabras = (await readdir(new URL('../../contenido/ontologia/', import.meta.url)))
      .filter((archivo) => /^[^_.][^.]*\.ts$/u.test(archivo))
      .map((archivo) => archivo.slice(0, -3));
    const paginas = await Promise.all(palabras.map((id) => leer(`glosario/${id}/index.html`)));
    expect(paginas.length).toBeGreaterThan(100);
    expect(paginas.flatMap(marcasSueltas)).toEqual([]);
  });

  const pagina = (dentro: string, titulo = '') =>
    marcasSueltas(`<html><head><title>${titulo}</title></head><body>${dentro}</body></html>`);

  it('en un dibujo, dos asteriscos delante de un nombre son un puntero a un puntero', () => {
    expect(pagina('<svg><text>**p = 5;</text><text> **p </text></svg>')).toEqual([]);
    expect(pagina('<a href="#p" class="nombre" data-senala="p" aria-hidden="true"> **p </a>')).toEqual([]);
    expect(pagina('<svg><text>**así**</text><text>`p`</text></svg>')).toEqual(['**así**', '`p`']);
    expect(pagina('<p>**p = 5;</p>')).toEqual(['**p = 5;']);
  });

  it('en un simulador, dos asteriscos son lo que diga su lenguaje, y una negrita solo si se abren y se cierran', () => {
    const banco = (dentro: string) => pagina(`<estratos-banco data-x>${dentro}</estratos-banco>`);
    expect(banco('<p>La fórmula: A + B**C*(E+F)</p><b>**</b>')).toEqual([]);
    expect(banco('<p aria-label="La fórmula: A + B**C*(E+F)">x**2 + y**2</p>')).toEqual([]);
    expect(banco('<b aria-label="**q = &#x27;X&#x27;;: no compila" title="**q">**q</b>')).toEqual([]);
    expect(banco('<p>Es **así**, y no `asá`</p><p>**dos palabras**</p>')).toEqual([
      'Es **así**, y no `asá`',
      '**dos palabras**',
    ]);
    expect(banco('<p aria-label="**así**">[[puntero]]</p>')).toEqual(['[[puntero]]', '**así**']);
    // Lo que se imprime de él, también.
    expect(pagina('<noscript><b>B</b><i>**</i><b>C</b><p>**así**</p></noscript>')).toEqual(['**así**']);
    // Fuera de ellos sigue contando también la que se ha quedado abierta.
    expect(pagina('<p>**así</p>')).toEqual(['**así']);
  });

  it('en un dibujo, un asterisco que no toca ninguna palabra no abre una cursiva', () => {
    expect(pagina('<svg><text>Accept: */*</text><text>2 * 3 * 4</text></svg>')).toEqual([]);
    expect(pagina('<svg><text>*así*</text><text>**así**</text></svg>')).toEqual(['*así*', '**así**']);
  });

  it('en un dibujo, un atributo de C++ no es un término sin enlazar', () => {
    expect(pagina('<svg><text>[[nodiscard]]</text><text>[[likely]] si</text></svg>')).toEqual([]);
    expect(pagina('<svg><g aria-label="[[indeterminate]]: GCC, no"></g></svg>')).toEqual([]);
    expect(pagina('<svg><text>[[puntero]]</text></svg><p>[[nodiscard]]</p>')).toEqual([
      '[[puntero]]',
      '[[nodiscard]]',
    ]);
  });

  it('una marca suelta se encuentra donde se lee, y no dentro del código', () => {
    expect(pagina('<p>Al `recibir`</p>')).toEqual(['Al `recibir`']);
    expect(pagina('<p aria-label="Al `recibir`">Al recibir</p>')).toEqual(['Al `recibir`']);
    expect(pagina('<a data-lugar="§3, `-Wall`">C23</a>')).toEqual(['§3, `-Wall`']);
    expect(pagina('', '`volatile` · Glosario')).toEqual(['`volatile` · Glosario']);
    expect(pagina('<template><p>`una`</p></template>')).toEqual(['`una`']);
    expect(pagina('<p>Un [[puntero]]</p><p>*así*</p><p>o **así**</p>')).toEqual([
      'Un [[puntero]]',
      '*así*',
      'o **así**',
    ]);
    expect(pagina('<p>En Bash, <code>`date`</code></p><script>`a`</script><pre>`b`</pre>')).toEqual([]);
    expect(pagina('<textarea>.text : { *(.text*) }</textarea>')).toEqual([]);
    expect(pagina('<p>[14, p. 17, [K65]]</p><p>S* y R*, dirty_*, 3 * 4 * 5</p>')).toEqual([]);
    expect(
      pagina('<p>m · log* n, y sale log**:</p><p>Para log** es igual, y con log**, también.</p>'),
    ).toEqual([]);
    expect(pagina('<p>pegada**así**</p><p>o ** abierta</p>')).toEqual(['pegada**así**', 'o ** abierta']);
  });
});
