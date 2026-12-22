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
      'v2/_borrador.md': 'Esto tampoco.',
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
    // Un componente que dibuja sus fórmulas la trae consigo.
    expect(await estilosDe(await leer('formulas/ec-amdahl/index.html'))).toMatch(
      /\.katex \.katex-mathml\{[^}]*clip/u,
    );
    await expect(leer('libro/notas/index.html')).rejects.toThrow(/ENOENT/u);
  });

  it('los dólares de una orden y las barras de una tabla, bien escritos, se publican tal cual', async () => {
    const { bien, registro, leer } = await construir('dolares', {
      'v1/dolares.mdx': [
        '## Variables',
        'Las variables \\$HOME y \\$PATH del intérprete, o `$HOME` y `$PATH` como código. Cuesta 5 \\$. En línea $$a+b$$.',
        [
          '| Fórmula | Orden |',
          '|---|---|',
          '| $a \\vert b$ | `cut -d\\| -f1` |',
          '| $\\|x\\|$ | $PATH |',
        ].join('\n'),
      ].join('\n\n'),
    });
    expect(registro).not.toMatch(/\[(?:WARN|ERROR)\]/u);
    expect(bien).toBe(true);
    const html = await leer('libro/dolares/index.html');
    expect(html).toContain('Las variables $HOME y $PATH del intérprete');
    expect(html).toContain('<code>$HOME</code>');
    expect(html).toContain('Cuesta 5 $.');
    expect(html).toContain('<code>cut -d| -f1</code>');
    expect(html).toMatch(/<td>\s*\$PATH\s*<\/td>/u);
    expect(html.match(/class="katex"/gu)).toHaveLength(3);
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

  it.each([
    'v9/perdido.mdx',
    'suelto.mdx',
    'v1/Con-Mayúsculas.mdx',
    'v1/otra/hondo.mdx',
    'v1/apunte.md',
    'v2/grande.MDX',
    'v3/notas.markdown',
  ])('un capítulo en %s', async (ruta) => {
    const { bien, registro } = await construir('perdido', { 'v1/bueno.mdx': 'Bien.', [ruta]: 'Mal.' });
    expect(bien).toBe(false);
    expect(registro).toContain(`${ruta} no es un capítulo`);
  });

  it('una fórmula mal escrita, y dice en qué línea', async () => {
    const { bien, registro } = await construir('formula', {
      'v1/formula.mdx': '## Resortes\n\nLa energía es $\\frac{1}{2$ y ya.',
    });
    expect(bien).toBe(false);
    expect(registro).toContain('La fórmula «\\frac{1}{2» no se puede dibujar');
    expect(registro).toMatch(/formula\.mdx:3:\d+/u);
  });

  it('unos dólares que no forman una fórmula clara, con la línea de cada uno y cómo escribirlos', async () => {
    const { bien, registro } = await construir('dolares-sueltos', {
      'v1/terminal.mdx': [
        '## Órdenes',
        'Las variables $HOME y $PATH del intérprete.',
        'Cuesta 5 $ y luego 10 $ más.',
        'En la consola: $ ls y luego $ pwd.',
        'En Bash, $$ es el PID del proceso y $$ el mismo.',
        'En un Makefile, $$HOME y $$PATH pasan al shell.',
        'Los argumentos "$@" y "$*" se parecen, y $(pwd)/$(whoami) es una ruta.',
        'Cuesta $5 y 10$ en la tienda.',
      ].join('\n\n'),
    });
    expect(bien).toBe(false);
    expect(registro).toContain(
      '«$HOME y $» no es una fórmula clara: el dólar que la cierra va detrás de un espacio. Si son los dólares de una orden o de un precio, escribe \\$',
    );
    expect(registro).toMatch(/terminal\.mdx:3:\d+/u);
    expect(registro).toContain('· Línea 5: «$ y luego 10 $» no es una fórmula clara');
    expect(registro).toContain('· Línea 7: «$ ls y luego $» no es una fórmula clara');
    expect(registro).toContain('· Línea 9: «$$ es el PID del proceso y $$» no es una fórmula clara');
    expect(registro).toContain('· Línea 11: «$$HOME y $$» no es una fórmula clara');
    expect(registro).toContain('· Línea 13: «$@" y "$» no es una fórmula clara');
    expect(registro).toContain('· Línea 13: «$(pwd)/$» no es una fórmula clara');
    expect(registro).toContain('· Línea 15: «$5 y 10$» no es una fórmula clara');
  });

  it('un enlace dentro de una fórmula', async () => {
    const { bien, registro } = await construir('formula-con-enlace', {
      'v1/enlace.mdx': '## Fuente\n\nLa constante $\\href{https://ejemplo.org}{c}$ y ya.',
    });
    expect(bien).toBe(false);
    expect(registro).toContain('usa \\href, que dentro de una fórmula no se dibuja');
    expect(registro).toMatch(/enlace\.mdx:3:\d+/u);
  });

  it('una barra que parte la celda de una tabla', async () => {
    const { bien, registro } = await construir('tabla-partida', {
      'v1/tabla.mdx': '## Valor absoluto\n\n| Fórmula | Nombre |\n|---|---|\n| $|x|$ | valor absoluto |',
    });
    expect(bien).toBe(false);
    expect(registro).toContain(
      'La fórmula «$|x|$» lleva una «|», y en una tabla esa barra parte la celda en dos',
    );
    expect(registro).toMatch(/tabla\.mdx:5:\d+/u);
  });

  it.each([
    ['| $|x|$ | B |\n|---|---|\n| 1 | 2 |', 'La fórmula «$|x|$» lleva una «|»'],
    ['| `a|b` | B |\n|---|---|\n| 1 | 2 |', 'El código «`a|b`» lleva una «|»'],
    ['$|x|$ | Nombre\n---|---\n1 | valor', 'La fórmula «$|x|$» lleva una «|»'],
  ])('una barra en la cabecera de una tabla (%s)', async (tabla, aviso) => {
    const { bien, registro } = await construir('cabecera-partida', {
      'v1/cabecera.mdx': `## Cabecera\n\n${tabla}`,
    });
    expect(bien).toBe(false);
    expect(registro).toContain(aviso);
    expect(registro).toMatch(/cabecera\.mdx:3:\d+/u);
  });

  it('una fórmula en un titular', async () => {
    const { bien, registro } = await construir('titular-con-formula', {
      'v1/titular.mdx': 'Antes.\n\n## La energía $E = mc^2$\n\nDespués.',
    });
    expect(bien).toBe(false);
    expect(registro).toContain('El titular «## La energía $E = mc^2$» lleva una fórmula');
    expect(registro).toMatch(/titular\.mdx:3:\d+/u);
  });
});
