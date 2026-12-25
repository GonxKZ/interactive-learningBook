/** La rueda de los restos, en Chrome: a dónde apunta la aguja, qué se queda dibujado y qué se puede tocar y cambiar. */
import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { abrirLamina, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-hash-rodante/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** Los grados a los que está la bola de la aguja, desde arriba y como giran las del reloj. */
const dondeApunta = (dibujo: Locator): Promise<number> =>
  dibujo.locator('.rodar-rueda').evaluate((rueda) => {
    const [bola, eje] = ['.rodar-aguja circle', '.rodar-eje'].map((cual) => {
      const caja = rueda.querySelector(cual)?.getBoundingClientRect();
      return caja === undefined
        ? { x: 0, y: 0 }
        : { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
    });
    if (bola === undefined || eje === undefined) return Number.NaN;
    return ((Math.atan2(bola.x - eje.x, eje.y - bola.y) * 180) / Math.PI + 360) % 360;
  });

test('en cada paso la aguja señala el resto que pone en el eje', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'entre-nueve');
  const dibujo = banco.locator('.rodar');
  for (let paso = 0; paso < 8; paso += 1) {
    const resto = Number(await dibujo.locator('.rodar-rueda > b').innerText());
    const falta = Math.abs((await dondeApunta(dibujo)) - resto * 40);
    expect(Math.min(falta, 360 - falta), `en el paso ${paso}, con ${resto}`).toBeLessThan(1);
    await pulsar(banco, 'ArrowRight');
  }
});

test('al acabar queda un punto por cada sitio, y solo uno es de verdad', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'entre-nueve');
  await pulsar(banco, 'End');
  await expect(banco.locator('.rodar-punto')).toHaveCount(7);
  await expect(banco.locator('.rodar-punto[data-hallazgo="falso"]')).toHaveCount(5);
  await expect(banco.locator('.rodar-restos > [data-hallazgo="falso"]')).toHaveCount(5);
});

test('tocar la rueda, en cualquier sitio de ella, abre la nota del resto', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'una-sale-y-otra-entra');
  const rueda = pieza(banco, 'resto');
  const caja = await rueda.boundingBox();
  if (caja === null) throw new Error('la rueda no se ve');
  await rueda.click({ position: { x: caja.width * 0.3, y: caja.height * 0.3 } });
  await expect(banco.locator('.nota')).toBeVisible();
});
