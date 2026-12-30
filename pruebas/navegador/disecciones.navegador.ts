/**
 * Los programas que se tocan, en Chrome: cada pieza de cada disección del libro se puede abrir tocándola,
 * su papelito cabe en la ventana sin taparla, y todo se hace también con el teclado, sin JavaScript y en
 * papel. Las disecciones salen de su carpeta: la que se escriba mañana se prueba sin apuntarla aquí.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  // Lo que cabe depende de la letra: se mide con la del libro, no con la de la máquina.
  const letra = readFileSync(new URL('../../src/ui/estilo/letra.css', import.meta.url), 'utf8');
  cuerpo = `<style>${letra}</style>${await escaparate('/src/ui/anatomia/Diseccion.muestra.astro')}`;
});

const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;
const DISECCIONES = readdirSync(fileURLToPath(new URL('../../contenido/disecciones', import.meta.url)))
  .filter((archivo) => archivo.endsWith('.ts'))
  .map((archivo) => archivo.replace(/\.ts$/u, ''));
const EUCLIDES = 'dis-bucle-de-euclides';
const MODULO = `<script type="module">import '#ui/anatomia/diseccion-viva.ts';</script>`;

interface Pagina {
  readonly ancho?: number;
  readonly html?: string;
  /** La única disección que se deja en la página, o `todas`. Con las demás delante, medir tarda mucho más. */
  readonly sola?: string;
}

/** La muestra con una sola de sus disecciones. */
function dejar(html: string, id: string): string {
  if (id === 'todas') return html;
  const [cabeza = '', ...figuras] = html.split(/(?=<figure class="diseccion")/u);
  return `${cabeza}${figuras.find((figura) => figura.includes(`data-diseccion="${id}"`)) ?? ''}`;
}

async function abrir(
  pagina: Page,
  { ancho = 1024, html = cuerpo, sola = EUCLIDES }: Pagina = {},
): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await abrirConModulos(pagina, `${dejar(html, sola)}${MODULO}`);
  await pagina.waitForFunction(() => customElements.get('diseccion-viva') !== undefined);
  await pagina.evaluate(async () => {
    await document.fonts.ready;
  });
}

/** Espera a que nada se mueva ni cambie de color: la nota al desplegarse, o un fondo al cambiar de tema. */
const quieta = (pagina: Page) =>
  pagina.evaluate(async () => {
    const enMarcha = () => document.getAnimations().filter(({ playState }) => playState === 'running');
    for (let una = enMarcha(); una.length > 0; una = enMarcha())
      await Promise.allSettled(una.map(({ finished }) => finished));
  });

const abierto = (pagina: Page) => pagina.locator('.papelito:popover-open');
const bucle = (pagina: Page) => pagina.locator(`[data-diseccion="${EUCLIDES}"]`);
const trozo = (pagina: Page, pieza: string) =>
  bucle(pagina).locator(`.trozo[data-pieza="${pieza}"]:not([data-repetida])`);
const nombre = (pagina: Page) => abierto(pagina).locator('.papelito__nombre [data-nombre]');

interface Fallo {
  readonly pieza: string;
  readonly problema: string;
}

/**
 * Toca cada pieza por una de sus letras, o por su llave, y mira dónde ha caído el papelito. A la que está
 * cubierta del todo por sus partes se llega desde una de ellas, por «Dentro de».
 */
