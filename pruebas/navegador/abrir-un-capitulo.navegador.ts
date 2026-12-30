/**
 * Las letras de un capítulo tienen que estar antes de repartirlo en páginas. La que llega después obliga a colocarlo entero
 * otra vez, que es lo que más tarda al abrirlo. Se mira en el sitio ya construido, que es lo que se publica.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';

const SITIO = fileURLToPath(new URL('../../dist/', import.meta.url));

test.skip(!existsSync(`${SITIO}libro/`), 'El sitio no está construido: `pnpm build`');
let servidor: Servidor | null = null;
test.beforeAll(async () => {
  servidor = await servirCarpeta(SITIO);
});
test.afterAll(() => servidor?.cerrar());

// Uno con ecuaciones y exponentes, otro con un apellido de fuera, y dos con Rayos X y «C++» en cada página.
for (const capitulo of ['dram', 'coherencia', 'raii', 'memoria-virtual'])
  test(`en «${capitulo}», las letras están antes de repartirlo en páginas`, async ({ page }) => {
    await page.addInitScript(() => {
      // Lo que se pide desde que el libro está abierto, con su familia y sus caracteres.
      const tarde = new Set<string>();
      Object.assign(globalThis, { tarde });
      document.fonts.addEventListener('loading', () => {
        if (document.querySelector('[data-libro][data-abierto]') === null) return;
        for (const { family, weight, style, unicodeRange, status } of document.fonts)
          if (status === 'loading') tarde.add([family, weight, style, unicodeRange.slice(0, 40)].join(' '));
      });
    });
    await page.goto(`${servidor?.origen ?? ''}/libro/${capitulo}/`);
    await expect(page.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
    const tarde = await page.evaluate(async () => {
      for (let i = 0; i < 20; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
      await document.fonts.ready;
      const vistas: unknown = Reflect.get(globalThis, 'tarde');
      return vistas instanceof Set ? [...vistas].map(String) : ['no se ha mirado'];
    });
    expect(tarde).toEqual([]);
  });
