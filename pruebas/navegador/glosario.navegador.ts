/**
 * El glosario construido de verdad y abierto en Chrome. El vocabulario está impreso en las páginas del libro, y
 * al tocar una palabra sale una lámina con ella, lo que la sostiene y lo que sostiene, sin que se pise nada y
 * con sus hilos de caja a caja. Se devuelve al libro con Escape, con «atrás», con el botón o tocando fuera.
 *
 * Las palabras son las que haya en `contenido/ontologia`: se eligen por lo que sostienen, no por su nombre.
 * También se mira la página de los mitos, que se construye con ella.
 */
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('glosario', { 'v2/procesos.mdx': 'Un programa en marcha.' });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(
    fileURLToPath(new URL('../../.cache/construccion/glosario/dist/', import.meta.url)),
  );
});
test.afterAll(() => servidor.cerrar());

const abrir = async (pagina: Page, ancho = 1024, almohadilla = '') => {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: 800 });
  // Con otra almohadilla el navegador no carga la página de nuevo.
  await pagina.goto('about:blank');
  await pagina.goto(`${servidor.origen}/glosario/${almohadilla}`);
  await pagina.evaluate(() => document.fonts.ready);
};
const enPagina = (pagina: Page, id: string): Locator => pagina.locator(`#palabra-${id}`);
const lamina = (pagina: Page): Locator => pagina.locator('[data-lamina]');
const enLamina = (pagina: Page, id: string): Locator => lamina(pagina).locator(`[data-palabra="${id}"]`);
const lasDeLaLamina = (pagina: Page): Promise<readonly string[]> =>
  lamina(pagina)
    .locator('[data-palabra]')
    .evaluateAll((todas) => todas.map((una) => una.getAttribute('data-palabra') ?? ''));
const lugar = (pagina: Page) => pagina.locator('[data-aviso]').textContent();
const almohadilla = (pagina: Page): string => new URL(pagina.url()).hash;

/** La que más palabras sostiene, y la que más palabras pide de las que sostienen a alguna. */
const elegidas = (pagina: Page) =>
  pagina.evaluate(() => {
    const todas = [...document.querySelectorAll<HTMLElement>('.paginas [data-palabra]')].map((una) => ({
      id: una.dataset['palabra'] ?? '',
      necesita: (una.dataset['necesita'] ?? '').split(' ').filter((otra) => otra !== ''),
    }));
    const pedida = (id: string) => todas.filter(({ necesita }) => necesita.includes(id)).length;
    const [base] = todas.toSorted((a, b) => pedida(b.id) - pedida(a.id));
    const [media] = todas
      .filter(({ id }) => pedida(id) > 0)
      .toSorted((a, b) => b.necesita.length - a.necesita.length);
    if (base === undefined || media === undefined) throw new Error('El glosario no tiene palabras');
    return { base: base.id, media: media.id, pide: media.necesita };
  });

/** Las que se pisan o se salen, los hilos que no llegan a su palabra y los rótulos que un hilo taparía. */
const defectos = (pagina: Page) =>
  lamina(pagina).evaluate((hoja) => {
    const corte = hoja.querySelector('[data-corte]')?.getBoundingClientRect();
    if (corte === undefined) throw new Error('La lámina no tiene corte');
    const cajas = [...hoja.querySelectorAll<HTMLElement>('[data-palabra]')].map((una) => ({
      id: una.dataset['palabra'] ?? '',
      caja: una.getBoundingClientRect(),
    }));
    const pisan = cajas.flatMap(({ id, caja: a }, i) =>
      cajas
        .slice(i + 1)
        .filter(
          ({ caja: b }) =>
            a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1,
        )
        .map((otra) => `${id} pisa a ${otra.id}`),
    );
    const fuera = cajas
      .filter(
        ({ caja }) =>
          caja.left < corte.left ||
          caja.right > corte.right ||
          caja.top < corte.top ||
          caja.bottom > corte.bottom,
      )
      .map(({ id }) => id);
    const sueltos = [...hoja.querySelectorAll<SVGPathElement>('[data-hilos] path')].flatMap((hilo) => {
      const matriz = hilo.getScreenCTM();
      if (matriz === null) return ['sin matriz'];
      const puntas = [
        [0, hilo.dataset['desde']],
        [hilo.getTotalLength(), hilo.dataset['hasta']],
      ] as const;
      return puntas.flatMap(([donde, id]) => {
        const punta = hilo.getPointAtLength(donde).matrixTransform(matriz);
        const caja = cajas.find((una) => una.id === id)?.caja;
        const toca =
          caja !== undefined &&
          Math.abs(punta.x - (caja.left + caja.right) / 2) < 2 &&
          Math.min(Math.abs(punta.y - caja.top), Math.abs(punta.y - caja.bottom)) < 2;
        return toca ? [] : [`el hilo de ${id ?? '?'} acaba en el aire`];
      });
    });
    const tapados = [...hoja.querySelectorAll('h2')].flatMap((uno) => {
      const { zIndex, backgroundColor } = getComputedStyle(uno);
      return Number(zIndex) > 1 && backgroundColor !== 'rgba(0, 0, 0, 0)' ? [] : [uno.textContent];
    });
    return { sobra: document.documentElement.scrollWidth - innerWidth, pisan, fuera, sueltos, tapados };
  });
