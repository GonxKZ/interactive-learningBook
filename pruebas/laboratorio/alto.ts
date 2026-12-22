/**
 * Un dibujo no puede ser más alto que lo que le deja su página, y no puede cambiar de alto de un paso a otro. En la
 * muestra no hay página, así que el alto se le pone a mano, el que tendría en el libro.
 */
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export async function limitarElAlto(pagina: Page, alto: number): Promise<void> {
  await pagina.addStyleTag({ content: `.banco .banco__hoja { --alto-de-dibujo: ${alto}px !important; }` });
}

const altoDe = async (mesa: Locator): Promise<number> =>
  mesa.locator('.banco__dibujo').evaluate((dibujo) => dibujo.getBoundingClientRect().height);

/** Recorre la historia entera y devuelve los altos distintos que ha tenido el dibujo. */
export async function altosDeLaHistoria(pagina: Page, mesa: Locator): Promise<readonly number[]> {
  const mando = mesa.getByRole('slider').last();
  await mando.focus();
  await pagina.keyboard.press('Home');
  const pasos = Number(await mando.evaluate((una) => (una instanceof HTMLInputElement ? una.max : 0)));
  const altos = new Set([await altoDe(mesa)]);
  for (let paso = 0; paso < pasos; paso += 1) {
    await pagina.keyboard.press('ArrowRight');
    altos.add(await altoDe(mesa));
  }
  return [...altos];
}

export async function seVeEntero(caja: Locator, dentro: Locator): Promise<void> {
  const [marco, suyo] = [await caja.boundingBox(), await dentro.boundingBox()];
  expect(suyo?.y ?? 0).toBeGreaterThanOrEqual((marco?.y ?? Infinity) - 1);
  expect((suyo?.y ?? 0) + (suyo?.height ?? Infinity)).toBeLessThanOrEqual(
    (marco?.y ?? 0) + (marco?.height ?? 0) + 1,
  );
}
