/**
 * Los huecos en los que quien lee pone sus números, abiertos en Chrome. Se cuenta al dar a Intro, al salir del hueco y
 * con el botón del signo, y lo que se lee cambia en el acto.
 */
import { fileURLToPath } from 'node:url';
import { devices, expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';
import { conElProcesador } from './modulos.ts';

const RAIZ = new URL('../../', import.meta.url);
const PARRAFO =
  'Lo que sobra es el resto, y la baldosa que buscas es el mayor número que divide a los dos sin que sobre nada. ';
const TEXTO = Array.from({ length: 10 }, () => PARRAFO.repeat(6)).join('\n\n');

let servidor: Servidor;
test.beforeAll(async () => {
  // Con el equipo ocupado, construir el libro lleva varios minutos.
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('otros-numeros', {
    'v1/que-es-calcular.mdx': `${TEXTO}\n\n<Lamina id="lam-tres-caras-de-euclides" recorrido="la-cuenta" />\n\n${TEXTO}\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/otros-numeros/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

const LAMINA = '/libro/que-es-calcular/#lam-tres-caras-de-euclides';
const caso = (page: Page): Locator => page.locator('[data-caso-de="la-cuenta"]');
const huecoDe = (page: Page, cual: 'a' | 'b'): Locator => caso(page).locator(`[data-entrada="${cual}"]`);
const titulo = (page: Page): Locator => caso(page).locator('h3');
/** Lo que se lee en el título, con lo que haya en cada hueco. */
const tituloALaVista = (page: Page): Promise<string> =>
  caso(page)
    .locator('.huecos')
    .evaluate((huecos) =>
      [...huecos.querySelectorAll('.alrededor, input')]
        .map((uno) => (uno instanceof HTMLInputElement ? uno.value : uno.textContent.trim()))
        .join(' '),
    );
const pasos = (page: Page): Locator => caso(page).locator('[data-paso]');
const signoDe = (page: Page, cual: 'a' | 'b'): Locator =>
  caso(page)
    .locator('.con-su-hueco')
    .filter({ has: page.locator(`[data-entrada="${cual}"]`) })
    .locator('.signo');

/** Por qué página va el libro. */
const pagina = (page: Page): Promise<number> =>
  page.evaluate(() => document.querySelector('.paginas')?.scrollLeft ?? -1);

async function pasar(page: Page, tecla: string): Promise<void> {
  await page.evaluate(async (cual) => {
    const quieta = new Promise((listo) => {
      document.querySelector('[data-libro]')?.addEventListener('libro:pagina-quieta', listo, { once: true });
    });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: cual, bubbles: true }));
    await quieta;
  }, tecla);
}

const { defaultBrowserType: _, ...TELEFONO } = devices['Pixel 7'];
const SITIOS = [
  { donde: 'en un ordenador', opciones: { viewport: { width: 1366, height: 768 } } },
  { donde: 'en un teléfono', opciones: TELEFONO },
];

for (const { donde, opciones } of SITIOS) {
  test.describe(donde, () => {
    test.use(opciones);
    const conElDedo = donde === 'en un teléfono';
    const tocar = (que: Locator): Promise<void> => (conElDedo ? que.tap() : que.click());
    /** Abre la lámina y toca «Prueba con otros números». */
    const probar = async (page: Page): Promise<void> => {
      await page.goto(`${servidor.origen}${LAMINA}`);
      await expect(page.locator('.levantable')).toHaveAttribute('data-viva', '');
      await tocar(page.getByRole('button', { name: 'Prueba con otros números' }));
      await expect(caso(page)).toBeVisible();
    };

    test('se ofrece con palabras junto al título, y al tocarlo se puede escribir', async ({ page }) => {
      await probar(page);
      await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
      expect(await tituloALaVista(page)).toBe('De 1071 y 462 a 21');
      // Con el dedo se abriría el teclado encima de la lámina antes de haberla visto.
      if (conElDedo) await expect(huecoDe(page, 'a')).not.toBeFocused();
      else await expect(huecoDe(page, 'a')).toBeFocused();
      await expect(huecoDe(page, 'a')).toHaveValue('1071');
    });

    test('se cuenta al dar a Intro, y cambian el título, los pasos y el enlace del pie', async ({ page }) => {
      await probar(page);
      const antes = await pasos(page).allTextContents();
      await huecoDe(page, 'a').fill('48');
      await huecoDe(page, 'b').fill('18');
      await huecoDe(page, 'b').press('Enter');
      await expect(titulo(page)).toHaveText('De 48 y 18 a 6');
      expect(await tituloALaVista(page)).toBe('De 48 y 18 a 6');
      await expect(page.locator('figcaption [data-caso="la-cuenta"]')).toHaveText('De 48 y 18 a 6');
      // El título cambia en el acto, y los pasos, cuando ya se ha pintado.
      await expect(pasos(page).first()).toContainText('48');
      const ahora = await pasos(page).allTextContents();
      expect(ahora).not.toEqual(antes);
      expect(ahora.join(' ')).not.toContain('1071');
      // Quien no ve el dibujo se entera de lo que ha salido: el título se lee solo cuando cambia.
      await expect(titulo(page).getByRole('status')).toHaveText('De 48 y 18 a 6');
      // El teclado del teléfono taparía lo que pasa. En un ordenador se puede seguir escribiendo.
      if (conElDedo) await expect(huecoDe(page, 'b')).not.toBeFocused();
      else await expect(huecoDe(page, 'b')).toBeFocused();
    });

    test('con otros números hay más pasos o menos, y los que sobran ni se ven ni se oyen', async ({
      page,
    }) => {
      await probar(page);
      const lista = caso(page).getByRole('list');
      const cuantos = async (): Promise<readonly number[]> => {
        const alto = await lista
          .getByRole('listitem')
          .evaluateAll((suyos) => suyos.filter((uno) => uno.getBoundingClientRect().height > 8).length);
        return [await pasos(page).count(), await lista.getByRole('listitem').count(), alto];
      };
      const contar = async (a: string, b: string, acaba: string): Promise<void> => {
        await huecoDe(page, 'a').fill(a);
        await huecoDe(page, 'b').fill(b);
        await huecoDe(page, 'b').press('Enter');
        await expect(titulo(page)).toHaveText(acaba);
      };
      const delLibro = await pasos(page).count();
      await contar('6765', '4181', 'De 6765 y 4181 a 1');
      await expect.poll(() => pasos(page).count()).toBeGreaterThan(20);
      const muchos = await pasos(page).count();
      expect(await cuantos()).toEqual([muchos, muchos, muchos]);
      await contar('1071', '462', 'De 1071 y 462 a 21');
      await expect.poll(cuantos).toEqual([delLibro, delLibro, delLibro]);
      await expect(pasos(page).last()).toContainText('La respuesta es 21');
      await contar('5', '0', 'De 5 y 0 a 5');
      await expect.poll(async () => (await cuantos()).at(0)).toBeLessThan(delLibro);
      const pocos = await pasos(page).count();
      expect(await cuantos()).toEqual([pocos, pocos, pocos]);
    });

    test('al escribir otros números, la cuenta de antes se para donde esté', async ({ page }) => {
      await probar(page);
      await huecoDe(page, 'b').press('Enter');
      const paso = pasos(page).nth(1);
      await expect(paso).toHaveAttribute('aria-current', 'step', { timeout: 20_000 });
      await huecoDe(page, 'a').fill('48');
      // Más de lo que se queda la cuenta en cada paso para que dé tiempo a leerlo.
      const letras = (await paso.textContent())?.length ?? 0;
      await page.waitForTimeout(2000 + letras * 48);
      await expect(paso).toHaveAttribute('aria-current', 'step');
    });

    test('también cuenta al tocar fuera del hueco, y pasar de uno a otro no cuenta todavía', async ({
      page,
    }) => {
      await probar(page);
      await huecoDe(page, 'a').fill('35');
      await huecoDe(page, 'b').focus();
      await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
      await huecoDe(page, 'b').fill('14');
      await tocar(caso(page).locator('.alrededor').last());
      await expect(titulo(page)).toHaveText('De 35 y 14 a 7');
    });

    test('el botón del signo pone y quita el menos, también con el cursor en el hueco', async ({ page }) => {
      await probar(page);
      await signoDe(page, 'b').blur();
      await tocar(signoDe(page, 'b'));
      await expect(huecoDe(page, 'b')).toHaveValue('−462');
      await expect(titulo(page)).toContainText('−462');
      await tocar(signoDe(page, 'b'));
      await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');

      // A medio escribir no se cuenta, y el teclado del teléfono sigue abierto.
      await huecoDe(page, 'a').fill('30');
      await tocar(signoDe(page, 'a'));
      await expect(huecoDe(page, 'a')).toHaveValue('−30');
      await expect(huecoDe(page, 'a')).toBeFocused();
      await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
      await huecoDe(page, 'a').press('Enter');
      await expect(titulo(page)).toContainText('−30');
    });

    test('lo que no vale se dice, y se queda el último que servía', async ({ page }) => {
      await probar(page);
      // Mientras no dice nada no está en lo que lee un lector de pantalla, y por su papel no se encontraría.
      const aviso = caso(page).locator('[role="alert"]');
      for (const malo of ['10000', '-10000', '12,5', 'doce', '']) {
        await huecoDe(page, 'b').fill(malo);
        await huecoDe(page, 'b').press('Enter');
        await expect(aviso).toHaveText('Aquí va un número entero, del −9999 al 9999. Se queda el 462.');
        await expect(huecoDe(page, 'b')).toHaveValue('462');
        await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
      }
      // Lo que sí vale se cuenta, con lo que tenía el otro.
      await huecoDe(page, 'a').fill('924');
      await huecoDe(page, 'b').fill('0,5');
      await huecoDe(page, 'b').press('Enter');
      await expect(titulo(page)).toHaveText('De 924 y 462 a 462');
      await huecoDe(page, 'b').fill('6');
      await expect(aviso).toBeEmpty();
    });

    test('las flechas mueven el cursor por el hueco, y fuera de él pasan la hoja', async ({ page }) => {
      await probar(page);
      const hueco = huecoDe(page, 'a');
      await hueco.focus();
      await hueco.press('End');
      const estaba = await pagina(page);
      const cursor = (): Promise<number | null> =>
        hueco.evaluate((suyo) => (suyo instanceof HTMLInputElement ? suyo.selectionStart : null));
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      expect(await cursor()).toBe(2);
      await page.keyboard.press('ArrowRight');
      expect(await cursor()).toBe(3);
      for (const tecla of ['Home', 'End', ' ', 'PageDown', 'PageUp']) await page.keyboard.press(tecla);
      await page.waitForTimeout(400);
      expect(await pagina(page)).toBe(estaba);
      await expect(caso(page)).toBeVisible();
      await hueco.fill('1071');
      await hueco.blur();
      await pasar(page, 'ArrowRight');
      expect(await pagina(page)).toBeGreaterThan(estaba);
    });

    test('al pasar la hoja y volver siguen los números, y hay un botón para recuperar los del libro', async ({
      page,
    }) => {
      await probar(page);
      const volver = caso(page).getByRole('button', { name: 'Volver a 1071 y 462' });
      await expect(volver).toBeHidden();
      await huecoDe(page, 'a').fill('91');
      await huecoDe(page, 'b').fill('35');
      await huecoDe(page, 'b').press('Enter');
      await expect(titulo(page)).toHaveText('De 91 y 35 a 7');
      await pasar(page, 'ArrowRight');
      await expect(caso(page)).not.toBeInViewport();
      await pasar(page, 'ArrowLeft');
      await tocar(page.locator('figcaption [data-caso="la-cuenta"]'));
      await expect(titulo(page)).toHaveText('De 91 y 35 a 7');
      await expect(huecoDe(page, 'a')).toHaveValue('91');
      await tocar(volver);
      await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
      await expect(huecoDe(page, 'a')).toHaveValue('1071');
      await expect(volver).toBeHidden();
    });

    test('una frase escrita para los números del libro vuelve a ellos al tocarla', async ({ page }) => {
      await probar(page);
      await huecoDe(page, 'a').fill('91');
      await huecoDe(page, 'a').press('Enter');
      await expect(titulo(page)).toHaveText('De 91 y 462 a 7');
      // La frase está en el relato de una pieza. Se toca sin ir antes a él, que es lo que hace un lector de pantalla.
      await page
        .locator('.relato[data-pieza] [data-caso="la-cuenta"]')
        .first()
        .evaluate((palabra) => {
          if (palabra instanceof HTMLElement) palabra.click();
        });
      await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
      await expect(huecoDe(page, 'a')).toHaveValue('1071');
    });

    test('al imprimir salen los números que se están viendo, sin huecos ni botones', async ({ page }) => {
      await probar(page);
      await huecoDe(page, 'a').fill('91');
      await huecoDe(page, 'a').press('Enter');
      await expect(titulo(page)).toHaveText('De 91 y 462 a 7');
      await page.emulateMedia({ media: 'print' });
      await expect(titulo(page)).toBeVisible();
      await expect(pasos(page).last()).toBeVisible();
      await expect(caso(page).locator('form')).toBeHidden();
      await expect(page.locator('.con-otros')).toBeHidden();
    });
  });
}

/** Los dos números que más ocupan en su hueco. */
const ANCHOS = { a: '-9999', b: '-9999', acaba: 'De −9999 y −9999 a −9999' };
/** El camino más largo que hay con números de cuatro cifras, al derecho y al revés. */
const LARGOS = [
  { a: '6765', b: '4181', acaba: 'De 6765 y 4181 a 1' },
  { a: '4181', b: '6765', acaba: 'De 4181 y 6765 a 1' },
];
const PANTALLAS = [
  { width: 1920, height: 1080 },
  { width: 1536, height: 864 },
  { width: 1366, height: 768 },
  { width: 1280, height: 720 },
  { width: 1280, height: 640 },
  { width: 844, height: 390 },
  { width: 820, height: 1180 },
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 320, height: 640 },
];

/** Lo que se pisa en la hoja de un caso: el título con sus huecos, los pasos y la línea de «sigue». */
const loQueSePisa = (page: Page): Promise<readonly string[]> =>
  caso(page).evaluate((suyo) => {
    const linea = suyo.closest('.levantable')?.querySelector('.linea-de-vuelta');
    const aLaVista = (que: string, elemento: Element | null | undefined) =>
      elemento?.checkVisibility() === true ? [[que, elemento.getBoundingClientRect()] as const] : [];
    const [pasos, ultima] = [
      aLaVista('los pasos', suyo.querySelector('ol')),
      aLaVista('la última línea', linea),
    ];
    const titulo = [...suyo.querySelectorAll('form :is(.alrededor, input, button, .aviso)')].flatMap((uno) =>
      aLaVista(uno instanceof HTMLInputElement ? uno.value : uno.textContent.trim(), uno),
    );
    return [...titulo, ...pasos].flatMap(([uno, a], i) =>
      [...(i < titulo.length ? pasos : []), ...ultima].flatMap(([otro, b]) =>
        a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
          ? [`«${uno}» y ${otro}`]
          : [],
      ),
    );
  });

for (const viewport of PANTALLAS) {
  const { width, height } = viewport;
  test.describe(`a ${String(width)} por ${String(height)}`, () => {
    test.use({ viewport, hasTouch: width < 1000 });

    test('en su hueco cabe cualquier número, y los pasos de la cuenta más larga se pueden leer todos', async ({
      page,
    }) => {
      await page.goto(`${servidor.origen}${LAMINA}`);
      await expect(page.locator('.levantable')).toHaveAttribute('data-viva', '');
      await page.getByRole('button', { name: 'Prueba con otros números' }).click();
      const contarCon = async ({ a, b, acaba }: typeof ANCHOS): Promise<void> => {
        await huecoDe(page, 'a').fill(a);
        await huecoDe(page, 'b').fill(b);
        await huecoDe(page, 'b').press('Enter');
        await expect(titulo(page)).toHaveText(acaba);
        await expect(caso(page).locator('form')).not.toHaveAttribute('data-pulsado');
        const seSalen = await caso(page).evaluate((suyo) =>
          [...suyo.querySelectorAll('input')].flatMap(({ value, scrollWidth, clientWidth }) =>
            scrollWidth > clientWidth ? [value] : [],
          ),
        );
        expect(seSalen).toEqual([]);
        // Al tocar un paso se deja de contar. Si no, la lista vuelve sola a donde vaya la cuenta.
        await pasos(page).first().click();
        expect(await loQueSePisa(page)).toEqual([]);
      };
      await contarCon(ANCHOS);
      for (const larga of LARGOS) {
        await contarCon(larga);
        // Se pasa con «sigue» hasta el final, y cada renglón de cada paso tiene que verse alguna vez.
        const { sinVer, hay } = await caso(page).evaluate(async (suyo) => {
          const lista = suyo.querySelector('ol');
          const linea = suyo.closest('.levantable')?.querySelector<HTMLElement>('.linea-de-vuelta');
          const sigue = linea?.querySelector<HTMLElement>('.vuelta');
          if (lista === null || !linea || !sigue) throw new Error('No hay pasos');
          const enPantalla = (): Promise<unknown> => new Promise((listo) => requestAnimationFrame(listo));
          const escritos = [...lista.querySelectorAll('[data-paso]')];
          const renglones = (): (readonly [string, DOMRect])[] =>
            escritos.flatMap((paso, i) => {
              const letras = document.createRange();
              letras.selectNodeContents(paso);
              return [...letras.getClientRects()].map(
                (r, j) => [`${String(i + 1)}, ${String(j)}`, r] as const,
              );
            });
          const faltan = new Set(renglones().map(([cual]) => cual));
          for (let vez = 0; vez < 60; vez += 1) {
            const caja = lista.getBoundingClientRect();
            const haySigue = linea.checkVisibility();
            const abajo = haySigue ? Math.min(caja.bottom, linea.getBoundingClientRect().top) : caja.bottom;
            for (const [cual, { left, right, top, bottom }] of renglones())
              if (
                left >= caja.left - 1 &&
                right <= caja.right + 1 &&
                top >= caja.top - 1 &&
                bottom <= abajo + 1
              )
                faltan.delete(cual);
            if (!haySigue || sigue.textContent === 'al principio') break;
            sigue.click();
            await enPantalla();
          }
          return { sinVer: [...faltan], hay: escritos.length };
        });
        expect(sinVer).toEqual([]);
        expect(hay).toBeGreaterThan(20);
      }
      const pequenos = await caso(page).evaluate((suyo) =>
        [...suyo.querySelectorAll<HTMLElement>('form :is(input, button)')]
          .filter((una) => una.checkVisibility())
          .map((una) => [una.textContent, una.getBoundingClientRect()] as const)
          .filter(([, { width: ancho, height: alto }]) => ancho < 24 || alto < 24)
          .map(([texto, caja]) => `${texto} ${String(caja.width)}×${String(caja.height)}`),
      );
      expect(pequenos).toEqual([]);
    });
  });
}

test('sin JavaScript, la cuenta con los números del libro y ningún hueco', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto(`${servidor.origen}/libro/que-es-calcular/`);
  await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
  await expect(pasos(page).first()).toBeVisible();
  await expect(caso(page).locator('form')).toBeHidden();
  await expect(page.locator('.con-otros')).toBeHidden();
  await contexto.close();
});

test('si no llega lo que hace falta para contar, se dice, y después se puede volver a probar', async ({
  page,
}) => {
  await page.route(/\/montaje\.[^/]*\.js/u, (ruta) => ruta.abort());
  await page.goto(`${servidor.origen}${LAMINA}`);
  await expect(page.locator('.levantable')).toHaveAttribute('data-viva', '');
  await page.getByRole('button', { name: 'Prueba con otros números' }).click();
  await huecoDe(page, 'a').fill('48');
  await huecoDe(page, 'b').fill('18');
  await huecoDe(page, 'b').press('Enter');
  await expect(caso(page).locator('[role="alert"]')).toContainText('No se ha podido contar');
  await expect(titulo(page)).toHaveText('De 1071 y 462 a 21');
  await expect(caso(page).locator('form')).not.toHaveAttribute('data-pulsado');
  await page.unrouteAll();
  await huecoDe(page, 'b').press('Enter');
  await expect(titulo(page)).toHaveText('De 48 y 18 a 6');
});

/** Se cumple cuando el dibujo deja de moverse. Aquí lo pinta el procesador, y cada imagen suya tarda cientos de milisegundos. */
const quieto = (): Promise<void> =>
  new Promise((listo) => {
    let [seguidas, antes] = [0, performance.now()];
    const otra = (ahora: number): void => {
      seguidas = ahora - antes < 40 ? seguidas + 1 : 0;
      antes = ahora;
      if (seguidas < 20) requestAnimationFrame(otra);
      else listo();
    };
    requestAnimationFrame(otra);
  });

/**
 * Con el procesador cuatro veces más lento, y pintando con él: es el peor caso, porque la primera imagen del dibujo
 * compite con lo que se lee. Lo primero que cambia es «Contar», que se ve pulsado, y después el título, con la respuesta.
 */
test('desde Intro hasta el primer cambio pasan menos de 50 milisegundos, y la respuesta llega enseguida', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await conElProcesador(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}${LAMINA}`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  await page.getByRole('button', { name: 'Prueba con otros números' }).click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  const cliente = await page.context().newCDPSession(page);
  await cliente.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const tardan: { readonly primero: number; readonly respuesta: number }[] = [];
  for (const [a, b] of [
    [6765, 4181],
    [4181, 6765],
    [9999, 1],
    [-6765, -4181],
    [1071, 462],
  ] as const) {
    await huecoDe(page, 'a').fill(String(a));
    await huecoDe(page, 'b').fill(String(b));
    // Nadie escribe otros dos números antes de que se vea la cuenta anterior.
    await expect(caso(page).locator('form')).not.toHaveAttribute('data-pulsado');
    // Al escribir se ha dejado de contar. Quien lee tarda en acabar más que el dibujo en llegar adonde iba.
    await page.evaluate(quieto);
    const cuenta = await page.evaluateHandle(() => {
      const [form, h3] = ['form', 'h3'].map((cual) =>
        document.querySelector(`[data-caso-de="la-cuenta"] ${cual}`),
      );
      if (form === null || form === undefined || h3 === null || h3 === undefined)
        throw new Error('No hay huecos');
      let pulsada = 0;
      addEventListener(
        'keydown',
        ({ timeStamp }) => {
          pulsada = timeStamp;
        },
        { capture: true, once: true },
      );
      const alCambiar = (donde: Element, que: MutationObserverInit): Promise<number> =>
        new Promise((listo) => {
          new MutationObserver((_vistos, observador) => {
            observador.disconnect();
            // Lo que se manda desde un fotograma llega cuando ya se ha pintado.
            requestAnimationFrame(() => {
              const { port1, port2 } = new MessageChannel();
              port1.onmessage = () => {
                listo(performance.now() - pulsada);
              };
              port2.postMessage(null);
            });
          }).observe(donde, que);
        });
      return {
        primero: alCambiar(form, { attributeFilter: ['data-pulsado'] }),
        respuesta: alCambiar(h3, { childList: true, subtree: true, characterData: true }),
      };
    });
    await huecoDe(page, 'b').press('Enter');
    tardan.push(
      await cuenta.evaluate(async ({ primero, respuesta }) => ({
        primero: await primero,
        respuesta: await respuesta,
      })),
    );
  }
  await cliente.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const laDeEnMedio = (de: readonly number[]): number => [...de].sort((x, y) => x - y)[2] ?? Infinity;
  const todas = tardan.map(({ primero, respuesta }) => `${primero.toFixed(0)} y ${respuesta.toFixed(0)}`);
  expect(laDeEnMedio(tardan.map(({ primero }) => primero)), todas.join(' · ')).toBeLessThan(50);
  expect(laDeEnMedio(tardan.map(({ respuesta }) => respuesta)), todas.join(' · ')).toBeLessThan(200);
});
