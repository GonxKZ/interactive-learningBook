/**
 * Lo que tiene que estar hecho antes de repartir un capítulo en páginas: las letras, el corte de cada figura de Rayos X y las
 * láminas fuera del texto. Lo que cambia después obliga a colocarlo entero otra vez, que es lo que más tarda al abrirlo. Se
 * mira en el sitio ya construido, que es lo que se publica.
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

for (const capitulo of ['raii', 'memoria-virtual'])
  test(`en «${capitulo}», las figuras se cortan a la vez que se reparte el libro`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    // Lo que se cambia sin soltar el hilo llega junto. Cada golpe es una vez que el navegador ha tenido que colocar el texto.
    await page.addInitScript(() => {
      const golpes: string[] = [];
      Object.assign(globalThis, { golpes });
      new MutationObserver((cambios) => {
        const suyos = cambios.flatMap(({ target, attributeName }) => {
          if (!(target instanceof Element)) return [];
          if (target.matches('.paginas') && attributeName === 'data-compuesto') return ['libro'];
          return target.matches('es-rayosx, es-rayosx *') ? ['corte'] : [];
        });
        if (suyos.length > 0) golpes.push([...new Set(suyos)].toSorted().join(' y '));
      }).observe(document, { subtree: true, attributes: true });
    });
    await page.goto(`${servidor?.origen ?? ''}/libro/${capitulo}/`);
    await expect(page.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
    const golpes = await page.evaluate(async () => {
      for (let i = 0; i < 20; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
      const vistos: unknown = Reflect.get(globalThis, 'golpes');
      return vistos;
    });
    expect(golpes).toContain('corte y libro');
    expect(golpes).not.toContain('corte');
  });

test('hasta que el libro no se reparte, una lámina no ocupa sitio en ninguna de sus dos páginas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.addInitScript(() => {
    const vistas = new Map<string, string>();
    Object.assign(globalThis, { vistas });
    new MutationObserver(() => {
      for (const una of document.querySelectorAll(
        '.paginas:not([data-compuesto]) > :is(.levantable, .otra-mitad)',
      ))
        vistas.set(una.className, getComputedStyle(una).display);
    }).observe(document, { subtree: true, childList: true });
  });
  await page.goto(`${servidor?.origen ?? ''}/libro/raii/`);
  await expect(page.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
  const vistas = await page.evaluate(() => {
    const suyas: unknown = Reflect.get(globalThis, 'vistas');
    return suyas instanceof Map ? [...suyas].toSorted() : [];
  });
  expect(vistas).toEqual([
    ['levantable', 'none'],
    ['otra-mitad', 'none'],
  ]);
  // Y repartido, sí: la página de al lado es suya.
  await expect(page.locator('.paginas > .otra-mitad').first()).toHaveCSS('display', 'block');
});

test('con el libro ya abierto, el navegador no vuelve a pedir las letras', async ({ page }) => {
  await page.goto(`${servidor?.origen ?? ''}/libro/raii/`);
  await expect(page.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
  // Con cada `<link>` que entra en la página, Chrome puede dar por nuevas todas las letras y colocarla desde cero.
  const enlaces = await page.evaluate(async () => {
    for (let i = 0; i < 90; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
    return [...document.querySelectorAll('link[rel="modulepreload"]')].map((uno) => uno.getAttribute('href'));
  });
  expect(enlaces).toEqual([]);
});
