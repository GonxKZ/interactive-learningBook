/**
 * Una simulación en un capítulo construido, que es un libro con páginas. En un teléfono la cabeza, el dibujo y el pie
 * de la lámina caen en tres páginas, y en la muestra, que no tiene páginas, eso no se ve. La nota de una pieza se abre
 * siempre en la página de su pieza y se ve entera.
 */
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';
import { laminasQueNoCaben } from '../laboratorio/en-el-libro.ts';

const PARRAFO =
  'Dos hilos del mismo proceso comparten la memoria. Si los dos suman uno a la misma cuenta sin ponerse de acuerdo, a veces una de las dos sumas se pierde.';
const CAPITULO = `import Mesa from '#ui/laboratorio/Mesa.astro';

${PARRAFO}

<Mesa mesa="ins-muestra" escena="libre" />

${PARRAFO}

${PARRAFO}

<Mesa mesa="ins-muestra" escena="con-y-sin" />

${PARRAFO}

${PARRAFO}

<Mesa mesa="ins-muestra" escena="elige-el-orden" />

${PARRAFO}
`;
/** Una escena sin pregunta ni ajustes, en un ejercicio con un enunciado de un renglón. */
const EJERCICIO = `import Mesa from '#ui/laboratorio/Mesa.astro';

<Ejercicio id="a-la-vez" titulo="Los dos a la vez" tipo="instrumento">

Consigue que no se pierda ninguna suma.

<Mesa mesa="ins-muestra" escena="con-y-sin" />

<Solucion>

Con el cerrojo.

</Solucion>

</Ejercicio>
`;
const ESCENAS = ['libre', 'con-y-sin'] as const;
const CON_SOLAPA = 'elige-el-orden';

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('laboratorio-en-el-libro', {
    'v2/procesos.mdx': CAPITULO,
    'v2/hilos.mdx': EJERCICIO,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(
    fileURLToPath(new URL('../../.cache/construccion/laboratorio-en-el-libro/dist/', import.meta.url)),
  );
});
test.afterAll(() => servidor.cerrar());

async function abrir(pagina: Page, ancho: number, alto: number, letra = 100): Promise<void> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(`${servidor.origen}/libro/procesos/`);
  await pagina.evaluate(() => document.fonts.ready);
  if (letra !== 100) await pagina.addStyleTag({ content: `html { font-size: ${letra}% }` });
  // Al acercarse a una lámina se pone en marcha, y para acercarse hay que ir a su página.
  for (const escena of ESCENAS) {
    await dibujo(pagina, escena).first().focus();
    await expect(pagina.locator(`estratos-banco[data-escena="${escena}"]`)).toHaveAttribute('data-viva', '');
  }
}
const lamina = (pagina: Page, escena: string): Locator =>
  pagina.locator(`estratos-banco[data-escena="${escena}"]`);
const dibujo = (pagina: Page, escena: string): Locator => lamina(pagina, escena).locator('.banco__dibujo');
const piezas = (pagina: Page, escena: string): Locator =>
  lamina(pagina, escena).locator('.banco__dibujo [data-pieza]');
const nota = (pagina: Page): Locator => pagina.locator('.banco > .nota');

interface Vista {
  /** La página del libro en la que cae, contando desde la izquierda de lo que se ve. Fuera, `null`. */
  readonly pagina: number | null;
  readonly entera: boolean;
}

/** En qué página de las que se ven está algo, y si se ve entero en ella. Con su cinta, si es una nota. */
const seVe = (cosa: Locator): Promise<Vista> =>
  cosa.evaluate(async (elemento) => {
    await Promise.all(elemento.getAnimations().map(({ finished }) => finished));
    const libro = document.querySelector('.hojas')?.getBoundingClientRect();
    const paginas = document.querySelector('.paginas');
    if (libro === undefined || paginas === null) throw new Error('No hay libro');
    const cuantas = Number(getComputedStyle(paginas).getPropertyValue('--hojas'));
    const ancho = libro.width / cuantas;
    const cajas = [elemento, ...elemento.querySelectorAll('.nota__cinta')].flatMap((parte) => [
      ...parte.getClientRects(),
    ]);
    const [primera] = cajas;
    if (primera === undefined) return { pagina: null, entera: false };
    const pagina = Math.floor((primera.x + primera.width / 2 - libro.x) / ancho);
    const izquierda = libro.x + pagina * ancho;
    return {
      pagina: pagina < 0 || pagina >= cuantas ? null : pagina,
      entera: cajas.every(
        ({ left, right, top, bottom }) =>
          left >= izquierda - 0.5 &&
          right <= izquierda + ancho + 0.5 &&
          top >= libro.top - 0.5 &&
          bottom <= libro.bottom + 0.5,
      ),
    };
  });

