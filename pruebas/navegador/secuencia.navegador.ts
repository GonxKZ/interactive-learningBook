/**
 * `<Secuencia>` en Chrome: se toca cualquier parte del dibujo y al pie se lee por qué pasa; se anda con el teclado; y
 * ningún texto se sale ni se pisa con otro.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(180_000);
  cuerpo = await escaparate('/src/ui/editorial/Secuencia.muestra.astro');
});

async function abrir(pagina: Page, ancho = 480): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await abrirConModulos(pagina, cuerpo);
  await expect(pagina.locator('.sec-viva')).toHaveCount(2);
  return pagina.locator('ed-secuencia');
}
/** Lo que se lee al pie de un tramo. */
const dicho = (figura: Locator, tramo = 0) => figura.locator('.sec-pie').nth(tramo).locator('[data-visto]');
const texto = (figura: Locator, paso: string) => figura.locator(`button[data-paso="${paso}"]`);

test('empieza contando el primer paso, y al tocar otro cuenta ese', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  await expect(dicho(figura)).toContainText('1. Programa a Procesador: lee una dirección.');
  await texto(figura, 'pide').click();
  await expect(dicho(figura)).toContainText('Sistema operativo a Disco: trae la página.');
  await expect(texto(figura, 'pide')).toHaveAttribute('data-luz', '');
  await expect(texto(figura, 'dato')).toHaveAttribute('data-futuro', '');
  await expect(texto(figura, 'lee')).not.toHaveAttribute('data-futuro', '');
});

test('la flecha, la espera y el nombre también se tocan', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  const flecha = await figura.locator('line.sec-agarre[data-paso="fallo"]').first().boundingBox();
  if (flecha === null) throw new Error('No se ve la flecha');
  await page.mouse.click(flecha.x + flecha.width / 2, flecha.y + flecha.height / 2);
  await expect(dicho(figura)).toContainText('fallo de página');
  // La espera sigue en el segundo tramo. Tocada allí, se explica allí.
  await figura.locator('.sec-espera[data-paso="parado"]').last().click();
  for (const tramo of [0, 1]) await expect(dicho(figura, tramo)).toContainText('se queda parado');
  await figura.getByRole('button', { name: 'Disco', exact: true }).last().click();
  for (const tramo of [0, 1]) await expect(dicho(figura, tramo)).toContainText('Guarda las páginas');
});

test('donde se juntan dos flechas, se ha tocado la más cercana', async ({ page }) => {
  await abrir(page);
  const mal = await page.evaluate(() => {
    const fallos: string[] = [];
    for (const figura of document.querySelectorAll('ed-secuencia'))
      for (const linea of figura.querySelectorAll('line.sec-agarre')) {
        const caja = linea.closest('.sec-caja')?.getBoundingClientRect();
        if (caja === undefined) continue;
        const alReves = linea.getAttribute('x1') === '100%';
        const llana = linea.getAttribute('y2') === '0%';
        for (const parte of [0.25, 0.5, 0.75]) {
          const x = caja.left + caja.width * (alReves ? 1 - parte : parte);
          const y = caja.top + (llana ? 0 : caja.height * parte);
          scrollTo(0, scrollY + y - innerHeight / 2);
          const en = linea.closest('.sec-caja')?.getBoundingClientRect().top ?? 0;
          const debajo = document.elementFromPoint(x, en + (y - caja.top));
          // Lo que está escrito va por encima de las flechas, y una barra que se cruza también se puede tocar.
          if (debajo === null || !debajo.matches('.sec-agarre, .sec-hace, .sec-espera')) continue;
          debajo.dispatchEvent(
            new MouseEvent('click', { bubbles: true, clientX: x, clientY: en + (y - caja.top) }),
          );
          const visto = figura.querySelector('.sec-flecha[data-luz], .sec-agarre[data-luz]');
          if (visto?.getAttribute('data-paso') !== linea.getAttribute('data-paso'))
            fallos.push(`${linea.getAttribute('data-paso') ?? ''} en ${parte}`);
        }
      }
    return fallos;
  });
  expect(mal).toEqual([]);
});