const NINGUNO = { sobra: 0, pisan: [], fuera: [], sueltos: [], tapados: [] };

test('en las páginas, cada palabra se lee entera y sin que ninguna se parta entre dos hojas', async ({
  page,
}) => {
  for (const ancho of [320, 390, 768, 1024, 1440]) {
    await abrir(page, ancho);
    const partidas = await page.locator('.paginas [data-palabra]').evaluateAll((todas) =>
      todas.flatMap((una) => {
        const trozos = [...(una.closest('li')?.getClientRects() ?? [])];
        return trozos.length === 1 ? [] : [una.textContent.trim()];
      }),
    );
    expect(partidas, `a ${String(ancho)} px`).toEqual([]);
  }
});

/** Los colores distintos de una tira de un píxel de ancho, de arriba abajo, y dónde empieza cada uno. */
async function coloresDe(pagina: Page, tira: { x: number; y: number; alto: number }) {
  const foto = await pagina.screenshot({ clip: { x: tira.x, y: tira.y, width: 1, height: tira.alto } });
  return pagina.evaluate(async (base64) => {
    const imagen = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const lienzo = new OffscreenCanvas(imagen.width, imagen.height).getContext('2d');
    if (lienzo === null) throw new Error('Sin lienzo');
    lienzo.drawImage(imagen, 0, 0);
    const { data } = lienzo.getImageData(0, 0, 1, imagen.height);
    const puntos = Array.from({ length: imagen.height }, (_, y) => [...data.slice(4 * y, 4 * y + 3)]);
    const colores: string[] = [];
    let anterior: readonly number[] = [];
    for (const punto of puntos) {
      // La sombra del lomo cambia el tono de uno en uno: eso no es otro color.
      if (punto.some((canal, i) => Math.abs(canal - (anterior[i] ?? -9)) > 2)) {
        colores.push(punto.join(' '));
        anterior = punto;
      }
    }
    return colores;
  }, foto.toString('base64'));
}

test('un estrato que sigue en la página siguiente llega hasta el borde de abajo, y el último acaba en una línea', async ({
  page,
}) => {
  test.setTimeout(300_000);
  for (const ancho of [390, 1366]) {
    await abrir(page, ancho);
    let miradas = 0;
    let suelos = 0;
    for (let hoja = 0; hoja < 200 && suelos === 0; hoja += 1) {
      await page.keyboard.press('ArrowRight');
      // Lo último de cada página abierta, si es un trozo de estrato, y si el estrato se acaba en él.
      const trozos = await page.evaluate(() => {
        const hojas = document.querySelector('.hojas')?.getBoundingClientRect();
        if (hojas === undefined) throw new Error('No hay libro');
        const estratos = [...document.querySelectorAll('.glo-estrato')];
        const todos = estratos.flatMap((estrato, i) => {
          const suyos = [...estrato.getClientRects()];
          return suyos.map((caja, j) => ({
            x: Math.round(caja.left + 12),
            abajo: caja.bottom,
            ultimo: i === estratos.length - 1 && j === suyos.length - 1,
          }));
        });
        const abiertos = todos.filter(({ x }) => x > hojas.left && x < hojas.right);
        return Map.groupBy(abiertos, ({ x }) => x)
          .values()
          .map((columna) => columna.toSorted((a, b) => b.abajo - a.abajo)[0])
          .filter((trozo) => trozo !== undefined)
          .map((trozo) => ({ ...trozo, hasta: hojas.bottom }))
          .toArray();
      });
      for (const { x, abajo, hasta, ultimo } of trozos) {
        const y = Math.floor(abajo) - 6;
        // La esquina de la hoja está levantada: se mira hasta un poco antes.
        const colores = await coloresDe(page, { x, y, alto: Math.floor(hasta) - 42 - y });
        miradas += 1;
        if (ultimo) suelos += 1;
        // Tierra, línea y papel; o solo tierra.
        const distintos = new Set(colores).size;
        if (ultimo) expect(distintos, `el suelo, a ${String(ancho)} px`).toBeGreaterThan(1);
        else expect(colores, `hoja ${String(hoja)}, a ${String(ancho)} px`).toHaveLength(1);
      }
    }
    expect(suelos, `a ${String(ancho)} px`).toBe(1);
    expect(miradas).toBeGreaterThan(3);
  }
});

