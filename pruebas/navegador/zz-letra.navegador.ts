import { expect, test } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';

const ESCENAS = ['dos-gpu', 'en-la-cpu', 'preguntando', 'libre'];
const TAMANOS = [
  [1366, 768, 100],
  [320, 640, 100],
  [390, 844, 200],
] as const;

test('fotos', async ({ page }, info) => {
  test.setTimeout(250_000);
  const sitio = await servirMuestra('/src/ui/instrumentos/ins-tres-procesadores-en-una-maquina/Vista.muestra.astro');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [ancho, alto, letra] of TAMANOS) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto(sitio.url);
    await page.evaluate((x) => {
      document.documentElement.style.fontSize = `${String(x)}%`;
    }, letra);
    for (const escena of ESCENAS) {
      const mesa = page.locator(`estratos-banco[data-escena="${escena}"]`);
      // Lo que deja una página del libro abierto en un portátil.
      if (ancho === 1366) await mesa.evaluate((uno) => { uno.style.display = 'block'; uno.style.inlineSize = '470px'; });
      await mesa.scrollIntoViewIfNeeded();
      await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
      const mirar = mesa.getByRole('button', { name: 'Prefiero mirar sin apostar' });
      if (await mirar.isVisible()) await mirar.click();
      const tira = mesa.locator('.tira').getByRole('slider');
      await tira.press('Home');
      for (const [i, pasos] of [2, 2, -1].entries()) {
        if (pasos < 0) await tira.press('End');
        for (let dados = 0; dados < pasos; dados += 1) await tira.press('ArrowRight');
        await page.waitForTimeout(150);
        await mesa.locator('.banco__historias').screenshot({
          path: info.outputPath(`${String(ancho)}-${String(letra)}-${escena}-${String(i)}.png`),
        });
      }
    }
  }
  await sitio.cerrar();
  throw new Error('para que GitHub guarde las fotos');
});