test('lo que cae más abajo que el paso en el que se está sigue a lápiz, hasta el último', async ({
  page,
}) => {
  const figura = (await abrir(page)).nth(0);
  await texto(figura, 'pide').click();
  const espera = figura.locator('.sec-espera[data-paso="parado"]');
  await expect(espera.first()).not.toHaveAttribute('data-futuro', '');
  await expect(espera.last()).toHaveAttribute('data-futuro', '');
  await texto(figura, 'dato').click();
  await expect(figura.locator('[data-futuro]')).toHaveCount(0);
});

test('ningún rótulo tapa una barra', async ({ page }) => {
  for (const ancho of [320, 390, 768]) {
    await abrir(page, ancho);
    const tapadas = await page.evaluate(() => {
      const malas: string[] = [];
      for (const zona of document.querySelectorAll('.sec-escrito'))
        for (const rotulo of zona.querySelectorAll('.sec-texto'))
          for (const barra of zona.querySelectorAll('.sec-hace, .sec-espera')) {
            const [uno, otra] = [rotulo.getBoundingClientRect(), barra.getBoundingClientRect()];
            const x = Math.min(uno.right, otra.right) - Math.max(uno.left, otra.left);
            const y = Math.min(uno.bottom, otra.bottom) - Math.max(uno.top, otra.top);
            if (x > 0.5 && y > 1)
              malas.push(`${rotulo.textContent.trim()} tapa ${barra.getAttribute('data-paso') ?? ''}`);
          }
      return malas;
    });
    expect(tapadas, `a ${ancho} px`).toEqual([]);
  }
});

test('del pie se va a lo de antes y a lo de después', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  await texto(figura, 'busca').click();
  await expect(texto(figura, 'lee')).toHaveAttribute('data-cerca', '');
  await dicho(figura).getByRole('button', { name: 'Paso 1', exact: true }).click();
  await expect(texto(figura, 'lee')).toBeFocused();
  await expect(dicho(figura)).toContainText('1. Programa a Procesador');
});

