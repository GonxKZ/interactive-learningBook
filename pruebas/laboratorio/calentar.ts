/**
 * Abre una muestra una vez, antes de la primera prueba. Vite prepara cada módulo la primera vez que se lo piden, y en
 * una máquina ocupada solo eso ya pasa de los 30 segundos que tiene una prueba.
 */
import { expect } from '@playwright/test';
import type { Browser } from '@playwright/test';

export async function calentar(navegador: Browser, url: string): Promise<void> {
  const pagina = await navegador.newPage();
  await pagina.goto(url);
  for (const banco of await pagina.locator('estratos-banco').all()) {
    await banco.scrollIntoViewIfNeeded();
    await expect(banco).toHaveAttribute('data-viva', '', { timeout: 180_000 });
  }
  await pagina.close();
}