async function tocarlasTodas(pagina: Page): Promise<readonly Fallo[]> {
  return pagina.evaluate(() => {
    const fallos: Fallo[] = [];
    /** El primer punto de la pieza que se ve y en el que hay algo que `vale`. */
    const puntoDe = (
      figura: Element,
      pieza: string,
      vale: (tocado: Element, suyo: Element) => boolean,
    ): Element | null => {
      const suyos = [...figura.querySelectorAll<HTMLElement>('[data-pieza]')].filter(
        (uno) => uno.dataset['pieza'] === pieza,
      );
      for (const uno of suyos) {
        uno.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        for (const caja of uno.getClientRects()) {
          for (let x = Math.max(0, caja.left) + 2; x < Math.min(innerWidth, caja.right); x += 3) {
            const tocado = document
              .elementFromPoint(x, caja.top + caja.height / 2)
              ?.closest<HTMLElement>('[data-pieza]');
            if (tocado !== null && tocado !== undefined && vale(tocado, uno)) return tocado;
          }
        }
      }
      return null;
    };
    for (const figura of document.querySelectorAll<HTMLElement>('.diseccion[id]')) {
      figura.scrollIntoView({ block: 'center' });
      const piezas = new Set(
        [...figura.querySelectorAll<HTMLElement>('.trozo')].map(({ dataset }) => dataset['pieza'] ?? ''),
      );
      for (const pieza of piezas) {
        const anotar = (problema: string): void => {
          fallos.push({ pieza: `${figura.id}#${pieza}`, problema });
        };
        const letra = [...figura.querySelectorAll('.trozo:not([data-con-partes])')].find(
          (uno) => uno.getAttribute('data-pieza') === pieza,
        );
        if (letra !== undefined) {
          letra.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
          const caja = letra.getClientRects()[0] ?? letra.getBoundingClientRect();
          const enMedio = document
            .elementFromPoint(caja.left + caja.width / 2, caja.top + caja.height / 2)
            ?.closest('[data-pieza]');
          if (enMedio !== letra) anotar('al tocarla en el centro se abre otra');
        }
        const tocado =
          puntoDe(figura, pieza, (hay) => hay.getAttribute('data-pieza') === pieza) ??
          puntoDe(figura, pieza, (hay, suyo) => suyo.contains(hay));
        if (tocado === null) {
          anotar('no hay dónde tocarla');
          continue;
        }
        tocado.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        let papel = document.querySelector<HTMLElement>('.papelito:popover-open');
        for (
          let salidas = 0;
          papel !== null && papel.dataset['nota'] !== pieza && salidas < 9;
          salidas += 1
        ) {
          papel.querySelector<HTMLElement>('[data-dentro] a')?.click();
          papel = document.querySelector<HTMLElement>('.papelito:popover-open');
        }
        if (papel?.dataset['nota'] !== pieza) {
          anotar(`se ha abierto «${papel?.dataset['nota'] ?? 'nada'}»`);
          continue;
        }
        // Se ha colocado mientras se desplegaba, como en la página de verdad, y se mira cuando acaba.
        for (const una of document.getAnimations()) una.finish();
        const suyo = papel.getBoundingClientRect();
        if (suyo.left < 0 || suyo.top < 0 || suyo.right > innerWidth || suyo.bottom > innerHeight)
          anotar('el papelito se sale de la ventana');
        if (papel.scrollWidth > papel.clientWidth || papel.scrollHeight > papel.clientHeight)
          anotar('algo se sale del papelito');
        const texto = papel.querySelector('.papelito__texto');
        if (texto !== null && texto.scrollHeight > texto.clientHeight + 1)
          anotar('el papelito corta el texto');
        const parrafo = texto?.querySelector('[data-que-es], .papelito__nombre')?.getClientRects()[0];
        if (parrafo === undefined || parrafo.width < Math.min(260, innerWidth * 0.7))
          anotar('las columnas del papelito son demasiado estrechas');
        if (suyo.height < 150 && papel.hasAttribute('data-sigue')) anotar('el papelito es una rendija');
        // Lo que es más alto que media ventana no se puede ver entero con la nota delante.
        const elegida = (
          tocado.closest('.trozo[data-elegida]') ?? figura.querySelector('.trozo[data-elegida]')
        )?.getBoundingClientRect();
        const cabe = elegida !== undefined && elegida.height <= innerHeight / 2;
        if (cabe && suyo.top < elegida.bottom - 1 && elegida.top + 1 < suyo.bottom)
          anotar('el papelito tapa la pieza');
        const siguiente = figura.querySelector<HTMLElement>('.trozo');
        siguiente?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
    }
    if (document.documentElement.scrollWidth > innerWidth)
      fallos.push({ pieza: 'la página', problema: 'se desborda a lo ancho' });
    return fallos;
  });
}

/** Lo que no se ve entero sin desplazar nada: un trozo que se sale de la hoja, o una caja que se mueve por dentro. */
const fueraDeLaHoja = (pagina: Page): Promise<readonly string[]> =>
  pagina.evaluate(() => {
    const figura = document.querySelector('.diseccion[id]');
    const programa = figura?.querySelector('.diseccion__programa') ?? null;
    if (figura === null || programa === null) return ['No hay programa'];
    const hoja = figura.getBoundingClientRect();
    const fuera = [...programa.querySelectorAll('.renglon, .trozo > span, .llave')].filter((uno) =>
      [...uno.getClientRects()].some(({ left, right }) => left < hoja.left - 0.5 || right > hoja.right + 0.5),
    );
    const cajas = [programa, ...programa.querySelectorAll('*'), programa.parentElement].filter(
      (una) => una !== null && /auto|scroll|hidden/u.test(getComputedStyle(una).overflowX),
    );
    return [
      ...fuera.map((uno) => `se sale «${uno.textContent.trim().slice(0, 40)}»`),
      ...cajas.map((una) => `se desplaza por dentro ${una?.className ?? ''}`),
      ...(document.documentElement.scrollWidth > innerWidth ? ['la página se desborda a lo ancho'] : []),
    ];
  });

/**
 * De quince en quince: cada tanda la hace un proceso, que levanta su servidor, y las tandas se reparten entre las
 * máquinas. En una sola fila, todas juntas tardaban dieciocho minutos.
 */
const POR_TANDA = 15;
for (let desde = 0; desde < DISECCIONES.length; desde += POR_TANDA) {
  test.describe(`tanda ${desde / POR_TANDA + 1}`, () => {
    test.describe.configure({ mode: 'default' });
    for (const id of DISECCIONES.slice(desde, desde + POR_TANDA)) {
      test(`${id}: cada pieza se abre al tocarla y su papelito cabe, en seis anchos y al 200 %`, async ({
        page,
      }) => {
        test.setTimeout(600_000);
        await abrir(page, { sola: id });
        const fallos: Record<string, readonly Fallo[]> = {};
        for (const width of ANCHOS) {
          await page.setViewportSize({ width, height: 900 });
          fallos[`${width} px`] = await tocarlasTodas(page);
        }
        await page.setViewportSize({ width: 1024, height: 900 });
        await page.addStyleTag({ content: ':root { font-size: 200%; }' });
        fallos['200 %'] = await tocarlasTodas(page);
        expect(Object.entries(fallos).filter(([, suyos]) => suyos.length > 0)).toEqual([]);
      });

      test(`${id}: con el teclado, la flecha izquierda sale de cada pieza a la misma que «Dentro de»`, async ({
        page,
      }) => {
        test.setTimeout(120_000);
        await abrir(page, { sola: id });
        const fallos = await page.evaluate(() => {
          const malas: string[] = [];
          const pulsar = (tecla: string): void => {
            document.activeElement?.dispatchEvent(
              new KeyboardEvent('keydown', { key: tecla, bubbles: true }),
            );
          };
          for (const figura of document.querySelectorAll('.diseccion[id]')) {
            for (const trozo of figura.querySelectorAll<HTMLElement>('.trozo:not([data-repetida])')) {
              const pieza = trozo.dataset['pieza'] ?? '';
              trozo.focus();
              pulsar('Enter');
              const papel = document.querySelector('.papelito:popover-open');
              const enlace = papel?.querySelector<HTMLElement>('[data-dentro]:not([hidden]) a');
              // La de más afuera no está dentro de ninguna, y la flecha la deja donde está.
              const fuera = trozo.parentElement?.closest('.trozo') === null ? pieza : enlace?.dataset['ir'];
              pulsar('ArrowLeft');
              const enfocada = document.activeElement?.getAttribute('data-pieza') ?? 'ninguna';
              if (enfocada !== fuera) malas.push(`${figura.id}#${pieza}: ha ido a «${enfocada}»`);
              pulsar('Escape');
            }
          }
          return malas;
        });
        expect(fallos).toEqual([]);
      });

      test(`${id}: cerrada y abierta, sin fallos de accesibilidad en los dos temas`, async ({ page }) => {
        test.setTimeout(120_000);
        await abrir(page, { sola: id });
        for (const colorScheme of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme });
          const revisar = () => new AxeBuilder({ page }).include('.diseccion').analyze();
          await quieta(page);
          expect((await revisar()).violations).toEqual([]);
          await page.locator('.trozo:not([data-repetida])').last().click();
          await expect(abierto(page)).toHaveCount(1);
          await quieta(page);
          expect((await revisar()).violations).toEqual([]);
          await page.keyboard.press('Escape');
          await expect(abierto(page)).toHaveCount(0);
        }
      });

      test(`${id}: el programa cabe en la hoja sin desplazar nada`, async ({ page }) => {
        await abrir(page, { sola: id });
        const fuera: Record<string, readonly string[]> = {};
        for (const width of ANCHOS) {
          await page.setViewportSize({ width, height: 900 });
          fuera[`${width} px`] = await fueraDeLaHoja(page);
        }
        expect(Object.entries(fuera).filter(([, suyos]) => suyos.length > 0)).toEqual([]);
      });
    }
  });
}

