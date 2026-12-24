/** Los ajustes de una lámina en Chrome: que se deshacen, que no se llevan la pregunta y que nada cambia de sitio. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/laboratorio/Ajustes.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

/** En la muestra: `con-pregunta`, `dos` y `libre`. */
const banco = (pagina: Page, cual: number) => pagina.locator('estratos-banco').nth(cual);
const boton = (donde: Locator, nombre: string) => donde.getByRole('button', { name: nombre, exact: true });
const tiraDe = (donde: Locator) => donde.getByRole('slider', { name: 'La tira del tiempo' });
const altoDe = async (donde: Locator) => (await donde.boundingBox())?.height;

async function abrir(pagina: Page, ancho: number): Promise<void> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  for (const cual of [0, 1, 2]) {
    await banco(pagina, cual).scrollIntoViewIfNeeded();
    await expect(banco(pagina, cual)).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  }
}

for (const ancho of [320, 390, 516, 1024]) {
  test(`a ${ancho} píxeles la lámina no cambia de alto con relatos largos ni al romperse algo`, async ({
    page,
  }) => {
    await abrir(page, ancho);
    const dos = banco(page, 1);
    const altos = [await altoDe(dos)];
    for (let paso = 1; paso <= 12; paso += 1) {
      await tiraDe(dos).press('ArrowRight');
      await expect(dos.locator('.banco__paso')).toHaveText(`Paso ${paso} de 12`);
      altos.push(await altoDe(dos));
    }
    await expect(dos.locator('.banco__invariantes')).toContainText('Se ha roto');
    expect(new Set(altos).size, altos.join(', ')).toBe(1);
  });
}

test('lo que no cabe en la leyenda sigue a la vuelta, y la lámina no crece', async ({ page }) => {
  await abrir(page, 320);
  const uno = banco(page, 2);
  const alto = await altoDe(uno);
  // Con números así de largos, el último relato ocupa más renglones que ninguno de los de la historia del libro.
  await uno.getByLabel('Lo que suma').fill('999999999999');
  await boton(uno, 'Empezar con esto').click();
  await tiraDe(uno).press('End');
  const relato = uno.locator('.banco__relatos .hueco__caras');
  /** En qué cara está lo último que se lee, contando desde la que se ve. */
  const dondeAcaba = () =>
    relato.evaluate((caras) => {
      const renglones = [...(caras.querySelector('.banco__cierre')?.getClientRects() ?? [])];
      return Math.floor(((renglones.at(-1)?.x ?? 0) - caras.getBoundingClientRect().x) / caras.clientWidth);
    });
  expect(await dondeAcaba()).toBe(1);
  await boton(uno, 'Sigue a la vuelta').click();
  await expect.poll(dondeAcaba).toBe(0);
  await expect(boton(uno, 'Vuelve al principio')).toBeFocused();
  // Si lo siguiente cabe, el botón se va y el teclado sigue en la lámina.
  await page.keyboard.press(',');
  await expect(boton(uno, 'Vuelve al principio')).toHaveCount(0);
  await expect(relato).toBeFocused();
  expect(await altoDe(uno)).toBe(alto);
});

test('al girar el teléfono, lo que se lee a la vuelta sigue en una cara entera', async ({ page }) => {
  await abrir(page, 320);
  const uno = banco(page, 2);
  await uno.getByLabel('Lo que suma').fill('999999999999');
  await boton(uno, 'Empezar con esto').click();
  await tiraDe(uno).press('End');
  await boton(uno, 'Sigue a la vuelta').click();
  const relato = uno.locator('.banco__relatos .hueco__caras');
  /** Lo que hay entre el borde de la cara y el renglón que empieza más cerca de él. */
  const aMedias = () =>
    relato.evaluate((caras) => {
      const letras = document.createRange();
      letras.selectNodeContents(caras);
      const borde = caras.getBoundingClientRect().x + Number.parseFloat(getComputedStyle(caras).paddingLeft);
      return Math.min(...[...letras.getClientRects()].map(({ x }) => Math.abs(x - borde)));
    });
  await expect.poll(aMedias).toBeLessThan(1);
  await page.setViewportSize({ width: 330, height: 900 });
  await expect(boton(uno, 'Vuelve al principio')).toBeVisible();
  await expect.poll(aMedias).toBeLessThan(1);
});

