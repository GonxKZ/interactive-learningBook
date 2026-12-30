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
    // Se apunta cuáles faltan en el momento en que el libro queda repartido, y luego se mira cuáles de esas han llegado.
    await page.addInitScript(() => {
      const faltan = new Set<FontFace>();
      Object.assign(globalThis, { faltan });
      const ojo = new MutationObserver(() => {
        if (document.querySelector('[data-libro][data-abierto]') === null) return;
        ojo.disconnect();
        for (const letra of document.fonts) if (letra.status !== 'loaded') faltan.add(letra);
      });
      ojo.observe(document, { subtree: true, childList: true, attributeFilter: ['data-abierto'] });
    });
    await page.goto(`${servidor?.origen ?? ''}/libro/${capitulo}/`);
    await expect(page.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
    const tarde = await page.evaluate(async () => {
      for (let i = 0; i < 20; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
      await document.fonts.ready;
      const faltaban: unknown = Reflect.get(globalThis, 'faltan');
      if (!(faltaban instanceof Set) || faltaban.size === 0) return ['no se ha mirado'];
      return [...faltaban].flatMap((letra) =>
        letra instanceof FontFace && letra.status === 'loaded'
          ? [[letra.family, letra.weight, letra.style, letra.unicodeRange.slice(0, 40)].join(' ')]
          : [],
      );
    });
    expect(tarde).toEqual([]);
  });
