/** Una lámina del laboratorio 3 funcionando en Chrome: abrirla, ir a un paso, tocar una pieza y tirar de la tira. */
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
export const historia = (lamina: Locator, cual: number): Locator =>
  lamina.locator('.banco__historia').nth(cual);
const tira = (lamina: Locator): Locator => lamina.getByRole('slider');

export interface Abierta {
  readonly lamina: Locator;
  /** Los errores y avisos de la consola, según van saliendo. */
  readonly errores: readonly string[];
}

export async function abrir(pagina: Page, url: string, escena: string, ancho = 1024): Promise<Abierta> {
  const errores: string[] = [];
  pagina.on('pageerror', ({ message }) => errores.push(message));
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(url);
  const lamina = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await lamina.scrollIntoViewIfNeeded();
  await expect(lamina).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = lamina.getByRole('button', { name: 'Prefiero mirar sin apostar', exact: true });
  if ((await sinApostar.count()) > 0) await sinApostar.click();
  return { lamina, errores };
}

export async function alPaso(lamina: Locator, paso: number): Promise<void> {
  await tira(lamina).press('Home');
  for (let dado = 0; dado < paso; dado += 1) await tira(lamina).press('ArrowRight');
  await expect(tira(lamina)).toHaveValue(String(paso));
}

/** Al tocarla sale su nota, con ese título, y se quita. Con `porDonde` se toca en ese sitio suyo, y no en medio. */
export async function tocar(lamina: Locator, id: string, titulo: string, porDonde?: string): Promise<void> {
  const suya = pieza(lamina, id).first();
  await (porDonde === undefined ? suya : suya.locator(porDonde)).click();
  const nota = lamina.getByRole('dialog', { name: titulo });
  await expect(nota).toBeVisible();
  await nota.press('Escape');
  await expect(nota).toHaveCount(0);
}

/** Pasa el dedo por toda la tira, de ida y de vuelta: al soltarla está otra vez en el principio. */
export async function recorrer(pagina: Page, lamina: Locator): Promise<void> {
  const cuerpo = lamina.locator('.tira__cuerpo');
  await cuerpo.scrollIntoViewIfNeeded();
  const caja = await cuerpo.boundingBox();
  if (caja === null) throw new Error('La tira no se ve');
  const y = caja.y + caja.height / 2;
  await pagina.mouse.move(caja.x + 2, y);
  await pagina.mouse.down();
  await pagina.mouse.move(caja.x + caja.width - 2, y, { steps: 25 });
  await expect(tira(lamina)).toHaveValue((await tira(lamina).getAttribute('max')) ?? '');
  await pagina.mouse.move(caja.x + 2, y, { steps: 25 });
  await pagina.mouse.up();
  await expect(tira(lamina)).toHaveValue('0');
}