/** La nota de esta pieza está abierta en su misma página, y se ve entera. */
async function salioEnSuSitio(pagina: Page, pieza: Locator, cual: string): Promise<void> {
  await expect(nota(pagina), cual).toHaveCount(1);
  await expect
    .poll(
      async () => {
        const [suya, papel] = await Promise.all([seVe(pieza), seVe(nota(pagina))]);
        if (papel.pagina === null) return 'la nota está en una página que no se ve';
        if (papel.pagina !== suya.pagina) return 'la nota y su pieza están en páginas distintas';
        return papel.entera ? 'bien' : 'a la nota le falta un trozo';
      },
      { message: cual },
    )
    .toBe('bien');
}

for (const letra of [100, 150]) {
  for (const [ancho, alto] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1920, 1080],
  ] as const) {
    test(`a ${ancho} × ${alto} con la letra al ${letra} %, la nota sale entera en la página de su pieza`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await abrir(page, ancho, alto, letra);
      for (const escena of ESCENAS) {
        const suyas = piezas(page, escena);
        for (let lugar = 0; lugar < (await suyas.count()); lugar += 1) {
          const pieza = suyas.nth(lugar);
          // El foco lleva a su página, como el tabulador.
          await pieza.focus();
          await pieza.click({ position: { x: 4, y: 4 } });
          await salioEnSuSitio(page, pieza, `${escena}, ${(await pieza.getAttribute('data-pieza')) ?? ''}`);
          await page.keyboard.press('Escape');
          await expect(nota(page)).toHaveCount(0);
        }
      }
    });
  }
}

test('al pasar la hoja la nota se quita: ni flota en la siguiente ni espera en la de antes', async ({
  page,
}) => {
  await abrir(page, 390, 844);
  const pieza = piezas(page, 'libre').first();
  await pieza.focus();
  await pieza.click({ position: { x: 4, y: 4 } });
  await salioEnSuSitio(page, pieza, 'libre');
  await page.locator('.agarre[data-paso="siguiente"]').click();
  await expect.poll(async () => (await seVe(pieza)).pagina).toBeNull();
  await expect(nota(page)).toHaveCount(0);
  await page.locator('.agarre[data-paso="anterior"]').click();
  await expect.poll(async () => (await seVe(pieza)).pagina).toBe(0);
  await expect(nota(page)).toHaveCount(0);
});

test('al girar el teléfono y al agrandar la letra, la nota sigue en la página de su pieza', async ({
  page,
}) => {
  await abrir(page, 390, 844);
  const pieza = piezas(page, 'libre').first();
  await pieza.focus();
  await pieza.click({ position: { x: 4, y: 4 } });
  await salioEnSuSitio(page, pieza, 'de pie');
  await page.setViewportSize({ width: 844, height: 390 });
  await salioEnSuSitio(page, pieza, 'tumbado');
  await page.setViewportSize({ width: 390, height: 844 });
  await salioEnSuSitio(page, pieza, 'de pie otra vez');
  await page.addStyleTag({ content: 'html { font-size: 150% }' });
  await salioEnSuSitio(page, pieza, 'con la letra más grande');
});