test.describe('las piezas y sus notas', () => {
  test.describe.configure({ mode: 'default' });

  test('la línea que no cabe sigue debajo, más adentro, y las llaves miden lo que ocupa', async ({
    page,
  }) => {
    await abrir(page, { ancho: 320, sola: 'dis-clase-en-cpp' });
    const medidas = await page.evaluate(() => {
      const lineas = [...document.querySelectorAll<HTMLElement>('.renglon')];
      const alto = Math.min(...lineas.map((una) => una.getBoundingClientRect().height));
      const letras = (una: HTMLElement): readonly DOMRect[] => {
        const todo = document.createRange();
        todo.selectNodeContents(una);
        return [...todo.getClientRects()].filter(({ width }) => width > 0);
      };
      return {
        partidas: lineas
          .filter((una) => una.getBoundingClientRect().height > alto * 1.5)
          .map((una) => {
            const cajas = letras(una);
            const primera = Math.min(...cajas.map(({ top }) => top));
            const de = (arriba: boolean): number =>
              Math.min(
                ...cajas.filter(({ top }) => top < primera + alto / 2 === arriba).map(({ left }) => left),
              );
            return { principio: de(true), sigue: de(false) };
          }),
        llaves: [...document.querySelectorAll<HTMLElement>('.llave')].map((llave) => {
          const suyas = [...(llave.parentElement?.querySelectorAll('.renglon') ?? [])].map((una) =>
            una.getBoundingClientRect(),
          );
          const { top, bottom } = llave.getBoundingClientRect();
          return [
            top - Math.min(...suyas.map((una) => una.top)),
            bottom - Math.max(...suyas.map((una) => una.bottom)),
          ];
        }),
      };
    });
    expect(medidas.partidas.length).toBeGreaterThan(0);
    for (const { principio, sigue } of medidas.partidas) expect(sigue).toBeGreaterThan(principio + 10);
    expect(medidas.llaves.length).toBeGreaterThan(1);
    for (const desvio of medidas.llaves.flat()) expect(Math.abs(desvio)).toBeLessThan(1);
  });

  test('al copiar el programa sale como está escrito, sin los saltos de donde se ha partido', async ({
    page,
  }) => {
    await abrir(page, { ancho: 320, sola: 'dis-mmap' });
    const { copiado, escrito } = await page.evaluate(() => {
      const programa = document.querySelector('.diseccion__texto > code');
      if (programa !== null) getSelection()?.selectAllChildren(programa);
      return { copiado: getSelection()?.toString() ?? '', escrito: programa?.textContent ?? '' };
    });
    expect(escrito.trimEnd().split('\n')).toHaveLength(6);
    expect(copiado.trimEnd()).toBe(escrito.trimEnd());
  });

  test('una pieza escrita en dos líneas se llama como empieza, se oye entera y se marca entera', async ({
    page,
  }) => {
    await abrir(page, { sola: 'dis-mmap' });
    const llamada = page.locator('.trozo[data-pieza="llamada"]');
    await expect(llamada).toHaveCount(2);
    // Se llama como se ve donde se toca, y lo de la línea siguiente se oye detrás.
    await expect(llamada.first()).toHaveAccessibleName(
      'La llamada: mmap(NULL, 4 * sizeof(struct particula),',
    );
    await expect(llamada.first()).toHaveAccessibleDescription(
      /^.*PROT_READ \| PROT_WRITE.*MAP_SHARED.*fd.*0\) .+/u,
    );
    await llamada.first().focus();
    await page.keyboard.press('Enter');
    await expect(abierto(page)).toHaveAttribute('data-nota', 'llamada');
    for (const parte of await llamada.all()) await expect(parte).toHaveAttribute('data-elegida');
  });

  test.describe('con el dedo', () => {
    test.use({ hasTouch: true });

    test('desde el trozo que se toca se sale a la pieza que lo rodea ahí', async ({ page }) => {
      await abrir(page, { ancho: 390, sola: 'dis-primer-programa' });
      // La segunda vez que sale `ANCHO`, está en el tamaño de `fila` y no en el `#define`.
      const programa = page.locator('[data-diseccion="dis-primer-programa"]');
      const ancho = programa.locator('.trozo[data-pieza="ancho"]');
      const rodea = abierto(page).locator('[data-dentro] a');
      await ancho.nth(1).tap();
      await expect(abierto(page)).toHaveAttribute('data-nota', 'ancho');
      await expect(rodea).toHaveAttribute('data-ir', 'main/once');
      await rodea.tap();
      await expect(abierto(page)).toHaveAttribute('data-nota', 'main/once');
      await expect(programa.locator('.trozo[data-pieza="main/once"]')).toHaveAttribute('data-elegida');
      await programa.locator('.trozo[data-pieza="main/once"] .trozo[data-pieza="ancho"]').tap();
      await expect(abierto(page)).toHaveAttribute('data-nota', 'ancho');
      await ancho.nth(1).tap();
      await expect(abierto(page)).toHaveCount(0);
    });

    test('una nota que no cabe se pasa tocando «sigue»', async ({ page }) => {
      await abrir(page, { ancho: 320 });
      await page.setViewportSize({ width: 320, height: 420 });
      await trozo(page, 'bucle/dividir').tap();
      expect(await leerEntera(page, (sigue) => sigue.tap())).toBeGreaterThan(0);
    });
  });

  test('tocar una pieza la abre, marca las que están unidas a ella y tocarla otra vez la cierra', async ({
    page,
  }) => {
    await abrir(page);
    await expect(abierto(page)).toHaveCount(0);
    await trozo(page, 'bucle/while').click();
    await expect(nombre(page)).toHaveText('while');
    await expect(abierto(page)).toContainText('Por qué está. Alguien tiene que decidir');
    await expect(abierto(page)).toContainText('Si faltara. Lo que va entre llaves se haría una sola vez');
    await expect(trozo(page, 'bucle/condicion')).toHaveAttribute('data-unida');
    await expect(trozo(page, 'bucle/llaves')).toHaveAttribute('data-unida');
    await expect(trozo(page, 'bucle/dividir')).not.toHaveAttribute('data-unida');
    await trozo(page, 'bucle/while').click();
    await expect(abierto(page)).toHaveCount(0);
    await expect(bucle(page).locator('[data-elegida], [data-unida]')).toHaveCount(0);
  });

  test('un vínculo señala su pieza al pasar por él y la abre al tocarlo', async ({ page }) => {
    await abrir(page);
    await trozo(page, 'bucle/while').click();
    const vinculo = abierto(page).locator('[data-vinculo] a').first();
    await vinculo.hover();
    await expect(trozo(page, 'bucle/condicion')).toHaveAttribute('data-mirada');
    await vinculo.click();
    await expect(nombre(page)).toHaveText('La condición, (b != 0)');
    await expect(trozo(page, 'bucle/condicion')).toBeFocused();
    await expect(abierto(page)).toHaveCount(1);
  });

  test('tocar fuera lo cierra, y tocar dentro del papelito no', async ({ page }) => {
    await abrir(page);
    await trozo(page, 'bucle/while').click();
    await abierto(page).locator('[data-que-es]').click();
    await expect(abierto(page)).toHaveCount(1);
    await bucle(page).locator('.diseccion__titulo').click();
    await expect(abierto(page)).toHaveCount(0);
  });

  /** Las líneas de la nota abierta: cuántas se ven enteras y cuántas quedan cortadas por algún borde. */
  const lineas = (pagina: Page) =>
    abierto(pagina)
      .locator('.papelito__texto')
      .evaluate((texto) => {
        const caja = texto.getBoundingClientRect();
        const entera = { vistas: '', cortadas: 0 };
        const paseo = document.createTreeWalker(texto, NodeFilter.SHOW_TEXT);
        for (let nodo = paseo.nextNode(); nodo !== null; nodo = paseo.nextNode()) {
          const rango = document.createRange();
          rango.selectNodeContents(nodo);
          for (const { left, right, top, bottom } of rango.getClientRects()) {
            if (right <= caja.left + 1 || left >= caja.right - 1 || right - left < 1) continue;
            const medio = (top + bottom) / 2;
            if (medio < caja.top || medio > caja.bottom || left < caja.left - 1 || right > caja.right + 1)
              entera.cortadas += 1;
            else entera.vistas += `${Math.round(left)},${Math.round(top)} `;
          }
        }
        return entera;
      });

  /** Pasa las columnas hasta volver al principio y devuelve cuántas veces ha hecho falta. */
  async function leerEntera(pagina: Page, pasar: (sigue: Locator) => Promise<void>): Promise<number> {
    await quieta(pagina);
    const sigue = abierto(pagina).locator('.vuelta');
    const principio = await lineas(pagina);
    let vueltas = 0;
    let antes = principio.vistas;
    while ((await sigue.textContent()) === 'sigue' && vueltas < 30) {
      expect((await lineas(pagina)).cortadas).toBe(0);
      await pasar(sigue);
      vueltas += 1;
      const ahora = await lineas(pagina);
      expect(ahora.vistas).not.toBe(antes);
      antes = ahora.vistas;
    }
    await expect(sigue).toHaveText('al principio');
    await expect(abierto(pagina).locator('.papelito__pie')).toBeInViewport();
    expect((await lineas(pagina)).cortadas).toBe(0);
    await pasar(sigue);
    expect(await lineas(pagina)).toEqual(principio);
    return vueltas;
  }

  test('una nota que no cabe sigue a la vuelta, sin barra ni renglones cortados', async ({ page }) => {
    await abrir(page, { ancho: 320 });
    await page.setViewportSize({ width: 320, height: 420 });
    await trozo(page, 'bucle/dividir').click();
    expect(await leerEntera(page, (sigue) => sigue.click())).toBeGreaterThan(0);
    // Mover la página no la devuelve al principio.
    await abierto(page).locator('.vuelta').click();
    const leida = () =>
      abierto(page)
        .locator('.papelito__texto')
        .evaluate((texto) => texto.scrollLeft);
    const lugar = await leida();
    expect(lugar).toBeGreaterThan(0);
    await page.evaluate(() => {
      scrollBy({ top: 10, behavior: 'instant' });
    });
    await page.evaluate(
      () => new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo))),
    );
    expect(await leida()).toBe(lugar);
    // Al cerrarla se olvida por dónde se iba.
    await trozo(page, 'bucle/dividir').click();
    await expect(abierto(page)).toHaveCount(0);
    await trozo(page, 'bucle/dividir').click();
    await quieta(page);
    expect(await leida()).toBe(0);
  });

  test('con el tabulador se llega a un enlace que está a la vuelta', async ({ page }) => {
    await abrir(page, { ancho: 320 });
    await page.setViewportSize({ width: 320, height: 420 });
    await trozo(page, 'bucle/dividir').click();
    const ultimo = abierto(page).locator('.papelito__vinculos a').last();
    await quieta(page);
    await ultimo.focus();
    await expect(ultimo).toBeInViewport({ ratio: 1 });
    expect((await lineas(page)).cortadas).toBe(0);
  });

  test('con ancho de sobra y poco alto, la nota se abre en dos columnas', async ({ page }) => {
    await abrir(page, { ancho: 1024 });
    await expect(abierto(page)).toHaveCount(0);
    await trozo(page, 'bucle/while').click();
    await expect(abierto(page)).toHaveAttribute('data-columnas', '1');
    await page.setViewportSize({ width: 1024, height: 520 });
    await expect(abierto(page)).toHaveAttribute('data-columnas', '2');
    await quieta(page);
    expect((await lineas(page)).cortadas).toBe(0);
  });

  test('los números cuentan la vuelta paso a paso', async ({ page }) => {
    await abrir(page);
    const paradas = bucle(page).locator('.diseccion__hilo').first().locator('.parada');
    await paradas.nth(2).click();
    await expect(abierto(page)).toHaveText(/1071 entre 462 cabe 2 veces/u);
    await expect(trozo(page, 'bucle/dividir')).toHaveAttribute('data-elegida');
    await expect(paradas.nth(2)).toHaveAttribute('aria-current', 'step');
    await page.keyboard.press('ArrowRight');
    await expect(paradas.nth(3)).toBeFocused();
    await expect(abierto(page)).toHaveText(/pasa de 1071 a 462/u);
    await expect(paradas.nth(2)).not.toHaveAttribute('aria-current');
    await page.keyboard.press('Escape');
    await expect(abierto(page)).toHaveCount(0);
    await expect(paradas.nth(3)).toBeFocused();
  });

  test('el programa es una parada del tabulador y dentro se anda con las flechas', async ({ page }) => {
    await abrir(page);
    await trozo(page, 'bucle').focus();
    await page.keyboard.press('ArrowRight');
    await expect(trozo(page, 'bucle/while')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(trozo(page, 'bucle/condicion')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(nombre(page)).toHaveText('La condición, (b != 0)');
    await page.keyboard.press('ArrowRight');
    await expect(nombre(page)).toHaveText('b');
    await page.keyboard.press('ArrowLeft');
    await expect(nombre(page)).toHaveText('La condición, (b != 0)');
    await page.keyboard.press('Tab');
    await expect(abierto(page).locator('a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trozo(page, 'bucle/condicion')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(trozo(page, 'bucle')).toBeFocused();
    await page.keyboard.press('End');
    await expect(trozo(page, 'bucle/pasar-resto')).toBeFocused();
    await expect(bucle(page).locator('.trozo[tabindex="0"]')).toHaveCount(1);
  });

  test('una pieza se llama como dice su nota y como está escrita', async ({ page }) => {
    await abrir(page);
    await expect(trozo(page, 'bucle/while')).toHaveAccessibleName('while');
    await expect(trozo(page, 'bucle/condicion')).toHaveAccessibleName('La condición, (b != 0)');
    await expect(trozo(page, 'bucle/pasar-resto')).toHaveAccessibleName(
      'El resto pasa a ser el segundo: b = resto;',
    );
  });

  test('sin JavaScript y en papel, todas las notas se leen debajo del programa', async ({ browser }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false });
    const page = await contexto.newPage();
    await abrirConModulos(page, cuerpo);
    const notas = bucle(page).locator('.diseccion__notas > .papelito');
    await expect(notas).toHaveCount(21);
    await expect(notas.nth(1)).toBeVisible();
    await expect(notas.nth(1).locator('.papelito__lugar')).toHaveText('línea 1');
    await expect(notas.nth(0).locator('.papelito__lugar')).toHaveText('líneas 1 a 6');
    await expect(bucle(page).locator('.papelito--paso').first()).toBeVisible();
    await contexto.close();
  });

  test('al imprimir se cierra el papelito y salen todas las notas', async ({ page }) => {
    await abrir(page);
    await trozo(page, 'bucle/while').click();
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    await page.emulateMedia({ media: 'print' });
    const notas = bucle(page).locator('.diseccion__notas > .papelito');
    for (const nota of await notas.all()) await expect(nota).toBeVisible();
    expect(await notas.first().evaluate((nota) => nota.getBoundingClientRect().height)).toBeGreaterThan(40);
  });

  test('el libro recoge el papelito antes de pasar la hoja', async ({ page }) => {
    await abrir(page, { html: cuerpo.replace('<main>', '<main data-libro>') });
    await trozo(page, 'bucle/while').click();
    await expect(abierto(page)).toHaveCount(1);
    await page.evaluate(() => {
      document.querySelector('[data-libro]')?.dispatchEvent(new CustomEvent('libro:antes-de-pasar'));
    });
    await expect(abierto(page)).toHaveCount(0);
  });

  test('la que solo está en el plan deja su sitio sin enseñar su identificador', async ({ page }) => {
    await abrir(page, { sola: 'todas' });
    const pendiente = page.locator('[data-en-obras]');
    await expect(pendiente).toContainText('Aquí irá un programa para tocar pieza a pieza');
    await expect(pendiente).not.toContainText('dis-');
  });
});
