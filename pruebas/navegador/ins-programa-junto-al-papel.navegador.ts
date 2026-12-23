/** El programa junto al papel en Chrome: la marca que avanza, las notas, el listado que se corre y lo que cabe. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { fallosDeAccesibilidad } from '../laboratorio/accesibilidad.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-programa-junto-al-papel/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ESCENAS = [
  'de-un-tiron',
  'vuelta-a-vuelta',
  'un-rebote',
  'linea-a-linea',
  'buscar-en-la-uno',
  'preguntas-al-reves',
] as const;

const lamina = (pagina: Page, escena: string): Locator =>
  pagina.locator(`estratos-banco[data-escena="${escena}"]`);
const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const tira = (donde: Locator): Locator => donde.getByRole('slider');

async function despertar(suya: Locator): Promise<void> {
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
}

async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = lamina(pagina, escena);
  await despertar(suya);
  return suya;
}

test('al entrar en «paso» aparece su hoja, y «p» lleva hasta la partícula C', async ({ page }) => {
  const mesa = await abrir(page, 'un-rebote');
  await expect(mesa.locator('.junto__funcion')).toHaveCount(1);
  await tira(mesa).focus();
  await page.keyboard.press('ArrowRight');
  await expect(mesa.locator('.junto__funcion')).toHaveCount(2);
  const hilo = mesa.locator('.junto__hilos > [data-relacion]');
  await expect(hilo).toHaveAttribute('data-hacia', 'llamada-1/caja/2');
  await expect(hilo).toHaveAttribute('d', /^M/u);
  // La que trabaja va al lado o debajo de la que espera, y no la tapa.
  const [trabaja, espera] = await Promise.all([
    mesa.locator('[data-funcion="otra"]').boundingBox(),
    mesa.locator('[data-funcion="main"]').boundingBox(),
  ]);
  if (trabaja === null || espera === null) throw new Error('falta alguna de las dos hojas');
  expect(trabaja.x >= espera.x + espera.width || trabaja.y >= espera.y + espera.height).toBe(true);
  await page.keyboard.press('End');
  await expect(pieza(mesa, 'llamada-1/caja/2/x').locator('[data-valor]')).toHaveText('8');
  await expect(pieza(mesa, 'llamada-1/caja/2/v').locator('[data-valor]')).toHaveText('-1');
  await expect(mesa.locator('.junto__funcion')).toHaveCount(1);
});

test('la hoja gana una fila por vuelta, y arrastrar la tira arriba y abajo no la estropea', async ({
  page,
}) => {
  const mesa = await abrir(page, 'vuelta-a-vuelta');
  const filas = mesa.locator('.junto__fila[data-pieza]');
  const antes = await filas.count();
  await tira(mesa).focus();
  await page.keyboard.press('ArrowRight');
  await expect(filas).toHaveCount(antes + 1);
  const caja = await tira(mesa).boundingBox();
  if (caja === null) throw new Error('no se ve la tira');
  const y = caja.y + caja.height / 2;
  await page.mouse.move(caja.x + 4, y);
  await page.mouse.down();
  for (const parte of [0.3, 0.9, 0.2, 1, 0.5])
    await page.mouse.move(caja.x + caja.width * parte, y, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.press('End');
  await expect(filas).toHaveCount(10);
  await page.keyboard.press('Home');
  await expect(filas).toHaveCount(antes);
});

test('al tocar una variable se abre su nota y se señalan las líneas que la nombran', async ({ page }) => {
  const mesa = await abrir(page, 'un-rebote');
  const suya = pieza(mesa, 'llamada-1/rebotes');
  await suya.click();
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText('rebotes');
  expect(await mesa.locator('.junto__renglon [data-mirada]').count()).toBeGreaterThan(1);
  await expect(mesa.locator('.junto__renglon [data-mirada]').first()).toHaveText('rebotes');
  const [papel, tocada] = await Promise.all([nota.boundingBox(), suya.boundingBox()]);
  if (papel === null || tocada === null) throw new Error('falta la nota o la variable');
  expect(papel.y >= tocada.y + tocada.height - 1 || papel.y + papel.height <= tocada.y + 1).toBe(true);
  await page.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
  // Al cerrar la nota, el foco y el ratón siguen en la variable. Se deja de mirar al irse a otra cosa.
  await tira(mesa).focus();
  await page.mouse.move(0, 0);
  await expect(mesa.locator('.junto__renglon [data-mirada]')).toHaveCount(0);
});

test('la línea que toca siempre se ve, y el resto del programa se alcanza', async ({ page }) => {
  const mesa = await abrir(page, 'un-rebote', 390, 844);
  const seVe = async (cual: Locator): Promise<boolean> => {
    const [suya, ventana] = await Promise.all([
      cual.boundingBox(),
      mesa.locator('.junto__ventana').boundingBox(),
    ]);
    if (suya === null || ventana === null) return false;
    return suya.y >= ventana.y - 1 && suya.y + suya.height <= ventana.y + ventana.height + 1;
  };
  await tira(mesa).focus();
  for (let paso = 0; paso <= 7; paso += 1) {
    await expect.poll(() => seVe(pieza(mesa, 'linea')), `paso ${paso}`).toBe(true);
    await page.keyboard.press('ArrowRight');
  }
  const [primera, ultima] = [mesa.locator('.junto__renglon').first(), mesa.locator('.junto__renglon').last()];
  const otra = mesa.getByRole('button', { name: 'Ver otra función del programa' });
  const mapa = await otra.boundingBox();
  if (mapa === null) throw new Error('no se ve la página de lejos');
  await page.mouse.click(mapa.x + mapa.width / 2, mapa.y + mapa.height - 3);
  await expect.poll(() => seVe(ultima)).toBe(true);
  await page.mouse.click(mapa.x + mapa.width / 2, mapa.y + 3);
  await expect.poll(() => seVe(primera)).toBe(true);
  // Con el teclado se pasa de función en función, y las flechas corren el listado.
  await otra.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => seVe(mesa.locator('.junto__renglon', { hasText: 'int main(void)' }))).toBe(true);
  await mesa.locator('.junto__ventana').focus();
  await page.keyboard.press('End');
  await expect.poll(() => seVe(ultima)).toBe(true);
});

/** Letra menor de 9 px, y datos, renglones o filas que se salen de su papel o se pisan. */
function defectosDe(dibujos: readonly Element[]): readonly string[] {
  return dibujos.flatMap((dibujo) => {
    const chicas = [...dibujo.querySelectorAll('*')].filter(
      (una) =>
        [...una.childNodes].some((nodo) => nodo.nodeType === 3 && nodo.nodeValue?.trim() !== '') &&
        Number.parseFloat(getComputedStyle(una).fontSize) < 8.95,
    );
    const marco = dibujo.getBoundingClientRect();
    const bloques = [...dibujo.children].map((una) => una.getBoundingClientRect());
    const fuera = bloques.filter(
      ({ left, right, bottom }) =>
        left < marco.left - 1 || right > marco.right + 1 || bottom > marco.bottom + 1,
    );
    const datos = [...dibujo.querySelectorAll('.junto__dato, .junto__devuelto, .junto__cual')].map((una) =>
      una.getBoundingClientRect(),
    );
    const pisados = datos.filter((una, lugar) =>
      datos
        .slice(lugar + 1)
        .some(
          (otra) =>
            Math.min(una.right, otra.right) - Math.max(una.left, otra.left) > 1 &&
            Math.min(una.bottom, otra.bottom) - Math.max(una.top, otra.top) > 1,
        ),
    );
    const cortados = [...dibujo.querySelectorAll<HTMLElement>('.junto__dato')].filter(
      (una) => una.scrollWidth > una.clientWidth + 1,
    );
    return [
      ...chicas.map((una) => `«${una.textContent}» con letra de ${getComputedStyle(una).fontSize}`),
      ...(fuera.length > 0 ? [`${fuera.length} partes fuera del dibujo`] : []),
      ...(pisados.length > 0 ? [`${pisados.length} datos pisados`] : []),
      ...cortados.map((una) => `«${una.textContent}» no cabe en su casilla`),
    ];
  });
}

