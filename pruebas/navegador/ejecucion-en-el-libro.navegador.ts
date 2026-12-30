/**
 * `<Ejecucion>` en las páginas del libro: el código en curso, el dibujo, la frase y el hilo se ven a la vez, y tocar
 * una línea del listado lleva a donde se ve lo que hace.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
/** Los que más memoria mueven, el de los cuatro archivos y el que guarda letras sueltas. */
const CAPITULOS = ['ambito-y-vida', 'datos-y-operaciones', 'errores-de-memoria'] as const;
/** Con cuántos renglones de código se queda la tira, como poco. */
const VENTANAS = [
  { width: 1440, height: 900, renglones: 3 },
  { width: 1366, height: 768, renglones: 3 },
  { width: 768, height: 1024, renglones: 3 },
  { width: 390, height: 844, renglones: 3 },
  // Lo que dejan libre el navegador de un portátil y el de un teléfono.
  { width: 1366, height: 641, renglones: 1 },
  { width: 390, height: 664, renglones: 1 },
  { width: 320, height: 640, renglones: 1 },
  // Un teléfono tumbado y un portátil con barras: la lámina ocupa las dos páginas.
  { width: 844, height: 390, renglones: 3 },
  { width: 740, height: 360, renglones: 3 },
  { width: 1280, height: 593, renglones: 3 },
] as const;
const DE_LADO_A_LADO = VENTANAS.filter(({ width, height }) => width > height && height < 640);

/** Un libro de prueba no trae ejemplos: estos capítulos los piden ellos. */
const CON_EVIDENCIA = [
  "import { evidencia } from '#ui/composicion/libro.ts';",
  "import { entregarEvidencia } from '#ui/evidencia/almacen.ts';",
  '',
  'export const entregada = entregarEvidencia(evidencia);',
].join('\n');

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const textos = await Promise.all(
    CAPITULOS.map(async (cual) => {
      const texto = await readFile(new URL(`contenido/v2/${cual}.mdx`, RAIZ), 'utf8');
      return [`v2/${cual}.mdx`, `${CON_EVIDENCIA}\n\n${texto}`] as const;
    }),
  );
  const { bien, avisos } = await construir('ejecuciones', Object.fromEntries(textos));
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/ejecuciones/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

async function abrir(
  pagina: Page,
  capitulo: string,
  ventana: { width: number; height: number },
): Promise<void> {
  await pagina.setViewportSize({ width: ventana.width, height: ventana.height });
  await pagina.goto(`${servidor.origen}/libro/${capitulo}/`);
  await expect(pagina.locator('[data-libro][data-abierto]')).toBeAttached();
  // Los programas despiertan al acercarse, o con un toque. Aquí se miran todos, estén en la página que estén.
  await pagina.locator('es-ejecucion').first().dispatchEvent('click');
  await expect(pagina.locator('es-ejecucion:not(.con-vida)')).toHaveCount(0);
}