test('al tocar una sale su lámina, con las que hay que saber antes, y el libro no se mueve', async ({
  page,
}) => {
  await abrir(page);
  const { media, pide } = await elegidas(page);
  await abrir(page, 1024, `#palabra-${media}`);
  await page.keyboard.press('Escape');
  await expect(lamina(page)).toBeHidden();
  const [antes, donde] = [await lugar(page), almohadilla(page)];

  await enPagina(page, media).click();
  await expect(lamina(page)).toBeVisible();
  expect(await lasDeLaLamina(page)).toEqual(expect.arrayContaining([media, ...pide]));
  await expect(lamina(page).getByRole('status')).toContainText('descansa sobre');
  await expect(enLamina(page, media)).toHaveAttribute('aria-current', 'true');
  await expect(enLamina(page, media)).toBeFocused();
  expect(almohadilla(page)).toBe(`#palabra-${media}`);

  // Ni las flechas ni la rueda pasan las hojas de debajo.
  await page.keyboard.press('ArrowRight');
  await page.mouse.move(512, 400);
  await page.mouse.wheel(0, 600);
  expect(await lugar(page)).toBe(antes);

  await page.keyboard.press('Escape');
  await expect(lamina(page)).toBeHidden();
  await expect(enPagina(page, media)).toBeFocused();
  expect([await lugar(page), almohadilla(page)]).toEqual([antes, donde]);
});

test('con «atrás» se vuelve a la palabra de antes; con el botón o tocando fuera, al libro', async ({
  page,
}) => {
  await abrir(page);
  const { media, pide } = await elegidas(page);
  const [debajo = ''] = pide;
  await abrir(page, 1024, `#palabra-${media}`);
  // Al recargar o al compartir la dirección se llega a la misma lámina, y debajo está la página de su palabra.
  await expect(enLamina(page, media)).toHaveAttribute('aria-current', 'true');
  expect(almohadilla(page)).toBe(`#palabra-${media}`);
  await page.getByRole('button', { name: 'Devolver la lámina al libro' }).click();
  await expect(lamina(page)).toBeHidden();
  await expect(enPagina(page, media)).toBeInViewport();
  const donde = almohadilla(page);

  await enPagina(page, media).click();
  await enLamina(page, debajo).click();
  await expect(enLamina(page, debajo)).toHaveAttribute('aria-current', 'true');
  await page.goBack();
  await expect(enLamina(page, media)).toHaveAttribute('aria-current', 'true');
  await enLamina(page, debajo).click();
  await page.mouse.click(4, 4);
  await expect(lamina(page)).toBeHidden();
  // Por muchas palabras que se hayan mirado, no queda ninguna detrás.
  await expect.poll(() => almohadilla(page)).toBe(donde);
  await expect(enPagina(page, media)).toBeFocused();
});

test('ni se pisan, ni se salen, ni queda un hilo suelto, en ningún ancho', async ({ page }) => {
  await abrir(page);
  const { base, media } = await elegidas(page);
  for (const [ancho, letra] of [
    [320, 100],
    [390, 100],
    [390, 200],
    [768, 100],
    [1024, 100],
    [1440, 100],
  ] as const) {
    for (const id of [base, media]) {
      await abrir(page, ancho, `#palabra-${id}`);
      await page.addStyleTag({ content: `html { font-size: ${letra}% !important }` });
      await expect(lamina(page).locator('[data-hilos] path').first()).toBeAttached();
      await expect
        .poll(() => defectos(page), { message: `${id}, a ${String(ancho)} px y ${String(letra)} %` })
        .toEqual(NINGUNO);
      // Las palabras se eligen para que quepan. Solo con la letra muy grande hay que desplazar la lámina.
      const sobra = await lamina(page).evaluate(
        ({ scrollHeight, clientHeight }) => scrollHeight / clientHeight,
      );
      expect(sobra, `${id}, a ${String(ancho)} px`).toBeLessThanOrEqual(letra === 100 ? 1 : 2);
      await expect(enLamina(page, id)).toBeInViewport();
    }
  }
  // Al girar el teléfono con la lámina fuera se vuelven a elegir las que caben.
  await page.setViewportSize({ width: 390, height: 800 });
  await page.setViewportSize({ width: 800, height: 390 });
  await expect.poll(() => defectos(page)).toEqual(NINGUNO);
});

