/**
 * Cuándo se pide el código de lo que se toca, y qué pasa con quien toca antes de que llegue. El libro y el programa son de
 * juguete: siete páginas de papel, con el programa de la cuarta a la última, y un código que llega cuando lo dice la prueba.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { abrirConModulos } from './modulos.ts';

const HOJA = { ancho: 300, alto: 400 };
const HOJA_EN_BLANCO = `<p style="block-size:${HOJA.alto}px">En esta no hay nada que tocar.</p>`;
const PROGRAMA = `<un-programa>${HOJA_EN_BLANCO.repeat(3)}
  <button type="button" id="una-linea">una línea</button>
  <details><summary>los pasos, uno a uno</summary><p>Primero, esto.</p></details>
  <a href="#una-nota" id="un-numero">2</a>
  <a href="/otra-pagina" id="una-palabra">una palabra</a>
</un-programa>`;
const EL_LIBRO = `<div data-libro data-abierto><div class="paginas">${HOJA_EN_BLANCO.repeat(3)}${PROGRAMA}</div></div>`;
const ESTILO = `<style>
  body, p { margin: 0 }
  un-programa { display: block }
  button { border: 0 }
  .paginas { inline-size: ${HOJA.ancho}px; block-size: ${HOJA.alto}px; columns: ${HOJA.ancho}px; column-gap: 0; column-fill: auto; overflow: hidden }
</style>`;
/** El código apunta en la página lo que se toca, y dónde. Cada vez que se pide, espera a que la prueba diga si llega. */
const GUION = `<output></output><script type="module">
  import { traerAlAcercarse } from '#ui/armazon/al-acercarse.ts';
  const { dataset } = document.body;
  dataset.pedido = '0';
  class Programa extends HTMLElement {
    connectedCallback() {
      this.addEventListener('click', ({ target, clientX, clientY }) => {
        document.querySelector('output').append(target.id + ' en ' + clientX + ', ' + clientY + '. ');
      });
    }
  }
  traerAlAcercarse('un-programa', () => {
    dataset.pedido = String(Number(dataset.pedido) + 1);
    return new Promise((llega, falla) => {
      document.addEventListener('llega', () => {
        customElements.define('un-programa', Programa);
        llega();
      }, { once: true });
      document.addEventListener('falla', () => falla(new Error('sin conexión')), { once: true });
    });
  });
</script>`;

const abrir = async (pagina: Page, cuerpo = EL_LIBRO): Promise<void> => {
  await abrirConModulos(pagina, `${ESTILO}${cuerpo}${GUION}`);
  await expect(pagina.locator('body')).toHaveAttribute('data-pedido');
};
/** Cuántas veces se ha pedido el código, un par de imágenes después: así vale también para quien mire de otra manera. */
async function sePide(pagina: Page, veces: number): Promise<void> {
  await pagina.evaluate(
    () => new Promise((lista) => requestAnimationFrame(() => requestAnimationFrame(lista))),
  );
  await expect(pagina.locator('body')).toHaveAttribute('data-pedido', String(veces));
}
/** El libro llega a una página y avisa, como hace `libro.ts` cuando la hoja ha caído. */
const irA = (pagina: Page, cual: number): Promise<void> =>
  pagina.locator('.paginas').evaluate((paginas, hasta) => {
    paginas.parentElement?.dispatchEvent(new Event('libro:antes-de-pasar'));
    paginas.scrollLeft = (hasta - 1) * paginas.clientWidth;
    paginas.parentElement?.dispatchEvent(new Event('libro:pagina-quieta'));
  }, cual);
const avisar = (pagina: Page, que: 'llega' | 'falla'): Promise<void> =>
  pagina.evaluate((aviso) => {
    document.dispatchEvent(new Event(aviso));
  }, que);
const anotado = (pagina: Page) => pagina.locator('output');

