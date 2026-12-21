/**
 * Lo que solo se ve al construir el sitio de verdad. Cada caso es un libro de uno o dos capítulos.
 * Ver docs/adr/0010-estrategia-de-pruebas.md
 */
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { construir } from './construir.ts';

const GUIA = new URL('../../docs/guias/componentes/README.md', import.meta.url);
const COMPONENTES = new URL('../../src/ui/composicion/componentes.ts', import.meta.url);

const hojasDe = (html: string): readonly string[] =>
  [...html.matchAll(/<link rel="stylesheet" href="\/([^"]+)"/gu)].map(([, ruta = '']) => ruta);

describe('un libro correcto', () => {
  it('publica las fórmulas, el código y las órdenes tal como se escribieron', async () => {
    const { bien, registro, leer } = await construir('muestra', {
      'v1/muestra.mdx': [
        '## Un resorte',
        'Su energía es $E = \\frac{1}{2} k x^2$, y todo se instala con --frozen-lockfile.',
        '$$\n\\int_0^1 x\\,dx = \\frac{1}{2}\n$$',
        '```c\nint main(void) { return 0; }\n```',
      ].join('\n\n'),
      'v2/sin-formulas.mdx': '## Solo texto\n\nNada más.',
      'v2/_notas.mdx': 'Esto no se publica.',
    });
    expect(registro).not.toMatch(/\[(?:WARN|ERROR)\]/u);
    expect(bien).toBe(true);

    const muestra = await leer('libro/muestra/index.html');
    expect(muestra.match(/class="katex"/gu)).toHaveLength(2);
    expect(muestra).toContain('con --frozen-lockfile.');
    expect(muestra).toContain('--astro-code-token-keyword');

    // La hoja de KaTeX es la que esconde la versión para lectores de pantalla: sin ella se ven las dos.
    // La página que no tiene fórmulas no la pide.
    const estilosDe = async (html: string) => (await Promise.all(hojasDe(html).map(leer))).join('\n');
    expect(await estilosDe(muestra)).toMatch(/\.katex \.katex-mathml\{[^}]*clip/u);
    expect(await estilosDe(await leer('libro/sin-formulas/index.html'))).not.toContain('.katex');
    await expect(leer('libro/notas/index.html')).rejects.toThrow(/ENOENT/u);
  });

  it('la guía tiene un ejemplo de cada componente, y todos se pueden copiar tal cual', async () => {
    const guia = await readFile(GUIA, 'utf8');
    const ejemplos = [...guia.matchAll(/^```mdx\n(.*?)^```$/gmsu)].map(([, texto = '']) => texto).join('\n');
    const usados = new Set([...ejemplos.matchAll(/<([A-Z]\w*)/gu)].map(([, nombre = '']) => nombre));
    const registrados = [...(await readFile(COMPONENTES, 'utf8')).matchAll(/^import (\w+) from/gmu)];
    expect([...usados].sort()).toEqual(registrados.map(([, nombre = '']) => nombre).sort());

    const { bien, registro, leer } = await construir('guia', { 'v1/guia.mdx': ejemplos });
    expect(registro).not.toMatch(/\[(?:WARN|ERROR)\]/u);
    expect(bien).toBe(true);
    const html = await leer('libro/guia/index.html');
    // Astro incrusta dentro del artículo los módulos pequeños de cliente, cuyo minificador usa acentos graves.
    const articulo = html.slice(html.indexOf('<article')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, '');
    expect(articulo).not.toContain('undefined');
    expect(articulo, 'marcas sin interpretar').not.toContain('`');
  });
});

describe('un libro con un error no se publica', () => {
  it('dos capítulos con el mismo nombre', async () => {
    const { bien, registro } = await construir('repetido', {
      'v1/memoria.mdx': 'Volumen uno.',
      'v2/memoria.mdx': 'Volumen dos.',
    });
    expect(bien).toBe(false);
    expect(registro).toContain('v1/memoria.mdx');
    expect(registro).toContain('v2/memoria.mdx');
  });

  it.each(['v9/perdido.mdx', 'suelto.mdx', 'v1/Con-Mayúsculas.mdx', 'v1/otra/hondo.mdx'])(
    'un capítulo en %s',
    async (ruta) => {
      const { bien, registro } = await construir('perdido', { 'v1/bueno.mdx': 'Bien.', [ruta]: 'Mal.' });
      expect(bien).toBe(false);
      expect(registro).toContain(`${ruta} no es un capítulo`);
    },
  );

  it('una fórmula mal escrita, y dice en qué línea', async () => {
    const { bien, registro } = await construir('formula', {
      'v1/formula.mdx': '## Resortes\n\nLa energía es $\\frac{1}{2$ y ya.',
    });
    expect(bien).toBe(false);
    expect(registro).toContain('La fórmula «\\frac{1}{2» no se puede dibujar');
    expect(registro).toMatch(/formula\.mdx:3:\d+/u);
  });
});
