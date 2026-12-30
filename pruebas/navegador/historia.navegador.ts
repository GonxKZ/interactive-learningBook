/** El testigo de la historia en Chrome: la lupa se arrastra y se lleva con las flechas, y los nombres no se pisan. */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  const hoja = await readFile(
    fileURLToPath(new URL('../../src/ui/historia/testigo.css', import.meta.url)),
    'utf8',
  );
  const muestra = await escaparate('/src/ui/historia/Testigo.muestra.astro');
  // En el libro, el alto lo pone la página.
  cuerpo = `${muestra}<style>${hoja} main { --caja-alto: 88vh; --renglon: 1.5rem }</style><script type="module">import '#ui/historia/testigo.ts';</script>`;
});

const abrir = async (pagina: Page, ancho: number, alto: number) => {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await abrirConModulos(pagina, cuerpo);
  await pagina.locator('his-testigo[data-vivo]').waitFor();
};

const alaVista = (pagina: Page) =>
  pagina.evaluate(() => {
    const lado = document.querySelector('.his-testigo__lado')?.getBoundingClientRect();
    const nombres = [...document.querySelectorAll<HTMLElement>('.his-testigo__nombres > li')]
      .filter((sitio) => sitio.style.visibility !== 'hidden' && sitio.style.opacity === '1')
      .map((sitio) => ({
        caja: sitio.querySelector('a')?.getBoundingClientRect(),
        anio: Number(sitio.querySelector('b')?.textContent),
        elegido: sitio.hasAttribute('data-elegido'),
      }))
      .toSorted((a, b) => (a.caja?.top ?? 0) - (b.caja?.top ?? 0));
    const cabe = nombres.every(
      ({ caja }) =>
        caja !== undefined &&
        lado !== undefined &&
        caja.top >= lado.top - 1 &&
        caja.bottom <= lado.bottom + 1 &&
        caja.right <= innerWidth,
    );
    const sePisan = nombres.filter(({ caja }, k) => (caja?.top ?? 0) < (nombres[k - 1]?.caja?.bottom ?? 0));
    return {
      cabe,
      sePisan: sePisan.length,
      anios: nombres.map(({ anio }) => anio),
      elegidos: nombres.filter(({ elegido }) => elegido).length,
      sobra: document.documentElement.scrollWidth - innerWidth,
    };
  });

test('los nombres caben a su lado sin pisarse, con lo más reciente arriba', async ({ page }) => {
  for (const [ancho, alto] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1366, 768],
  ] as const) {
    await abrir(page, ancho, alto);
    for (const tecla of ['Home', 'PageUp', 'End']) {
      if (tecla !== 'PageUp') await page.getByRole('slider').press(tecla);
      else for (let paso = 0; paso < 6; paso += 1) await page.getByRole('slider').press(tecla);
      const { anios, ...resto } = await alaVista(page);
      const donde = `a ${String(ancho)} px, después de ${tecla}`;
      expect(resto, donde).toEqual({ cabe: true, sePisan: 0, elegidos: 1, sobra: 0 });
      expect(anios, donde).toEqual(anios.toSorted((a, b) => b - a));
    }
  }
});

test('la lupa se lleva con las flechas y se arrastra, y dice en qué momento está', async ({ page }) => {
  await abrir(page, 1366, 768);
  const lupa = page.getByRole('slider');
  await expect(lupa).toHaveAttribute(
    'aria-valuetext',
    /^1972, Creación de C .*\. Unido con 1967, BCPL.*; 1982, /u,
  );
  await lupa.press('Home');
  await expect(lupa).toHaveAttribute('aria-valuenow', '1');
  await expect(lupa).toHaveAttribute('aria-valuetext', /^1936, /u);
  await lupa.press('ArrowUp');
  await expect(lupa).toHaveAttribute('aria-valuetext', /^1938, /u);

  const caja = await lupa.boundingBox();
  if (caja === null) throw new Error('No se ve la columna');
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height - 4);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width / 2, caja.y + 1, { steps: 5 });
  await page.mouse.up();
  await expect(lupa).toHaveAttribute('aria-valuetext', /^2026, /u);
  const elegido = page.locator('.his-testigo__nombres > li[data-elegido] a');
  await expect(elegido).toHaveCount(1);
  await expect(elegido).toHaveAttribute('href', /^\/historia\/ms-2026-/u);
});

test('se entiende sin ver el dibujo', async ({ page }) => {
  await abrir(page, 1366, 768);
  const { violations } = await new AxeBuilder({ page })
    .include('his-testigo')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([]);
});