test('el código de los programas llega al acercarse a uno, y un toque adelantado no se pierde', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  const pedidos: string[] = [];
  let soltar = (): void => undefined;
  const espera = new Promise<void>((listo) => {
    soltar = listo;
  });
  // El que define `es-ejecucion`, se llame como se llame al construir. Lo que se pide al abrir no se retiene: así, si está
  // entre eso, la prueba lo dice, y no se queda esperando una página que no acaba de cargar.
  let abierto = false;
  await page.route('**/_astro/*.js', async (ruta) => {
    const respuesta = await ruta.fetch();
    const texto = await respuesta.text();
    if (/define\(\s*["'`]es-ejecucion/u.test(texto)) {
      pedidos.push(ruta.request().url());
      if (abierto) await espera;
    }
    await ruta.fulfill({ response: respuesta, body: texto });
  });
  await page.goto(`${servidor.origen}/libro/errores-de-memoria/`);
  await expect(page.locator('[data-libro][data-abierto]')).toBeAttached();
  await page.waitForLoadState('networkidle');
  expect(pedidos, 'lo que ejecuta los programas se ha pedido al abrir, sin ninguno cerca').toEqual([]);
  abierto = true;

  const camara = page.locator('.hojas > .paginas > es-ejecucion', {
    has: page.locator('[data-elemento="ejemplo:errores-de-memoria/camara"]'),
  });
  await camara.locator('figure').evaluate((figura) => {
    if (figura.id === '') figura.id = 'el-de-la-camara';
    location.hash = figura.id;
  });
  await expect.poll(() => pedidos.length).toBe(1);
  await camara.locator('.ej-listado .ej-linea[data-linea="31"]').dispatchEvent('click');
  await expect(camara).not.toHaveClass(/con-vida/u);
  soltar();
  await expect(camara).toHaveClass(/con-vida/u);
  await expect(camara.locator('[data-frase] .ej-paso-linea')).toHaveText('línea 31', { timeout: 20_000 });
});

test('quien vuelve con la dirección a la página del dibujo lo encuentra en marcha', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // En un teléfono, el listado de este programa ocupa tres páginas y el dibujo va en la cuarta.
  await page.setViewportSize({ width: 390, height: 844 });
  const abierto = page.locator('[data-libro][data-abierto]');
  await page.goto(`${servidor.origen}/libro/errores-de-memoria/`);
  await expect(abierto).toBeAttached();
  const programa = page.locator('.hojas > .paginas > es-ejecucion').first();
  const dibujo = programa.locator('.ej-lamina');
  const letras = () =>
    page.locator('es-ejecucion').evaluateAll((todos) => todos.map((uno) => uno.textContent.length));
  const dormidos = await letras();
  await dibujo.evaluate((lamina) => {
    lamina.id ||= 'el-dibujo';
    location.hash = lamina.id;
  });
  await expect(dibujo).toBeInViewport();
  await expect(programa).toHaveClass(/con-vida/u);
  expect(
    await letras(),
    'la dirección de una página cuenta letras, y al despertar no cambia ninguna',
  ).toEqual(dormidos);
  // Al pasar la hoja y volver, la dirección es la de la página, como cuando se llega leyendo.
  await page.keyboard.press('ArrowRight');
  await expect(dibujo).not.toBeInViewport();
  await page.keyboard.press('ArrowLeft');
  await expect(dibujo).toBeInViewport();
  const direccion = page.url();

  await page.goto('about:blank');
  await page.goto(direccion);
  await expect(abierto).toBeAttached();
  await expect(dibujo).toBeInViewport();
  await expect(programa).toHaveClass(/con-vida/u);
  await expect(programa.locator('[data-tirador]')).toBeEnabled();
});

/** Lo que se sale de su sitio en alguno de los pasos de una ejecución. */
const recorrer = (una: Locator) =>
  una.evaluate(async (raiz) => {
    const [lamina, tira, frase] = ['.ej-lamina', '.ej-tira', '.ej-frase'].map((cual) =>
      raiz.querySelector(cual),
    );
    const tirador = raiz.querySelector('[data-tirador]');
    const mesa = [...raiz.querySelectorAll('.ej-mesa')].find((cual) => cual.getClientRects().length > 0);
    if (!lamina || !tira || !frase || !mesa || !(tirador instanceof HTMLInputElement))
      throw new Error('Falta algo');
    const cuadro = () => new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
    const alto = lamina.getBoundingClientRect().height;
    const renglon = Number.parseFloat(getComputedStyle(tira.querySelector('pre') ?? tira).lineHeight);
    const fuera = new Set<string>();
    for (let paso = 0; paso <= Number(tirador.max); paso++) {
      await cuadro();
      const suelo = mesa.getBoundingClientRect();
      if (lamina.getClientRects().length !== 1) fuera.add(`paso ${paso}: la lámina se parte`);
      if (Math.abs(lamina.getBoundingClientRect().height - alto) > 0.5)
        fuera.add(`paso ${paso}: cambia de alto`);
      if (frase.scrollHeight > frase.clientHeight + 1)
        fuera.add(`paso ${paso}: no cabe «${frase.textContent}»`);
      for (const hoja of mesa.querySelectorAll('.ej-hoja')) {
        const { top, bottom } = hoja.getBoundingClientRect();
        if (top < suelo.top - 1 || bottom > suelo.bottom + 1) fuera.add(`paso ${paso}: se sale una hoja`);
      }
      for (const valor of mesa.querySelectorAll('.es-estrecha .ej-valor')) {
        if (valor.scrollWidth > valor.clientWidth) fuera.add(`paso ${paso}: se corta ${valor.textContent}`);
      }
      const actual = tira.querySelector('.ej-rollo:not([hidden]) [data-actual]')?.getBoundingClientRect();
      const ventana = tira.getBoundingClientRect();
      if (actual === undefined || actual.top < ventana.top - 1 || actual.top + renglon > ventana.bottom + 1)
        fuera.add(`paso ${paso}: la tira no enseña la línea en curso`);
      tirador.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
      );
    }
    return { fuera: [...fuera], renglones: Math.floor((tira.clientHeight + 1) / renglon) };
  });

