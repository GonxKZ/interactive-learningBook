/** Manejar en Chrome un dibujo que ya está en marcha: abrir su escena, dar pasos, tocar una pieza y tirar de la tira. */
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/** Un teléfono pequeño, uno corriente y un portátil. */
export const ANCHOS = [320, 390, 1366] as const;

export const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();

/** Lo que el banco dice en voz alta de cada paso. La respuesta de una apuesta también es un aviso, y no es este. */
export const loDicho = (mesa: Locator): Locator => mesa.locator('p.solo-lector[role="status"]');

/** La historia de una escena que enseña dos a la vez. */
export const historia = (mesa: Locator, cual: number): Locator => mesa.locator('.banco__historia').nth(cual);

/** Contesta la pregunta de la escena, si la tiene, para que se pueda mover el tiempo. */
export async function sinApostar(mesa: Locator): Promise<void> {
  const boton = mesa.getByRole('button', { name: 'Prefiero mirar sin apostar', exact: true });
  if ((await boton.count()) > 0) await boton.click();
}

export async function abrirSinContestar(
  pagina: Page,
  url: string | undefined,
  escena: string,
  ancho = 1366,
): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 844 });
  await pagina.goto(url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 60_000 });
  return mesa;
}

export async function abrirEscena(...que: Parameters<typeof abrirSinContestar>): Promise<Locator> {
  const mesa = await abrirSinContestar(...que);
  await sinApostar(mesa);
  return mesa;
}

const enElPaso = (mesa: Locator, paso: number): Promise<void> =>
  expect
    .poll(() =>
      mesa
        .locator('.banco__dibujo')
        .first()
        .evaluate((dibujo) => getComputedStyle(dibujo).getPropertyValue('--paso')),
    )
    .toBe(String(paso));

/** Da pasos con el teclado y espera a que cada uno acabe de verse. */
export async function avanzar(mesa: Locator, desde: number, hasta: number): Promise<void> {
  const tira = mesa.getByRole('slider', { name: 'La tira del tiempo' });
  for (let paso = desde + 1; paso <= hasta; paso += 1) {
    await tira.press('ArrowRight');
    await enElPaso(mesa, paso);
  }
}

/** Toca una pieza y comprueba que su nota se abre entera, sin salirse de la página. */
export async function abreSuNota(mesa: Locator, suya: Locator, dice: string | RegExp): Promise<void> {
  await suya.click();
  await expect(suya).toHaveAttribute('data-elegida', '');
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText(dice);
  const caja = await nota.boundingBox();
  const ancho = await nota.evaluate(() => document.documentElement.clientWidth);
  expect(caja?.x).toBeGreaterThanOrEqual(0);
  expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(ancho);
}

/**
 * Cuántos píxeles se sale un dibujo a lo ancho. Lo que se desliza (`banco__desliza`) sobresale a propósito lo que mide
 * su margen, que está vacío: así no se corta el borde de lo que se toca. Eso se descuenta.
 */
export function loQueSeSale(dibujo: Element): number {
  const margenes = [...dibujo.querySelectorAll('.banco__desliza')].map(
    (uno) => -Number.parseFloat(getComputedStyle(uno).marginInlineEnd),
  );
  return dibujo.scrollWidth - dibujo.clientWidth - Math.max(0, ...margenes);
}

/**
 * Espera a que los dibujos de la mesa estén quietos. Que no haya ningún dato en camino no basta: entre un paso y el
 * siguiente tampoco lo hay, y el que sale a continuación vuela por el borde del dibujo y descabala lo que se mida. Al
 * pararse, `--paso` es un número entero.
 */
export const hastaQueSePare = (mesa: Locator): Promise<void> =>
  expect
    .poll(() =>
      mesa.evaluate((elemento) => ({
        enCamino: elemento.querySelectorAll('.banco-dato').length,
        aMedias: [...elemento.querySelectorAll('.banco__dibujo')]
          .map((dibujo) => getComputedStyle(dibujo).getPropertyValue('--paso'))
          .filter((paso) => !Number.isInteger(Number(paso))),
      })),
    )
    .toEqual({ enCamino: 0, aMedias: [] });

/** Lleva el tiempo de un lado a otro con el ratón y lo suelta. Ni falla nada ni se sale nada. */
export async function arrastrarLaTira(pagina: Page, mesa: Locator): Promise<void> {
  const errores: string[] = [];
  pagina.on('pageerror', ({ message }) => errores.push(message));
  const tira = mesa.locator('.tira__cuerpo');
  await tira.scrollIntoViewIfNeeded();
  const caja = await tira.boundingBox();
  if (caja === null) throw new Error('La tira no se ve');
  const llevar = (punto: number): Promise<void> =>
    pagina.mouse.move(caja.x + caja.width * punto, caja.y + caja.height / 2, { steps: 8 });
  await llevar(0.02);
  await pagina.mouse.down();
  for (const punto of [0.9, 0.3, 0.6]) await llevar(punto);
  await pagina.mouse.up();
  await hastaQueSePare(mesa);
  for (const dibujo of await mesa.locator('.banco__dibujo').all())
    expect(await dibujo.evaluate(loQueSeSale)).toBeLessThanOrEqual(0);
  expect(errores).toEqual([]);
}