test('se pide desde la página de antes, y no desde más lejos', async ({ page }) => {
  await abrir(page);
  await sePide(page, 0);
  await irA(page, 2);
  await sePide(page, 0);
  await irA(page, 3);
  await sePide(page, 1);
});

test('quien llega de golpe a la última página de un programa largo también lo encuentra', async ({
  page,
}) => {
  await abrir(page);
  await irA(page, 7);
  await sePide(page, 1);
});

test('el que no tiene sitio hasta que se abre la respuesta se pide al abrirla', async ({ page }) => {
  // Como en el libro: de una respuesta cerrada solo ocupa sitio el principio (`composicion.css`).
  const respuesta = `<style>details:not([open]) un-programa { display: none }</style>
    <details id="respuesta"><summary>La respuesta</summary><un-programa>uno</un-programa></details>`;
  await abrir(page, `<div data-libro data-abierto><div class="paginas">${respuesta}</div></div>`);
  await irA(page, 1);
  await sePide(page, 0);
  await page.locator('#respuesta > summary').click();
  await sePide(page, 1);
});

test('fuera del libro no se espera a nada', async ({ page }) => {
  await abrir(page, PROGRAMA);
  await sePide(page, 1);
});

test('de dos toques adelantados se repite el último, una vez y en su sitio', async ({ page }) => {
  await abrir(page);
  await irA(page, 7);
  const linea = page.locator('#una-linea');
  await linea.click({ position: { x: 5, y: 5 } });
  await linea.click({ position: { x: 20, y: 9 } });
  const caja = await linea.boundingBox();
  await expect(anotado(page)).toBeEmpty();
  await avisar(page, 'llega');
  await expect(anotado(page)).toHaveText(`una-linea en ${(caja?.x ?? 0) + 20}, ${(caja?.y ?? 0) + 9}.`);
});

test('una lista que se abre antes de tiempo se queda abierta', async ({ page }) => {
  await abrir(page);
  await irA(page, 7);
  await page.locator('summary').press('Enter');
  await avisar(page, 'llega');
  await expect(page.locator('details')).toHaveAttribute('open');
  await page.locator('summary').click();
  await expect(page.locator('details')).not.toHaveAttribute('open');
});

test('el número de un recorrido espera al código, y un enlace que sale de la página no', async ({ page }) => {
  await abrir(page);
  await irA(page, 7);
  await page.locator('#un-numero').click();
  await expect(page).toHaveURL(/\/$/u);
  await avisar(page, 'llega');
  await expect(anotado(page)).toContainText('un-numero');

  await abrir(page);
  await irA(page, 7);
  const sale = page.waitForRequest('**/otra-pagina', { timeout: 5000 });
  await page.locator('#una-palabra').click();
  await sale;
});

test('lo que se tocó se olvida al pasar la hoja, y un arrastre no es un toque', async ({ page }) => {
  await abrir(page);
  await irA(page, 7);
  await page.locator('#una-linea').click();
  await irA(page, 6);
  await irA(page, 7);
  await page.locator('.paginas').evaluate((paginas) => {
    // Lo que hace `gesto.ts` con el clic que llega detrás de llevar la hoja con el dedo.
    paginas.addEventListener('click', (suceso) => {
      suceso.stopImmediatePropagation();
    });
  });
  await page.locator('#un-numero').click();
  await avisar(page, 'llega');
  await expect.poll(() => page.evaluate(() => customElements.get('un-programa') !== undefined)).toBe(true);
  await expect(anotado(page)).toBeEmpty();
});

test('sin conexión hace lo que haría sin JavaScript, y se vuelve a pedir al volver', async ({ page }) => {
  await abrir(page);
  await irA(page, 7);
  await page.locator('summary').click();
  await avisar(page, 'falla');
  await expect(page.locator('details')).toHaveAttribute('open');
  await irA(page, 6);
  await sePide(page, 2);
  await avisar(page, 'llega');
  await page.locator('#una-linea').click();
  await expect(anotado(page)).toContainText('una-linea');
});