test('arrastrar un ajuste se deshace de una vez', async ({ page }) => {
  await abrir(page, 548);
  const libre = banco(page, 2);
  const sumas = libre.getByRole('slider', { name: 'Cuántas sumas' });
  await sumas.scrollIntoViewIfNeeded();
  const caja = await sumas.boundingBox();
  if (caja === null) throw new Error('El ajuste no se ve');
  const y = caja.y + caja.height / 2;
  await page.mouse.move(caja.x + caja.width * 0.2, y);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width * 0.9, y, { steps: 20 });
  await page.mouse.up();
  expect(Number(await sumas.inputValue())).toBeGreaterThan(45);
  await boton(libre, 'Borra lo último').press('Enter');
  await expect(sumas).toHaveValue('12');
  await expect(boton(libre, 'Borra lo último')).toHaveCount(0);
  await expect(tiraDe(libre)).toBeFocused();
});

test('los ajustes esperan a que se conteste, y la pregunta no se va al cambiarlos', async ({ page }) => {
  await abrir(page, 548);
  const uno = banco(page, 0);
  const cabeza = uno.locator('.banco__cabeza');
  const doble = uno.getByRole('radio', { name: 'El doble cada vez' });
  await expect(doble).toBeDisabled();
  await boton(uno, '16').click();
  await expect(doble).toBeEnabled();
  const ritmo = uno.getByRole('group', { name: 'Cómo suma' });
  const antes = await ritmo.boundingBox();
  await doble.click();
  await expect(doble).toBeChecked();
  await expect(cabeza.getByText('Pregunta por la historia del libro.')).toBeVisible();
  expect((await ritmo.boundingBox())?.y).toBe(antes?.y);
  await boton(uno, 'vuelve a la del libro').press('Enter');
  await expect(tiraDe(uno)).toBeFocused();
  await expect(boton(uno, '16')).toHaveAttribute('aria-pressed', 'true');
});

test('la respuesta que se ha visto al llegar al final sigue a la vista al volver atrás', async ({ page }) => {
  await abrir(page, 548);
  const uno = banco(page, 0);
  await boton(uno, '20').click();
  await tiraDe(uno).press('End');
  await expect(uno.locator('.solapa')).toHaveAttribute('data-levantada', '');
  await tiraDe(uno).press('ArrowLeft');
  await expect(uno.locator('.banco__paso')).toHaveText('Paso 11 de 12');
  await expect(uno.locator('.solapa')).toHaveAttribute('data-levantada', '');
});

test('con la letra al doble, el valor de un ajuste no se pega a su rótulo', async ({ page }) => {
  await abrir(page, 320);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const ajuste = banco(page, 2).locator('.banco-ajuste--numero');
  const [rotulo, valor] = await Promise.all([
    ajuste.locator('label').evaluate((suyo) => {
      const letras = document.createRange();
      letras.selectNodeContents(suyo);
      const { right, bottom } = letras.getBoundingClientRect();
      return { right, bottom };
    }),
    ajuste.locator('output').boundingBox(),
  ]);
  if (valor === null) throw new Error('El valor no se ve');
  expect(valor.x >= rotulo.right + 8 || valor.y >= rotulo.bottom - 1).toBe(true);
});

test('el error de un ajuste escrito se va en cuanto se corrige', async ({ page }) => {
  await abrir(page, 548);
  const libre = banco(page, 2);
  const campo = libre.getByRole('textbox', { name: 'Lo que suma' });
  await campo.fill('1 dos');
  await boton(libre, 'Empezar con esto').click();
  await expect(libre.getByRole('alert')).toHaveText('Solo números separados por espacios.');
  await campo.fill('1 2');
  await expect(libre.getByRole('alert')).toHaveCount(0);
  await expect(campo).toHaveAttribute('aria-invalid', 'false');
});