test('con el teclado se llega a una pieza de la otra página y su nota se abre allí, con el foco dentro', async ({
  page,
}) => {
  // En un teléfono, cada historia de una comparación está en su página.
  await abrir(page, 390, 844);
  const [aqui, enLaOtra] = [0, 1].map((cual) => dibujo(page, 'con-y-sin').nth(cual));
  if (aqui === undefined || enLaOtra === undefined) throw new Error('Faltan las dos historias');
  await aqui.focus();
  const pieza = enLaOtra.locator('[data-pieza]').first();
  expect((await seVe(pieza)).pagina).toBeNull();
  await page.keyboard.press('Tab');
  await expect(enLaOtra).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(pieza).toBeFocused();
  await page.keyboard.press('Enter');
  await salioEnSuSitio(page, pieza, 'con el teclado');
  await expect(nota(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pieza).toBeFocused();
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('la nota se abre donde se ha tocado', async ({ page }) => {
    await abrir(page, 390, 844);
    for (const escena of ESCENAS) {
      const pieza = piezas(page, escena).last();
      await pieza.focus();
      const caja = await pieza.boundingBox();
      if (caja === null) throw new Error('La pieza no se ve');
      await page.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
      await salioEnSuSitio(page, pieza, escena);
      await lamina(page, escena).getByRole('button', { name: 'Quitar la nota' }).tap();
    }
  });
});

test('la marca de la rueda no asoma en la página de antes', async ({ page }) => {
  await abrir(page, 390, 844);
  const rueda = lamina(page, 'libre').locator('.rueda');
  const asoma = await rueda.evaluate((suya) => {
    const marca = Number.parseFloat(getComputedStyle(suya, '::before').top);
    const pie = suya.closest('.banco__pie');
    if (pie === null) throw new Error('La rueda no está en el pie');
    return suya.getBoundingClientRect().top + marca - pie.getBoundingClientRect().top;
  });
  expect(asoma).toBeGreaterThanOrEqual(0);
});

/**
 * Pone delante del simulador un hueco cada vez más alto, y dice a qué alturas se va entero a la página siguiente aunque en
 * esta quepan su título y lo primero que lleva. `primero` es lo que tiene que caber.
 */
const seVaEntero = (marco: Locator, primero: string) =>
  marco.evaluate((suyo, cual) => {
    const paginas = suyo.closest('.paginas');
    const titulo = suyo.querySelector('.banco__titulo');
    const cosa = suyo.querySelector(cual);
    if (paginas === null || titulo === null || cosa === null) throw new Error('Le falta algo a la lámina');
    const { columnWidth, columnGap, paddingTop, paddingBottom } = getComputedStyle(paginas);
    const caja = paginas.getBoundingClientRect();
    const [cima, pie] = [caja.top + parseFloat(paddingTop), caja.bottom - parseFloat(paddingBottom)];
    const paso = parseFloat(columnWidth) + parseFloat(columnGap);
    const trozos = (una: Element): readonly DOMRect[] =>
      [...una.getClientRects()].filter(({ width }) => width > 0);
    const hueco = document.createElement('div');
    suyo.before(hueco);
    const pasos = Array.from({ length: 16 }, (_, i) => {
      hueco.style.blockSize = `${((i + 1) * (pie - cima)) / 17}px`;
      const [acaba, empieza, suya] = [trozos(hueco).at(-1), trozos(titulo)[0], trozos(cosa)[0]];
      if (acaba === undefined || empieza === undefined || suya === undefined) throw new Error('No se ve');
      const juntos = Math.abs(suya.left - empieza.left) < paso / 2 && suya.bottom > empieza.top;
      return {
        sobra: Math.round(pie - acaba.bottom),
        pide: juntos ? suya.bottom - empieza.top : 0,
        saltan: empieza.left - acaba.left > paso / 2,
      };
    });
    hueco.remove();
    // Lo que separa al simulador del texto de antes, con algo de más.
    const aire = 40;
    const pide = Math.max(...pasos.map((uno) => uno.pide));
    if (pide === 0) throw new Error('Su título y lo primero que lleva no van nunca juntos');
    return pasos.flatMap(({ sobra, saltan }) =>
      saltan && sobra > pide + aire ? [`sobran ${sobra} px y pide ${Math.round(pide)}`] : [],
    );
  }, primero);

for (const [ancho, alto] of [
  [1366, 768],
  [390, 844],
] as const) {
  test(`a ${ancho} × ${alto}, un simulador con pregunta o con ajustes empieza en la página del texto que lo presenta`, async ({
    page,
  }) => {
    await abrir(page, ancho, alto);
    const marco = (escena: string): Locator => page.locator(`.banco-marco[data-escena="${escena}"]`);
    expect(await seVaEntero(marco('libre'), '.banco-ajuste')).toEqual([]);
    expect(await seVaEntero(marco(CON_SOLAPA), '.banco-apuesta__opciones > li')).toEqual([]);
  });
}

test('en un ejercicio, el título del simulador se queda con el enunciado, y el dibujo puede ir enfrente', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/hilos/`);
  await page.evaluate(() => document.fonts.ready);
  expect(await seVaEntero(page.locator('.ed-ejercicio .banco-marco'), '.banco__invitacion')).toEqual([]);
});

/** Qué renglones de la respuesta se ven ahora, y en cuántas páginas cae la solapa. */
const renglonesDe = (solapa: Locator) =>
  solapa.evaluate((suya) => {
    const caras = suya.querySelector('.hueco__caras');
    const hoja = suya.querySelector('.solapa__hoja');
    const paginas = document.querySelector('.paginas');
    if (!caras || !hoja || !paginas) throw new Error('No es una solapa del libro');
    const dentro = (renglon: DOMRect, caja: DOMRect | undefined): boolean =>
      caja !== undefined &&
      renglon.left >= caja.left - 1 &&
      renglon.right <= caja.right + 1 &&
      renglon.top >= caja.top - 1 &&
      renglon.bottom <= caja.bottom + 1;
    const todo = document.createRange();
    todo.selectNodeContents(caras);
    const renglones = [...todo.getClientRects()].filter(({ width, height }) => width * height > 0);
    const pie = paginas.getBoundingClientRect().bottom - parseFloat(getComputedStyle(paginas).paddingBottom);
    const cara = caras.getBoundingClientRect();
    const [tapa] = hoja.getClientRects();
    return {
      todos: renglones.map((_, lugar) => lugar),
      aLaVista: renglones.flatMap((renglon, lugar) =>
        dentro(renglon, cara) && !dentro(renglon, tapa) && renglon.bottom <= pie + 1 ? [lugar] : [],
      ),
      paginas: suya.getClientRects().length,
    };
  });

/** Con la máquina ocupada, el aviso de que algo se ha deslizado llega más tarde que la pulsación siguiente. */
function avisarTarde(tarda: number): void {
  addEventListener(
    'scroll',
    (suceso) => {
      if (!suceso.isTrusted) return;
      suceso.stopImmediatePropagation();
      setTimeout(() => suceso.target?.dispatchEvent(new Event('scroll')), tarda);
    },
    { capture: true },
  );
}

for (const tarda of [0, 300])
  test(`una respuesta de más de una página sigue a la vuelta, y al levantar la solapa no se mueve la página (el aviso de que algo se ha deslizado tarda ${tarda} ms)`, async ({
    page,
  }) => {
    if (tarda > 0) await page.addInitScript(avisarTarde, tarda);
    // Una ventana baja y la letra al doble: la explicación de la muestra no cabe así en una página.
    await abrir(page, 390, 600, 200);
    const suya = lamina(page, CON_SOLAPA);
    await dibujo(page, CON_SOLAPA).first().focus();
    await expect(suya).toHaveAttribute('data-viva', '');
    const solapa = suya.locator('.solapa');
    const cuantasPaginas = () =>
      page.locator('.paginas').evaluate((libro) => Math.round(libro.scrollWidth / libro.clientWidth));

    expect(await renglonesDe(solapa)).toMatchObject({ aLaVista: [], paginas: 1 });
    expect(await page.evaluate(laminasQueNoCaben)).not.toContainEqual(expect.stringContaining('en blanco'));
    const antes = await cuantasPaginas();

    await suya.getByRole('button', { name: 'Prefiero mirar sin apostar' }).click();
    await suya.getByRole('button', { name: /levanta la solapa/u }).click();
    await expect(solapa).toHaveAttribute('data-levantada', '');
    const { todos } = await renglonesDe(solapa);
    await expect.poll(async () => (await renglonesDe(solapa)).aLaVista.length).toBeGreaterThan(0);
    // Se le da la vuelta hasta la última cara. Entre todas se lee entera.
    const leidos = new Set((await renglonesDe(solapa)).aLaVista);
    const sigue = solapa.getByRole('button', { name: 'Sigue a la vuelta' });
    await expect(sigue).toBeVisible();
    while ((await sigue.count()) > 0) {
      const vistos = leidos.size;
      await sigue.click();
      for (const lugar of (await renglonesDe(solapa)).aLaVista) leidos.add(lugar);
      expect(leidos.size).toBeGreaterThan(vistos);
    }
    expect([...leidos].toSorted((uno, otro) => uno - otro)).toEqual(todos);
    expect(await cuantasPaginas()).toBe(antes);
    expect(await page.evaluate(laminasQueNoCaben)).not.toContainEqual(expect.stringContaining('en blanco'));
  });

test('los fotogramas del papel no pesan en la pantalla, y al imprimir están los de todas las láminas', async ({
  page,
  browser,
}) => {
  const fotogramas = page.locator('.banco-marco .banco-fotograma');
  await page.goto(`${servidor.origen}/libro/procesos/`);
  await expect(page.locator('[data-libro][data-abierto]')).toBeAttached();
  await expect(fotogramas).toHaveCount(0);

  const sinGuiones = await browser.newContext({ javaScriptEnabled: false });
  const quieta = await sinGuiones.newPage();
  await quieta.goto(`${servidor.origen}/libro/procesos/`);
  const cuantos = await quieta.locator('.banco-marco .banco-fotograma').count();
  await sinGuiones.close();
  expect(cuantos).toBeGreaterThan(2);

  await page.emulateMedia({ media: 'print' });
  await expect(fotogramas).toHaveCount(cuantos);
  await expect(fotogramas.first()).toBeVisible();
  // Si se imprime dos veces, no salen dos veces.
  await page.emulateMedia({ media: 'screen' });
  await page.emulateMedia({ media: 'print' });
  await expect(fotogramas).toHaveCount(cuantos);
});
