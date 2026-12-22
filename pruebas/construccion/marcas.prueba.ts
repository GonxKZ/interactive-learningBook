/**
 * Ningún lector ve una marca sin interpretar. Los textos que van en un atributo (el título de una nota, la
 * pregunta de una predicción, el lugar de una cita) no pasan por Markdown, y sus acentos graves saldrían tal
 * cual en la página.
 */
import { readdir, readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { describe, expect, it } from 'vitest';
import { construir } from './construir.ts';

const CONTENIDO = new URL('../../contenido/', import.meta.url);

/**
 * Los trozos con un acento grave fuera del código, tal como se leen o como los dice un lector de pantalla.
 * Lo que va en una plantilla también cuenta: es la ficha que se abrirá al tocar una palabra.
 */
function acentosSueltos(html: string): readonly string[] {
  const sinCodigo = html
    .slice(html.indexOf('<body'))
    .replace(/<(script|style|pre|code|annotation)\b[^>]*>.*?<\/\1>|<!--.*?-->/gsu, '');
  const dichos = [...sinCodigo.matchAll(/\s(?:aria-label|title|alt)="([^"]*)"/gu)].map(
    ([, dicho = '']) => dicho,
  );
  return [...sinCodigo.replace(/<[^>]*>/gu, '\n').split('\n'), ...dichos].filter((trozo) =>
    trozo.includes('`'),
  );
}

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
    expect(acentosSueltos(html)).toEqual([]);
    for (const dicho of ['recibir', 'mapa', 'main', 'for', '-Wall'])
      expect(html).toContain(`<code>${dicho}</code>`);
    expect(html).toContain('<em>algo</em>');
    expect(html).toContain('aria-label="Nota: Al recibir le falta algo"');
  });

  it('no queda ninguna sin interpretar en los capítulos escritos', async () => {
    const rutas = (await readdir(CONTENIDO, { recursive: true })).filter((ruta) =>
      /^v[1-8]\/[^_][^/]*\.mdx$/u.test(ruta),
    );
    expect(rutas).not.toEqual([]);
    const capitulos = await Promise.all(
      rutas.map(async (ruta) => [ruta, await readFile(new URL(ruta, CONTENIDO), 'utf8')] as const),
    );
    const { bien, leer } = await construir('marcas-del-libro', Object.fromEntries(capitulos));
    expect(bien).toBe(true);
    const sueltos = await Promise.all(
      rutas.map(async (ruta) => {
        const capitulo = basename(ruta, '.mdx');
        return acentosSueltos(await leer(`libro/${capitulo}/index.html`)).map(
          (trozo) => `${capitulo}: ${trozo}`,
        );
      }),
    );
    expect(sueltos.flat()).toEqual([]);
  });

  it('un acento suelto se encuentra donde se lee, y no dentro del código', () => {
    const pagina = (dentro: string) => acentosSueltos(`<html><head>\`</head><body>${dentro}</body></html>`);
    expect(pagina('<p>Al `recibir`</p>')).toEqual(['Al `recibir`']);
    expect(pagina('<p aria-label="Al `recibir`">Al recibir</p>')).toEqual(['Al `recibir`']);
    expect(pagina('<template><p>`una`</p></template>')).toEqual(['`una`']);
    expect(pagina('<p>En Bash, <code>`date`</code></p><script>`a`</script><pre>`b`</pre>')).toEqual([]);
  });
});