for (const ventana of VENTANAS) {
  test(`el código en curso, el dibujo y el hilo caben juntos a ${ventana.width} × ${ventana.height}`, async ({
    page,
  }) => {
    test.setTimeout(600_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const capitulo of CAPITULOS) {
      await abrir(page, capitulo, ventana);
      const todas = await page.locator('es-ejecucion').all();
      expect(todas.length, capitulo).toBeGreaterThan(1);
      for (const una of todas) {
        const nombre = await una.locator('figure').getAttribute('data-elemento');
        const { fuera, renglones } = await recorrer(una);
        expect(fuera, nombre ?? '').toEqual([]);
        expect(renglones, nombre ?? '').toBeGreaterThanOrEqual(ventana.renglones);
      }
    }
  });
}

/** Si algo está en la página abierta, y no en otra del libro. */
const aLaVista = (cosa: Locator): Promise<boolean> =>
  cosa.evaluate((nodo) => {
    const { left, right } = nodo.getBoundingClientRect();
    const hoja = nodo.closest('.paginas')?.getBoundingClientRect();
    return hoja !== undefined && left >= hoja.left - 1 && right <= hoja.right + 1;
  });

/** De cada ejecución, en qué página del libro cae cada parte, contando desde 1. */
const dondeCaen = (pagina: Page) =>
  pagina.locator('.hojas > .paginas').evaluate((hoja) => {
    const ancho = hoja.clientWidth / 2;
    const principio = hoja.getBoundingClientRect().left - hoja.scrollLeft;
    const paginaDe = (nodo: Element | null | undefined): number =>
      Math.floor(((nodo?.getClientRects()[0]?.left ?? NaN) - principio) / ancho) + 1;
    const alto = hoja.clientHeight;
    return [...hoja.querySelectorAll(':scope > es-ejecucion')].map((una) => ({
      dibujo: paginaDe(
        [...una.querySelectorAll('.ej-mesa')].find((mesa) => mesa.getClientRects().length > 0),
      ),
      codigo: paginaDe(una.querySelector('.ej-tira')),
      mandos: paginaDe(una.querySelector('.ej-mandos')),
      listado: paginaDe(una.querySelector('.ej-listado')),
      cabe: (una.querySelector('.ej-mandos')?.getBoundingClientRect().bottom ?? Infinity) < alto,
    }));
  });

for (const ventana of DE_LADO_A_LADO) {
  test(`en una ventana baja, el dibujo queda a la izquierda y el código, enfrente (${ventana.width} × ${ventana.height})`, async ({
    page,
  }) => {
    test.setTimeout(300_000);
    for (const capitulo of CAPITULOS) {
      await abrir(page, capitulo, ventana);
      const todas = await dondeCaen(page);
      expect(todas.length, capitulo).toBeGreaterThan(1);
      for (const { dibujo, codigo, mandos, listado, cabe } of todas) {
        expect(dibujo % 2, `${capitulo}, página ${dibujo}`).toBe(1);
        expect({ codigo, mandos, listado, cabe }).toEqual({
          codigo: dibujo + 1,
          mandos: dibujo + 1,
          listado: dibujo + 2,
          cabe: true,
        });
      }
    }
  });
}

