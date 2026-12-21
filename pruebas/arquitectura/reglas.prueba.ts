/**
 * ¿Saltan de verdad las reglas de ESLint? Una que no llega a un archivo no avisa de que no llega, y en los
 * `.astro` es fácil que pase. Ver docs/adr/0002-arquitectura-hexagonal.md
 */
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function faltas(ruta: string, texto: string): Promise<readonly string[]> {
  const resultados = await eslint.lintText(texto, { filePath: ruta });
  return resultados.flatMap(({ messages }) =>
    messages.map(({ line, ruleId, message }) => `${line} ${ruleId ?? message}`),
  );
}

// La primera vez, ESLint carga los tipos del proyecto entero, y eso tarda más cuanto más crece el libro.
beforeAll(async () => {
  await Promise.all([faltas('src/domain/azar/azar.ts', ''), faltas('src/ui/muestra.astro', '')]);
}, 180_000);

describe('las reglas alcanzan a los `.astro`', () => {
  it('a la cabecera y a lo que hay entre las etiquetas', async () => {
    const texto = [
      '---',
      "import { componentes as abrir } from '#ui/composicion/componentes.ts';",
      "const datos: any = abrir('');",
      'const nombre = Astro.props.nombre as string;',
      'const primero = [nombre][0]!;',
      '---',
      '<p title={primero}>{datos as string}</p>',
    ].join('\n');
    expect(await faltas('src/ui/muestra.astro', texto)).toEqual([
      '2 boundaries/dependencies',
      '3 @typescript-eslint/no-explicit-any',
      '4 @typescript-eslint/consistent-type-assertions',
      '5 @typescript-eslint/no-non-null-assertion',
      '7 @typescript-eslint/consistent-type-assertions',
    ]);
  });

  it('y al código que se ejecuta en el navegador', async () => {
    const texto = [
      '<button>Abrir</button>',
      '<script>',
      "  import { componentes as abrir } from '#ui/composicion/componentes.ts';",
      "  const boton = document.querySelector('button') as HTMLElement;",
      '  console.log(abrir, boton);',
      '</script>',
    ].join('\n');
    expect(await faltas('src/ui/muestra.astro', texto)).toEqual([
      '3 boundaries/dependencies',
      '4 @typescript-eslint/consistent-type-assertions',
      '5 no-console',
    ]);
  });
});

it('ninguna regla se apaga desde el archivo que la incumple', async () => {
  const texto = [
    '---',
    '// eslint-disable-next-line @typescript-eslint/no-explicit-any',
    'const uno: any = 1;',
    '// @ts-expect-error: para que pase',
    "const dos: number = 'a';",
    '---',
    '<p>{uno}{dos}</p>',
  ].join('\n');
  const vistas = await faltas('src/ui/muestra.astro', texto);
  expect(vistas).toContain('3 @typescript-eslint/no-explicit-any');
  expect(vistas).toContain('4 @typescript-eslint/ban-ts-comment');
});

it('en el dominio nadie mira el reloj ni tira los dados', async () => {
  const texto = [
    'export const uno = Date();',
    'export const dos = new Date();',
    'export const tres = globalThis.Date.now();',
    "export const cuatro = new Intl.DateTimeFormat('es');",
    'export const cinco = Math.random();',
    'export const buena = new Date(2026, 0, 1);',
  ].join('\n');
  // Con la ruta de un archivo que existe: el servicio de tipos no admite otra.
  const vistas = (await faltas('src/domain/azar/azar.ts', texto)).filter((falta) =>
    falta.includes('restricted'),
  );
  expect(vistas).toEqual([
    '1 no-restricted-syntax',
    '2 no-restricted-syntax',
    '3 no-restricted-properties',
    '4 no-restricted-syntax',
    '5 no-restricted-properties',
  ]);
});
