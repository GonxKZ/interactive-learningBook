/**
 * Reglas de estilo que dependen del navegador: impresión siempre en claro (aunque el lector haya
 * elegido el tema oscuro) y líneas de clase de verdad que respetan los colores forzados del sistema.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta: string): Promise<string> => readFile(join(RAIZ, ruta), 'utf8');

test.describe('impresión siempre en claro', () => {
  for (const atributo of ['', 'data-tema="oscuro"']) {
    test(`en papel usa el tema claro (${atributo || 'tema del sistema oscuro'})`, async ({ browser }) => {
      const contexto = await browser.newContext({ colorScheme: 'dark' });
      const pagina = await contexto.newPage();
      const tokens = await leer('src/ui/estilo/tokens.css');
      await pagina.setContent(
        `<!doctype html><html lang="es" ${atributo}><head><style>${tokens} body{background:var(--papel);color:var(--tinta);}</style></head><body><p>Texto</p></body></html>`,
      );
      const enPantalla = await pagina.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await pagina.emulateMedia({ media: 'print', colorScheme: 'dark' });
      const impreso = await pagina.evaluate(() => ({
        esquema: getComputedStyle(document.documentElement).colorScheme,
        fondo: getComputedStyle(document.body).backgroundColor,
      }));
      expect(impreso.esquema).toBe('light');
      expect(impreso.fondo).not.toBe(enPantalla);
      await contexto.close();
    });
  }
});

test.describe('líneas con colores forzados', () => {
  test('conservan los colores del sistema en enlaces, texto secundario e hijos', async ({ browser }) => {
    const contexto = await browser.newContext({ colorScheme: 'dark', forcedColors: 'active' });
    const pagina = await contexto.newPage();
    const [tokens, lineas] = await Promise.all([
      leer('src/ui/estilo/tokens.css'),
      leer('src/ui/estilo/lineas.css'),
    ]);
    await pagina.setContent(
      `<!doctype html><html lang="es"><head><style>${tokens}${lineas}
        @layer componentes {
          .secundario { color: oklch(0.25 0.01 265); }
          a { color: var(--tinta); }
        }
      </style></head><body>
        <p id="texto-normal">Normal</p>
        <a id="enlace-normal" href="#a">Enlace</a>
        <a id="enlace-linea" href="#b" data-linea="norma">Norma</a>
        <span id="secundario-linea" class="secundario" data-linea="abi">Secundario</span>
        <p data-linea="observacion"><a id="enlace-hijo" href="#c">Hijo</a></p>
      </body></html>`,
    );
    const colores = await pagina.evaluate(() => {
      const colorDe = (id: string): string =>
        getComputedStyle(document.getElementById(id) ?? document.body).color;
      return {
        textoNormal: colorDe('texto-normal'),
        enlaceNormal: colorDe('enlace-normal'),
        enlaceLinea: colorDe('enlace-linea'),
        secundarioLinea: colorDe('secundario-linea'),
        enlaceHijo: colorDe('enlace-hijo'),
      };
    });
    expect(colores.enlaceLinea).toBe(colores.enlaceNormal);
    expect(colores.secundarioLinea).toBe(colores.textoNormal);
    expect(colores.enlaceHijo).toBe(colores.enlaceNormal);
    await contexto.close();
  });
});