test('al tumbar el teléfono se sigue en el mismo paso, y al ponerlo de pie todo vuelve a su sitio', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, 'ambito-y-vida', { width: 390, height: 844 });
  const orden = (): Promise<string[]> =>
    page.locator('.hojas > .paginas').evaluate((hoja) => {
      // Lo que hay antes de cada ejecución. Un párrafo partido por una lámina cuenta entero.
      const bloques = [...hoja.children].filter((uno) =>
        uno.matches('p:not([data-sigue]), h2, h3, es-ejecucion'),
      );
      return bloques.flatMap((uno, i) =>
        uno.matches('es-ejecucion') ? [bloques[i - 1]?.textContent.slice(0, 40) ?? ''] : [],
      );
    });
  const deAntes = await orden();
  const una = page.locator('.hojas > .paginas > es-ejecucion').nth(1);
  const tirador = una.locator('.ej-tirador');
  await tirador.focus();
  for (let i = 0; i < 3; i += 1) await tirador.press('ArrowRight');
  const frase = await una.locator('[data-frase]').textContent();

  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => aLaVista(una.locator('.ej-lamina')), { timeout: 20_000 }).toBe(true);
  await expect(tirador).toBeFocused();
  await expect(una.locator('[data-frase]')).toHaveText(frase ?? '');
  await tirador.press('ArrowRight');
  await expect(tirador).toHaveValue('4');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(orden, { timeout: 20_000 }).toEqual(deAntes);
  await expect(tirador).toHaveValue('4');
  await expect.poll(() => aLaVista(una.locator('.ej-lamina')), { timeout: 20_000 }).toBe(true);
});

for (const movimiento of ['reduce', 'no-preference'] as const) {
  test(`tocar el listado lleva al dibujo y ejecuta la línea (${movimiento})`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: movimiento });
    await abrir(page, 'errores-de-memoria', { width: 390, height: 844 });
    // La hoja que vuela lleva copias de lo que se ve: aquí cuentan solo las páginas del libro.
    const camara = page.locator('.hojas > .paginas > es-ejecucion', {
      has: page.locator('[data-elemento="ejemplo:errores-de-memoria/camara"]'),
    });
    const lamina = camara.locator('.ej-lamina');
    const ejecutada = camara.locator('[data-frase] .ej-paso-linea');
    const linea = camara.locator('.ej-listado .ej-linea[data-linea="31"]');
    // Al listado se llega como el lector, pasando hojas. Un ejemplo que ya ha salido en el capítulo no lleva ancla, y sin
    // ella habría que pasarlas todas.
    await camara.locator('figure').evaluate((figura) => {
      if (figura.id === '') figura.id = 'el-de-la-camara';
      location.hash = figura.id;
    });
    const primera = camara.locator('.ej-listado .ej-linea').first();
    await expect.poll(() => aLaVista(primera), { timeout: 20_000 }).toBe(true);
    while (!(await aLaVista(linea))) {
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('[data-libro]')).not.toHaveAttribute('data-pasando');
    }
    expect(await aLaVista(lamina)).toBe(false);
    await linea.click();
    await expect.poll(() => aLaVista(lamina), { timeout: 20_000 }).toBe(true);
    // Se ejecuta cuando la hoja ha caído, y con la máquina cargada eso tarda.
    await expect(ejecutada).toHaveText('línea 31', { timeout: 20_000 });
    // La frase sale al momento, y el programa aún va de camino: la línea en curso es otra en cada paso. Se espera a que
    // pare en la siguiente, porque el clic se quedaría buscando una que la tira ya ha dejado atrás.
    const enCurso = camara.locator('.ej-tira [data-actual]:not([data-en-marcha])');
    await expect(enCurso).toHaveAttribute('data-linea', '32', { timeout: 60_000 });
    // Y en la tira, sin moverse de la página.
    const antes = page.url();
    await enCurso.click();
    await expect(ejecutada).toHaveText('línea 32', { timeout: 20_000 });
    expect(await aLaVista(lamina)).toBe(true);
    expect(page.url()).toBe(antes);
  });
}