test('con movimiento, cada una llega a su sitio y los hilos se tienden después', async ({ page }) => {
  await abrir(page);
  const { media } = await elegidas(page);
  await abrir(page, 1024, `#palabra-${media}`);
  await page.keyboard.press('Escape');
  await expect(lamina(page)).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const alturas = await enPagina(page, media).evaluate(async (una: HTMLElement) => {
    una.click();
    const viajando = () =>
      document
        .getAnimations()
        .some(
          ({ effect }) =>
            effect instanceof KeyframeEffect &&
            effect.pseudoElement?.startsWith('::view-transition') === true,
        );
    while (!viajando()) await new Promise(requestAnimationFrame);
    const altura = (nombre: string) =>
      Number(getComputedStyle(document.documentElement, `::view-transition-group(${nombre})`).zIndex);
    const suya = document.querySelector<HTMLElement>('[data-lamina] [data-centro]');
    return {
      palabra: altura(suya?.style.getPropertyValue('view-transition-name') ?? ''),
      lamina: altura('glo-lamina'),
    };
  });
  expect(alturas.palabra, 'la palabra viaja por encima de la lámina').toBeGreaterThan(alturas.lamina);
  await expect(lamina(page).locator('[data-hilos] path').first()).toBeAttached();
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await defectos(page)).toEqual(NINGUNO);
  // No queda nada del viaje: otro toque empieza de cero.
  expect(await page.locator('[style*="view-transition-name"]').count()).toBe(0);
});

// Una prueba por tema: el glosario entero son cientos de palabras, y las cuatro miradas seguidas no caben en el plazo.
for (const colorScheme of ['light', 'dark'] as const) {
  test(`sin fallos de accesibilidad, en la página y con la lámina, con el tema «${colorScheme}»`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await abrir(page);
    const { media } = await elegidas(page);
    for (const donde of ['#palabra-nada', `#palabra-${media}`]) {
      await abrir(page, 768, donde);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const { violations } = await new AxeBuilder({ page }).include('[data-libro]').analyze();
      expect(
        violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ''}`),
        donde,
      ).toEqual([]);
    }
  });
}

test('sin JavaScript, cada palabra lleva a su página', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.goto(`${servidor.origen}/glosario/`);
  const primera = pagina.locator('[data-palabra]').first();
  await expect(primera).toHaveAttribute(
    'href',
    `/glosario/${(await primera.getAttribute('data-palabra')) ?? ''}/`,
  );
  await expect(lamina(pagina)).toBeHidden();
  await expect(pagina.getByText('Toca cualquiera')).toBeHidden();
  await contexto.close();
});

test('en la página de los mitos está rasgado el que ya se ha puesto a prueba, y cada tira cabe en su hoja', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${servidor.origen}/mitos/`);
  const [probado = '', ...otros] = await page
    .locator('[data-mito]')
    .evaluateAll((todos) => todos.map((uno) => uno.getAttribute('data-mito') ?? ''));
  await expect(page.locator('[data-rota]')).toHaveCount(0);

  await page.goto(`${servidor.origen}/mitos/${probado}/`);
  const opcion = page.locator('.ed-apuesta-opcion').first();
  // Está unas hojas más allá: aquí se prueba la apuesta y no el camino hasta ella.
  await opcion.evaluate((boton: HTMLButtonElement) => {
    boton.click();
  });
  await expect(opcion).toHaveAttribute('aria-pressed', 'true');

  for (const ancho of [320, 1440]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    await page.goto(`${servidor.origen}/mitos/`);
    await expect(page.locator(`[data-mito="${probado}"] [data-rota]`)).toBeAttached();
    await expect(page.locator('[data-rota]')).toHaveCount(1);
    const partidas = await page
      .locator('[data-mito] .ed-tira')
      .evaluateAll((tiras) => tiras.filter((tira) => tira.getClientRects().length !== 1).length);
    expect(partidas, `a ${String(ancho)} px`).toBe(0);
  }
  expect(otros.length).toBeGreaterThan(0);
});