test('en una página baja la explicación sale junto a lo que se toca, en su misma página', async ({
  page,
}) => {
  await abrir(page, 480);
  await page.evaluate(() => {
    const hoja = document.querySelector<HTMLElement>('.muestra-editorial');
    if (hoja === null) return;
    hoja.style.cssText =
      'position: absolute; inset: 0 auto auto 0; width: 6000px; max-width: none; height: 420px; columns: 300px; column-gap: 20px; column-fill: auto;';
    dispatchEvent(new Event('resize'));
  });
  const figura = page.locator('ed-secuencia').nth(0);
  await expect(figura.locator('.sec-con-nota').first()).toBeAttached();
  const alto = await figura.evaluate((una) => una.getClientRects().length);
  for (const paso of ['lee', 'busca', 'pide']) {
    await texto(figura, paso).click();
    const nota = figura.locator('.sec-banda > .sec-pie');
    await expect(nota).toHaveCount(1);
    await expect(nota.locator('[data-visto]')).toHaveCount(1);
    const [suya, tocado] = await Promise.all([nota.boundingBox(), texto(figura, paso).boundingBox()]);
    if (suya === null || tocado === null) throw new Error('No se ve la nota');
    expect(Math.abs(suya.x - tocado.x)).toBeLessThan(300);
    expect(suya.y).toBeGreaterThanOrEqual(-1);
    expect(suya.y + suya.height).toBeLessThanOrEqual(421);
    expect(suya.y >= tocado.y + tocado.height - 1 || suya.y + suya.height <= tocado.y + 1).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(figura.locator('.sec-banda > .sec-pie')).toHaveCount(0);
  expect(await figura.evaluate((una) => una.getClientRects().length)).toBe(alto);
});

test('con las flechas del teclado se anda hacia delante y hacia atrás', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  await texto(figura, 'lee').focus();
  for (let paso = 0; paso < 3; paso += 1) await page.keyboard.press('ArrowDown');
  await expect(texto(figura, 'fallo')).toBeFocused();
  await expect(dicho(figura)).toContainText('4. ');
  await page.keyboard.press('ArrowUp');
  await expect(dicho(figura)).toContainText('3. ');
  await page.keyboard.press('End');
  await expect(texto(figura, 'dato')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(texto(figura, 'dato')).toBeFocused();
  await expect(figura.locator('[data-futuro]')).toHaveCount(0);
});

test('en la que ocupa dos páginas, cada una cuenta lo suyo', async ({ page }) => {
  const figura = (await abrir(page)).nth(1);
  const tramos = figura.locator('.sec-tramo');
  expect(await tramos.count()).toBeGreaterThan(1);
  await texto(figura, 'm10').click();
  await expect(dicho(figura, 1)).toContainText('un mensaje corto');
  for (let tramo = 0; tramo < (await tramos.count()); tramo += 1)
    await expect(dicho(figura, tramo)).toHaveCount(1);
});

test('en todos los anchos los textos caben, no se pisan y recorrerla no mueve nada', async ({ page }) => {
  test.setTimeout(120_000);
  for (const ancho of [320, 390, 480, 768, 1024, 1440, 1920]) {
    await abrir(page, ancho);
    const fallos = await page.evaluate(() => {
      const malos: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth) malos.push('la página se desborda');
      for (const figura of document.querySelectorAll<HTMLElement>('.sec')) {
        const hoja = figura.getBoundingClientRect();
        const alto = figura.scrollHeight;
        const botones = [...figura.querySelectorAll('button')];
        const cajas = botones.map((boton) => ({
          que: boton.textContent.trim(),
          caja: boton.getBoundingClientRect(),
        }));
        cajas.forEach(({ que, caja }, uno) => {
          if (caja.left < hoja.left - 1 || caja.right > hoja.right + 1) malos.push(`se sale «${que}»`);
          for (const otra of cajas.slice(uno + 1)) {
            const x = Math.min(caja.right, otra.caja.right) - Math.max(caja.left, otra.caja.left);
            const y = Math.min(caja.bottom, otra.caja.bottom) - Math.max(caja.top, otra.caja.top);
            if (x > 1 && y > 1) malos.push(`«${que}» pisa «${otra.que}»`);
          }
        });
        for (const boton of botones) {
          boton.click();
          if (figura.scrollHeight !== alto)
            malos.push(`al tocar «${boton.textContent.trim()}» cambia el alto`);
        }
      }
      return malos;
    });
    expect(fallos, `a ${ancho} px`).toEqual([]);
  }
});

test('compuesta en páginas, cada tramo cabe entero en la suya', async ({ page }) => {
  await abrir(page, 1440);
  const partidos = await page.evaluate(() => {
    const hoja = document.querySelector<HTMLElement>('.muestra-editorial');
    if (hoja === null) return ['no está la muestra'];
    hoja.style.cssText =
      'position: absolute; inset: 0 auto auto 0; width: 1380px; max-width: none; height: 680px; columns: 3 420px; column-gap: 60px; column-fill: auto;';
    return [...hoja.querySelectorAll('.sec-tramo')]
      .filter((tramo) => tramo.getClientRects().length > 1)
      .map((tramo) => `${tramo.getAttribute('data-tramo') ?? ''}: ${tramo.scrollHeight}`);
  });
  expect(partidos).toEqual([]);
});

test('sin fallos de accesibilidad, en los dos temas', async ({ page }) => {
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
    const figuras = await abrir(page);
    await texto(figuras.nth(0), 'pide').click();
    const { violations } = await new AxeBuilder({ page })
      .disableRules(['html-has-lang', 'page-has-heading-one'])
      .analyze();
    expect(violations).toEqual([]);
  }
});

test('sin JavaScript y en papel está el dibujo entero y debajo se explica cada paso', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  for (const medio of ['screen', 'print'] as const) {
    await pagina.emulateMedia({ media: medio });
    const figura = pagina.locator('ed-secuencia').nth(0);
    await expect(figura.locator('.sec-pie > p:visible')).toHaveCount(16);
    await expect(figura.locator('.sec-texto:visible')).toHaveCount(12);
  }
  await contexto.close();
});