for (const [ancho, alto, letra] of [
  [320, 568, 100],
  [390, 844, 100],
  [768, 1024, 100],
  [1366, 768, 100],
  [1920, 1080, 100],
  [1366, 768, 200],
] as const) {
  test(`a ${ancho} × ${alto} y letra al ${letra} % todo se lee y nada se sale`, async ({ page }) => {
    test.setTimeout(120_000);
    await abrir(page, ESCENAS[0], ancho, alto);
    if (letra !== 100) await page.addStyleTag({ content: `html { font-size: ${letra}% }` });
    for (const escena of ESCENAS) {
      const mesa = lamina(page, escena);
      await despertar(mesa);
      for (const tecla of ['Home', 'ArrowRight', 'End']) {
        await tira(mesa).press(tecla);
        expect.soft(await mesa.locator('.junto').evaluateAll(defectosDe), `${escena}, ${tecla}`).toEqual([]);
      }
    }
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`sin faltas de accesibilidad, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    const mesa = await abrir(page, 'un-rebote');
    await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
    await tira(mesa).press('ArrowRight');
    await pieza(mesa, 'llamada-1/rebotes').click();
    const faltas = await fallosDeAccesibilidad(page, 'estratos-banco[data-escena="un-rebote"]');
    expect(faltas).toEqual([]);
  });
}
