import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { abrirConModulos } from './modulos.ts';

/**
 * Lo que hace `mejoras.ts` sobre el HTML de los visores. La página tiene la forma que pintan `Codigo` y
 * `Salida`, reducida a lo que el guion mira: el botón con su plantilla y la ventana de un lugar.
 */
const TEXTO = 'int main(void) {\n  return 0;\n}\n';
const PAGINA = `
<figure>
  <button type="button" class="boton-copiar" data-copiar="ejemplo-texto">Copiar</button>
  <template id="ejemplo-texto">${TEXTO}</template>
</figure>
<button type="button" id="lugar" popovertarget="ventana">historial.c:12</button>
<div id="ventana" popover role="dialog">
  <button type="button" popovertarget="ventana" popovertargetaction="hide" autofocus>Cerrar</button>
  <a class="lugar-ir" href="#codigo-l12">Ir a la línea 12 en el código</a>
</div>
<p id="codigo-l12">return 0;</p>
<script type="module">import '#ui/evidencia/mejoras.ts';</script>
`;

declare global {
  interface Window {
    /** Lo que ha recibido el portapapeles de la prueba. */
    copiado?: string;
  }
}

const INICIO = new Date('2026-12-16T09:00:00Z');

/** El reloj de la página se para al acabar de cargar: solo avanza lo que la prueba le diga. */
async function abrir(pagina: Page): Promise<void> {
  await pagina.clock.install({ time: INICIO });
  await abrirConModulos(pagina, PAGINA);
  await pagina.waitForFunction(() => document.readyState === 'complete');
  await pagina.clock.pauseAt(new Date(INICIO.getTime() + 60_000));
}

/**
 * La página de prueba no es segura (http y no localhost), así que el navegador no le da portapapeles.
 * Para el caso en que sí lo hay, uno que guarda lo que recibe.
 */
async function conPortapapeles(pagina: Page): Promise<void> {
  await pagina.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (texto: string) => {
          window.copiado = texto;
          return Promise.resolve();
        },
      },
    });
  });
}

const boton = (pagina: Page) => pagina.getByRole('button', { name: /Copiar|Copiado|No se pudo/u });

test('copiar deja en el portapapeles el texto de la plantilla y lo dice durante dos segundos', async ({
  page,
}) => {
  await conPortapapeles(page);
  await abrir(page);
  await boton(page).click();
  await expect(boton(page)).toHaveText('Copiado');
  // El cambio del botón no siempre se lee: se anuncia aparte, y el anuncio se borra sin decir nada.
  await expect(page.getByRole('status')).toHaveText('Copiado');
  expect(await page.evaluate(() => window.copiado)).toBe(TEXTO);
  await page.clock.runFor(1999);
  await expect(boton(page)).toHaveText('Copiado');
  await page.clock.runFor(1);
  await expect(boton(page)).toHaveText('Copiar');
  await expect(page.getByRole('status')).toHaveText('');
});

test('dos clics seguidos no dejan el botón diciendo «Copiado» para siempre', async ({ page }) => {
  await conPortapapeles(page);
  await abrir(page);
  await boton(page).click();
  await expect(boton(page)).toHaveText('Copiado');
  await boton(page).click();
  await page.clock.runFor(2000);
  await expect(boton(page)).toHaveText('Copiar');
});

test('donde el navegador no deja copiar, como en una página sin https, lo dice', async ({ page }) => {
  await abrir(page);
  expect(await page.evaluate(() => window.isSecureContext)).toBe(false);
  await boton(page).click();
  await expect(boton(page)).toHaveText('No se pudo');
  await expect(page.getByRole('status')).toHaveText('No se pudo copiar');
  await page.clock.runFor(2000);
  await expect(boton(page)).toHaveText('Copiar');
});

test('con el teclado: la ventana de un lugar se abre, recibe el foco y al cerrarla lo devuelve', async ({
  page,
}) => {
  await abrir(page);
  await page.locator('#lugar').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#ventana')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cerrar' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#ventana')).toBeHidden();
  await expect(page.locator('#lugar')).toBeFocused();
});

test('ir a la línea en el código cierra antes la ventana', async ({ page }) => {
  await abrir(page);
  await page.locator('#lugar').click();
  await expect(page.locator('#ventana')).toBeVisible();
  await page.getByRole('link', { name: 'Ir a la línea 12 en el código' }).click();
  await expect(page.locator('#ventana')).toBeHidden();
  expect(await page.evaluate(() => location.hash)).toBe('#codigo-l12');
});
