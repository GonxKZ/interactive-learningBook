/**
 * Una salida de terminal con colores (```ansi) se publica con las variables de los tokens, también
 * cuando no es el primer bloque de código que colorea Shiki en la construcción.
 */
import { describe, expect, it } from 'vitest';
import { construir } from './construir.ts';

const ESC = '\u001b';

describe('salidas de terminal con colores', () => {
  it('cada color de la terminal sale con su variable, no con un color de relleno', async () => {
    const salida = `${ESC}[35merror:${ESC}[0m falta un punto y coma\n${ESC}[1;32mlisto${ESC}[0m en 0,4 s`;
    const { bien, registro, leer } = await construir('terminal', {
      'v1/terminal.mdx': [
        '## Antes, un programa',
        '```c\nint main(void) { return 0; }\n```',
        '## Lo que dice el compilador',
        `\`\`\`ansi\n${salida}\n\`\`\``,
        '## Y otra vez',
        `\`\`\`ansi\n${salida}\n\`\`\``,
      ].join('\n\n'),
    });
    expect(registro).not.toMatch(/\[(?:WARN|ERROR)\]/u);
    expect(bien).toBe(true);

    const html = await leer('libro/terminal/index.html');
    expect(html).not.toMatch(/color:#000000[0-9a-f]{2}/u);
    expect(html.match(/color:var\(--astro-code-ansi-magenta\)">error:/gu)).toHaveLength(2);
    expect(html.match(/color:var\(--astro-code-ansi-green\);font-weight:bold">listo/gu)).toHaveLength(2);
    expect(html).toContain('color:var(--astro-code-token-keyword)');
  });
});
